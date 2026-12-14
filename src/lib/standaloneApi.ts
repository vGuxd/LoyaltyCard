import QRCode from 'qrcode';
import type {
  AuditLog,
  Card,
  CardDesign,
  Conversation,
  ConversationMessage,
  Coupon,
  Customer,
  DailyStat,
  DesignTemplate,
  Industry,
  LedgerEntry,
  Location,
  Organization,
  OrgMemberRecord,
  PassLayout,
  Plan,
  PlanCode,
  PlanEntitlement,
  Product,
  Program,
  ProgramTier,
  ReviewSetting,
} from '../shared/types.ts';

const STORAGE_KEY = 'pm_standalone_db_v1';
const DEMO_ORG_ID = '11111111-1111-4111-8111-111111111111';
const DEMO_BUSINESS_ID = '11111111-1111-4111-8111-111111111199';

interface StandaloneDb {
  industries: Industry[];
  plans: Plan[];
  plan_entitlements: PlanEntitlement[];
  templates: DesignTemplate[];
  orgs: Organization[];
  businesses: Array<{
    id: string;
    org_id: string;
    name: string;
    industry_code: string | null;
    description: string | null;
    brand_colors: { primary?: string; text?: string; label?: string };
    website_url: string | null;
    social_links: Record<string, string>;
    default_locale: string;
    created_at: string;
    updated_at: string;
  }>;
  subscriptions: Array<{
    id: string;
    org_id: string;
    plan_id: string;
    status: string;
    interval: 'month' | 'year';
    trial_ends_at: string | null;
    current_period_start: string | null;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
    created_at: string;
    updated_at: string;
  }>;
  addons: Array<{ id: string; subscription_id: string; addon_code: string; quantity: number; unit_price_minor: number }>;
  locations: Location[];
  staff: OrgMemberRecord[];
  programs: Program[];
  tiers: ProgramTier[];
  card_designs: CardDesign[];
  customers: Customer[];
  cards: Card[];
  ledger_entries: LedgerEntry[];
  coupons: Coupon[];
  products: Product[];
  daily_stats: DailyStat[];
  review_settings: ReviewSetting[];
  conversations: Conversation[];
  conversation_messages: ConversationMessage[];
  audit_log: AuditLog[];
}

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86400_000).toISOString();
}

