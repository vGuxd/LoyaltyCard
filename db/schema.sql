-- =====================================================================
-- LOYALTY PLATFORM DATABASE  (PostgreSQL 15+)
-- Multi-tenant: every business-owned table carries org_id.
-- Money is stored in minor units (cents) + ISO currency code.
-- Built from features of BonusQR, Loopy Loyalty, Passtastic,
-- FaveCard and Stamp Me.
--
-- Sections
--  1 Extensions, enums, helpers
--  2 Plans, organizations, subscriptions
--  3 Users, staff, API keys
--  4 Businesses, locations, scanners
--  5 Customers, consent, segments
--  6 Programs, rewards, tiers, card designs (+ plan-gated custom layout)
--  7 Cards and wallet passes
--  8 Coupons, messaging templates, campaigns, referrals
--  9 Visits and the points/stamps ledger
-- 10 Message delivery, inbox, geo notifications
-- 11 Google reviews and surveys
-- 12 Bookings
-- 13 Commerce: gift cards, memberships, prepaid, store credit
-- 14 Business mini-app, news, QR codes, white-label
-- 15 Integrations, webhooks, imports
-- 16 Analytics, audit, GDPR
-- 17 Triggers, row-level security, seed data
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. EXTENSIONS, ENUMS, HELPERS
-- ---------------------------------------------------------------------
create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists pg_trgm;
create extension if not exists btree_gist;

create or replace function random_token(n int default 16) returns text
language sql volatile as $$
  select translate(rtrim(encode(gen_random_bytes(n), 'base64'), '='), '+/', '-_');
$$;

create type member_role      as enum ('owner','admin','manager','staff','analyst');
create type sub_status       as enum ('trialing','active','past_due','canceled','paused');
create type billing_interval as enum ('month','year');
create type program_type     as enum (
  'stamp','tiered_stamp','points','cashback','tiered_cashback',
  'reward_for_visit','reward_for_spend','fixed_discount','onboarding',
  'special_occasion','referral','custom_offer','membership');
create type program_status   as enum ('draft','active','paused','archived');
create type reward_kind      as enum ('free_item','discount_percent','discount_amount','credit','experience','custom');
create type card_status      as enum ('active','blocked','expired','deleted');
create type ledger_unit      as enum ('stamp','point','credit');
create type ledger_type      as enum ('earn','bonus','redeem','expire','adjust','reversal');
create type entry_source     as enum (
  'scanner_app','kiosk','nfc_pod','nfc_tag','onestamp','web_stamper',
  'pos','ecommerce','api','system','import','referral');
create type channel_type     as enum ('wallet_push','app_push','web_push','sms','email','whatsapp','instagram','messenger');
create type delivery_status  as enum ('queued','sent','delivered','opened','clicked','failed','bounced');
create type coupon_status    as enum ('issued','redeemed','expired','void');
create type coupon_reason    as enum ('welcome','birthday','special_occasion','win_back','milestone','referral','campaign','purchase','manual','reward_redemption');
create type campaign_kind    as enum ('one_off','automation');
create type campaign_trigger as enum (
  'welcome','birthday','win_back','near_location','all_stamps_collected','nth_visit',
  'reward_ready','coupon_expiring','post_booking','calendar_date','weekly','tier_upgrade');
create type campaign_status  as enum ('draft','scheduled','running','paused','done');
create type wallet_platform  as enum ('apple','google','web');
create type booking_status   as enum ('pending','confirmed','completed','cancelled','no_show');
create type product_kind     as enum ('gift_card','membership','prepaid_bundle','voucher','item');
create type order_status     as enum ('pending','paid','refunded','failed','cancelled');
create type integration_kind as enum (
  'square','lightspeed','shopify','woocommerce','holded','odoo','loggro','siigo',
  'zapier','make','mailchimp','stripe','google_business','custom');
create type qr_purpose       as enum ('join','stamp','review','menu','kiosk','staff_login','booking');
create type scanner_kind     as enum ('app','kiosk','nfc_pod','nfc_tag','web_stamper');
-- Wallet pass template. Apple and Google fix these layouts; shops only fill in branding.
create type pass_layout      as enum ('stamp','points','tier','prepaid','membership','multipass','coupon');
-- 'custom' = free block layout on the web card / mini-app only (never on wallet passes)
create type design_layout_mode as enum ('template','custom');
create type design_status    as enum ('draft','published','archived');

-- ---------------------------------------------------------------------
-- 2. PLANS, ORGANIZATIONS, SUBSCRIPTIONS
-- ---------------------------------------------------------------------
create table plans (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,                 -- free, starter, growth, scale
  name             text not null,
  currency         char(3) not null default 'USD',
  price_month_minor integer not null default 0,
  price_year_minor  integer not null default 0,
  trial_days       integer not null default 14,
  is_public        boolean not null default true,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now()
);

-- One row per limit or feature flag, so plans can change without migrations.
-- Examples: max_locations, max_card_designs, max_scanners, max_staff_users,
-- sms_credits_month (int);  wallet_passes, campaigns, api_access (bool)
create table plan_entitlements (
  plan_id     uuid not null references plans(id) on delete cascade,
  key         text not null,
  bool_value  boolean,
  int_value   integer,                    -- null int_value with bool null = unlimited
  primary key (plan_id, key)
);

