// Exact domain types aligned 1:1 with PostgreSQL tables, enums, and columns in db/schema.sql

export type MemberRole = 'owner' | 'admin' | 'manager' | 'staff' | 'analyst';
export type SubStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'paused';
export type BillingInterval = 'month' | 'year';

export type ProgramType =
  | 'stamp'
  | 'tiered_stamp'
  | 'points'
  | 'cashback'
  | 'tiered_cashback'
  | 'reward_for_visit'
  | 'reward_for_spend'
  | 'fixed_discount'
  | 'onboarding'
  | 'special_occasion'
  | 'referral'
  | 'custom_offer'
  | 'membership';

export type ProgramStatus = 'draft' | 'active' | 'paused' | 'archived';
export type RewardKind = 'free_item' | 'discount_percent' | 'discount_amount' | 'credit' | 'experience' | 'custom';
export type CardStatus = 'active' | 'blocked' | 'expired' | 'deleted';
export type LedgerUnit = 'stamp' | 'point' | 'credit';
export type LedgerType = 'earn' | 'bonus' | 'redeem' | 'expire' | 'adjust' | 'reversal';

export type EntrySource =
  | 'scanner_app'
  | 'kiosk'
  | 'nfc_pod'
  | 'nfc_tag'
  | 'onestamp'
  | 'web_stamper'
  | 'pos'
  | 'ecommerce'
  | 'api'
  | 'system'
  | 'import'
  | 'referral';

export type ChannelType =
  | 'wallet_push'
  | 'app_push'
  | 'web_push'
  | 'sms'
  | 'email'
  | 'whatsapp'
  | 'instagram'
  | 'messenger';

export type DeliveryStatus = 'queued' | 'sent' | 'delivered' | 'opened' | 'clicked' | 'failed' | 'bounced';
export type CouponStatus = 'issued' | 'redeemed' | 'expired' | 'void';
export type CouponReason =
  | 'welcome'
  | 'birthday'
  | 'special_occasion'
  | 'win_back'
  | 'milestone'
  | 'referral'
  | 'campaign'
  | 'purchase'
  | 'manual'
  | 'reward_redemption';

export type CampaignKind = 'one_off' | 'automation';
export type CampaignTrigger =
  | 'welcome'
  | 'birthday'
  | 'win_back'
  | 'near_location'
  | 'all_stamps_collected'
  | 'nth_visit'
  | 'reward_ready'
  | 'coupon_expiring'
  | 'post_booking'
  | 'calendar_date'
  | 'weekly'
  | 'tier_upgrade';

export type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'paused' | 'done';
export type WalletPlatform = 'apple' | 'google' | 'web';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
export type ProductKind = 'gift_card' | 'membership' | 'prepaid_bundle' | 'voucher' | 'item';
export type OrderStatus = 'pending' | 'paid' | 'refunded' | 'failed' | 'cancelled';
export type IntegrationKind =
  | 'square'
  | 'lightspeed'
  | 'shopify'
  | 'woocommerce'
  | 'holded'
  | 'odoo'
  | 'loggro'
  | 'siigo'
  | 'zapier'
  | 'make'
  | 'mailchimp'
  | 'stripe'
  | 'google_business'
  | 'custom';

export type QrPurpose = 'join' | 'stamp' | 'review' | 'menu' | 'kiosk' | 'staff_login' | 'booking';
export type ScannerKind = 'app' | 'kiosk' | 'nfc_pod' | 'nfc_tag' | 'web_stamper';
export type PassLayout = 'stamp' | 'points' | 'tier' | 'prepaid' | 'membership' | 'multipass' | 'coupon';
export type DesignLayoutMode = 'template' | 'custom';
export type DesignStatus = 'draft' | 'published' | 'archived';

export type PlanCode = 'free' | 'starter' | 'growth' | 'scale';

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  currency: string;
  price_month_minor: number;
  price_year_minor: number;
  trial_days: number;
  is_public: boolean;
  sort_order: number;
  created_at: string;
}