function createInitialStandaloneDb(): StandaloneDb {
  const now = new Date().toISOString();
  const planFreeId = '00000000-0000-4000-8000-000000000001';
  const planStarterId = '00000000-0000-4000-8000-000000000002';
  const planGrowthId = '00000000-0000-4000-8000-000000000003';
  const planScaleId = '00000000-0000-4000-8000-000000000004';

  const industries: Industry[] = [
    { code: 'cafe', name: 'Cafés and coffee shops' },
    { code: 'restaurant', name: 'Restaurants' },
    { code: 'bar', name: 'Bars and pubs' },
    { code: 'bakery', name: 'Bakeries' },
    { code: 'hair_salon', name: 'Hair salons' },
    { code: 'barbershop', name: 'Barbershops' },
    { code: 'spa', name: 'Spas and wellness' },
    { code: 'gym', name: 'Gyms and fitness' },
    { code: 'yoga', name: 'Yoga and Pilates' },
    { code: 'retail', name: 'Retail shops' },
  ];

  const plans: Plan[] = [
    { id: planFreeId, code: 'free', name: 'Free', currency: 'USD', price_month_minor: 0, price_year_minor: 0, trial_days: 0, is_public: true, sort_order: 0, created_at: now },
    { id: planStarterId, code: 'starter', name: 'Starter', currency: 'USD', price_month_minor: 3300, price_year_minor: 33000, trial_days: 14, is_public: true, sort_order: 1, created_at: now },
    { id: planGrowthId, code: 'growth', name: 'Growth', currency: 'USD', price_month_minor: 7400, price_year_minor: 74000, trial_days: 14, is_public: true, sort_order: 2, created_at: now },
    { id: planScaleId, code: 'scale', name: 'Scale', currency: 'USD', price_month_minor: 9500, price_year_minor: 95000, trial_days: 14, is_public: true, sort_order: 3, created_at: now },
  ];

  const plan_entitlements: PlanEntitlement[] = [
    { plan_id: planFreeId, key: 'max_locations', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'max_card_designs', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'max_scanners', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'max_staff_users', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'wallet_passes', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'campaigns', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'coupons', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'api_access', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'custom_layout', bool_value: false, int_value: null },

    { plan_id: planStarterId, key: 'max_locations', bool_value: null, int_value: 1 },
    { plan_id: planStarterId, key: 'max_card_designs', bool_value: null, int_value: 1 },
    { plan_id: planStarterId, key: 'max_scanners', bool_value: null, int_value: 3 },
    { plan_id: planStarterId, key: 'max_staff_users', bool_value: null, int_value: 3 },
    { plan_id: planStarterId, key: 'wallet_passes', bool_value: true, int_value: null },
    { plan_id: planStarterId, key: 'campaigns', bool_value: false, int_value: null },
    { plan_id: planStarterId, key: 'coupons', bool_value: true, int_value: null },
    { plan_id: planStarterId, key: 'api_access', bool_value: false, int_value: null },
    { plan_id: planStarterId, key: 'custom_layout', bool_value: false, int_value: null },

    { plan_id: planGrowthId, key: 'max_locations', bool_value: null, int_value: 3 },
    { plan_id: planGrowthId, key: 'max_card_designs', bool_value: null, int_value: 3 },
    { plan_id: planGrowthId, key: 'max_scanners', bool_value: null, int_value: 10 },
    { plan_id: planGrowthId, key: 'max_staff_users', bool_value: null, int_value: 10 },
    { plan_id: planGrowthId, key: 'wallet_passes', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'campaigns', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'coupons', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'api_access', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'custom_layout', bool_value: false, int_value: null },

    { plan_id: planScaleId, key: 'max_locations', bool_value: null, int_value: 10 },
    { plan_id: planScaleId, key: 'max_card_designs', bool_value: null, int_value: 10 },
    { plan_id: planScaleId, key: 'max_scanners', bool_value: null, int_value: 30 },
    { plan_id: planScaleId, key: 'max_staff_users', bool_value: null, int_value: 50 },
    { plan_id: planScaleId, key: 'wallet_passes', bool_value: true, int_value: null },
    { plan_id: planScaleId, key: 'campaigns', bool_value: true, int_value: null },
    { plan_id: planScaleId, key: 'coupons', bool_value: true, int_value: null },
    { plan_id: planScaleId, key: 'api_access', bool_value: true, int_value: null },
    { plan_id: planScaleId, key: 'custom_layout', bool_value: true, int_value: null },
  ];

  const templates: DesignTemplate[] = [
    {
      id: 'tpl-cafe_classic',
      code: 'cafe_classic',
      name: 'Coffee classic',
      industry_code: 'cafe',
      layout: 'stamp',
      config: { background: '#102836', foreground: '#F7F4EC', label: '#EDD9B5', stamp_icon: 'coffee', overlay: 'polka-dots', headline: '8th Pour On The House' },
      preview_url: null,
      is_active: true,
      sort_order: 1,
      created_at: now,
    },
    {
      id: 'tpl-salon_glam',
      code: 'salon_glam',
      name: 'Salon glam',
      industry_code: 'hair_salon',
      layout: 'stamp',
      config: { background: '#132F3F', foreground: '#F7F4EC', label: '#EDD9B5', stamp_icon: 'scissors', overlay: 'glamorous', headline: 'Every 6th Blowout 50% Off' },
      preview_url: null,
      is_active: true,
      sort_order: 2,
      created_at: now,
    },
    {
      id: 'tpl-gym_points',
      code: 'gym_points',
      name: 'Gym points',
      industry_code: 'gym',
      layout: 'points',
      config: { background: '#081822', foreground: '#F7F4EC', label: '#EDD9B5', overlay: 'plus', headline: '10 Points Per $1 · Guest Passes' },
      preview_url: null,
      is_active: true,
      sort_order: 4,
      created_at: now,
    },
    {
      id: 'tpl-spa_tier',
      code: 'spa_tier',
      name: 'Spa tiers',
      industry_code: 'spa',
      layout: 'tier',
      config: { background: '#102836', foreground: '#F7F4EC', label: '#EDD9B5', overlay: 'endless-clouds', headline: 'Bronze · Reserve · Gold' },
      preview_url: null,
      is_active: true,
      sort_order: 5,
      created_at: now,
    },
  ];

  const loc1Id = '22222222-2222-4222-8222-222222222201';
  const progStampId = '33333333-3333-4333-8333-333333333301';
  const progPointsId = '33333333-3333-4333-8333-333333333302';
  const progTierId = '33333333-3333-4333-8333-333333333303';
  const progPrepaidId = '33333333-3333-4333-8333-333333333304';
  const progMultiId = '33333333-3333-4333-8333-333333333305';

  return {
    industries,
    plans,
    plan_entitlements,
    templates,
    orgs: [
      {
        id: DEMO_ORG_ID,
        name: 'Roast & Crumb',
        slug: 'roast-crumb',
        country_code: 'US',
        default_currency: 'USD',
        timezone: 'America/New_York',
        default_locale: 'en',
        vat_number: null,
        status: 'active',
        parent_org_id: null,
        created_at: isoDaysAgo(45),
        updated_at: isoDaysAgo(1),
      },
    ],
    businesses: [
      {
        id: DEMO_BUSINESS_ID,
        org_id: DEMO_ORG_ID,
        name: 'Roast & Crumb',
        industry_code: 'cafe',
        description: 'Specialty espresso bar & sourdough bakehouse.',
        brand_colors: { primary: '#102836', text: '#F7F4EC', label: '#EDD9B5' },
        website_url: 'https://roastandcrumb.example',
        social_links: {},
        default_locale: 'en',
        created_at: isoDaysAgo(45),
        updated_at: isoDaysAgo(1),
      },
    ],
    subscriptions: [
      {
        id: 'sub-demo-1',
        org_id: DEMO_ORG_ID,
        plan_id: planGrowthId,
        status: 'active',
        interval: 'month',
        trial_ends_at: null,
        current_period_start: isoDaysAgo(10),
        current_period_end: new Date(Date.now() + 20 * 86400_000).toISOString(),
        cancel_at_period_end: false,
        stripe_customer_id: 'cus_demo_roast',
        stripe_subscription_id: 'sub_demo_roast',
        created_at: isoDaysAgo(45),
        updated_at: isoDaysAgo(1),
      },
    ],
    addons: [],
    locations: [
      {
        id: loc1Id,
        org_id: DEMO_ORG_ID,
        business_id: DEMO_BUSINESS_ID,
        name: 'West Village Counter',
        address_line: '148 Crosby St',
        city: 'New York',
        region: 'NY',
        postal_code: '10012',
        country_code: 'US',
        latitude: 40.724,
        longitude: -73.997,
        geofence_radius_m: 150,
        timezone: 'America/New_York',
        opening_hours: { mon_fri: '07:00-18:00' },
        phone: '+1 212 555 0148',
        google_place_id: 'ChIJR0astDemoPlaceId',
        is_active: true,
        created_at: isoDaysAgo(45),
        updated_at: isoDaysAgo(1),
      },
    ],
    staff: [
      { org_id: DEMO_ORG_ID, user_id: 'usr-owner', role: 'owner', pin_hash: '1234', invited_at: isoDaysAgo(45), accepted_at: isoDaysAgo(45), user_email: 'elena@roastcrumb.demo', user_full_name: 'Elena Vance (Owner)' },
      { org_id: DEMO_ORG_ID, user_id: 'usr-mgr', role: 'manager', pin_hash: '2345', invited_at: isoDaysAgo(30), accepted_at: isoDaysAgo(30), user_email: 'devon@roastcrumb.demo', user_full_name: 'Devon Reid (Manager)' },
      { org_id: DEMO_ORG_ID, user_id: 'usr-barista', role: 'staff', pin_hash: '4567', invited_at: isoDaysAgo(15), accepted_at: isoDaysAgo(15), user_email: 'maya@roastcrumb.demo', user_full_name: 'Maya Chen (Barista)' },
    ],
    programs: [
      {
        id: progStampId,
        org_id: DEMO_ORG_ID,
        business_id: DEMO_BUSINESS_ID,
        name: 'Espresso Stamp Card',
        description: 'Collect 8 stamps for any espresso or matcha drink on the house.',
        type: 'stamp',
        status: 'active',
        stamps_required: 8,
        points_per_currency: null,
        cashback_percent: null,
        spend_threshold_minor: null,
        visits_threshold: null,
        fixed_discount_percent: null,
        points_expire_days: null,
        repeatable: true,
        max_rounds: null,
        min_seconds_between_earns: 0,
        max_earns_per_day: 6,
        allow_remote_stamp: false,
        require_amount: false,
        starts_at: null,
        ends_at: null,
        config: { pass_layout: 'stamp', reward_title: 'Free Espresso or Matcha', target_value: 8 },
        created_by: 'usr-owner',
        created_at: isoDaysAgo(45),
        updated_at: isoDaysAgo(1),
      },
      {
        id: progPointsId,
        org_id: DEMO_ORG_ID,
        business_id: DEMO_BUSINESS_ID,
        name: 'Roastery Bean Points',
        description: 'Earn 10 points per $1 spent.',
        type: 'points',
        status: 'active',
        stamps_required: null,
        points_per_currency: 10,
        cashback_percent: null,
        spend_threshold_minor: null,
        visits_threshold: null,
        fixed_discount_percent: null,
        points_expire_days: 365,
        repeatable: true,
        max_rounds: null,
        min_seconds_between_earns: 0,
        max_earns_per_day: 10,
        allow_remote_stamp: false,
        require_amount: true,
        starts_at: null,
        ends_at: null,
        config: { pass_layout: 'points', reward_title: '$5 Retail Bag Credit', target_value: 500 },
        created_by: 'usr-owner',
        created_at: isoDaysAgo(40),
        updated_at: isoDaysAgo(1),
      },
      {
        id: progTierId,
        org_id: DEMO_ORG_ID,
        business_id: DEMO_BUSINESS_ID,
        name: 'Chair Club Tiers',
        description: 'Spend-based tiers with escalating multipliers.',
        type: 'tiered_cashback',
        status: 'active',
        stamps_required: null,
        points_per_currency: 10,
        cashback_percent: 5,
        spend_threshold_minor: null,
        visits_threshold: null,
        fixed_discount_percent: null,
        points_expire_days: null,
        repeatable: true,
        max_rounds: null,
        min_seconds_between_earns: 0,
        max_earns_per_day: 10,
        allow_remote_stamp: false,
        require_amount: true,
        starts_at: null,
        ends_at: null,
        config: { pass_layout: 'tier', reward_title: 'Priority Reserve Perk', target_value: 1500 },
        created_by: 'usr-owner',
        created_at: isoDaysAgo(35),
        updated_at: isoDaysAgo(1),
      },
      {
        id: progPrepaidId,
        org_id: DEMO_ORG_ID,
        business_id: DEMO_BUSINESS_ID,
        name: 'House Tab Prepaid',
        description: 'Load $50 and get $55 in drink credit.',
        type: 'cashback',
        status: 'active',
        stamps_required: null,
        points_per_currency: null,
        cashback_percent: 10,
        spend_threshold_minor: null,
        visits_threshold: null,
        fixed_discount_percent: null,
        points_expire_days: null,
        repeatable: true,
        max_rounds: null,
        min_seconds_between_earns: 0,
        max_earns_per_day: 10,
        allow_remote_stamp: false,
        require_amount: false,
        starts_at: null,
        ends_at: null,
        config: { pass_layout: 'prepaid', reward_title: '10% Bonus Top-Up', target_value: 5500 },
        created_by: 'usr-owner',
        created_at: isoDaysAgo(30),
        updated_at: isoDaysAgo(1),
      },
      {
        id: progMultiId,
        org_id: DEMO_ORG_ID,
        business_id: DEMO_BUSINESS_ID,
        name: '10-Pour Coffee Multipass',
        description: 'Prepaid 10-drink bundle pass.',
        type: 'membership',
        status: 'active',
        stamps_required: 10,
        points_per_currency: null,
        cashback_percent: null,
        spend_threshold_minor: null,
        visits_threshold: null,
        fixed_discount_percent: null,
        points_expire_days: null,
        repeatable: true,
        max_rounds: null,
        min_seconds_between_earns: 0,
        max_earns_per_day: 10,
        allow_remote_stamp: false,
        require_amount: false,
        starts_at: null,
        ends_at: null,
        config: { pass_layout: 'multipass', reward_title: 'Remaining Visits', target_value: 10 },
        created_by: 'usr-owner',
        created_at: isoDaysAgo(25),
        updated_at: isoDaysAgo(1),
      },
    ],
    tiers: [
      { id: 'tier-1', program_id: progTierId, name: 'Navy', rank: 1, threshold: 0, threshold_unit: 'points', cashback_percent: 3, discount_percent: null, benefits: { multiplier: 1 }, color: '#081822' },
      { id: 'tier-2', program_id: progTierId, name: 'Reserve', rank: 2, threshold: 500, threshold_unit: 'points', cashback_percent: 5, discount_percent: null, benefits: { multiplier: 1.5 }, color: '#102836' },
      { id: 'tier-3', program_id: progTierId, name: 'Champagne', rank: 3, threshold: 1500, threshold_unit: 'points', cashback_percent: 8, discount_percent: null, benefits: { multiplier: 2 }, color: '#132F3F' },
    ],
    card_designs: [
      {
        id: 'dsn-stamp',
        org_id: DEMO_ORG_ID,
        program_id: progStampId,
        template_id: 'tpl-cafe_classic',
        name: 'Midnight Espresso Pass',
        layout: 'stamp',
        layout_mode: 'template',
        status: 'published',
        current_version: 2,
        background_color: '#102836',
        foreground_color: '#F7F4EC',
        label_color: '#9DB3BF',
        overlay_key: 'dots',
        stamp_icon_key: 'cup',
        label_text: { en: { logo: 'ROAST & CRUMB', header: '8TH POUR FREE', footer: 'Scan at any counter.' } },
        back_fields: [{ label: 'Counter Hours', value: 'Daily 07:00 – 18:00' }],
        web_card_settings: {},
        layout_config: { show_tier_badge: true, show_next_milestone: true },
        is_default: true,
        created_at: isoDaysAgo(45),
        updated_at: isoDaysAgo(2),
      },
    ],
    customers: [
      {
        id: 'cust-clara',
        org_id: DEMO_ORG_ID,
        first_name: 'Clara',
        last_name: 'Moreau',
        nickname: null,
        email: 'clara@example.com',
        phone_e164: '+12125550101',
        birthday: '1994-05-12',
        locale: 'en',
        referral_code: 'CLARA-RC',
        referred_by_customer_id: null,
        signup_source: 'qr_poster',
        signup_location_id: loc1Id,
        custom_fields: {},
        email_opt_in: true,
        sms_opt_in: false,
        whatsapp_opt_in: false,
        push_opt_in: true,
        first_seen_at: isoDaysAgo(40),
        total_visits: 14,
        total_spend_minor: 11200,
        last_visit_at: isoDaysAgo(1),
        notes: null,
        deleted_at: null,
        created_at: isoDaysAgo(40),
        updated_at: isoDaysAgo(1),
      },
      {
        id: 'cust-marcus',
        org_id: DEMO_ORG_ID,
        first_name: 'Marcus',
        last_name: 'Vale',
        nickname: null,
        email: 'marcus@example.com',
        phone_e164: '+12125550102',
        birthday: null,
        locale: 'en',
        referral_code: 'MARCUS-RC',
        referred_by_customer_id: 'cust-clara',
        signup_source: 'referral',
        signup_location_id: loc1Id,
        custom_fields: {},
        email_opt_in: true,
        sms_opt_in: false,
        whatsapp_opt_in: false,
        push_opt_in: true,
        first_seen_at: isoDaysAgo(30),
        total_visits: 9,
        total_spend_minor: 8400,
        last_visit_at: isoDaysAgo(2),
        notes: null,
        deleted_at: null,
        created_at: isoDaysAgo(30),
        updated_at: isoDaysAgo(2),
      },
      {
        id: 'cust-nadia',
        org_id: DEMO_ORG_ID,
        first_name: 'Nadia',
        last_name: 'Koury',
        nickname: null,
        email: 'nadia@example.com',
        phone_e164: '+12125550103',
        birthday: null,
        locale: 'en',
        referral_code: 'NADIA-RC',
        referred_by_customer_id: null,
        signup_source: 'kiosk',
        signup_location_id: loc1Id,
        custom_fields: {},
        email_opt_in: true,
        sms_opt_in: true,
        whatsapp_opt_in: false,
        push_opt_in: true,
        first_seen_at: isoDaysAgo(44),
        total_visits: 22,
        total_spend_minor: 19800,
        last_visit_at: isoDaysAgo(0),
        notes: null,
        deleted_at: null,
        created_at: isoDaysAgo(44),
        updated_at: isoDaysAgo(0),
      },
      {
        id: 'cust-theo',
        org_id: DEMO_ORG_ID,
        first_name: 'Theo',
        last_name: 'Lindqvist',
        nickname: null,
        email: 'theo@example.com',
        phone_e164: '+12125550104',
        birthday: null,
        locale: 'en',
        referral_code: 'THEO-RC',
        referred_by_customer_id: null,
        signup_source: 'web',
        signup_location_id: loc1Id,
        custom_fields: {},
        email_opt_in: true,
        sms_opt_in: false,
        whatsapp_opt_in: false,
        push_opt_in: true,
        first_seen_at: isoDaysAgo(20),
        total_visits: 7,
        total_spend_minor: 5500,
        last_visit_at: isoDaysAgo(3),
        notes: null,
        deleted_at: null,
        created_at: isoDaysAgo(20),
        updated_at: isoDaysAgo(3),
      },
      {
        id: 'cust-sora',
        org_id: DEMO_ORG_ID,
        first_name: 'Sora',
        last_name: 'Takahashi',
        nickname: null,
        email: 'sora@example.com',
        phone_e164: '+12125550105',
        birthday: null,
        locale: 'en',
        referral_code: 'SORA-RC',
        referred_by_customer_id: null,
        signup_source: 'qr_poster',
        signup_location_id: loc1Id,
        custom_fields: {},
        email_opt_in: true,
        sms_opt_in: false,
        whatsapp_opt_in: false,
        push_opt_in: true,
        first_seen_at: isoDaysAgo(14),
        total_visits: 4,
        total_spend_minor: 4500,
        last_visit_at: isoDaysAgo(4),
        notes: null,
        deleted_at: null,
        created_at: isoDaysAgo(14),
        updated_at: isoDaysAgo(4),
      },
    ],
    cards: [
      { id: 'card-clara', org_id: DEMO_ORG_ID, customer_id: 'cust-clara', program_id: progStampId, design_id: 'dsn-stamp', member_code: 'PM-RC-1042', status: 'active', balance_stamps: 6, balance_points: 0, balance_credit_minor: 0, lifetime_stamps: 14, lifetime_points: 0, lifetime_spend_minor: 11200, rounds_completed: 1, current_tier_id: null, enrolled_location_id: loc1Id, enrolled_via: 'qr_poster', issued_at: isoDaysAgo(40), last_activity_at: isoDaysAgo(1), expires_at: null, created_at: isoDaysAgo(40), updated_at: isoDaysAgo(1) },
      { id: 'card-marcus', org_id: DEMO_ORG_ID, customer_id: 'cust-marcus', program_id: progPointsId, design_id: 'dsn-stamp', member_code: 'PM-RC-1088', status: 'active', balance_stamps: 0, balance_points: 340, balance_credit_minor: 0, lifetime_stamps: 0, lifetime_points: 840, lifetime_spend_minor: 8400, rounds_completed: 0, current_tier_id: null, enrolled_location_id: loc1Id, enrolled_via: 'referral', issued_at: isoDaysAgo(30), last_activity_at: isoDaysAgo(2), expires_at: null, created_at: isoDaysAgo(30), updated_at: isoDaysAgo(2) },
      { id: 'card-nadia', org_id: DEMO_ORG_ID, customer_id: 'cust-nadia', program_id: progTierId, design_id: 'dsn-stamp', member_code: 'PM-RC-1104', status: 'active', balance_stamps: 0, balance_points: 1180, balance_credit_minor: 0, lifetime_stamps: 0, lifetime_points: 1980, lifetime_spend_minor: 19800, rounds_completed: 0, current_tier_id: 'tier-2', enrolled_location_id: loc1Id, enrolled_via: 'kiosk', issued_at: isoDaysAgo(44), last_activity_at: isoDaysAgo(0), expires_at: null, created_at: isoDaysAgo(44), updated_at: isoDaysAgo(0) },
      { id: 'card-theo', org_id: DEMO_ORG_ID, customer_id: 'cust-theo', program_id: progPrepaidId, design_id: 'dsn-stamp', member_code: 'PM-RC-1139', status: 'active', balance_stamps: 0, balance_points: 0, balance_credit_minor: 3850, lifetime_stamps: 0, lifetime_points: 0, lifetime_spend_minor: 5500, rounds_completed: 0, current_tier_id: null, enrolled_location_id: loc1Id, enrolled_via: 'web', issued_at: isoDaysAgo(20), last_activity_at: isoDaysAgo(3), expires_at: null, created_at: isoDaysAgo(20), updated_at: isoDaysAgo(3) },
      { id: 'card-sora', org_id: DEMO_ORG_ID, customer_id: 'cust-sora', program_id: progMultiId, design_id: 'dsn-stamp', member_code: 'PM-RC-1172', status: 'active', balance_stamps: 7, balance_points: 0, balance_credit_minor: 0, lifetime_stamps: 10, lifetime_points: 0, lifetime_spend_minor: 4500, rounds_completed: 0, current_tier_id: null, enrolled_location_id: loc1Id, enrolled_via: 'qr_poster', issued_at: isoDaysAgo(14), last_activity_at: isoDaysAgo(4), expires_at: null, created_at: isoDaysAgo(14), updated_at: isoDaysAgo(4) },
    ],
    ledger_entries: [
      { id: 101, org_id: DEMO_ORG_ID, card_id: 'card-clara', program_id: progStampId, visit_id: null, unit: 'stamp', entry_type: 'earn', amount: 1, balance_after: 6, source: 'scanner_app', location_id: loc1Id, scanner_id: null, staff_user_id: 'usr-barista', reward_id: null, coupon_id: null, idempotency_key: 'seed-101', reverses_entry_id: null, reason: 'Morning Cortado (+1 stamp)', metadata: {}, created_at: isoDaysAgo(1) },
    ],
    coupons: [
      { id: 'cpn-1', org_id: DEMO_ORG_ID, template_id: null, reward_id: 'rew-1', customer_id: 'cust-clara', card_id: 'card-clara', campaign_id: null, code: 'CRIMSON25', status: 'issued', reason: 'campaign', issued_at: isoDaysAgo(3), expires_at: new Date(Date.now() + 14 * 86400_000).toISOString(), redeemed_at: null, redeemed_location_id: null, redeemed_by_user_id: null, redeemed_scanner_id: null },
    ],
    products: [
      { id: 'prod-1', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, kind: 'prepaid_bundle', name: '10-Pour Espresso Multipass', description: 'Prepaid 10 coffees valid at any counter.', price_minor: 4200, currency: 'USD', credit_minor: null, uses_included: 10, validity_days: 180, renew_interval: null, is_active: true, created_at: isoDaysAgo(20), updated_at: isoDaysAgo(1) },
      { id: 'prod-2', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, kind: 'gift_card', name: '$25 Roast & Crumb Gift Pass', description: 'Instant Apple & Google Wallet gift card.', price_minor: 2500, currency: 'USD', credit_minor: 2500, uses_included: null, validity_days: 365, renew_interval: null, is_active: true, created_at: isoDaysAgo(20), updated_at: isoDaysAgo(1) },
    ],
    daily_stats: [6, 5, 4, 3, 2, 1, 0].map((d, idx) => ({
      id: idx + 1,
      org_id: DEMO_ORG_ID,
      location_id: loc1Id,
      program_id: progStampId,
      stat_date: new Date(Date.now() - d * 86400_000).toISOString().slice(0, 10),
      visits: 38 + idx * 7,
      returning_visits: 29 + idx * 5,
      new_customers: 4 + (idx % 3),
      new_cards: 4 + (idx % 3),
      active_cards: 140 + idx * 4,
      stamps_issued: 35 + idx * 6,
      points_issued: 420 + idx * 55,
      rewards_redeemed: 5 + (idx % 4),
      coupons_issued: 3 + (idx % 2),
      coupons_redeemed: 2 + (idx % 2),
      spend_minor: (38 + idx * 7) * 650,
      messages_sent: 12,
      reviews_requested: 4,
      wallet_installs: 3 + (idx % 3),
    })),
    review_settings: [
      { location_id: loc1Id, org_id: DEMO_ORG_ID, review_url: 'https://g.page/r/roast-crumb-demo/review', trigger_event: 'after_stamp', trigger_n: 2, only_if_happy: true, is_enabled: true },
    ],
    conversations: [
      { id: 'conv-1', org_id: DEMO_ORG_ID, customer_id: 'cust-clara', channel: 'wallet_push', status: 'open', assigned_user_id: null, last_message_at: isoDaysAgo(1), created_at: isoDaysAgo(1) },
    ],
    conversation_messages: [
      { id: 1, conversation_id: 'conv-1', direction: 'in', body: 'Do my 6 stamps work at the weekend pop-up bar too?', sent_by_user_id: null, created_at: isoDaysAgo(1), read_at: null },
    ],
    audit_log: [
      { id: 1, org_id: DEMO_ORG_ID, actor_user_id: 'usr-owner', actor_api_key_id: null, action: 'program.published', entity_type: 'programs', entity_id: progStampId, changes: { source: 'demo' }, ip_address: null, created_at: isoDaysAgo(2) },
    ],
  };
}