create table organizations (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  slug             citext not null unique,
  country_code     char(2),
  default_currency char(3) not null default 'USD',
  timezone         text not null default 'UTC',
  default_locale   text not null default 'en',
  vat_number       text,
  status           text not null default 'active' check (status in ('active','suspended','closed')),
  parent_org_id    uuid references organizations(id),    -- agencies managing client accounts
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table subscriptions (
  id                    uuid primary key default gen_random_uuid(),
  org_id                uuid not null references organizations(id) on delete cascade,
  plan_id               uuid not null references plans(id),
  status                sub_status not null default 'trialing',
  interval              billing_interval not null default 'month',
  trial_ends_at         timestamptz,
  current_period_start  timestamptz,
  current_period_end    timestamptz,
  cancel_at_period_end  boolean not null default false,
  stripe_customer_id    text,
  stripe_subscription_id text unique,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create unique index subscriptions_one_live_per_org
  on subscriptions(org_id) where status in ('trialing','active','past_due');

-- Add-ons such as extra location, extra scanner, SMS pack
create table subscription_addons (
  id               uuid primary key default gen_random_uuid(),
  subscription_id  uuid not null references subscriptions(id) on delete cascade,
  addon_code       text not null,
  quantity         integer not null default 1 check (quantity > 0),
  unit_price_minor integer not null,
  unique (subscription_id, addon_code)
);

-- Resolve a plan feature flag / limit for an org. Orgs without a live
-- subscription are treated as being on the 'free' plan.
create or replace function org_entitlement_bool(p_org uuid, p_key text) returns boolean
language sql stable as $$
  select coalesce(
    (select pe.bool_value from subscriptions s
       join plan_entitlements pe on pe.plan_id = s.plan_id and pe.key = p_key
      where s.org_id = p_org and s.status in ('trialing','active','past_due') limit 1),
    (select pe.bool_value from plans p
       join plan_entitlements pe on pe.plan_id = p.id and pe.key = p_key
      where p.code = 'free'),
    false);
$$;

-- Returns null when the plan has no limit for that key (unlimited)
create or replace function org_entitlement_int(p_org uuid, p_key text) returns integer
language sql stable as $$
  select coalesce(
    (select pe.int_value from subscriptions s
       join plan_entitlements pe on pe.plan_id = s.plan_id and pe.key = p_key
      where s.org_id = p_org and s.status in ('trialing','active','past_due') limit 1),
    (select pe.int_value from plans p
       join plan_entitlements pe on pe.plan_id = p.id and pe.key = p_key
      where p.code = 'free'));
$$;

-- ---------------------------------------------------------------------
-- 3. USERS, STAFF, API KEYS
-- ---------------------------------------------------------------------
create table users (
  id             uuid primary key default gen_random_uuid(),
  email          citext not null unique,
  password_hash  text,
  full_name      text,
  locale         text not null default 'en',
  mfa_secret     text,
  last_login_at  timestamptz,
  disabled_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table org_members (
  org_id     uuid not null references organizations(id) on delete cascade,
  user_id    uuid not null references users(id) on delete cascade,
  role       member_role not null default 'staff',
  pin_hash   text,                         -- quick PIN login on shared scanner devices
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (org_id, user_id)
);

create table api_keys (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references organizations(id) on delete cascade,
  name         text not null,
  prefix       text not null,              -- shown in UI
  key_hash     text not null unique,
  scopes       text[] not null default '{}',
  last_used_at timestamptz,
  revoked_at   timestamptz,
  created_by   uuid references users(id),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. BUSINESSES, LOCATIONS, SCANNERS
-- ---------------------------------------------------------------------
create table industries (
  code text primary key,
  name text not null
);

create table files (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  storage_key text not null,
  mime_type   text not null,
  size_bytes  bigint not null,
  purpose     text not null,               -- logo, banner, menu_pdf, strip_image, import_csv ...
  created_at  timestamptz not null default now()
);

-- An organization can run several brands ("multiple businesses")
create table businesses (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references organizations(id) on delete cascade,
  name           text not null,
  industry_code  text references industries(code),
  description    text,
  logo_file_id   uuid references files(id),
  banner_file_id uuid references files(id),
  brand_colors   jsonb not null default '{}',   -- {"primary":"#...","text":"#..."}
  website_url    text,
  social_links   jsonb not null default '{}',
  default_locale text not null default 'en',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table locations (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references organizations(id) on delete cascade,
  business_id    uuid not null references businesses(id) on delete cascade,
  name           text not null,
  address_line   text,
  city           text,
  region         text,
  postal_code    text,
  country_code   char(2),
  latitude       numeric(9,6),
  longitude      numeric(9,6),
  geofence_radius_m integer default 150,        -- "near your shop" notifications
  timezone       text,
  opening_hours  jsonb not null default '{}',
  phone          text,
  google_place_id text,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index locations_business_idx on locations(business_id);

-- Limit a staff member to specific locations (no rows = all locations)
create table member_locations (
  org_id      uuid not null,
  user_id     uuid not null,
  location_id uuid not null references locations(id) on delete cascade,
  primary key (user_id, location_id),
  foreign key (org_id, user_id) references org_members(org_id, user_id) on delete cascade
);

create table scanners (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references organizations(id) on delete cascade,
  location_id  uuid references locations(id) on delete set null,
  name         text not null,
  kind         scanner_kind not null,
  device_token_hash text unique,
  hardware_uid text,                              -- NFC pod/tag identifier
  is_active    boolean not null default true,
  last_seen_at timestamptz,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. CUSTOMERS, CONSENT, SEGMENTS
-- ---------------------------------------------------------------------
create table custom_field_definitions (
  id        uuid primary key default gen_random_uuid(),
  org_id    uuid not null references organizations(id) on delete cascade,
  key       text not null,
  label     text not null,
  field_type text not null check (field_type in ('text','number','date','select','checkbox')),
  options   jsonb,
  required  boolean not null default false,
  position  integer not null default 0,
  unique (org_id, key)
);

create table customers (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references organizations(id) on delete cascade,
  email          citext,
  phone_e164     text,
  first_name     text,
  last_name      text,
  nickname       text,                           -- BonusQR hides emails, shows nicknames
  birthday       date,
  locale         text,
  referral_code  text not null default upper(random_token(6)),
  referred_by_customer_id uuid references customers(id),
  signup_source  text,                           -- qr, link, kiosk, booking, import, pos, web_form
  signup_location_id uuid references locations(id),
  custom_fields  jsonb not null default '{}',
  email_opt_in    boolean not null default false,
  sms_opt_in      boolean not null default false,
  whatsapp_opt_in boolean not null default false,
  push_opt_in     boolean not null default true,
  first_seen_at   timestamptz not null default now(),
  last_visit_at   timestamptz,
  total_visits    integer not null default 0,
  total_spend_minor bigint not null default 0,
  notes           text,
  deleted_at      timestamptz,                   -- GDPR erase = anonymise + set
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (org_id, referral_code)
);
create unique index customers_org_email_uq on customers(org_id, email) where email is not null and deleted_at is null;
create unique index customers_org_phone_uq on customers(org_id, phone_e164) where phone_e164 is not null and deleted_at is null;
create index customers_last_visit_idx on customers(org_id, last_visit_at);
create index customers_birthday_idx on customers(org_id, (extract(month from birthday)), (extract(day from birthday)));
create index customers_name_trgm on customers using gin ((coalesce(first_name,'') || ' ' || coalesce(last_name,'') || ' ' || coalesce(nickname,'')) gin_trgm_ops);

create table customer_consents (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references organizations(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  channel     channel_type not null,
  granted     boolean not null,
  source      text,                              -- signup_form, settings, import, unsubscribe_link
  ip_address  inet,
  created_at  timestamptz not null default now()
);
create index customer_consents_customer_idx on customer_consents(customer_id, created_at desc);

create table tags (
  id     uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name   text not null,
  color  text,
  unique (org_id, name)
);
create table customer_tags (
  customer_id uuid not null references customers(id) on delete cascade,
  tag_id      uuid not null references tags(id) on delete cascade,
  primary key (customer_id, tag_id)
);

-- Segments: manual lists or rule-based ("not seen in 30 days and >= 5 stamps")
create table segments (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  name        text not null,
  kind        text not null default 'rules' check (kind in ('manual','rules','system')),
  system_key  text,                               -- regulars, inactive, new, ready_to_redeem, birthday_month
  rules       jsonb not null default '{}',
  member_count integer,
  refreshed_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (org_id, name)
);
create table segment_members (
  segment_id  uuid not null references segments(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  added_at    timestamptz not null default now(),
  primary key (segment_id, customer_id)
);

-- ---------------------------------------------------------------------
-- 6. PROGRAMS, REWARDS, TIERS, CARD DESIGNS
-- ---------------------------------------------------------------------
create table rewards (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  name          text not null,
  description   text,
  kind          reward_kind not null default 'free_item',
  discount_percent numeric(5,2),
  value_minor   bigint,                           -- discount amount or credit
  currency      char(3),
  image_file_id uuid references files(id),
  points_cost   bigint,                           -- for points catalogs
  valid_days    integer,                          -- coupon lifetime once issued
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table programs (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  business_id   uuid not null references businesses(id) on delete cascade,
  name          text not null,
  type          program_type not null,
  status        program_status not null default 'draft',
  description   text,
  -- common earn rules (null when not applicable to the type)
  stamps_required      integer check (stamps_required > 0),
  points_per_currency  numeric(10,4),             -- e.g. 2 points per 1 EUR
  cashback_percent     numeric(5,2),
  spend_threshold_minor bigint,                   -- reward_for_spend
  visits_threshold     integer,                   -- reward_for_visit
  fixed_discount_percent numeric(5,2),
  points_expire_days   integer,
  repeatable           boolean not null default true,   -- card restarts after reward ("rounds")
  max_rounds           integer,                         -- one-round seasonal cards
  -- anti-fraud
  min_seconds_between_earns integer default 0,
  max_earns_per_day    integer,
  allow_remote_stamp   boolean not null default true,
  require_amount       boolean not null default false,
  starts_at     timestamptz,
  ends_at       timestamptz,
  config        jsonb not null default '{}',      -- type-specific extras
  created_by    uuid references users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index programs_org_status_idx on programs(org_id, status);

create table program_locations (
  program_id  uuid not null references programs(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  primary key (program_id, location_id)
);

-- Silver / Gold / Platinum levels, tiered cashback
create table program_tiers (
  id             uuid primary key default gen_random_uuid(),
  program_id     uuid not null references programs(id) on delete cascade,
  name           text not null,
  rank           integer not null,
  threshold      bigint not null,                 -- lifetime spend (minor), visits or points
  threshold_unit text not null default 'spend' check (threshold_unit in ('spend','visits','points')),
  cashback_percent numeric(5,2),
  discount_percent numeric(5,2),
  benefits       jsonb not null default '{}',
  color          text,
  unique (program_id, rank)
);

-- Multi-reward stamp cards: "free cookie at 4, free pastry at 8"
create table program_milestones (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid not null references programs(id) on delete cascade,
  threshold   integer not null check (threshold > 0),
  reward_id   uuid not null references rewards(id),
  label       text,
  unique (program_id, threshold)
);

-- Starter designs by industry (global, managed by you, not per tenant)
create table design_templates (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,
  name          text not null,
  industry_code text references industries(code),
  layout        pass_layout not null default 'stamp',
  config        jsonb not null default '{}',       -- colors, icon key, overlay, label text
  preview_url   text,
  is_active     boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);

-- Branding for wallet passes + web card. Layout of wallet passes is fixed by
-- Apple/Google (see pass_layout). layout_mode = 'custom' is a plan-gated
-- (custom_layout entitlement) free block layout for the web card and mini-app.
create table card_designs (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  program_id      uuid not null references programs(id) on delete cascade,
  name            text not null,
  template_id     uuid references design_templates(id),   -- started from
  layout          pass_layout not null default 'stamp',
  status          design_status not null default 'draft',
  current_version integer not null default 0,              -- last published version
  -- colors
  background_color text,
  foreground_color text,
  label_color     text,
  -- shared images (used when no platform-specific image is set)
  logo_file_id    uuid references files(id),
  banner_file_id  uuid references files(id),
  stamp_icon_file_id        uuid references files(id),
  stamp_icon_empty_file_id  uuid references files(id),
  stamp_icon_key  text,                           -- built-in icon (coffee, scissors, ...)
  overlay_key     text,                           -- polka-dots, hearts ...
  -- platform-specific images (Apple and Google need different sizes)
  apple_strip_file_id  uuid references files(id),
  apple_icon_file_id   uuid references files(id),
  google_hero_file_id  uuid references files(id),
  google_logo_file_id  uuid references files(id),
  -- text
  label_text      jsonb not null default '{}',    -- {"en":{"stamps":"Stamps"}, ...}
  back_fields     jsonb not null default '[]',    -- terms, contact, website
  -- web card (separate from the wallet pass)
  web_card_settings jsonb not null default '{}',  -- corner radius, show_rewards, show_history ...
  layout_mode     design_layout_mode not null default 'template',
  layout_config   jsonb not null default '{}',    -- block positions, fonts, spacing (custom mode)
  is_default      boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (layout_mode = 'template' or layout_config <> '{}'::jsonb)
);
create unique index card_designs_one_default on card_designs(program_id) where is_default;
create index card_designs_org_idx on card_designs(org_id) where status <> 'archived';

-- Images that differ by language (e.g. a banner with text in it)
create table card_design_assets (
  id        uuid primary key default gen_random_uuid(),
  org_id    uuid not null references organizations(id) on delete cascade,
  design_id uuid not null references card_designs(id) on delete cascade,
  locale    text not null,
  slot      text not null check (slot in ('logo','banner','strip','hero','stamp_icon')),
  file_id   uuid not null references files(id),
  unique (design_id, locale, slot)
);

-- Each publish freezes a snapshot. Existing wallet passes only change when the
-- shop confirms (apply_to_existing), so edits never surprise customers.
create table card_design_versions (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references organizations(id) on delete cascade,
  design_id         uuid not null references card_designs(id) on delete cascade,
  version           integer not null,
  snapshot          jsonb not null,
  note              text,
  apply_to_existing boolean not null default false,
  rollout_status    text not null default 'not_requested'
                    check (rollout_status in ('not_requested','pending','running','done','failed')),
  published_by      uuid references users(id),
  published_at      timestamptz not null default now(),
  unique (design_id, version)
);

-- ---------------------------------------------------------------------
-- 7. CARDS AND WALLET PASSES
-- ---------------------------------------------------------------------
create table cards (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references organizations(id) on delete cascade,
  customer_id    uuid not null references customers(id) on delete cascade,
  program_id     uuid not null references programs(id) on delete cascade,
  design_id      uuid references card_designs(id),
  member_code    text not null unique default random_token(15),   -- QR payload
  status         card_status not null default 'active',
  balance_stamps bigint not null default 0 check (balance_stamps >= 0),
  balance_points bigint not null default 0 check (balance_points >= 0),
  balance_credit_minor bigint not null default 0 check (balance_credit_minor >= 0),
  lifetime_stamps bigint not null default 0,
  lifetime_points bigint not null default 0,
  lifetime_spend_minor bigint not null default 0,
  rounds_completed integer not null default 0,
  current_tier_id uuid references program_tiers(id),
  enrolled_location_id uuid references locations(id),
  enrolled_via   text,                           -- qr, link, kiosk, invite, booking
  issued_at      timestamptz not null default now(),
  last_activity_at timestamptz,
  expires_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (program_id, customer_id)
);
create index cards_customer_idx on cards(customer_id);
create index cards_org_activity_idx on cards(org_id, last_activity_at);

-- One card can live in Apple Wallet, Google Wallet and as a web card
create table wallet_passes (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references organizations(id) on delete cascade,
  card_id        uuid not null references cards(id) on delete cascade,
  platform       wallet_platform not null,
  serial_number  text not null,                  -- Apple serial / Google object id
  auth_token     text,
  pass_type_id   text,                           -- Apple pass type or Google class id
  last_updated_tag text,                         -- Apple "passesUpdatedSince" tag
  design_version integer,                        -- design version this pass currently shows
  installed_at   timestamptz,
  removed_at     timestamptz,
  created_at     timestamptz not null default now(),
  unique (platform, serial_number),
  unique (card_id, platform)
);

create table wallet_pass_registrations (
  id             uuid primary key default gen_random_uuid(),
  wallet_pass_id uuid not null references wallet_passes(id) on delete cascade,
  device_library_id text not null,
  push_token     text not null,
  registered_at  timestamptz not null default now(),
  unique (wallet_pass_id, device_library_id)
);

-- Tokens for the business's own/white-label app and web push
create table device_tokens (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  platform    text not null check (platform in ('ios','android','web')),
  token       text not null,
  app_id      text,
  last_seen_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (platform, token)
);

-- ---------------------------------------------------------------------
-- 8. COUPONS, MESSAGE TEMPLATES, CAMPAIGNS, REFERRALS
-- ---------------------------------------------------------------------
create table coupon_templates (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  business_id   uuid references businesses(id),
  reward_id     uuid not null references rewards(id),
  name          text not null,
  audience      text not null default 'all' check (audience in ('all','new_customers','segment')),
  segment_id    uuid references segments(id),
  valid_days    integer,
  valid_from    timestamptz,
  valid_until   timestamptz,
  -- quiet-hour coupons: only valid Mon-Fri 13:00-15:00 and so on
  days_of_week  smallint[],                       -- 1=Mon ... 7=Sun
  start_time    time,
  end_time      time,
  requires_purchase boolean not null default false,
  single_use    boolean not null default true,
  max_issued    integer,
  share_slug    text unique,                      -- public link / QR to claim
  terms         text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table message_templates (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references organizations(id) on delete cascade,
  name       text not null,
  channel    channel_type not null,
  locale     text not null default 'en',
  subject    text,
  body       text not null,
  image_file_id uuid references files(id),
  cta_url    text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table campaigns (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  business_id   uuid references businesses(id),
  name          text not null,
  kind          campaign_kind not null,
  trigger       campaign_trigger,                 -- required when kind = automation
  trigger_config jsonb not null default '{}',     -- {"days_inactive":30} {"nth":10} {"date":"..."}
  channel       channel_type not null,
  fallback_channel channel_type,
  template_id   uuid references message_templates(id),
  coupon_template_id uuid references coupon_templates(id),
  segment_id    uuid references segments(id),
  program_id    uuid references programs(id),
  status        campaign_status not null default 'draft',
  scheduled_at  timestamptz,
  send_window   jsonb,                            -- {"from":"09:00","to":"20:00"}
  recurrence    text,                             -- iCal RRULE for weekly sends
  cooldown_days integer,                          -- don't re-trigger for the same customer
  audience_estimate integer,
  created_by    uuid references users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (kind <> 'automation' or trigger is not null)
);
create index campaigns_org_status_idx on campaigns(org_id, status);

create table coupons (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  template_id   uuid references coupon_templates(id) on delete set null,
  reward_id     uuid not null references rewards(id),
  customer_id   uuid not null references customers(id) on delete cascade,
  card_id       uuid references cards(id) on delete set null,
  campaign_id   uuid references campaigns(id) on delete set null,
  code          text not null unique default random_token(9),
  status        coupon_status not null default 'issued',
  reason        coupon_reason not null,
  issued_at     timestamptz not null default now(),
  expires_at    timestamptz,
  redeemed_at   timestamptz,
  redeemed_location_id uuid references locations(id),
  redeemed_by_user_id  uuid references users(id),
  redeemed_scanner_id  uuid references scanners(id)
);
create index coupons_customer_idx on coupons(customer_id, status);
create index coupons_expiry_idx on coupons(expires_at) where status = 'issued';

create table referrals (
  id                   uuid primary key default gen_random_uuid(),
  org_id               uuid not null references organizations(id) on delete cascade,
  program_id           uuid references programs(id),
  referrer_customer_id uuid not null references customers(id) on delete cascade,
  referred_customer_id uuid not null references customers(id) on delete cascade,
  status               text not null default 'pending' check (status in ('pending','qualified','rewarded','rejected')),
  qualified_at         timestamptz,                -- friend's first visit
  referrer_coupon_id   uuid references coupons(id),
  referred_coupon_id   uuid references coupons(id),
  created_at           timestamptz not null default now(),
  unique (org_id, referred_customer_id),
  check (referrer_customer_id <> referred_customer_id)
);

-- ---------------------------------------------------------------------
-- 9. VISITS AND LEDGER
-- ---------------------------------------------------------------------
create table visits (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  customer_id   uuid not null references customers(id) on delete cascade,
  location_id   uuid references locations(id),
  scanner_id    uuid references scanners(id),
  staff_user_id uuid references users(id),
  source        entry_source not null,
  spend_minor   bigint,
  currency      char(3),
  pos_ref       text,                              -- receipt/order id from POS or shop
  occurred_at   timestamptz not null default now(),
  metadata      jsonb not null default '{}'
);
create index visits_customer_idx on visits(customer_id, occurred_at desc);
create index visits_org_time_idx on visits(org_id, occurred_at desc);
create unique index visits_pos_ref_uq on visits(org_id, pos_ref) where pos_ref is not null;

-- Append-only. Never update or delete rows; post a reversal instead.
create table ledger_entries (
  id            bigint generated always as identity primary key,
  org_id        uuid not null references organizations(id) on delete cascade,
  card_id       uuid not null references cards(id) on delete cascade,
  program_id    uuid not null references programs(id),
  visit_id      uuid references visits(id),
  unit          ledger_unit not null,
  entry_type    ledger_type not null,
  amount        bigint not null check (amount <> 0),       -- signed
  balance_after bigint not null check (balance_after >= 0),
  source        entry_source not null,
  location_id   uuid references locations(id),
  scanner_id    uuid references scanners(id),
  staff_user_id uuid references users(id),
  reward_id     uuid references rewards(id),
  coupon_id     uuid references coupons(id),
  reverses_entry_id bigint references ledger_entries(id),
  reason        text,
  idempotency_key text,
  metadata      jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  check (
    (entry_type in ('earn','bonus') and amount > 0) or
    (entry_type in ('redeem','expire') and amount < 0) or
    entry_type in ('adjust','reversal')
  )
);
create index ledger_card_idx on ledger_entries(card_id, id desc);
create index ledger_org_time_idx on ledger_entries(org_id, created_at desc);
create unique index ledger_idem_uq on ledger_entries(org_id, idempotency_key) where idempotency_key is not null;

-- One-time codes printed on cups, bags or flyers (Stamp Me "OneStamp")
create table onestamp_codes (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  program_id  uuid not null references programs(id) on delete cascade,
  batch_id    uuid not null default gen_random_uuid(),
  code        text not null unique default random_token(8),
  stamp_count integer not null default 1,
  expires_at  timestamptz,
  redeemed_card_id uuid references cards(id),
  redeemed_at timestamptz,
  created_at  timestamptz not null default now()
);

-- Atomic, idempotent posting: locks the card, writes the ledger row and
-- updates the cached balance in one step. Reward/milestone/tier logic
-- (issue coupon at stamp 8, upgrade tier, start new round) lives in the app
-- layer and calls this for every balance change.
create or replace function post_ledger_entry(
  p_card_id uuid, p_unit ledger_unit, p_type ledger_type, p_amount bigint,
  p_source entry_source,
  p_location_id uuid default null, p_scanner_id uuid default null,
  p_staff_user_id uuid default null, p_visit_id uuid default null,
  p_reward_id uuid default null, p_coupon_id uuid default null,
  p_reason text default null, p_idempotency_key text default null,
  p_metadata jsonb default '{}'
) returns ledger_entries
language plpgsql as $$
declare
  c cards%rowtype;
  e ledger_entries%rowtype;
  cur bigint;
  nb  bigint;
begin
  select * into c from cards where id = p_card_id for update;
  if not found then raise exception 'card % not found', p_card_id; end if;

  if p_idempotency_key is not null then
    select * into e from ledger_entries
     where org_id = c.org_id and idempotency_key = p_idempotency_key;
    if found then return e; end if;
  end if;

  if c.status <> 'active' then raise exception 'card % is %', p_card_id, c.status; end if;

  cur := case p_unit when 'stamp' then c.balance_stamps
                     when 'point' then c.balance_points
                     else c.balance_credit_minor end;
  nb := cur + p_amount;
  if nb < 0 then raise exception 'insufficient % balance (have %, change %)', p_unit, cur, p_amount; end if;

  insert into ledger_entries(org_id, card_id, program_id, visit_id, unit, entry_type, amount,
         balance_after, source, location_id, scanner_id, staff_user_id, reward_id, coupon_id,
         reason, idempotency_key, metadata)
  values (c.org_id, c.id, c.program_id, p_visit_id, p_unit, p_type, p_amount,
         nb, p_source, p_location_id, p_scanner_id, p_staff_user_id, p_reward_id, p_coupon_id,
         p_reason, p_idempotency_key, p_metadata)
  returning * into e;

  update cards set
    balance_stamps       = case when p_unit = 'stamp'  then nb else balance_stamps end,
    balance_points       = case when p_unit = 'point'  then nb else balance_points end,
    balance_credit_minor = case when p_unit = 'credit' then nb else balance_credit_minor end,
    lifetime_stamps = lifetime_stamps + case when p_unit = 'stamp' and p_amount > 0 and p_type in ('earn','bonus') then p_amount else 0 end,
    lifetime_points = lifetime_points + case when p_unit = 'point' and p_amount > 0 and p_type in ('earn','bonus') then p_amount else 0 end,
    last_activity_at = now()
  where id = c.id;

  return e;
end $$;

-- ---------------------------------------------------------------------
-- 10. MESSAGE DELIVERY, INBOX, GEO
-- ---------------------------------------------------------------------
create table message_deliveries (
  id            bigint generated always as identity primary key,
  org_id        uuid not null references organizations(id) on delete cascade,
  campaign_id   uuid references campaigns(id) on delete set null,
  customer_id   uuid not null references customers(id) on delete cascade,
  card_id       uuid references cards(id) on delete set null,
  template_id   uuid references message_templates(id) on delete set null,
  channel       channel_type not null,
  status        delivery_status not null default 'queued',
  provider_message_id text,
  error         text,
  cost_minor    integer,
  queued_at     timestamptz not null default now(),
  sent_at       timestamptz,
  delivered_at  timestamptz,
  opened_at     timestamptz,
  clicked_at    timestamptz
);
create index deliveries_campaign_idx on message_deliveries(campaign_id, status);
create index deliveries_customer_idx on message_deliveries(customer_id, queued_at desc);

-- Prepaid SMS/WhatsApp credits
create table messaging_credits (
  org_id   uuid not null references organizations(id) on delete cascade,
  channel  channel_type not null,
  balance  integer not null default 0 check (balance >= 0),
  period_start date,
  primary key (org_id, channel)
);

create table geo_notification_log (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references organizations(id) on delete cascade,
  card_id     uuid not null references cards(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  sent_at     timestamptz not null default now()
);
create index geo_log_idx on geo_notification_log(card_id, location_id, sent_at desc);

-- One inbox for WhatsApp / SMS / Instagram / Messenger replies
create table conversations (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  customer_id     uuid not null references customers(id) on delete cascade,
  channel         channel_type not null,
  status          text not null default 'open' check (status in ('open','snoozed','closed')),
  assigned_user_id uuid references users(id),
  last_message_at timestamptz,
  created_at      timestamptz not null default now(),
  unique (org_id, customer_id, channel)
);
create table conversation_messages (
  id              bigint generated always as identity primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  direction       text not null check (direction in ('in','out')),
  body            text,
  media_file_id   uuid references files(id),
  provider_message_id text,
  sent_by_user_id uuid references users(id),
  created_at      timestamptz not null default now(),
  read_at         timestamptz
);
create index conv_messages_idx on conversation_messages(conversation_id, created_at);

-- ---------------------------------------------------------------------
-- 11. GOOGLE REVIEWS AND SURVEYS
-- ---------------------------------------------------------------------
create table review_settings (
  location_id     uuid primary key references locations(id) on delete cascade,
  org_id          uuid not null references organizations(id) on delete cascade,
  review_url      text,
  trigger_event   text not null default 'second_visit'
                  check (trigger_event in ('second_visit','after_reward','after_nth_visit','after_stamp','manual')),
  trigger_n       integer,
  only_if_happy   boolean not null default true,       -- ask rating first, route low scores to feedback
  is_enabled      boolean not null default true
);

create table review_requests (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references organizations(id) on delete cascade,
  customer_id  uuid not null references customers(id) on delete cascade,
  location_id  uuid not null references locations(id) on delete cascade,
  shown_via    text not null default 'card' check (shown_via in ('card','kiosk','message','app')),
  requested_at timestamptz not null default now(),
  clicked_at   timestamptz,
  internal_rating smallint check (internal_rating between 1 and 5)
);
create index review_requests_loc_idx on review_requests(location_id, requested_at desc);

create table surveys (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  name        text not null,
  anonymous   boolean not null default false,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create table survey_questions (
  id          uuid primary key default gen_random_uuid(),
  survey_id   uuid not null references surveys(id) on delete cascade,
  position    integer not null,
  kind        text not null check (kind in ('rating','text','single_choice','multi_choice','nps')),
  prompt      text not null,
  options     jsonb,
  required    boolean not null default false,
  unique (survey_id, position)
);
create table survey_responses (
  id          uuid primary key default gen_random_uuid(),
  survey_id   uuid not null references surveys(id) on delete cascade,
  org_id      uuid not null references organizations(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,   -- null when anonymous
  location_id uuid references locations(id),
  avg_rating  numeric(3,2),
  submitted_at timestamptz not null default now()
);
create table survey_answers (
  response_id uuid not null references survey_responses(id) on delete cascade,
  question_id uuid not null references survey_questions(id) on delete cascade,
  rating      smallint,
  text_value  text,
  choices     jsonb,
  primary key (response_id, question_id)
);

-- ---------------------------------------------------------------------
-- 12. BOOKINGS (tables and appointments)
-- ---------------------------------------------------------------------
create table services (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references organizations(id) on delete cascade,
  business_id  uuid not null references businesses(id) on delete cascade,
  name         text not null,
  duration_min integer not null check (duration_min > 0),
  price_minor  bigint,
  currency     char(3),
  is_active    boolean not null default true
);

create table resources (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  name        text not null,
  kind        text not null check (kind in ('staff','table','room','chair')),
  capacity    integer not null default 1,
  user_id     uuid references users(id),
  is_active   boolean not null default true
);

create table bookings (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references organizations(id) on delete cascade,
  location_id  uuid not null references locations(id) on delete cascade,
  customer_id  uuid not null references customers(id) on delete cascade,
  service_id   uuid references services(id),
  resource_id  uuid references resources(id),
  party_size   integer not null default 1,
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  status       booking_status not null default 'pending',
  source       text not null default 'app',
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (ends_at > starts_at),
  -- no double-booking of the same table/chair/staff member
  exclude using gist (resource_id with =, tstzrange(starts_at, ends_at) with &&)
    where (resource_id is not null and status in ('pending','confirmed'))
);
create index bookings_loc_time_idx on bookings(location_id, starts_at);

-- ---------------------------------------------------------------------
-- 13. COMMERCE: gift cards, memberships, prepaid bundles, e-shop
-- ---------------------------------------------------------------------
create table stripe_accounts (
  org_id             uuid primary key references organizations(id) on delete cascade,
  stripe_account_id  text not null unique,
  charges_enabled    boolean not null default false,
  payouts_enabled    boolean not null default false,
  country_code       char(2),
  platform_fee_bps   integer not null default 99,   -- 0.99% per online sale
  updated_at         timestamptz not null default now()
);

create table products (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  business_id   uuid references businesses(id),
  kind          product_kind not null,
  name          text not null,
  description   text,
  price_minor   bigint not null check (price_minor >= 0),
  currency      char(3) not null,
  credit_minor  bigint,                              -- store credit / gift value granted
  uses_included integer,                             -- 10-visit punch pass
  validity_days integer,
  renew_interval billing_interval,                   -- recurring memberships
  image_file_id uuid references files(id),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table orders (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  customer_id     uuid references customers(id) on delete set null,
  buyer_email     citext,
  status          order_status not null default 'pending',
  currency        char(3) not null,
  subtotal_minor  bigint not null default 0,
  platform_fee_minor bigint not null default 0,
  total_minor     bigint not null default 0,
  stripe_payment_intent text unique,
  paid_at         timestamptz,
  created_at      timestamptz not null default now()
);
create table order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references orders(id) on delete cascade,
  product_id    uuid not null references products(id),
  quantity      integer not null default 1 check (quantity > 0),
  unit_price_minor bigint not null,
  recipient_name  text,
  recipient_email citext,
  gift_message    text
);
create table payments (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  order_id      uuid references orders(id) on delete set null,
  provider      text not null default 'stripe',
  provider_ref  text,
  amount_minor  bigint not null,
  currency      char(3) not null,
  status        text not null,
  created_at    timestamptz not null default now()
);

create table gift_cards (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references organizations(id) on delete cascade,
  code           text not null unique default upper(random_token(8)),
  currency       char(3) not null,
  initial_minor  bigint not null check (initial_minor > 0),
  balance_minor  bigint not null check (balance_minor >= 0),
  status         text not null default 'active' check (status in ('active','used','expired','void')),
  order_item_id  uuid references order_items(id),
  purchaser_customer_id uuid references customers(id),
  recipient_customer_id uuid references customers(id),
  expires_at     timestamptz,
  created_at     timestamptz not null default now()
);
create table gift_card_transactions (
  id            bigint generated always as identity primary key,
  gift_card_id  uuid not null references gift_cards(id) on delete cascade,
  amount_minor  bigint not null,                    -- negative = spend
  location_id   uuid references locations(id),
  staff_user_id uuid references users(id),
  note          text,
  created_at    timestamptz not null default now()
);

create table customer_memberships (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  customer_id   uuid not null references customers(id) on delete cascade,
  product_id    uuid not null references products(id),
  status        text not null default 'active' check (status in ('active','paused','cancelled','expired')),
  uses_remaining integer,
  started_at    timestamptz not null default now(),
  renews_at     timestamptz,
  ends_at       timestamptz,
  stripe_subscription_id text unique
);

-- ---------------------------------------------------------------------
-- 14. BUSINESS MINI-APP, NEWS, QR CODES, WHITE-LABEL
-- ---------------------------------------------------------------------
-- The page/app customers open from their wallet card
create table app_profiles (
  business_id   uuid primary key references businesses(id) on delete cascade,
  org_id        uuid not null references organizations(id) on delete cascade,
  slug          citext not null unique,
  custom_domain text unique,
  title         text,
  tagline       text,
  theme         jsonb not null default '{}',
  show_reviews  boolean not null default true,
  show_stats    boolean not null default true,
  is_published  boolean not null default false
);
create table app_links (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  kind        text not null check (kind in ('link','menu_pdf','booking','eshop','news','reviews','social','custom')),
  title       text not null,
  url         text,
  file_id     uuid references files(id),
  position    integer not null default 0,
  is_visible  boolean not null default true
);
create table news_posts (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  title       text not null,
  body        text,
  image_file_id uuid references files(id),
  published_at timestamptz,
  notify_customers boolean not null default false,
  created_at  timestamptz not null default now()
);

create table qr_codes (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references organizations(id) on delete cascade,
  business_id  uuid references businesses(id),
  location_id  uuid references locations(id),
  purpose      qr_purpose not null,
  program_id   uuid references programs(id),
  short_code   text not null unique default random_token(6),
  target_url   text not null,
  material     text,                                -- sign, sticker, flyer, receipt, table_tent
  scan_count   bigint not null default 0,
  created_at   timestamptz not null default now()
);

-- Branded iOS/Android app published under the client's name
create table white_label_apps (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null unique references organizations(id) on delete cascade,
  app_name         text not null,
  ios_bundle_id    text,
  android_package  text,
  icon_file_id     uuid references files(id),
  splash_file_id   uuid references files(id),
  ios_status       text not null default 'draft' check (ios_status in ('draft','in_review','live','rejected')),
  android_status   text not null default 'draft' check (android_status in ('draft','in_review','live','rejected')),
  setup_fee_minor  bigint,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 15. INTEGRATIONS, WEBHOOKS, IMPORTS
-- ---------------------------------------------------------------------
create table integration_connections (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  kind          integration_kind not null,
  status        text not null default 'connected' check (status in ('connected','error','disconnected')),
  external_account_id text,
  credentials_enc bytea,                            -- encrypt at app level (KMS)
  settings      jsonb not null default '{}',
  last_sync_at  timestamptz,
  created_at    timestamptz not null default now(),
  unique (org_id, kind, external_account_id)
);

create table webhook_endpoints (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references organizations(id) on delete cascade,
  url        text not null,
  secret     text not null,
  events     text[] not null default '{}',          -- customer.created, stamp.added, reward.redeemed ...
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create table webhook_deliveries (
  id            bigint generated always as identity primary key,
  endpoint_id   uuid not null references webhook_endpoints(id) on delete cascade,
  event_type    text not null,
  payload       jsonb not null,
  response_code integer,
  attempt       integer not null default 0,
  next_retry_at timestamptz,
  delivered_at  timestamptz,
  created_at    timestamptz not null default now()
);
create index webhook_retry_idx on webhook_deliveries(next_retry_at) where delivered_at is null;

-- "Switching from another program": CSV / API imports and exports
create table data_jobs (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  direction   text not null check (direction in ('import','export')),
  source      text,                                 -- loopy, stampme, favecard, csv
  entity      text not null default 'customers',
  file_id     uuid references files(id),
  status      text not null default 'queued' check (status in ('queued','running','done','failed')),
  rows_total  integer,
  rows_ok     integer,
  rows_failed integer,
  error_report jsonb,
  created_by  uuid references users(id),
  created_at  timestamptz not null default now(),
  finished_at timestamptz
);

-- ---------------------------------------------------------------------
-- 16. ANALYTICS, AUDIT, GDPR
-- ---------------------------------------------------------------------
-- Nightly rollup so dashboards never scan the ledger
create table daily_stats (
  id              bigint generated always as identity primary key,
  org_id          uuid not null references organizations(id) on delete cascade,
  stat_date       date not null,
  location_id     uuid references locations(id) on delete cascade,
  program_id      uuid references programs(id) on delete cascade,
  new_customers   integer not null default 0,
  new_cards       integer not null default 0,
  active_cards    integer not null default 0,
  visits          integer not null default 0,
  returning_visits integer not null default 0,
  stamps_issued   integer not null default 0,
  points_issued   bigint not null default 0,
  rewards_redeemed integer not null default 0,
  coupons_issued  integer not null default 0,
  coupons_redeemed integer not null default 0,
  spend_minor     bigint not null default 0,
  messages_sent   integer not null default 0,
  reviews_requested integer not null default 0,
  wallet_installs integer not null default 0
);
create unique index daily_stats_uq on daily_stats(
  org_id, stat_date,
  coalesce(location_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(program_id,  '00000000-0000-0000-0000-000000000000'::uuid));

create table audit_log (
  id            bigint generated always as identity primary key,
  org_id        uuid not null references organizations(id) on delete cascade,
  actor_user_id uuid references users(id),
  actor_api_key_id uuid references api_keys(id),
  action        text not null,                      -- program.update, card.block, member.invite ...
  entity_type   text not null,
  entity_id     text,
  changes       jsonb,
  ip_address    inet,
  created_at    timestamptz not null default now()
);
create index audit_org_time_idx on audit_log(org_id, created_at desc);

create table data_requests (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  kind        text not null check (kind in ('export','erase')),
  status      text not null default 'pending' check (status in ('pending','processing','done','rejected')),
  requested_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ---------------------------------------------------------------------
-- 17. TRIGGERS, ROW-LEVEL SECURITY, SEED DATA
-- ---------------------------------------------------------------------
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- Attach to every table that has an updated_at column
do $$
declare r record;
begin
  for r in
    select c.table_name from information_schema.columns c
    join information_schema.tables t using (table_schema, table_name)
    where c.table_schema = 'public' and c.column_name = 'updated_at' and t.table_type = 'BASE TABLE'
  loop
    execute format('create trigger trg_%I_updated before update on %I for each row execute function set_updated_at()',
                   r.table_name, r.table_name);
  end loop;
end $$;

-- Block edits to the ledger
create or replace function ledger_immutable() returns trigger language plpgsql as $$
begin raise exception 'ledger_entries is append-only; post a reversal entry instead'; end $$;
create trigger trg_ledger_no_update before update or delete on ledger_entries
  for each row execute function ledger_immutable();

-- Tenant isolation: app sets  SET app.org_id = '<uuid>'  per request/transaction.
-- Table owners bypass RLS; connect the app with a non-owner role.
do $$
declare r record;
begin
  for r in
    select c.table_name from information_schema.columns c
    join information_schema.tables t using (table_schema, table_name)
    where c.table_schema = 'public' and c.column_name = 'org_id'
      and t.table_type = 'BASE TABLE'
      and c.table_name not in ('organizations')
  loop
    execute format('alter table %I enable row level security', r.table_name);
    execute format($p$create policy tenant_isolation on %I
        using (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
        with check (org_id = nullif(current_setting('app.org_id', true), '')::uuid)$p$, r.table_name);
  end loop;
end $$;

-- Plan gating for card designs --------------------------------------
-- custom_layout: only plans with the entitlement may save layout_mode='custom'
-- max_card_designs: cap on non-archived designs per org
create or replace function enforce_design_entitlements() returns trigger language plpgsql as $$
declare lim integer; cnt integer;
begin
  if new.layout_mode = 'custom' and not org_entitlement_bool(new.org_id, 'custom_layout') then
    raise exception 'custom card layouts are not included in your plan';
  end if;
  if tg_op = 'INSERT' and new.status <> 'archived' then
    lim := org_entitlement_int(new.org_id, 'max_card_designs');
    if lim is not null then
      select count(*) into cnt from card_designs where org_id = new.org_id and status <> 'archived';
      if cnt >= lim then
        raise exception 'card design limit reached (% on your plan)', lim;
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger trg_card_designs_entitlements before insert or update on card_designs
  for each row execute function enforce_design_entitlements();

-- On downgrade/cancel: fall back to the standard template but KEEP layout_config,
-- so upgrading again lets the shop switch the custom layout back on.
create or replace function downgrade_custom_layouts(p_org uuid) returns integer language plpgsql as $$
declare n integer;
begin
  if org_entitlement_bool(p_org, 'custom_layout') then return 0; end if;
  update card_designs set layout_mode = 'template'
   where org_id = p_org and layout_mode = 'custom';
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function trg_subscription_changed() returns trigger language plpgsql as $$
begin
  perform downgrade_custom_layouts(new.org_id);
  return new;
end $$;
create trigger trg_subscriptions_downgrade after insert or update of plan_id, status on subscriptions
  for each row execute function trg_subscription_changed();

-- Seed: industries
insert into industries(code, name) values
  ('cafe','Cafés and coffee shops'),('restaurant','Restaurants'),('bar','Bars and pubs'),
  ('bakery','Bakeries'),('food_truck','Food trucks'),('hair_salon','Hair salons'),
  ('nail_salon','Nail salons'),('beauty_salon','Beauty salons'),('barbershop','Barbershops'),
  ('spa','Spas and wellness'),('gym','Gyms and fitness'),('yoga','Yoga and Pilates'),
  ('retail','Retail shops'),('grocery','Grocery stores'),('car_wash','Car washes'),
  ('pet','Pet care and grooming'),('hotel','Hotels'),('gas_station','Gas stations'),
  ('services','Other services'),('other','Other');

-- Seed: plans priced at the average of the five competitors (editable)
insert into plans(code, name, price_month_minor, price_year_minor, trial_days, sort_order) values
  ('free',    'Free',    0,     0,     0,  0),
  ('starter', 'Starter', 3300,  33000, 14, 1),
  ('growth',  'Growth',  7400,  74000, 14, 2),
  ('scale',   'Scale',   9500,  95000, 14, 3);

insert into plan_entitlements(plan_id, key, bool_value, int_value)
select p.id, e.key, e.b, e.i from plans p join (values
  ('free','max_locations',null,1),('free','max_card_designs',null,1),('free','max_scanners',null,1),('free','max_staff_users',null,1),
  ('free','wallet_passes',false,null),('free','campaigns',false,null),('free','coupons',false,null),('free','api_access',false,null),
  ('starter','max_locations',null,1),('starter','max_card_designs',null,1),('starter','max_scanners',null,3),('starter','max_staff_users',null,3),
  ('starter','wallet_passes',true,null),('starter','campaigns',false,null),('starter','coupons',true,null),('starter','api_access',false,null),
  ('growth','max_locations',null,3),('growth','max_card_designs',null,3),('growth','max_scanners',null,10),('growth','max_staff_users',null,10),
  ('growth','wallet_passes',true,null),('growth','campaigns',true,null),('growth','coupons',true,null),('growth','api_access',true,null),
  ('scale','max_locations',null,10),('scale','max_card_designs',null,10),('scale','max_scanners',null,30),('scale','max_staff_users',null,50),
  ('scale','wallet_passes',true,null),('scale','campaigns',true,null),('scale','coupons',true,null),('scale','api_access',true,null)
) as e(plan, key, b, i) on e.plan = p.code;

-- Seed: custom layout is a Scale-only feature
insert into plan_entitlements(plan_id, key, bool_value, int_value)
select p.id, 'custom_layout', (p.code = 'scale'), null from plans p;

-- Seed: starter design templates
insert into design_templates(code, name, industry_code, layout, config, sort_order) values
  ('cafe_classic',   'Coffee classic',  'cafe',        'stamp', '{"background":"#3B2A20","foreground":"#FFFFFF","label":"#E8D5C4","stamp_icon":"coffee","overlay":"polka-dots"}', 1),
  ('salon_glam',     'Salon glam',      'hair_salon',  'stamp', '{"background":"#7A2E5C","foreground":"#FFFFFF","label":"#F4C0D1","stamp_icon":"scissors","overlay":"glamorous"}', 2),
  ('restaurant_warm','Restaurant warm', 'restaurant',  'stamp', '{"background":"#8A2B1E","foreground":"#FFFFFF","label":"#F5C4B3","stamp_icon":"happy-face","overlay":"stripes"}', 3),
  ('gym_points',     'Gym points',      'gym',         'points','{"background":"#10253F","foreground":"#FFFFFF","label":"#85B7EB","overlay":"plus"}', 4),
  ('spa_tier',       'Spa tiers',       'spa',         'tier',  '{"background":"#1F4A44","foreground":"#FFFFFF","label":"#9FE1CB","overlay":"endless-clouds"}', 5);