export interface PlanEntitlement {
  plan_id: string;
  key: string;
  bool_value: boolean | null;
  int_value: number | null;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  country_code: string | null;
  default_currency: string;
  timezone: string;
  default_locale: string;
  vat_number: string | null;
  status: 'active' | 'suspended' | 'closed';
  parent_org_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  org_id: string;
  plan_id: string;
  status: SubStatus;
  interval: BillingInterval;
  trial_ends_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionAddon {
  id: string;
  subscription_id: string;
  addon_code: string;
  quantity: number;
  unit_price_minor: number;
}

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  locale: string;
  last_login_at: string | null;
  disabled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrgMemberRecord {
  org_id: string;
  user_id: string;
  role: MemberRole;
  pin_hash?: string;
  invited_at: string;
  accepted_at: string | null;
  // Joined fields for UI display
  user_email?: string;
  user_full_name?: string | null;
  location_ids?: string[];
}

export interface Industry {
  code: string;
  name: string;
}

export interface Business {
  id: string;
  org_id: string;
  name: string;
  industry_code: string | null;
  description: string | null;
  brand_colors: {
    primary?: string;
    text?: string;
    label?: string;
  };
  website_url: string | null;
  social_links: Record<string, string>;
  default_locale: string;
  created_at: string;
  updated_at: string;
}

export interface Location {
  id: string;
  org_id: string;
  business_id: string;
  name: string;
  address_line: string | null;
  city: string | null;
  region: string | null;
  postal_code: string | null;
  country_code: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius_m: number;
  timezone: string | null;
  opening_hours: Record<string, string>;
  phone: string | null;
  google_place_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Scanner {
  id: string;
  org_id: string;
  location_id: string | null;
  name: string;
  kind: ScannerKind;
  hardware_uid: string | null;
  is_active: boolean;
  last_seen_at: string | null;
  created_at: string;
}

export interface Customer {
  id: string;
  org_id: string;
  email: string | null;
  phone_e164: string | null;
  first_name: string | null;
  last_name: string | null;
  nickname: string | null;
  birthday: string | null;
  locale: string | null;
  referral_code: string;
  referred_by_customer_id: string | null;
  signup_source: string | null;
  signup_location_id: string | null;
  custom_fields: Record<string, string | number | boolean>;
  email_opt_in: boolean;
  sms_opt_in: boolean;
  whatsapp_opt_in: boolean;
  push_opt_in: boolean;
  first_seen_at: string;
  last_visit_at: string | null;
  total_visits: number;
  total_spend_minor: number;
  notes: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerConsent {
  id: number;
  org_id: string;
  customer_id: string;
  channel: ChannelType;
  granted: boolean;
  source: string | null;
  created_at: string;
}

export interface Tag {
  id: string;
  org_id: string;
  name: string;
  color: string | null;
}

export interface CustomerTag {
  customer_id: string;
  tag_id: string;
}

export interface Segment {
  id: string;
  org_id: string;
  name: string;
  kind: 'manual' | 'rules' | 'system';
  system_key: string | null;
  rules: Record<string, unknown>;
  member_count: number | null;
  refreshed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SegmentMember {
  segment_id: string;
  customer_id: string;
  added_at: string;
}

export interface Reward {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  kind: RewardKind;
  discount_percent: number | null;
  value_minor: number | null;
  currency: string | null;
  points_cost: number | null;
  valid_days: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Program {
  id: string;
  org_id: string;
  business_id: string;
  name: string;
  type: ProgramType;
  status: ProgramStatus;
  description: string | null;
  stamps_required: number | null;
  points_per_currency: number | null;
  cashback_percent: number | null;
  spend_threshold_minor: number | null;
  visits_threshold: number | null;
  fixed_discount_percent: number | null;
  points_expire_days: number | null;
  repeatable: boolean;
  max_rounds: number | null;
  min_seconds_between_earns: number;
  max_earns_per_day: number | null;
  allow_remote_stamp: boolean;
  require_amount: boolean;
  starts_at: string | null;
  ends_at: string | null;
  config: {
    reward_title?: string;
    reward_id?: string;
    pass_layout?: PassLayout;
    target_value?: number;
  };
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProgramTier {
  id: string;
  program_id: string;
  name: string;
  rank: number;
  threshold: number;
  threshold_unit: 'spend' | 'visits' | 'points';
  cashback_percent: number | null;
  discount_percent: number | null;
  benefits: {
    multiplier?: number;
    perk?: string;
  };
  color: string | null;
}

export interface ProgramMilestone {
  id: string;
  program_id: string;
  threshold: number;
  reward_id: string;
  label: string | null;
}

export interface DesignTemplate {
  id: string;
  code: string;
  name: string;
  industry_code: string | null;
  layout: PassLayout;
  config: {
    background: string;
    foreground: string;
    label: string;
    stamp_icon?: string;
    overlay?: string;
    headline?: string;
  };
  preview_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface CardDesign {
  id: string;
  org_id: string;
  program_id: string;
  name: string;
  template_id: string | null;
  layout: PassLayout;
  status: DesignStatus;
  current_version: number;
  background_color: string | null;
  foreground_color: string | null;
  label_color: string | null;
  stamp_icon_key: string | null;
  overlay_key: string | null;
  label_text: Record<string, Record<string, string>>;
  back_fields: { label: string; value: string }[];
  web_card_settings: Record<string, unknown>;
  layout_mode: DesignLayoutMode;
  layout_config: {
    show_tier_badge?: boolean;
    show_next_milestone?: boolean;
    auxiliary_fields?: string[];
  };
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CardDesignVersion {
  id: string;
  org_id: string;
  design_id: string;
  version: number;
  snapshot: {
    name: string;
    layout: PassLayout;
    background_color: string;
    foreground_color: string;
    label_color: string;
    stamp_icon_key: string;
    overlay_key: string;
    logo_text: string;
    header_label: string;
    footer_note: string;
    layout_mode: DesignLayoutMode;
    layout_config: CardDesign['layout_config'];
  };
  note: string | null;
  apply_to_existing: boolean;
  rollout_status: 'not_requested' | 'pending' | 'running' | 'done' | 'failed';
  published_by: string | null;
  published_at: string;
}

export interface Card {
  id: string;
  org_id: string;
  customer_id: string;
  program_id: string;
  design_id: string | null;
  member_code: string;
  status: CardStatus;
  balance_stamps: number;
  balance_points: number;
  balance_credit_minor: number;
  lifetime_stamps: number;
  lifetime_points: number;
  lifetime_spend_minor: number;
  rounds_completed: number;
  current_tier_id: string | null;
  enrolled_location_id: string | null;
  enrolled_via: string | null;
  issued_at: string;
  last_activity_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WalletPass {
  id: string;
  org_id: string;
  card_id: string;
  platform: WalletPlatform;
  serial_number: string;
  auth_token: string | null;
  pass_type_id: string | null;
  last_updated_tag: string | null;
  design_version: number | null;
  installed_at: string | null;
  removed_at: string | null;
  created_at: string;
}

export interface CouponTemplate {
  id: string;
  org_id: string;
  business_id: string | null;
  reward_id: string;
  name: string;
  audience: 'all' | 'new_customers' | 'segment';
  segment_id: string | null;
  valid_days: number | null;
  valid_from: string | null;
  valid_until: string | null;
  days_of_week: number[] | null;
  start_time: string | null;
  end_time: string | null;
  requires_purchase: boolean;
  single_use: boolean;
  max_issued: number | null;
  share_slug: string | null;
  terms: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MessageTemplate {
  id: string;
  org_id: string;
  name: string;
  channel: ChannelType;
  locale: string;
  subject: string | null;
  body: string;
  cta_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  org_id: string;
  business_id: string | null;
  name: string;
  kind: CampaignKind;
  trigger: CampaignTrigger | null;
  trigger_config: Record<string, unknown>;
  channel: ChannelType;
  fallback_channel: ChannelType | null;
  template_id: string | null;
  coupon_template_id: string | null;
  segment_id: string | null;
  program_id: string | null;
  status: CampaignStatus;
  scheduled_at: string | null;
  send_window: { from?: string; to?: string } | null;
  recurrence: string | null;
  cooldown_days: number | null;
  audience_estimate: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Coupon {
  id: string;
  org_id: string;
  template_id: string | null;
  reward_id: string;
  customer_id: string;
  card_id: string | null;
  campaign_id: string | null;
  code: string;
  status: CouponStatus;
  reason: CouponReason;
  issued_at: string;
  expires_at: string | null;
  redeemed_at: string | null;
  redeemed_location_id: string | null;
  redeemed_by_user_id: string | null;
  redeemed_scanner_id: string | null;
}

export interface Referral {
  id: string;
  org_id: string;
  program_id: string | null;
  referrer_customer_id: string;
  referred_customer_id: string;
  status: 'pending' | 'qualified' | 'rewarded' | 'rejected';
  qualified_at: string | null;
  referrer_coupon_id: string | null;
  referred_coupon_id: string | null;
  created_at: string;
}

export interface Visit {
  id: string;
  org_id: string;
  customer_id: string;
  location_id: string | null;
  scanner_id: string | null;
  staff_user_id: string | null;
  source: EntrySource;
  spend_minor: number | null;
  currency: string | null;
  pos_ref: string | null;
  occurred_at: string;
  metadata: Record<string, unknown>;
}

export interface LedgerEntry {
  id: number;
  org_id: string;
  card_id: string;
  program_id: string;
  visit_id: string | null;
  unit: LedgerUnit;
  entry_type: LedgerType;
  amount: number;
  balance_after: number;
  source: EntrySource;
  location_id: string | null;
  scanner_id: string | null;
  staff_user_id: string | null;
  reward_id: string | null;
  coupon_id: string | null;
  reverses_entry_id: number | null;
  reason: string | null;
  idempotency_key: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface MessageDelivery {
  id: number;
  org_id: string;
  campaign_id: string | null;
  customer_id: string;
  card_id: string | null;
  template_id: string | null;
  channel: ChannelType;
  status: DeliveryStatus;
  provider_message_id: string | null;
  error: string | null;
  cost_minor: number | null;
  queued_at: string;
  sent_at: string | null;
  delivered_at: string | null;
  opened_at: string | null;
  clicked_at: string | null;
}

export interface ConversationMessage {
  id: number;
  conversation_id: string;
  direction: 'in' | 'out';
  body: string | null;
  sent_by_user_id: string | null;
  created_at: string;
  read_at: string | null;
}

export interface Conversation {
  id: string;
  org_id: string;
  customer_id: string;
  channel: ChannelType;
  status: 'open' | 'snoozed' | 'closed';
  assigned_user_id: string | null;
  last_message_at: string | null;
  created_at: string;
}

export interface ReviewSetting {
  location_id: string;
  org_id: string;
  review_url: string | null;
  trigger_event: 'second_visit' | 'after_reward' | 'after_nth_visit' | 'after_stamp' | 'manual';
  trigger_n: number | null;
  only_if_happy: boolean;
  is_enabled: boolean;
}

export interface ReviewRequest {
  id: string;
  org_id: string;
  customer_id: string;
  location_id: string;
  shown_via: 'card' | 'kiosk' | 'message' | 'app';
  requested_at: string;
  clicked_at: string | null;
  internal_rating: number | null;
}

export interface Survey {
  id: string;
  org_id: string;
  name: string;
  anonymous: boolean;
  is_active: boolean;
  created_at: string;
}

export interface SurveyResponse {
  id: string;
  survey_id: string;
  org_id: string;
  customer_id: string | null;
  location_id: string | null;
  avg_rating: number | null;
  submitted_at: string;
}

export interface Service {
  id: string;
  org_id: string;
  business_id: string;
  name: string;
  duration_min: number;
  price_minor: number | null;
  currency: string | null;
  is_active: boolean;
}

export interface Resource {
  id: string;
  org_id: string;
  location_id: string;
  name: string;
  kind: 'staff' | 'table' | 'room' | 'chair';
  capacity: number;
  user_id: string | null;
  is_active: boolean;
}

export interface Booking {
  id: string;
  org_id: string;
  location_id: string;
  customer_id: string;
  service_id: string | null;
  resource_id: string | null;
  party_size: number;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  source: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  org_id: string;
  business_id: string | null;
  kind: ProductKind;
  name: string;
  description: string | null;
  price_minor: number;
  currency: string;
  credit_minor: number | null;
  uses_included: number | null;
  validity_days: number | null;
  renew_interval: BillingInterval | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  org_id: string;
  customer_id: string | null;
  buyer_email: string | null;
  status: OrderStatus;
  currency: string;
  subtotal_minor: number;
  platform_fee_minor: number;
  total_minor: number;
  stripe_payment_intent: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price_minor: number;
  recipient_name: string | null;
  recipient_email: string | null;
  gift_message: string | null;
}

export interface GiftCard {
  id: string;
  org_id: string;
  code: string;
  currency: string;
  initial_minor: number;
  balance_minor: number;
  status: 'active' | 'used' | 'expired' | 'void';
  purchaser_customer_id: string | null;
  recipient_customer_id: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface CustomerMembership {
  id: string;
  org_id: string;
  customer_id: string;
  product_id: string;
  status: 'active' | 'paused' | 'cancelled' | 'expired';
  uses_remaining: number | null;
  started_at: string;
  renews_at: string | null;
  ends_at: string | null;
  stripe_subscription_id: string | null;
}

export interface AppProfile {
  business_id: string;
  org_id: string;
  slug: string;
  custom_domain: string | null;
  title: string | null;
  tagline: string | null;
  theme: {
    opening_hours?: string;
    wifi_note?: string;
  };
  show_reviews: boolean;
  show_stats: boolean;
  is_published: boolean;
}

export interface AppLink {
  id: string;
  business_id: string;
  kind: 'link' | 'menu_pdf' | 'booking' | 'eshop' | 'news' | 'reviews' | 'social' | 'custom';
  title: string;
  url: string | null;
  position: number;
  is_visible: boolean;
}

export interface NewsPost {
  id: string;
  org_id: string;
  business_id: string;
  title: string;
  body: string | null;
  published_at: string | null;
  notify_customers: boolean;
  created_at: string;
}

export interface QrCodeRecord {
  id: string;
  org_id: string;
  business_id: string | null;
  location_id: string | null;
  purpose: QrPurpose;
  program_id: string | null;
  short_code: string;
  target_url: string;
  material: string | null;
  scan_count: number;
  created_at: string;
}

export interface IntegrationConnection {
  id: string;
  org_id: string;
  kind: IntegrationKind;
  status: 'connected' | 'error' | 'disconnected';
  external_account_id: string | null;
  settings: Record<string, unknown>;
  last_sync_at: string | null;
  created_at: string;
}

export interface WebhookEndpoint {
  id: string;
  org_id: string;
  url: string;
  secret_preview?: string;
  events: string[];
  is_active: boolean;
  created_at: string;
}

export interface WebhookDelivery {
  id: number;
  endpoint_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  response_code: number | null;
  attempt: number;
  delivered_at: string | null;
  created_at: string;
}

export interface DataJob {
  id: string;
  org_id: string;
  direction: 'import' | 'export';
  source: string | null;
  entity: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  rows_total: number | null;
  rows_ok: number | null;
  rows_failed: number | null;
  created_at: string;
  finished_at: string | null;
}

export interface DailyStat {
  id: number;
  org_id: string;
  stat_date: string;
  location_id: string | null;
  program_id: string | null;
  new_customers: number;
  new_cards: number;
  active_cards: number;
  visits: number;
  returning_visits: number;
  stamps_issued: number;
  points_issued: number;
  rewards_redeemed: number;
  coupons_issued: number;
  coupons_redeemed: number;
  spend_minor: number;
  messages_sent: number;
  reviews_requested: number;
  wallet_installs: number;
}

export interface AuditLog {
  id: number;
  org_id: string;
  actor_user_id: string | null;
  actor_api_key_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  changes: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface DataRequest {
  id: string;
  org_id: string;
  customer_id: string | null;
  kind: 'export' | 'erase';
  status: 'pending' | 'processing' | 'done' | 'rejected';
  requested_at: string;
  completed_at: string | null;
}

export function customerDisplayName(c?: Partial<Customer> | null): string {
  if (!c) return 'Guest';
  const full = [c.first_name, c.last_name].filter(Boolean).join(' ').trim();
  return full || c.nickname || c.email || 'Member';
}