function loadDb(): StandaloneDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as StandaloneDb;
  } catch {
    // ignore storage errors
  }
  const initial = createInitialStandaloneDb();
  saveDb(initial);
  return initial;
}

function saveDb(db: StandaloneDb): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function makeQrDataUrl(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      width: 240,
      margin: 1,
      color: { dark: '#081822', light: '#F7F4EC' },
    });
  } catch {
    return '';
  }
}

function buildSnapshot(db: StandaloneDb, orgId: string) {
  const org = db.orgs.find((o) => o.id === orgId) || db.orgs[0];
  const business = db.businesses.find((b) => b.org_id === org.id) || db.businesses[0];
  const subscription = db.subscriptions.find((s) => s.org_id === org.id) || db.subscriptions[0];
  const plan = db.plans.find((p) => p.id === subscription.plan_id) || db.plans[2];
  const entitlements = db.plan_entitlements.filter((e) => e.plan_id === plan.id);
  const programs = db.programs.filter((p) => p.org_id === org.id);
  const card_designs = db.card_designs.filter((d) => d.org_id === org.id);
  const locations = db.locations.filter((l) => l.org_id === org.id);
  const customers = db.customers.filter((c) => c.org_id === org.id);
  const cards = db.cards.filter((c) => c.org_id === org.id);
  const staff = db.staff.filter((s) => s.org_id === org.id);
  const products = db.products.filter((p) => p.org_id === org.id);
  const daily_stats = db.daily_stats.filter((s) => s.org_id === org.id);

  return {
    org,
    business,
    subscription,
    plan,
    entitlements,
    addons: db.addons,
    plans: db.plans,
    all_entitlements: db.plan_entitlements,
    locations,
    scanners: [
      { id: 'scn-1', org_id: org.id, location_id: locations[0]?.id || null, name: 'Front Espresso Counter iPad', kind: 'app', hardware_uid: 'IPAD-01', is_active: true, last_seen_at: new Date().toISOString(), created_at: org.created_at },
    ],
    staff,
    programs,
    tiers: db.tiers,
    milestones: [],
    card_designs,
    design_versions: card_designs.map((d) => ({
      id: `ver-${d.id}-2`,
      org_id: org.id,
      design_id: d.id,
      version: d.current_version || 1,
      snapshot: {
        name: d.name,
        layout: d.layout,
        background_color: d.background_color || '#102836',
        foreground_color: d.foreground_color || '#F7F4EC',
        label_color: d.label_color || '#9DB3BF',
        stamp_icon_key: d.stamp_icon_key || 'cup',
        overlay_key: d.overlay_key || 'dots',
        logo_text: d.label_text?.en?.logo || org.name.toUpperCase(),
        header_label: d.label_text?.en?.header || 'MEMBER PASS',
        footer_note: d.label_text?.en?.footer || '',
        layout_mode: d.layout_mode,
        layout_config: d.layout_config,
      },
      note: 'Initial published version',
      apply_to_existing: false,
      rollout_status: 'done',
      published_by: 'usr-owner',
      published_at: d.updated_at,
    })),
    design_templates: db.templates,
    customers,
    cards,
    tags: [{ id: 'tag-vip', org_id: org.id, name: 'Morning Regular', color: '#132F3F' }],
    customer_tags: customers[0] ? [{ customer_id: customers[0].id, tag_id: 'tag-vip' }] : [],
    consents: [],
    segments: [{ id: 'seg-1', org_id: org.id, name: 'All Active Regulars', kind: 'system', system_key: 'all', rules: {}, member_count: customers.length, refreshed_at: org.updated_at, created_at: org.created_at, updated_at: org.updated_at }],
    coupons: db.coupons,
    campaigns: [
      { id: 'cmp-1', org_id: org.id, business_id: business.id, name: '14-Day Win-Back Reminder', kind: 'automation', trigger: 'win_back', trigger_config: {}, channel: 'wallet_push', fallback_channel: null, template_id: null, coupon_template_id: null, segment_id: 'seg-1', program_id: programs[0]?.id || null, status: 'running', scheduled_at: null, send_window: { from: '09:00', to: '19:00' }, recurrence: null, cooldown_days: 7, audience_estimate: customers.length, created_by: 'usr-owner', created_at: org.created_at, updated_at: org.updated_at },
    ],
    conversations: db.conversations,
    conversation_messages: db.conversation_messages,
    review_settings: db.review_settings[0],
    review_requests: [],
    surveys: [],
    survey_responses: [],
    services: [{ id: 'srv-1', org_id: org.id, business_id: business.id, name: 'Cupping & Tasting Session', duration_min: 30, price_minor: 2000, currency: 'USD', is_active: true }],
    bookings: [],
    products,
    orders: [],
    gift_cards: [],
    app_profile: {
      business_id: business.id,
      org_id: org.id,
      slug: org.slug,
      custom_domain: null,
      title: org.name,
      tagline: 'Apple Wallet & Google Wallet loyalty in one tap',
      theme: { opening_hours: 'Daily 07:00-18:00' },
      show_reviews: true,
      show_stats: true,
      is_published: true,
    },
    app_links: [],
    news_posts: [{ id: 'news-1', org_id: org.id, business_id: business.id, title: 'Autumn Single-Origin Drop', body: 'Earn double stamps on espresso pours before 10am.', published_at: org.updated_at, notify_customers: false, created_at: org.updated_at }],
    qr_codes: [{ id: 'qr-1', org_id: org.id, business_id: business.id, location_id: locations[0]?.id || null, purpose: 'join', program_id: programs[0]?.id || null, short_code: 'roast-join', target_url: 'https://passmark.app/?view=join', material: 'counter_acrylic', scan_count: 148, created_at: org.created_at }],
    integrations: [{ id: 'int-1', org_id: org.id, kind: 'stripe', status: 'connected', external_account_id: 'acct_demo', settings: {}, last_sync_at: org.updated_at, created_at: org.created_at }],
    webhooks: [],
    webhook_deliveries: [],
    daily_stats,
    audit_log: db.audit_log,
    data_requests: [],
    data_jobs: [],
  };
}

async function handleStandaloneApi(urlStr: string, init?: RequestInit): Promise<Response> {
  const parsedUrl = new URL(urlStr, 'https://passmark.app');
  const pathname = parsedUrl.pathname;
  const method = (init?.method || 'GET').toUpperCase();
  const body: Record<string, unknown> =
    typeof init?.body === 'string' && init.body.trim().startsWith('{')
      ? (JSON.parse(init.body) as Record<string, unknown>)
      : {};
  const db = loadDb();

  if (pathname === '/api/public/pricing' && method === 'GET') {
    return jsonResponse({
      plans: db.plans,
      entitlements: db.plan_entitlements,
      industries: db.industries,
      templates: db.templates,
    });
  }

  if (pathname === '/api/orgs' && method === 'GET') {
    return jsonResponse({ organizations: db.orgs });
  }

  if (pathname.startsWith('/api/public/org/') && method === 'GET') {
    const reqOrgId = decodeURIComponent(pathname.replace('/api/public/org/', ''));
    const org = db.orgs.find((o) => o.id === reqOrgId) || db.orgs[0];
    return jsonResponse({
      org,
      business: db.businesses.find((b) => b.org_id === org.id) || db.businesses[0],
      locations: db.locations.filter((l) => l.org_id === org.id),
      programs: db.programs.filter((p) => p.org_id === org.id),
      card_designs: db.card_designs.filter((d) => d.org_id === org.id),
      products: db.products.filter((p) => p.org_id === org.id),
    });
  }

  if (pathname === '/api/dashboard/snapshot' && method === 'GET') {
    const orgId = parsedUrl.searchParams.get('orgId') || db.orgs[0].id;
    return jsonResponse(buildSnapshot(db, orgId));
  }

  if (pathname === '/api/auth/merchant' && method === 'POST') {
    const orgId = (body.orgId as string) || db.orgs[0].id;
    return jsonResponse({ token: `standalone-merchant-${orgId}`, role: 'owner' });
  }

  if (pathname === '/api/onboarding' && method === 'POST') {
    const id = `org-${Date.now()}`;
    const progId = `prog-${Date.now()}`;
    const name = String(body.businessName || 'New Loyalty Club');
    const org: Organization = {
      id,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      country_code: 'US',
      default_currency: String(body.currency || 'USD'),
      timezone: 'America/New_York',
      default_locale: 'en',
      vat_number: null,
      status: 'active',
      parent_org_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const layout = (body.passLayout as PassLayout) || 'stamp';
    const prog: Program = {
      id: progId,
      org_id: id,
      business_id: `biz-${id}`,
      name: String(body.programName || 'VIP Loyalty Card'),
      description: String(body.rewardTitle || 'Earn rewards on every visit'),
      type: layout === 'points' ? 'points' : 'stamp',
      status: 'active',
      stamps_required: layout === 'stamp' ? Number(body.targetValue || 8) : null,
      points_per_currency: layout === 'points' ? 10 : null,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: 0,
      max_earns_per_day: 6,
      allow_remote_stamp: false,
      require_amount: false,
      starts_at: null,
      ends_at: null,
      config: { pass_layout: layout, reward_title: String(body.rewardTitle || 'Free Treat'), target_value: Number(body.targetValue || 8) },
      created_by: 'usr-owner',
      created_at: org.created_at,
      updated_at: org.updated_at,
    };
    const design: CardDesign = {
      id: `dsn-${id}`,
      org_id: id,
      program_id: progId,
      template_id: null,
      name: `${name} Card`,
      layout,
      layout_mode: 'template',
      status: 'published',
      current_version: 1,
      background_color: String(body.bgColor || '#102836'),
      foreground_color: String(body.fgColor || '#F7F4EC'),
      label_color: '#9DB3BF',
      overlay_key: 'dots',
      stamp_icon_key: 'cup',
      label_text: { en: { logo: name.toUpperCase(), header: String(body.locationName || 'MAIN COUNTER').toUpperCase(), footer: String(body.rewardTitle || '') } },
      back_fields: [],
      web_card_settings: {},
      layout_config: { show_tier_badge: true, show_next_milestone: true },
      is_default: true,
      created_at: org.created_at,
      updated_at: org.updated_at,
    };
    db.orgs.push(org);
    db.programs.push(prog);
    db.card_designs.push(design);
    db.locations.push({
      id: `loc-${id}`,
      org_id: id,
      business_id: `biz-${id}`,
      name: String(body.locationName || 'Main Counter'),
      address_line: String(body.locationAddress || ''),
      city: String(body.locationCity || ''),
      region: null,
      postal_code: null,
      country_code: 'US',
      latitude: null,
      longitude: null,
      geofence_radius_m: 150,
      timezone: 'America/New_York',
      opening_hours: {},
      phone: null,
      google_place_id: null,
      is_active: true,
      created_at: org.created_at,
      updated_at: org.updated_at,
    });
    saveDb(db);
    return jsonResponse({ org, program: prog, token: `standalone-merchant-${id}` });
  }

  if (pathname === '/api/scanner/pin-login' && method === 'POST') {
    const pin = String(body.pin || '');
    const orgId = String(body.orgId || DEMO_ORG_ID);
    const hit = db.staff.find((s) => s.pin_hash === pin);
    if (!hit) return jsonResponse({ error: 'Invalid staff PIN (try 1234, 2345, or 4567).' }, 401);
    return jsonResponse({
      token: `standalone-staff-${hit.user_id}`,
      role: hit.role,
      label: hit.user_full_name || 'Counter Staff',
      locations: db.locations.filter((l) => l.org_id === orgId),
    });
  }

  if (pathname.startsWith('/api/scanner/lookup/') && method === 'GET') {
    const memberCode = decodeURIComponent(pathname.replace('/api/scanner/lookup/', '')).toUpperCase();
    const card = db.cards.find((c) => c.member_code.toUpperCase() === memberCode) || db.cards[0];
    if (!card) return jsonResponse({ error: 'Member pass not found' }, 404);
    const customer = db.customers.find((c) => c.id === card.customer_id) || db.customers[0];
    const program = db.programs.find((p) => p.id === card.program_id) || db.programs[0];
    const org = db.orgs.find((o) => o.id === card.org_id) || db.orgs[0];
    const design = db.card_designs.find((d) => d.id === card.design_id) || db.card_designs[0];
    const history = db.ledger_entries.filter((e) => e.card_id === card.id).slice().reverse();
    return jsonResponse({ card, customer, program, org, design, tiers: db.tiers, history });
  }

  if (pathname === '/api/scanner/scan' && method === 'POST') {
    const cardId = String(body.cardId || '');
    const action = String(body.action || 'earn');
    const card = db.cards.find((c) => c.id === cardId) || db.cards[0];
    const program = db.programs.find((p) => p.id === card.program_id) || db.programs[0];
    const layout = program.config.pass_layout || 'stamp';
    const spendMinor = Number(body.spendMinor || 0);
    const target = program.stamps_required || program.config.target_value || 8;
    const triggeredMessages: string[] = [];

    let amount = 1;
    let unit: 'stamp' | 'point' | 'credit' = 'stamp';
    let entryType: LedgerEntry['entry_type'] = 'earn';
    let balanceAfter = card.balance_stamps;

    if (action === 'topup') {
      unit = 'credit';
      amount = spendMinor || 1000;
      card.balance_credit_minor += amount;
      balanceAfter = card.balance_credit_minor;
      triggeredMessages.push('Prepaid wallet topped up.');
    } else if (action === 'spend') {
      unit = 'credit';
      entryType = 'redeem';
      amount = -(spendMinor || 500);
      card.balance_credit_minor = Math.max(0, card.balance_credit_minor + amount);
      balanceAfter = card.balance_credit_minor;
      triggeredMessages.push('Prepaid order deducted.');
    } else if (action === 'multipass_use') {
      entryType = 'redeem';
      amount = -1;
      card.balance_stamps = Math.max(0, card.balance_stamps - 1);
      balanceAfter = card.balance_stamps;
      triggeredMessages.push('1 visit checked off from multipass.');
    } else if (action === 'redeem_reward') {
      entryType = 'redeem';
      if (layout === 'points' || layout === 'tier') {
        unit = 'point';
        amount = -100;
        card.balance_points = Math.max(0, card.balance_points - 100);
        balanceAfter = card.balance_points;
      } else {
        amount = -card.balance_stamps;
        card.balance_stamps = 0;
        balanceAfter = 0;
      }
      triggeredMessages.push('Reward redeemed and card reset.');
    } else if (layout === 'points' || layout === 'tier') {
      unit = 'point';
      amount = Math.max(10, Math.round((spendMinor || 500) / 10));
      card.balance_points += amount;
      card.lifetime_points += amount;
      balanceAfter = card.balance_points;
      triggeredMessages.push(`+${amount} points credited.`);
    } else {
      card.balance_stamps = Math.min(target, card.balance_stamps + 1);
      card.lifetime_stamps += 1;
      balanceAfter = card.balance_stamps;
      triggeredMessages.push(card.balance_stamps >= target ? 'Card complete — reward ready!' : '+1 stamp issued.');
    }

    const customer = db.customers.find((c) => c.id === card.customer_id);
    if (customer) {
      customer.total_visits += 1;
      customer.last_visit_at = new Date().toISOString();
    }

    db.ledger_entries.push({
      id: Math.floor(Date.now() % 1_000_000),
      org_id: card.org_id,
      card_id: card.id,
      program_id: program.id,
      visit_id: null,
      unit,
      entry_type: entryType,
      amount,
      balance_after: balanceAfter,
      source: 'scanner_app',
      location_id: (body.locationId as string) || null,
      scanner_id: null,
      staff_user_id: 'usr-barista',
      reward_id: null,
      coupon_id: null,
      idempotency_key: (body.idempotencyKey as string) || null,
      reverses_entry_id: null,
      reason: `${action} processed in standalone preview`,
      metadata: {},
      created_at: new Date().toISOString(),
    });
    saveDb(db);
    return jsonResponse({ ok: true, card, triggeredMessages });
  }

  if (pathname === '/api/scanner/reverse' && method === 'POST') {
    const entryId = Number(body.entryId);
    const orig = db.ledger_entries.find((e) => e.id === entryId);
    if (!orig) return jsonResponse({ error: 'Ledger entry not found' }, 404);
    const card = db.cards.find((c) => c.id === orig.card_id);
    if (card) {
      if (orig.unit === 'point') card.balance_points = Math.max(0, card.balance_points - orig.amount);
      else if (orig.unit === 'credit') card.balance_credit_minor = Math.max(0, card.balance_credit_minor - orig.amount);
      else card.balance_stamps = Math.max(0, card.balance_stamps - orig.amount);
    }
    db.ledger_entries.push({
      ...orig,
      id: Math.floor(Date.now() % 1_000_000),
      entry_type: 'reversal',
      amount: -orig.amount,
      reverses_entry_id: orig.id,
      reason: `Reversal of entry #${orig.id}`,
      created_at: new Date().toISOString(),
    });
    saveDb(db);
    return jsonResponse({ ok: true });
  }

  if (pathname === '/api/public/join' && method === 'POST') {
    const orgId = String(body.orgId || DEMO_ORG_ID);
    const programId = String(body.programId || db.programs[0].id);
    const customerId = `cust-${Date.now()}`;
    const memberCode = `PM-WEB-${Math.floor(1000 + Math.random() * 8999)}`;
    const now = new Date().toISOString();
    const customer: Customer = {
      id: customerId,
      org_id: orgId,
      first_name: String(body.firstName || 'Guest'),
      last_name: String(body.lastName || ''),
      nickname: null,
      email: String(body.email || ''),
      phone_e164: body.phoneE164 ? String(body.phoneE164) : null,
      birthday: null,
      locale: 'en',
      referral_code: `${String(body.firstName || 'VIP').toUpperCase().slice(0, 6)}-${Math.floor(10 + Math.random() * 89)}`,
      referred_by_customer_id: null,
      signup_source: 'web',
      signup_location_id: null,
      custom_fields: {},
      email_opt_in: true,
      sms_opt_in: false,
      whatsapp_opt_in: false,
      push_opt_in: true,
      first_seen_at: now,
      total_visits: 1,
      total_spend_minor: 0,
      last_visit_at: now,
      notes: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    const program = db.programs.find((p) => p.id === programId) || db.programs[0];
    const design = db.card_designs.find((d) => d.program_id === program.id) || db.card_designs[0];
    const card: Card = {
      id: `card-${Date.now()}`,
      org_id: orgId,
      customer_id: customerId,
      program_id: program.id,
      design_id: design?.id || null,
      member_code: memberCode,
      status: 'active',
      current_tier_id: null,
      balance_stamps: 1,
      balance_points: 0,
      balance_credit_minor: 0,
      lifetime_stamps: 1,
      lifetime_points: 0,
      lifetime_spend_minor: 0,
      rounds_completed: 0,
      enrolled_location_id: null,
      enrolled_via: 'web',
      issued_at: now,
      last_activity_at: now,
      expires_at: null,
      created_at: now,
      updated_at: now,
    };
    db.customers.push(customer);
    db.cards.push(card);
    saveDb(db);
    const qrDataUrl = await makeQrDataUrl(memberCode);
    return jsonResponse({ card, customer, program, design, qrDataUrl });
  }

  if (pathname.startsWith('/api/public/card/') && method === 'GET') {
    const memberCode = decodeURIComponent(pathname.replace('/api/public/card/', '')).toUpperCase();
    const card = db.cards.find((c) => c.member_code.toUpperCase() === memberCode) || db.cards[0];
    const customer = db.customers.find((c) => c.id === card.customer_id) || db.customers[0];
    const program = db.programs.find((p) => p.id === card.program_id) || db.programs[0];
    const org = db.orgs.find((o) => o.id === card.org_id) || db.orgs[0];
    const design = db.card_designs.find((d) => d.id === card.design_id) || db.card_designs[0];
    const qrDataUrl = await makeQrDataUrl(card.member_code);
    return jsonResponse({
      card,
      customer,
      program,
      org,
      design,
      locations: db.locations.filter((l) => l.org_id === org.id),
      tiers: db.tiers,
      coupons: db.coupons.filter((c) => c.customer_id === customer.id),
      history: db.ledger_entries.filter((e) => e.card_id === card.id).slice().reverse(),
      products: db.products.filter((p) => p.org_id === org.id),
      app_profile: {
        business_id: DEMO_BUSINESS_ID,
        org_id: org.id,
        slug: org.slug,
        custom_domain: null,
        title: org.name,
        tagline: 'Collect stamps, get rewards!',
        theme: { opening_hours: 'Daily 07:00-18:00' },
        show_reviews: true,
        show_stats: true,
        is_published: true,
      },
      app_links: [],
      news_posts: [{ id: 'news-1', org_id: org.id, business_id: DEMO_BUSINESS_ID, title: 'Autumn Single-Origin Drop', body: 'Earn double stamps before 10am.', published_at: org.updated_at, notify_customers: false, created_at: org.updated_at }],
      googlePass: { saveUrl: `https://pay.google.com/gp/v/save/${card.member_code}` },
      qrDataUrl,
    });
  }

  if (pathname === '/api/public/reviews' && method === 'POST') {
    const rating = Number(body.rating || 5);
    return jsonResponse({
      ok: true,
      googleReviewUrl: rating >= 4 ? 'https://g.page/r/roast-crumb-demo/review' : null,
    });
  }

  if (pathname === '/api/public/shop/checkout' && method === 'POST') {
    const prod = db.products.find((p) => p.id === body.productId) || db.products[0];
    return jsonResponse({
      order: {
        id: `ord-${Date.now()}`,
        total_minor: prod?.price_minor || 2500,
        currency: prod?.currency || 'USD',
      },
    });
  }

  if (pathname === '/api/billing/upgrade' && method === 'POST') {
    const planCode = (body.planCode as PlanCode) || 'growth';
    const interval = (body.interval as 'month' | 'year') || 'month';
    const nextPlan = db.plans.find((p) => p.code === planCode);
    if (nextPlan && db.subscriptions[0]) {
      db.subscriptions[0].plan_id = nextPlan.id;
      db.subscriptions[0].interval = interval;
      saveDb(db);
    }
    return jsonResponse({ ok: true });
  }

  if (method === 'POST' || method === 'PATCH') {
    saveDb(db);
    return jsonResponse({ ok: true, id: `demo-${Date.now()}` });
  }

  return jsonResponse({ error: 'Not found in standalone preview' }, 404);
}

let installed = false;

export function installStandaloneApiFallback(): void {
  if (installed || typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  installed = true;

  const nativeFetch = window.fetch.bind(window);
  const isFileProtocol = window.location.protocol === 'file:';

  const wrappedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    let isApiCall = rawUrl.startsWith('/api/');
    if (!isApiCall && rawUrl.includes('://')) {
      try {
        isApiCall = new URL(rawUrl).pathname.startsWith('/api/');
      } catch {
        isApiCall = false;
      }
    }

    if (!isApiCall) {
      return nativeFetch(input, init);
    }

    if (isFileProtocol) {
      return handleStandaloneApi(rawUrl, init);
    }

    try {
      const resp = await nativeFetch(input, init);
      const contentType = resp.headers.get('content-type') || '';
      if (resp.status === 404 || (!contentType.includes('application/json') && resp.ok)) {
        return handleStandaloneApi(rawUrl, init);
      }
      return resp;
    } catch {
      return handleStandaloneApi(rawUrl, init);
    }
  };

  try {
    Object.defineProperty(window, 'fetch', {
      value: wrappedFetch,
      configurable: true,
      writable: true,
    });
  } catch {
    // Ignore if environment freezes Window.fetch as non-configurable
  }
}
