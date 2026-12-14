import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  customerDisplayName,
  type AppLink,
  type AppProfile,
  type AuditLog,
  type BillingInterval,
  type Booking,
  type Business,
  type Campaign,
  type Card,
  type CardDesign,
  type CardDesignVersion,
  type ChannelType,
  type Conversation,
  type ConversationMessage,
  type Coupon,
  type CouponTemplate,
  type Customer,
  type CustomerConsent,
  type CustomerMembership,
  type CustomerTag,
  type DailyStat,
  type DataJob,
  type DataRequest,
  type DesignLayoutMode,
  type DesignTemplate,
  type EntrySource,
  type GiftCard,
  type Industry,
  type IntegrationConnection,
  type LedgerEntry,
  type LedgerType,
  type LedgerUnit,
  type Location,
  type MemberRole,
  type MessageDelivery,
  type MessageTemplate,
  type NewsPost,
  type Order,
  type OrderItem,
  type Organization,
  type OrgMemberRecord,
  type PassLayout,
  type Plan,
  type PlanCode,
  type PlanEntitlement,
  type Product,
  type Program,
  type ProgramMilestone,
  type ProgramTier,
  type ProgramType,
  type QrCodeRecord,
  type Referral,
  type ReviewRequest,
  type ReviewSetting,
  type Reward,
  type Scanner,
  type Segment,
  type SegmentMember,
  type Service,
  type Subscription,
  type SubscriptionAddon,
  type Survey,
  type SurveyResponse,
  type Tag,
  type User,
  type Visit,
  type WalletPass,
  type WebhookDelivery,
  type WebhookEndpoint,
} from '../src/shared/types.ts';

export interface PassmarkDatabase {
  industries: Industry[];
  plans: Plan[];
  plan_entitlements: PlanEntitlement[];
  design_templates: DesignTemplate[];
  organizations: Organization[];
  businesses: Business[];
  subscriptions: Subscription[];
  subscription_addons: SubscriptionAddon[];
  users: User[];
  org_members: OrgMemberRecord[];
  locations: Location[];
  scanners: Scanner[];
  customers: Customer[];
  customer_consents: CustomerConsent[];
  tags: Tag[];
  customer_tags: CustomerTag[];
  segments: Segment[];
  segment_members: SegmentMember[];
  rewards: Reward[];
  programs: Program[];
  program_tiers: ProgramTier[];
  program_milestones: ProgramMilestone[];
  card_designs: CardDesign[];
  card_design_versions: CardDesignVersion[];
  cards: Card[];
  wallet_passes: WalletPass[];
  coupon_templates: CouponTemplate[];
  message_templates: MessageTemplate[];
  campaigns: Campaign[];
  coupons: Coupon[];
  referrals: Referral[];
  visits: Visit[];
  ledger_entries: LedgerEntry[];
  message_deliveries: MessageDelivery[];
  conversations: Conversation[];
  conversation_messages: ConversationMessage[];
  review_settings: ReviewSetting[];
  review_requests: ReviewRequest[];
  surveys: Survey[];
  survey_responses: SurveyResponse[];
  services: Service[];
  bookings: Booking[];
  products: Product[];
  orders: Order[];
  order_items: OrderItem[];
  gift_cards: GiftCard[];
  customer_memberships: CustomerMembership[];
  app_profiles: AppProfile[];
  app_links: AppLink[];
  news_posts: NewsPost[];
  qr_codes: QrCodeRecord[];
  integration_connections: IntegrationConnection[];
  webhook_endpoints: WebhookEndpoint[];
  webhook_deliveries: WebhookDelivery[];
  data_jobs: DataJob[];
  daily_stats: DailyStat[];
  audit_log: AuditLog[];
  data_requests: DataRequest[];
  _seq: {
    ledger_id: number;
    consent_id: number;
    delivery_id: number;
    conv_msg_id: number;
    webhook_delivery_id: number;
    daily_stat_id: number;
    audit_id: number;
  };
}

export class EntitlementError extends Error {
  code: 'ENTITLEMENT_REQUIRED' | 'PLAN_LIMIT_REACHED';
  entitlement: string;
  requiredPlan: PlanCode;
  constructor(
    code: 'ENTITLEMENT_REQUIRED' | 'PLAN_LIMIT_REACHED',
    entitlement: string,
    requiredPlan: PlanCode,
    message: string,
  ) {
    super(message);
    this.code = code;
    this.entitlement = entitlement;
    this.requiredPlan = requiredPlan;
  }
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash?: string): boolean {
  if (!storedHash) return false;
  const [salt, hashHex] = storedHash.split(':');
  if (!salt || !hashHex) return false;
  const candidate = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(hashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'passmark-v2-store.json');

export const DEMO_ORG_ID = '11111111-1111-4111-8111-111111111111';
export const DEMO_BUSINESS_ID = '11111111-1111-4111-8111-111111111199';

function isoDaysAgo(days: number, hour = 10): string {
  const d = new Date(Date.now() - days * 86400_000);
  d.setUTCHours(hour, 15, 0, 0);
  return d.toISOString();
}

function dateKeyDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86400_000);
  return d.toISOString().slice(0, 10);
}

function createInitialSeed(): PassmarkDatabase {
  const now = new Date().toISOString();

  // Exact industries seed from db/schema.sql
  const industries: Industry[] = [
    { code: 'cafe', name: 'Cafés and coffee shops' },
    { code: 'restaurant', name: 'Restaurants' },
    { code: 'bar', name: 'Bars and pubs' },
    { code: 'bakery', name: 'Bakeries' },
    { code: 'food_truck', name: 'Food trucks' },
    { code: 'hair_salon', name: 'Hair salons' },
    { code: 'nail_salon', name: 'Nail salons' },
    { code: 'beauty_salon', name: 'Beauty salons' },
    { code: 'barbershop', name: 'Barbershops' },
    { code: 'spa', name: 'Spas and wellness' },
    { code: 'gym', name: 'Gyms and fitness' },
    { code: 'yoga', name: 'Yoga and Pilates' },
    { code: 'retail', name: 'Retail shops' },
    { code: 'grocery', name: 'Grocery stores' },
    { code: 'car_wash', name: 'Car washes' },
    { code: 'pet', name: 'Pet care and grooming' },
    { code: 'hotel', name: 'Hotels' },
    { code: 'gas_station', name: 'Gas stations' },
    { code: 'services', name: 'Other services' },
    { code: 'other', name: 'Other' },
  ];

  // Exact plans seed from db/schema.sql
  const planFreeId = '00000000-0000-4000-8000-000000000001';
  const planStarterId = '00000000-0000-4000-8000-000000000002';
  const planGrowthId = '00000000-0000-4000-8000-000000000003';
  const planScaleId = '00000000-0000-4000-8000-000000000004';

  const plans: Plan[] = [
    { id: planFreeId, code: 'free', name: 'Free', currency: 'USD', price_month_minor: 0, price_year_minor: 0, trial_days: 0, is_public: true, sort_order: 0, created_at: now },
    { id: planStarterId, code: 'starter', name: 'Starter', currency: 'USD', price_month_minor: 3300, price_year_minor: 33000, trial_days: 14, is_public: true, sort_order: 1, created_at: now },
    { id: planGrowthId, code: 'growth', name: 'Growth', currency: 'USD', price_month_minor: 7400, price_year_minor: 74000, trial_days: 14, is_public: true, sort_order: 2, created_at: now },
    { id: planScaleId, code: 'scale', name: 'Scale', currency: 'USD', price_month_minor: 9500, price_year_minor: 95000, trial_days: 14, is_public: true, sort_order: 3, created_at: now },
  ];

  // Exact plan_entitlements seed from db/schema.sql
  const plan_entitlements: PlanEntitlement[] = [
    // free
    { plan_id: planFreeId, key: 'max_locations', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'max_card_designs', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'max_scanners', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'max_staff_users', bool_value: null, int_value: 1 },
    { plan_id: planFreeId, key: 'wallet_passes', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'campaigns', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'coupons', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'api_access', bool_value: false, int_value: null },
    { plan_id: planFreeId, key: 'custom_layout', bool_value: false, int_value: null },
    // starter
    { plan_id: planStarterId, key: 'max_locations', bool_value: null, int_value: 1 },
    { plan_id: planStarterId, key: 'max_card_designs', bool_value: null, int_value: 1 },
    { plan_id: planStarterId, key: 'max_scanners', bool_value: null, int_value: 3 },
    { plan_id: planStarterId, key: 'max_staff_users', bool_value: null, int_value: 3 },
    { plan_id: planStarterId, key: 'wallet_passes', bool_value: true, int_value: null },
    { plan_id: planStarterId, key: 'campaigns', bool_value: false, int_value: null },
    { plan_id: planStarterId, key: 'coupons', bool_value: true, int_value: null },
    { plan_id: planStarterId, key: 'api_access', bool_value: false, int_value: null },
    { plan_id: planStarterId, key: 'custom_layout', bool_value: false, int_value: null },
    // growth
    { plan_id: planGrowthId, key: 'max_locations', bool_value: null, int_value: 3 },
    { plan_id: planGrowthId, key: 'max_card_designs', bool_value: null, int_value: 3 },
    { plan_id: planGrowthId, key: 'max_scanners', bool_value: null, int_value: 10 },
    { plan_id: planGrowthId, key: 'max_staff_users', bool_value: null, int_value: 10 },
    { plan_id: planGrowthId, key: 'wallet_passes', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'campaigns', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'coupons', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'api_access', bool_value: true, int_value: null },
    { plan_id: planGrowthId, key: 'custom_layout', bool_value: false, int_value: null },
    // scale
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

  // Exact design_templates codes from db/schema.sql (re-styled with cohesive crimson & obsidian tones + original SQL options)
  const design_templates: DesignTemplate[] = [
    {
      id: 'tpl-cafe_classic',
      code: 'cafe_classic',
      name: 'Coffee classic',
      industry_code: 'cafe',
      layout: 'stamp',
      config: { background: '#0B0B0B', foreground: '#FAF4F2', label: '#C9A9AC', stamp_icon: 'coffee', overlay: 'polka-dots', headline: '8th Pour On The House' },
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
      config: { background: '#8E1B24', foreground: '#FAF4F2', label: '#FAF4F2', stamp_icon: 'scissors', overlay: 'glamorous', headline: 'Every 6th Blowout 50% Off' },
      preview_url: null,
      is_active: true,
      sort_order: 2,
      created_at: now,
    },
    {
      id: 'tpl-restaurant_warm',
      code: 'restaurant_warm',
      name: 'Restaurant warm',
      industry_code: 'restaurant',
      layout: 'stamp',
      config: { background: '#6B1118', foreground: '#FAF4F2', label: '#C9A9AC', stamp_icon: 'happy-face', overlay: 'stripes', headline: 'Lunch Club · 8th Dish Free' },
      preview_url: null,
      is_active: true,
      sort_order: 3,
      created_at: now,
    },
    {
      id: 'tpl-gym_points',
      code: 'gym_points',
      name: 'Gym points',
      industry_code: 'gym',
      layout: 'points',
      config: { background: '#0B0B0B', foreground: '#FAF4F2', label: '#B8232E', overlay: 'plus', headline: '10 Points Per $1 · Guest Passes' },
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
      config: { background: '#8E1B24', foreground: '#FAF4F2', label: '#FAF4F2', overlay: 'endless-clouds', headline: 'Bronze · Reserve · Crimson' },
      preview_url: null,
      is_active: true,
      sort_order: 5,
      created_at: now,
    },
  ];

  const org: Organization = {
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
  };

  const business: Business = {
    id: DEMO_BUSINESS_ID,
    org_id: DEMO_ORG_ID,
    name: 'Roast & Crumb Roastery',
    industry_code: 'cafe',
    description: 'Single-origin espresso bar and sourdough counter.',
    brand_colors: { primary: '#8E1B24', text: '#FAF4F2', label: '#C9A9AC' },
    website_url: 'https://roastandcrumb.example',
    social_links: { instagram: '@roastandcrumb' },
    default_locale: 'en',
    created_at: isoDaysAgo(45),
    updated_at: isoDaysAgo(1),
  };

  const subId = '11111111-1111-4111-8111-222222222222';
  const subscriptions: Subscription[] = [
    {
      id: subId,
      org_id: DEMO_ORG_ID,
      plan_id: planGrowthId,
      status: 'active',
      interval: 'month',
      trial_ends_at: null,
      current_period_start: isoDaysAgo(15),
      current_period_end: isoDaysAgo(-15),
      cancel_at_period_end: false,
      stripe_customer_id: 'cus_roast_crumb_demo',
      stripe_subscription_id: 'sub_growth_demo',
      created_at: isoDaysAgo(45),
      updated_at: isoDaysAgo(15),
    },
  ];

  const loc1Id = '22222222-2222-4222-8222-222222222201';
  const loc2Id = '22222222-2222-4222-8222-222222222202';

  const locations: Location[] = [
    {
      id: loc1Id,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'Crosby Flagship',
      address_line: '148 Crosby Street',
      city: 'New York',
      region: 'NY',
      postal_code: '10012',
      country_code: 'US',
      latitude: 40.7243,
      longitude: -73.9974,
      geofence_radius_m: 150,
      timezone: 'America/New_York',
      opening_hours: { mon_fri: '07:00-18:00', sat_sun: '08:00-17:00' },
      phone: '+1 212 555 0142',
      google_place_id: 'ChIJ_demo_crosby',
      is_active: true,
      created_at: isoDaysAgo(45),
      updated_at: isoDaysAgo(2),
    },
    {
      id: loc2Id,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'West Village Bar',
      address_line: '82 Bleecker Street',
      city: 'New York',
      region: 'NY',
      postal_code: '10012',
      country_code: 'US',
      latitude: 40.7279,
      longitude: -74.0005,
      geofence_radius_m: 150,
      timezone: 'America/New_York',
      opening_hours: { daily: '07:30-17:30' },
      phone: '+1 212 555 0188',
      google_place_id: 'ChIJ_demo_bleecker',
      is_active: true,
      created_at: isoDaysAgo(28),
      updated_at: isoDaysAgo(2),
    },
  ];

  const scanners: Scanner[] = [
    {
      id: 'scn-1',
      org_id: DEMO_ORG_ID,
      location_id: loc1Id,
      name: 'Crosby Till iPad',
      kind: 'app',
      hardware_uid: null,
      is_active: true,
      last_seen_at: isoDaysAgo(0, 9),
      created_at: isoDaysAgo(45),
    },
    {
      id: 'scn-2',
      org_id: DEMO_ORG_ID,
      location_id: loc2Id,
      name: 'Bleecker NFC Pod',
      kind: 'nfc_pod',
      hardware_uid: 'NFC-9041-BV',
      is_active: true,
      last_seen_at: isoDaysAgo(0, 8),
      created_at: isoDaysAgo(28),
    },
  ];

  const userOwnerId = '33333333-3333-4333-8333-333333333301';
  const userMgrId = '33333333-3333-4333-8333-333333333302';
  const userStaffId = '33333333-3333-4333-8333-333333333303';

  const users: User[] = [
    { id: userOwnerId, email: 'amine@roastandcrumb.example', full_name: 'Amine Mahlous', locale: 'en', last_login_at: isoDaysAgo(0, 8), disabled_at: null, created_at: isoDaysAgo(45), updated_at: isoDaysAgo(0, 8) },
    { id: userMgrId, email: 'elena@roastandcrumb.example', full_name: 'Elena Vance', locale: 'en', last_login_at: isoDaysAgo(1, 9), disabled_at: null, created_at: isoDaysAgo(40), updated_at: isoDaysAgo(1, 9) },
    { id: userStaffId, email: 'tariq@roastandcrumb.example', full_name: 'Tariq Sato', locale: 'en', last_login_at: isoDaysAgo(0, 7), disabled_at: null, created_at: isoDaysAgo(25), updated_at: isoDaysAgo(0, 7) },
  ];

  const org_members: OrgMemberRecord[] = [
    { org_id: DEMO_ORG_ID, user_id: userOwnerId, role: 'owner', pin_hash: hashPin('1234'), invited_at: isoDaysAgo(45), accepted_at: isoDaysAgo(45), user_email: users[0].email, user_full_name: users[0].full_name, location_ids: [] },
    { org_id: DEMO_ORG_ID, user_id: userMgrId, role: 'manager', pin_hash: hashPin('2345'), invited_at: isoDaysAgo(40), accepted_at: isoDaysAgo(40), user_email: users[1].email, user_full_name: users[1].full_name, location_ids: [loc1Id] },
    { org_id: DEMO_ORG_ID, user_id: userStaffId, role: 'staff', pin_hash: hashPin('4567'), invited_at: isoDaysAgo(25), accepted_at: isoDaysAgo(25), user_email: users[2].email, user_full_name: users[2].full_name, location_ids: [loc2Id] },
  ];

  const rwdEspressoId = 'rwd-1';
  const rwdOatMilkId = 'rwd-2';
  const rwdBeansId = 'rwd-3';
  const rwdPastryId = 'rwd-4';
  const rwdKnotId = 'rwd-5';

  const rewards: Reward[] = [
    { id: rwdEspressoId, org_id: DEMO_ORG_ID, name: 'Free Signature Espresso or Matcha', description: 'Any barista pour on the house.', kind: 'free_item', discount_percent: null, value_minor: 550, currency: 'USD', points_cost: null, valid_days: 30, is_active: true, created_at: isoDaysAgo(44), updated_at: isoDaysAgo(44) },
    { id: rwdOatMilkId, org_id: DEMO_ORG_ID, name: 'Complimentary Oat Milk Upgrade', description: 'Mid-round milestone perk at 4 stamps.', kind: 'free_item', discount_percent: null, value_minor: 100, currency: 'USD', points_cost: null, valid_days: 14, is_active: true, created_at: isoDaysAgo(44), updated_at: isoDaysAgo(44) },
    { id: rwdBeansId, org_id: DEMO_ORG_ID, name: '$5 Off Single-Origin Beans', description: 'Redeemable for retail bags.', kind: 'discount_amount', discount_percent: null, value_minor: 500, currency: 'USD', points_cost: 500, valid_days: 60, is_active: true, created_at: isoDaysAgo(38), updated_at: isoDaysAgo(38) },
    { id: rwdPastryId, org_id: DEMO_ORG_ID, name: 'Gold Tier Free Pastry Fridays', description: 'Weekly Gold member reward.', kind: 'free_item', discount_percent: null, value_minor: 600, currency: 'USD', points_cost: null, valid_days: 7, is_active: true, created_at: isoDaysAgo(30), updated_at: isoDaysAgo(30) },
    { id: rwdKnotId, org_id: DEMO_ORG_ID, name: 'Free Cardamom Knot With Coffee', description: 'Welcome offer for new members.', kind: 'free_item', discount_percent: null, value_minor: 475, currency: 'USD', points_cost: null, valid_days: 30, is_active: true, created_at: isoDaysAgo(14), updated_at: isoDaysAgo(14) },
  ];

  const progStampId = '44444444-4444-4444-8444-444444444401';
  const progPointsId = '44444444-4444-4444-8444-444444444402';
  const progTierId = '44444444-4444-4444-8444-444444444403';
  const progPrepaidId = '44444444-4444-4444-8444-444444444404';
  const progMemberId = '44444444-4444-4444-8444-444444444405';
  const progMultiId = '44444444-4444-4444-8444-444444444406';
  const progCouponId = '44444444-4444-4444-8444-444444444407';

  const programs: Program[] = [
    {
      id: progStampId,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'Espresso Stamp Card',
      type: 'stamp',
      status: 'active',
      description: 'Collect 8 stamps for any specialty coffee or ceremonial matcha.',
      stamps_required: 8,
      points_per_currency: null,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: 600,
      max_earns_per_day: 4,
      allow_remote_stamp: true,
      require_amount: false,
      starts_at: null,
      ends_at: null,
      config: { reward_title: 'Free Signature Espresso or Matcha', reward_id: rwdEspressoId, pass_layout: 'stamp', target_value: 8 },
      created_by: userOwnerId,
      created_at: isoDaysAgo(44),
      updated_at: isoDaysAgo(12),
    },
    {
      id: progPointsId,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'Roastery Bean Points',
      type: 'points',
      status: 'active',
      description: 'Earn 10 points per $1 spent on drinks and bags.',
      stamps_required: null,
      points_per_currency: 10,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: 365,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: 300,
      max_earns_per_day: 6,
      allow_remote_stamp: true,
      require_amount: true,
      starts_at: null,
      ends_at: null,
      config: { reward_title: '$5 Off Single-Origin Beans', reward_id: rwdBeansId, pass_layout: 'points', target_value: 500 },
      created_by: userOwnerId,
      created_at: isoDaysAgo(38),
      updated_at: isoDaysAgo(38),
    },
    {
      id: progTierId,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'Crumb Circle Tiers',
      type: 'tiered_stamp',
      status: 'active',
      description: 'Bronze, Reserve, and CrimsonVIP status unlocks escalating perks.',
      stamps_required: 10,
      points_per_currency: 10,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: 600,
      max_earns_per_day: 5,
      allow_remote_stamp: true,
      require_amount: true,
      starts_at: null,
      ends_at: null,
      config: { reward_title: 'Gold Tier Free Pastry Fridays', reward_id: rwdPastryId, pass_layout: 'tier', target_value: 1500 },
      created_by: userOwnerId,
      created_at: isoDaysAgo(30),
      updated_at: isoDaysAgo(30),
    },
    {
      id: progPrepaidId,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'Morning Tab Prepaid',
      type: 'cashback',
      status: 'active',
      description: 'Load $50 upfront and receive $55 house credit.',
      stamps_required: null,
      points_per_currency: null,
      cashback_percent: 10,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: 60,
      max_earns_per_day: 10,
      allow_remote_stamp: true,
      require_amount: true,
      starts_at: null,
      ends_at: null,
      config: { reward_title: '10% Bonus Credit on $50 Top-Up', pass_layout: 'prepaid', target_value: 5000 },
      created_by: userOwnerId,
      created_at: isoDaysAgo(26),
      updated_at: isoDaysAgo(26),
    },
    {
      id: progMemberId,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'Unlimited Filter Club',
      type: 'membership',
      status: 'active',
      description: 'Daily batch brew membership pass.',
      stamps_required: 1,
      points_per_currency: null,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: 3600,
      max_earns_per_day: 3,
      allow_remote_stamp: true,
      require_amount: false,
      starts_at: null,
      ends_at: null,
      config: { reward_title: 'Daily Batch Brew Included', pass_layout: 'membership', target_value: 1 },
      created_by: userOwnerId,
      created_at: isoDaysAgo(20),
      updated_at: isoDaysAgo(20),
    },
    {
      id: progMultiId,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: '10-Pour Bundle Pass',
      type: 'reward_for_visit',
      status: 'active',
      description: 'Pre-paid 10-drink multipass checked off at checkout.',
      stamps_required: 10,
      points_per_currency: null,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: 10,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: false,
      max_rounds: 1,
      min_seconds_between_earns: 300,
      max_earns_per_day: 5,
      allow_remote_stamp: true,
      require_amount: false,
      starts_at: null,
      ends_at: null,
      config: { reward_title: '10 Specialty Drinks Pre-Purchased', pass_layout: 'multipass', target_value: 10 },
      created_by: userOwnerId,
      created_at: isoDaysAgo(18),
      updated_at: isoDaysAgo(18),
    },
    {
      id: progCouponId,
      org_id: DEMO_ORG_ID,
      business_id: DEMO_BUSINESS_ID,
      name: 'Welcome Cardamom Knot',
      type: 'onboarding',
      status: 'active',
      description: 'First-visit bakery welcome coupon.',
      stamps_required: 1,
      points_per_currency: null,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: 1,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: false,
      max_rounds: 1,
      min_seconds_between_earns: 3600,
      max_earns_per_day: 1,
      allow_remote_stamp: false,
      require_amount: false,
      starts_at: null,
      ends_at: null,
      config: { reward_title: 'Free Cardamom Knot With Any Coffee', reward_id: rwdKnotId, pass_layout: 'coupon', target_value: 1 },
      created_by: userOwnerId,
      created_at: isoDaysAgo(14),
      updated_at: isoDaysAgo(14),
    },
  ];

  const tierBronzeId = 'tier-1';
  const tierReserveId = 'tier-2';
  const tierCrimsonId = 'tier-3';

  const program_tiers: ProgramTier[] = [
    { id: tierBronzeId, program_id: progTierId, name: 'Obsidian', rank: 1, threshold: 0, threshold_unit: 'points', cashback_percent: null, discount_percent: null, benefits: { multiplier: 1, perk: '1x points on every order' }, color: '#0B0B0B' },
    { id: tierReserveId, program_id: progTierId, name: 'Reserve', rank: 2, threshold: 500, threshold_unit: 'points', cashback_percent: 5, discount_percent: null, benefits: { multiplier: 1.5, perk: '1.5x points + birthday loaf' }, color: '#6B1118' },
    { id: tierCrimsonId, program_id: progTierId, name: 'Crimson VIP', rank: 3, threshold: 1500, threshold_unit: 'points', cashback_percent: 10, discount_percent: 10, benefits: { multiplier: 2, perk: '2x points + Friday pastry' }, color: '#8E1B24' },
  ];

  const program_milestones: ProgramMilestone[] = [
    { id: 'ms-1', program_id: progStampId, threshold: 4, reward_id: rwdOatMilkId, label: 'Complimentary Oat Milk Upgrade' },
    { id: 'ms-2', program_id: progStampId, threshold: 8, reward_id: rwdEspressoId, label: 'Free Signature Espresso or Matcha' },
  ];

  const cd1Id = '55555555-5555-4555-8555-555555555501';
  const cd2Id = '55555555-5555-4555-8555-555555555502';
  const cd3Id = '55555555-5555-4555-8555-555555555503';

  const card_designs: CardDesign[] = [
    {
      id: cd1Id,
      org_id: DEMO_ORG_ID,
      program_id: progStampId,
      name: 'Espresso Obsidian & Crimson',
      template_id: 'tpl-cafe_classic',
      layout: 'stamp',
      status: 'published',
      current_version: 2,
      background_color: '#0B0B0B',
      foreground_color: '#FAF4F2',
      label_color: '#C9A9AC',
      stamp_icon_key: 'cup',
      overlay_key: 'dots',
      label_text: { en: { logo: 'ROAST & CRUMB', header: 'CROSBY · WEST VILLAGE', footer: 'Collect 8 stamps for any barista pour on the house.' } },
      back_fields: [{ label: 'Terms', value: 'Valid at all New York counters.' }],
      web_card_settings: { show_rewards: true, show_history: true },
      layout_mode: 'template',
      layout_config: { show_tier_badge: true, show_next_milestone: true, auxiliary_fields: ['rounds_completed'] },
      is_default: true,
      created_at: isoDaysAgo(44),
      updated_at: isoDaysAgo(12),
    },
    {
      id: cd2Id,
      org_id: DEMO_ORG_ID,
      program_id: progPointsId,
      name: 'Velvet Crimson Points',
      template_id: 'tpl-gym_points',
      layout: 'points',
      status: 'published',
      current_version: 1,
      background_color: '#8E1B24',
      foreground_color: '#FAF4F2',
      label_color: '#FAF4F2',
      stamp_icon_key: 'star',
      overlay_key: 'hatch',
      label_text: { en: { logo: 'ROAST & CRUMB', header: 'ROASTERY POINTS', footer: '10 points earned per $1 spent across counters.' } },
      back_fields: [{ label: 'Terms', value: 'Redeem 500 pts for $5 off beans.' }],
      web_card_settings: { show_rewards: true, show_history: true },
      layout_mode: 'template',
      layout_config: {},
      is_default: true,
      created_at: isoDaysAgo(38),
      updated_at: isoDaysAgo(38),
    },
    {
      id: cd3Id,
      org_id: DEMO_ORG_ID,
      program_id: progTierId,
      name: 'Crumb Circle Tiers',
      template_id: 'tpl-spa_tier',
      layout: 'tier',
      status: 'published',
      current_version: 1,
      background_color: '#0B0B0B',
      foreground_color: '#FAF4F2',
      label_color: '#C9A9AC',
      stamp_icon_key: 'crown',
      overlay_key: 'grid',
      label_text: { en: { logo: 'CRUMB CIRCLE', header: 'OBSIDIAN · RESERVE · CRIMSON', footer: 'Earn toward Reserve (500 pts) and Crimson VIP (1,500 pts).' } },
      back_fields: [{ label: 'Tier Perks', value: 'Crimson VIP unlocks 2x points and Friday pastry.' }],
      web_card_settings: { show_rewards: true, show_history: true },
      layout_mode: 'template',
      layout_config: {},
      is_default: true,
      created_at: isoDaysAgo(30),
      updated_at: isoDaysAgo(30),
    },
  ];

  const card_design_versions: CardDesignVersion[] = [
    {
      id: 'cdv-1-v1',
      org_id: DEMO_ORG_ID,
      design_id: cd1Id,
      version: 1,
      snapshot: {
        name: 'Espresso Launch Crimson',
        layout: 'stamp',
        background_color: '#8E1B24',
        foreground_color: '#FAF4F2',
        label_color: '#FAF4F2',
        stamp_icon_key: 'cup',
        overlay_key: 'solid',
        logo_text: 'ROAST & CRUMB',
        header_label: 'CROSBY ST',
        footer_note: 'Launch pass edition.',
        layout_mode: 'template',
        layout_config: {},
      },
      note: 'Initial launch version',
      apply_to_existing: true,
      rollout_status: 'done',
      published_by: userOwnerId,
      published_at: isoDaysAgo(44),
    },
    {
      id: 'cdv-1-v2',
      org_id: DEMO_ORG_ID,
      design_id: cd1Id,
      version: 2,
      snapshot: {
        name: 'Espresso Obsidian & Crimson',
        layout: 'stamp',
        background_color: '#0B0B0B',
        foreground_color: '#FAF4F2',
        label_color: '#C9A9AC',
        stamp_icon_key: 'cup',
        overlay_key: 'dots',
        logo_text: 'ROAST & CRUMB',
        header_label: 'CROSBY · WEST VILLAGE',
        footer_note: 'Collect 8 stamps for any barista pour on the house.',
        layout_mode: 'template',
        layout_config: {},
      },
      note: 'Updated two-location header',
      apply_to_existing: true,
      rollout_status: 'done',
      published_by: userOwnerId,
      published_at: isoDaysAgo(12),
    },
    {
      id: 'cdv-2-v1',
      org_id: DEMO_ORG_ID,
      design_id: cd2Id,
      version: 1,
      snapshot: {
        name: 'Velvet Crimson Points',
        layout: 'points',
        background_color: '#8E1B24',
        foreground_color: '#FAF4F2',
        label_color: '#FAF4F2',
        stamp_icon_key: 'star',
        overlay_key: 'hatch',
        logo_text: 'ROAST & CRUMB',
        header_label: 'ROASTERY POINTS',
        footer_note: '10 points earned per $1 spent across counters.',
        layout_mode: 'template',
        layout_config: {},
      },
      note: 'Initial publish',
      apply_to_existing: true,
      rollout_status: 'done',
      published_by: userOwnerId,
      published_at: isoDaysAgo(38),
    },
    {
      id: 'cdv-3-v1',
      org_id: DEMO_ORG_ID,
      design_id: cd3Id,
      version: 1,
      snapshot: {
        name: 'Crumb Circle Tiers',
        layout: 'tier',
        background_color: '#0B0B0B',
        foreground_color: '#FAF4F2',
        label_color: '#C9A9AC',
        stamp_icon_key: 'crown',
        overlay_key: 'grid',
        logo_text: 'CRUMB CIRCLE',
        header_label: 'OBSIDIAN · RESERVE · CRIMSON',
        footer_note: 'Earn toward Reserve (500 pts) and Crimson VIP (1,500 pts).',
        layout_mode: 'template',
        layout_config: {},
      },
      note: 'Initial publish',
      apply_to_existing: true,
      rollout_status: 'done',
      published_by: userOwnerId,
      published_at: isoDaysAgo(30),
    },
  ];

  const customerSpecs = [
    { id: '66666666-6666-4666-8666-666666666601', first: 'Clara', last: 'Osei', nick: 'Clara O.', email: 'clara.osei@example.com', phone: '+12125550112', ref: 'CLARA8', days: 38, visits: 18, spend: 14200, lastDays: 0 },
    { id: '66666666-6666-4666-8666-666666666602', first: 'Marcus', last: 'Lindqvist', nick: 'Marcus L.', email: 'marcus.l@example.com', phone: '+12125550245', ref: 'MARCUS4', days: 30, visits: 11, spend: 9600, lastDays: 1 },
    { id: '66666666-6666-4666-8666-666666666603', first: 'Nadia', last: 'Patel', nick: 'Nadia P.', email: 'nadia.p@example.com', phone: '+12125550371', ref: 'NADIA7', days: 27, visits: 24, spend: 21500, lastDays: 0 },
    { id: '66666666-6666-4666-8666-666666666604', first: 'Theo', last: 'Gallagher', nick: 'Theo G.', email: 'theo.g@example.com', phone: '+12125550490', ref: 'THEO2', days: 22, visits: 4, spend: 5000, lastDays: 18 },
    { id: '66666666-6666-4666-8666-666666666605', first: 'Sora', last: 'Takahashi', nick: 'Sora T.', email: 'sora.t@example.com', phone: '+12125550588', ref: 'SORA5', days: 15, visits: 6, spend: 6800, lastDays: 2 },
    { id: '66666666-6666-4666-8666-666666666606', first: 'Hannah', last: 'Brooks', nick: 'Hannah B.', email: 'hannah.b@example.com', phone: '+12125550632', ref: 'HANNAH1', days: 2, visits: 2, spend: 1100, lastDays: 1 },
  ];

  const customers: Customer[] = customerSpecs.map((c, idx) => ({
    id: c.id,
    org_id: DEMO_ORG_ID,
    email: c.email,
    phone_e164: c.phone,
    first_name: c.first,
    last_name: c.last,
    nickname: c.nick,
    birthday: '1993-10-14',
    locale: 'en',
    referral_code: c.ref,
    referred_by_customer_id: c.first === 'Hannah' ? customerSpecs[0].id : null,
    signup_source: 'qr',
    signup_location_id: loc1Id,
    custom_fields: {},
    email_opt_in: idx !== 3,
    sms_opt_in: idx % 2 === 0,
    whatsapp_opt_in: false,
    push_opt_in: true,
    first_seen_at: isoDaysAgo(c.days),
    last_visit_at: isoDaysAgo(c.lastDays, 9),
    total_visits: c.visits,
    total_spend_minor: c.spend,
    notes: null,
    deleted_at: null,
    created_at: isoDaysAgo(c.days),
    updated_at: isoDaysAgo(c.lastDays, 9),
  }));

  let consentSeq = 1;
  const customer_consents: CustomerConsent[] = [];
  customers.forEach((c) => {
    const entries: { ch: ChannelType; granted: boolean }[] = [
      { ch: 'wallet_push', granted: c.push_opt_in },
      { ch: 'email', granted: c.email_opt_in },
      { ch: 'sms', granted: c.sms_opt_in },
    ];
    entries.forEach((e) => {
      customer_consents.push({
        id: consentSeq++,
        org_id: DEMO_ORG_ID,
        customer_id: c.id,
        channel: e.ch,
        granted: e.granted,
        source: 'signup_form',
        created_at: c.created_at,
      });
    });
  });

  const tags: Tag[] = [
    { id: 'tag-1', org_id: DEMO_ORG_ID, name: 'oat-flat-white', color: '#8E1B24' },
    { id: 'tag-2', org_id: DEMO_ORG_ID, name: 'morning-regular', color: '#0B0B0B' },
    { id: 'tag-3', org_id: DEMO_ORG_ID, name: 'single-origin', color: '#6B1118' },
  ];

  const customer_tags: CustomerTag[] = [
    { customer_id: customers[0].id, tag_id: 'tag-1' },
    { customer_id: customers[0].id, tag_id: 'tag-2' },
    { customer_id: customers[2].id, tag_id: 'tag-3' },
  ];

  const segments: Segment[] = [
    { id: 'seg-regulars', org_id: DEMO_ORG_ID, name: 'Regulars', kind: 'system', system_key: 'regulars', rules: { min_visits: 5 }, member_count: 4, refreshed_at: now, created_at: isoDaysAgo(40), updated_at: now },
    { id: 'seg-inactive', org_id: DEMO_ORG_ID, name: 'Inactive (14+ days)', kind: 'system', system_key: 'inactive', rules: { days_since_visit: 14 }, member_count: 1, refreshed_at: now, created_at: isoDaysAgo(40), updated_at: now },
    { id: 'seg-ready', org_id: DEMO_ORG_ID, name: 'Ready to redeem', kind: 'system', system_key: 'ready_to_redeem', rules: {}, member_count: 2, refreshed_at: now, created_at: isoDaysAgo(40), updated_at: now },
    { id: 'seg-new', org_id: DEMO_ORG_ID, name: 'New members', kind: 'system', system_key: 'new', rules: { days_since_join: 7 }, member_count: 1, refreshed_at: now, created_at: isoDaysAgo(40), updated_at: now },
  ];

  const segment_members: SegmentMember[] = [
    { segment_id: 'seg-regulars', customer_id: customers[0].id, added_at: now },
    { segment_id: 'seg-regulars', customer_id: customers[1].id, added_at: now },
    { segment_id: 'seg-regulars', customer_id: customers[2].id, added_at: now },
    { segment_id: 'seg-regulars', customer_id: customers[4].id, added_at: now },
    { segment_id: 'seg-inactive', customer_id: customers[3].id, added_at: now },
    { segment_id: 'seg-new', customer_id: customers[5].id, added_at: now },
  ];

  const cards: Card[] = [
    {
      id: '77777777-7777-4777-8777-777777777701',
      org_id: DEMO_ORG_ID,
      customer_id: customers[0].id,
      program_id: progStampId,
      design_id: cd1Id,
      member_code: 'PM-RC-1042',
      status: 'active',
      balance_stamps: 6,
      balance_points: 0,
      balance_credit_minor: 0,
      lifetime_stamps: 22,
      lifetime_points: 0,
      lifetime_spend_minor: 14200,
      rounds_completed: 2,
      current_tier_id: null,
      enrolled_location_id: loc1Id,
      enrolled_via: 'qr',
      issued_at: isoDaysAgo(38),
      last_activity_at: isoDaysAgo(0, 9),
      expires_at: null,
      created_at: isoDaysAgo(38),
      updated_at: isoDaysAgo(0, 9),
    },
    {
      id: '77777777-7777-4777-8777-777777777702',
      org_id: DEMO_ORG_ID,
      customer_id: customers[1].id,
      program_id: progPointsId,
      design_id: cd2Id,
      member_code: 'PM-RC-1088',
      status: 'active',
      balance_stamps: 0,
      balance_points: 640,
      balance_credit_minor: 0,
      lifetime_stamps: 0,
      lifetime_points: 640,
      lifetime_spend_minor: 9600,
      rounds_completed: 0,
      current_tier_id: null,
      enrolled_location_id: loc2Id,
      enrolled_via: 'qr',
      issued_at: isoDaysAgo(30),
      last_activity_at: isoDaysAgo(1, 11),
      expires_at: null,
      created_at: isoDaysAgo(30),
      updated_at: isoDaysAgo(1, 11),
    },
    {
      id: '77777777-7777-4777-8777-777777777703',
      org_id: DEMO_ORG_ID,
      customer_id: customers[2].id,
      program_id: progTierId,
      design_id: cd3Id,
      member_code: 'PM-RC-1104',
      status: 'active',
      balance_stamps: 0,
      balance_points: 1620,
      balance_credit_minor: 0,
      lifetime_stamps: 0,
      lifetime_points: 1620,
      lifetime_spend_minor: 21500,
      rounds_completed: 0,
      current_tier_id: tierCrimsonId,
      enrolled_location_id: loc1Id,
      enrolled_via: 'link',
      issued_at: isoDaysAgo(27),
      last_activity_at: isoDaysAgo(0, 8),
      expires_at: null,
      created_at: isoDaysAgo(27),
      updated_at: isoDaysAgo(0, 8),
    },
    {
      id: '77777777-7777-4777-8777-777777777704',
      org_id: DEMO_ORG_ID,
      customer_id: customers[3].id,
      program_id: progPrepaidId,
      design_id: cd1Id,
      member_code: 'PM-RC-1139',
      status: 'active',
      balance_stamps: 0,
      balance_points: 0,
      balance_credit_minor: 3850,
      lifetime_stamps: 0,
      lifetime_points: 0,
      lifetime_spend_minor: 5000,
      rounds_completed: 0,
      current_tier_id: null,
      enrolled_location_id: loc1Id,
      enrolled_via: 'qr',
      issued_at: isoDaysAgo(22),
      last_activity_at: isoDaysAgo(18, 10),
      expires_at: null,
      created_at: isoDaysAgo(22),
      updated_at: isoDaysAgo(18, 10),
    },
    {
      id: '77777777-7777-4777-8777-777777777705',
      org_id: DEMO_ORG_ID,
      customer_id: customers[4].id,
      program_id: progMultiId,
      design_id: cd2Id,
      member_code: 'PM-RC-1172',
      status: 'active',
      balance_stamps: 7,
      balance_points: 0,
      balance_credit_minor: 0,
      lifetime_stamps: 10,
      lifetime_points: 0,
      lifetime_spend_minor: 3400,
      rounds_completed: 0,
      current_tier_id: null,
      enrolled_location_id: loc2Id,
      enrolled_via: 'qr',
      issued_at: isoDaysAgo(15),
      last_activity_at: isoDaysAgo(2, 14),
      expires_at: null,
      created_at: isoDaysAgo(15),
      updated_at: isoDaysAgo(2, 14),
    },
    {
      id: '77777777-7777-4777-8777-777777777706',
      org_id: DEMO_ORG_ID,
      customer_id: customers[5].id,
      program_id: progStampId,
      design_id: cd1Id,
      member_code: 'PM-RC-1201',
      status: 'active',
      balance_stamps: 2,
      balance_points: 0,
      balance_credit_minor: 0,
      lifetime_stamps: 2,
      lifetime_points: 0,
      lifetime_spend_minor: 1100,
      rounds_completed: 0,
      current_tier_id: null,
      enrolled_location_id: loc1Id,
      enrolled_via: 'invite',
      issued_at: isoDaysAgo(2),
      last_activity_at: isoDaysAgo(1, 9),
      expires_at: null,
      created_at: isoDaysAgo(2),
      updated_at: isoDaysAgo(1, 9),
    },
  ];

  const wallet_passes: WalletPass[] = cards.flatMap((c) => [
    {
      id: `wp-apple-${c.member_code}`,
      org_id: DEMO_ORG_ID,
      card_id: c.id,
      platform: 'apple',
      serial_number: `AP-${c.member_code}`,
      auth_token: crypto.createHash('sha256').update(c.id).digest('hex').slice(0, 24),
      pass_type_id: 'pass.cards.passmark.loyalty',
      last_updated_tag: 'v2',
      design_version: 2,
      installed_at: c.issued_at,
      removed_at: null,
      created_at: c.issued_at,
    },
    {
      id: `wp-google-${c.member_code}`,
      org_id: DEMO_ORG_ID,
      card_id: c.id,
      platform: 'google',
      serial_number: `3388000000022901234.${c.member_code.replace(/-/g, '_')}`,
      auth_token: null,
      pass_type_id: '3388000000022901234.roast_crumb',
      last_updated_tag: 'v2',
      design_version: 2,
      installed_at: c.issued_at,
      removed_at: null,
      created_at: c.issued_at,
    },
  ]);

  const visits: Visit[] = [
    { id: 'vis-1', org_id: DEMO_ORG_ID, customer_id: customers[0].id, location_id: loc1Id, scanner_id: 'scn-1', staff_user_id: userStaffId, source: 'scanner_app', spend_minor: 450, currency: 'USD', pos_ref: null, occurred_at: isoDaysAgo(0, 9), metadata: {} },
    { id: 'vis-2', org_id: DEMO_ORG_ID, customer_id: customers[1].id, location_id: loc2Id, scanner_id: 'scn-2', staff_user_id: userStaffId, source: 'nfc_pod', spend_minor: 1400, currency: 'USD', pos_ref: null, occurred_at: isoDaysAgo(1, 11), metadata: {} },
    { id: 'vis-3', org_id: DEMO_ORG_ID, customer_id: customers[2].id, location_id: loc1Id, scanner_id: 'scn-1', staff_user_id: userMgrId, source: 'scanner_app', spend_minor: 600, currency: 'USD', pos_ref: null, occurred_at: isoDaysAgo(0, 8), metadata: {} },
  ];

  const ledger_entries: LedgerEntry[] = [
    { id: 1, org_id: DEMO_ORG_ID, card_id: cards[0].id, program_id: progStampId, visit_id: 'vis-1', unit: 'stamp', entry_type: 'earn', amount: 1, balance_after: 6, source: 'scanner_app', location_id: loc1Id, scanner_id: 'scn-1', staff_user_id: userStaffId, reward_id: null, coupon_id: null, reverses_entry_id: null, reason: 'Flat white at Crosby Flagship', idempotency_key: 'seed-scan-001', metadata: { spend_minor: 450 }, created_at: isoDaysAgo(0, 9) },
    { id: 2, org_id: DEMO_ORG_ID, card_id: cards[1].id, program_id: progPointsId, visit_id: 'vis-2', unit: 'point', entry_type: 'earn', amount: 140, balance_after: 640, source: 'nfc_pod', location_id: loc2Id, scanner_id: 'scn-2', staff_user_id: userStaffId, reward_id: null, coupon_id: null, reverses_entry_id: null, reason: '250g Ethiopian washed beans + cortado', idempotency_key: 'seed-scan-002', metadata: { spend_minor: 1400 }, created_at: isoDaysAgo(1, 11) },
    { id: 3, org_id: DEMO_ORG_ID, card_id: cards[2].id, program_id: progTierId, visit_id: 'vis-3', unit: 'point', entry_type: 'earn', amount: 120, balance_after: 1620, source: 'scanner_app', location_id: loc1Id, scanner_id: 'scn-1', staff_user_id: userMgrId, reward_id: null, coupon_id: null, reverses_entry_id: null, reason: 'Crimson VIP 2x points multiplier applied', idempotency_key: 'seed-scan-003', metadata: { spend_minor: 600 }, created_at: isoDaysAgo(0, 8) },
    { id: 4, org_id: DEMO_ORG_ID, card_id: cards[3].id, program_id: progPrepaidId, visit_id: null, unit: 'credit', entry_type: 'bonus', amount: 5500, balance_after: 5500, source: 'pos', location_id: loc1Id, scanner_id: 'scn-1', staff_user_id: userOwnerId, reward_id: null, coupon_id: null, reverses_entry_id: null, reason: 'Loaded $50 + $5 bonus credit', idempotency_key: 'seed-scan-004', metadata: { spend_minor: 5000 }, created_at: isoDaysAgo(20, 10) },
    { id: 5, org_id: DEMO_ORG_ID, card_id: cards[3].id, program_id: progPrepaidId, visit_id: null, unit: 'credit', entry_type: 'redeem', amount: -1650, balance_after: 3850, source: 'scanner_app', location_id: loc1Id, scanner_id: 'scn-1', staff_user_id: userStaffId, reward_id: null, coupon_id: null, reverses_entry_id: null, reason: 'Breakfast order deducted from prepaid tab', idempotency_key: 'seed-scan-005', metadata: { spend_minor: 1650 }, created_at: isoDaysAgo(18, 10) },
    { id: 6, org_id: DEMO_ORG_ID, card_id: cards[5].id, program_id: progStampId, visit_id: null, unit: 'stamp', entry_type: 'bonus', amount: 1, balance_after: 2, source: 'referral', location_id: loc1Id, scanner_id: null, staff_user_id: null, reward_id: null, coupon_id: null, reverses_entry_id: null, reason: 'Referred by Clara Osei (CLARA8)', idempotency_key: 'seed-scan-006', metadata: {}, created_at: isoDaysAgo(1, 9) },
  ];

  const coupon_templates: CouponTemplate[] = [
    { id: 'ctpl-1', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, reward_id: rwdKnotId, name: 'Morning Cardamom Knot', audience: 'all', segment_id: null, valid_days: 30, valid_from: isoDaysAgo(14), valid_until: isoDaysAgo(-45), days_of_week: [1, 2, 3, 4, 5], start_time: '07:00', end_time: '11:00', requires_purchase: true, single_use: true, max_issued: 250, share_slug: 'morningknot', terms: 'Valid weekdays before 11am with any espresso.', is_active: true, created_at: isoDaysAgo(14), updated_at: isoDaysAgo(14) },
    { id: 'ctpl-2', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, reward_id: rwdBeansId, name: '$5 Off Single-Origin Bag', audience: 'segment', segment_id: 'seg-regulars', valid_days: 30, valid_from: isoDaysAgo(10), valid_until: isoDaysAgo(-30), days_of_week: null, start_time: null, end_time: null, requires_purchase: false, single_use: true, max_issued: 100, share_slug: 'beans5off', terms: 'Redeemable on 250g and 1kg bags.', is_active: true, created_at: isoDaysAgo(10), updated_at: isoDaysAgo(10) },
  ];

  const coupons: Coupon[] = [
    { id: 'cpn-1', org_id: DEMO_ORG_ID, template_id: 'ctpl-1', reward_id: rwdKnotId, customer_id: customers[0].id, card_id: cards[0].id, campaign_id: null, code: 'MORNINGKNOT', status: 'issued', reason: 'welcome', issued_at: isoDaysAgo(5), expires_at: isoDaysAgo(-25), redeemed_at: null, redeemed_location_id: null, redeemed_by_user_id: null, redeemed_scanner_id: null },
    { id: 'cpn-2', org_id: DEMO_ORG_ID, template_id: 'ctpl-2', reward_id: rwdBeansId, customer_id: customers[1].id, card_id: cards[1].id, campaign_id: null, code: 'BEANS5OFF', status: 'issued', reason: 'reward_redemption', issued_at: isoDaysAgo(3), expires_at: isoDaysAgo(-27), redeemed_at: null, redeemed_location_id: null, redeemed_by_user_id: null, redeemed_scanner_id: null },
    { id: 'cpn-3', org_id: DEMO_ORG_ID, template_id: 'ctpl-1', reward_id: rwdOatMilkId, customer_id: customers[5].id, card_id: cards[5].id, campaign_id: null, code: 'OATPERK24', status: 'redeemed', reason: 'milestone', issued_at: isoDaysAgo(2), expires_at: isoDaysAgo(-12), redeemed_at: isoDaysAgo(1), redeemed_location_id: loc1Id, redeemed_by_user_id: userStaffId, redeemed_scanner_id: 'scn-1' },
  ];

  const referrals: Referral[] = [
    { id: 'ref-1', org_id: DEMO_ORG_ID, program_id: progStampId, referrer_customer_id: customers[0].id, referred_customer_id: customers[5].id, status: 'rewarded', qualified_at: isoDaysAgo(1), referrer_coupon_id: 'cpn-1', referred_coupon_id: 'cpn-3', created_at: isoDaysAgo(2) },
  ];

  const message_templates: MessageTemplate[] = [
    { id: 'mt-1', org_id: DEMO_ORG_ID, name: '14-Day Win-Back Lock Screen', channel: 'wallet_push', locale: 'en', subject: 'Your morning pour misses you', body: 'Stop by Crosby or West Village this week for double stamps before noon.', cta_url: null, created_at: isoDaysAgo(21), updated_at: isoDaysAgo(21) },
    { id: 'mt-2', org_id: DEMO_ORG_ID, name: 'Autumn Single-Origin Drop', channel: 'email', locale: 'en', subject: 'First taste: Kenya Nyeri washed lot', body: 'Regulars earn 2x Roastery Points on whole-bean bags all weekend.', cta_url: null, created_at: isoDaysAgo(3), updated_at: isoDaysAgo(3) },
  ];

  const campaigns: Campaign[] = [
    { id: 'cmp-1', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, name: '14-Day Win-Back Lock Screen', kind: 'automation', trigger: 'win_back', trigger_config: { days_inactive: 14 }, channel: 'wallet_push', fallback_channel: 'email', template_id: 'mt-1', coupon_template_id: null, segment_id: 'seg-inactive', program_id: progStampId, status: 'running', scheduled_at: null, send_window: { from: '08:00', to: '18:00' }, recurrence: null, cooldown_days: 7, audience_estimate: 1, created_by: userOwnerId, created_at: isoDaysAgo(21), updated_at: isoDaysAgo(2) },
    { id: 'cmp-2', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, name: 'Autumn Single-Origin Drop', kind: 'one_off', trigger: null, trigger_config: {}, channel: 'email', fallback_channel: null, template_id: 'mt-2', coupon_template_id: null, segment_id: 'seg-regulars', program_id: progPointsId, status: 'done', scheduled_at: isoDaysAgo(3), send_window: { from: '09:00', to: '20:00' }, recurrence: null, cooldown_days: 2, audience_estimate: 4, created_by: userOwnerId, created_at: isoDaysAgo(3), updated_at: isoDaysAgo(3) },
  ];

  const message_deliveries: MessageDelivery[] = [
    { id: 1, org_id: DEMO_ORG_ID, campaign_id: 'cmp-1', customer_id: customers[3].id, card_id: cards[3].id, template_id: 'mt-1', channel: 'wallet_push', status: 'delivered', provider_message_id: 'apns_98421', error: null, cost_minor: 0, queued_at: isoDaysAgo(2, 9), sent_at: isoDaysAgo(2, 9), delivered_at: isoDaysAgo(2, 9), opened_at: isoDaysAgo(2, 10), clicked_at: null },
    { id: 2, org_id: DEMO_ORG_ID, campaign_id: 'cmp-2', customer_id: customers[0].id, card_id: cards[0].id, template_id: 'mt-2', channel: 'email', status: 'delivered', provider_message_id: 'ses_55120', error: null, cost_minor: 0, queued_at: isoDaysAgo(3, 10), sent_at: isoDaysAgo(3, 10), delivered_at: isoDaysAgo(3, 10), opened_at: isoDaysAgo(3, 11), clicked_at: null },
  ];

  const conversations: Conversation[] = [
    { id: 'conv-1', org_id: DEMO_ORG_ID, customer_id: customers[0].id, channel: 'wallet_push', status: 'open', assigned_user_id: userOwnerId, last_message_at: isoDaysAgo(0, 9), created_at: isoDaysAgo(0, 8) },
    { id: 'conv-2', org_id: DEMO_ORG_ID, customer_id: customers[2].id, channel: 'email', status: 'closed', assigned_user_id: userMgrId, last_message_at: isoDaysAgo(2, 15), created_at: isoDaysAgo(2, 14) },
  ];

  const conversation_messages: ConversationMessage[] = [
    { id: 1, conversation_id: 'conv-1', direction: 'in', body: 'Hi! Can I redeem my free matcha at the West Village bar too?', sent_by_user_id: null, created_at: isoDaysAgo(0, 8), read_at: isoDaysAgo(0, 8) },
    { id: 2, conversation_id: 'conv-1', direction: 'out', body: 'Yes Clara — your Apple Wallet card works across both Crosby and West Village.', sent_by_user_id: userOwnerId, created_at: isoDaysAgo(0, 9), read_at: isoDaysAgo(0, 9) },
    { id: 3, conversation_id: 'conv-2', direction: 'in', body: 'Do my Crumb Circle Crimson VIP points roll over next quarter?', sent_by_user_id: null, created_at: isoDaysAgo(2, 14), read_at: isoDaysAgo(2, 14) },
    { id: 4, conversation_id: 'conv-2', direction: 'out', body: 'Yes! Your Crimson VIP status and points stay active for 12 rolling months.', sent_by_user_id: userMgrId, created_at: isoDaysAgo(2, 15), read_at: isoDaysAgo(2, 15) },
  ];

  const review_settings: ReviewSetting[] = [
    { location_id: loc1Id, org_id: DEMO_ORG_ID, review_url: 'https://g.page/r/roast-crumb-crosby/review', trigger_event: 'second_visit', trigger_n: null, only_if_happy: true, is_enabled: true },
    { location_id: loc2Id, org_id: DEMO_ORG_ID, review_url: 'https://g.page/r/roast-crumb-village/review', trigger_event: 'after_reward', trigger_n: null, only_if_happy: true, is_enabled: true },
  ];

  const review_requests: ReviewRequest[] = [
    { id: 'revreq-1', org_id: DEMO_ORG_ID, customer_id: customers[0].id, location_id: loc1Id, shown_via: 'card', requested_at: isoDaysAgo(2, 11), clicked_at: isoDaysAgo(2, 11), internal_rating: 5 },
    { id: 'revreq-2', org_id: DEMO_ORG_ID, customer_id: customers[4].id, location_id: loc2Id, shown_via: 'card', requested_at: isoDaysAgo(5, 13), clicked_at: isoDaysAgo(5, 13), internal_rating: 4 },
  ];

  const surveys: Survey[] = [
    { id: 'srv-1', org_id: DEMO_ORG_ID, name: 'Counter Visit Feedback', anonymous: false, is_active: true, created_at: isoDaysAgo(30) },
  ];

  const survey_responses: SurveyResponse[] = [
    { id: 'sr-1', survey_id: 'srv-1', org_id: DEMO_ORG_ID, customer_id: customers[0].id, location_id: loc1Id, avg_rating: 5.0, submitted_at: isoDaysAgo(2, 11) },
  ];

  const services: Service[] = [
    { id: 'svc-1', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, name: 'Friday Cupping Tasting Table', duration_min: 45, price_minor: 0, currency: 'USD', is_active: true },
    { id: 'svc-2', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, name: 'Home Espresso Dial-In Session', duration_min: 60, price_minor: 3500, currency: 'USD', is_active: true },
  ];

  const bookings: Booking[] = [
    { id: 'bkg-1', org_id: DEMO_ORG_ID, location_id: loc1Id, customer_id: customers[0].id, service_id: 'svc-1', resource_id: null, party_size: 2, starts_at: isoDaysAgo(-2, 16), ends_at: isoDaysAgo(-2, 17), status: 'confirmed', source: 'app', notes: 'Oat & washed Ethiopian flight', created_at: isoDaysAgo(3), updated_at: isoDaysAgo(3) },
    { id: 'bkg-2', org_id: DEMO_ORG_ID, location_id: loc1Id, customer_id: customers[2].id, service_id: 'svc-2', resource_id: null, party_size: 1, starts_at: isoDaysAgo(-4, 10), ends_at: isoDaysAgo(-4, 11), status: 'confirmed', source: 'app', notes: 'Crimson VIP perk booking', created_at: isoDaysAgo(2), updated_at: isoDaysAgo(2) },
  ];

  const products: Product[] = [
    { id: 'prd-1', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, kind: 'prepaid_bundle', name: '10-Pour Bundle Pass', description: '10 specialty barista drinks saved straight to Apple & Google Wallet.', price_minor: 4200, currency: 'USD', credit_minor: null, uses_included: 10, validity_days: 180, renew_interval: null, is_active: true, created_at: isoDaysAgo(20), updated_at: isoDaysAgo(20) },
    { id: 'prd-2', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, kind: 'gift_card', name: '$25 Digital Gift Card', description: 'Instant store credit gift card redeemable across New York bars.', price_minor: 2500, currency: 'USD', credit_minor: 2500, uses_included: null, validity_days: 365, renew_interval: null, is_active: true, created_at: isoDaysAgo(20), updated_at: isoDaysAgo(20) },
    { id: 'prd-3', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, kind: 'item', name: 'Crosby House Espresso (250g)', description: 'Dark cherry, roasted hazelnut, small-batch roasted weekly.', price_minor: 1800, currency: 'USD', credit_minor: null, uses_included: null, validity_days: null, renew_interval: null, is_active: true, created_at: isoDaysAgo(15), updated_at: isoDaysAgo(15) },
  ];

  const orders: Order[] = [
    { id: 'ord-1', org_id: DEMO_ORG_ID, customer_id: customers[4].id, buyer_email: customers[4].email, status: 'paid', currency: 'USD', subtotal_minor: 4200, platform_fee_minor: 42, total_minor: 4200, stripe_payment_intent: 'pi_demo_10492', paid_at: isoDaysAgo(15), created_at: isoDaysAgo(15) },
    { id: 'ord-2', org_id: DEMO_ORG_ID, customer_id: customers[1].id, buyer_email: customers[1].email, status: 'paid', currency: 'USD', subtotal_minor: 1800, platform_fee_minor: 18, total_minor: 1800, stripe_payment_intent: 'pi_demo_10519', paid_at: isoDaysAgo(4), created_at: isoDaysAgo(4) },
  ];

  const order_items: OrderItem[] = [
    { id: 'oi-1', order_id: 'ord-1', product_id: 'prd-1', quantity: 1, unit_price_minor: 4200, recipient_name: customerDisplayName(customers[4]), recipient_email: customers[4].email, gift_message: null },
    { id: 'oi-2', order_id: 'ord-2', product_id: 'prd-3', quantity: 1, unit_price_minor: 1800, recipient_name: customerDisplayName(customers[1]), recipient_email: customers[1].email, gift_message: null },
  ];

  const gift_cards: GiftCard[] = [
    { id: 'gc-1', org_id: DEMO_ORG_ID, code: 'GIFT8421', currency: 'USD', initial_minor: 2500, balance_minor: 2500, status: 'active', purchaser_customer_id: customers[0].id, recipient_customer_id: customers[5].id, expires_at: isoDaysAgo(-365), created_at: isoDaysAgo(7) },
  ];

  const customer_memberships: CustomerMembership[] = [
    { id: 'cm-1', org_id: DEMO_ORG_ID, customer_id: customers[4].id, product_id: 'prd-1', status: 'active', uses_remaining: 7, started_at: isoDaysAgo(15), renews_at: null, ends_at: isoDaysAgo(-165), stripe_subscription_id: null },
  ];

  const app_profiles: AppProfile[] = [
    {
      business_id: DEMO_BUSINESS_ID,
      org_id: DEMO_ORG_ID,
      slug: 'roast-crumb',
      custom_domain: null,
      title: 'Roast & Crumb',
      tagline: 'Small-batch coffee & sourdough in SoHo & West Village.',
      theme: { opening_hours: 'Mon-Fri 07:00-18:00 · Sat-Sun 08:00-17:00', wifi_note: 'RoastCrumb_Guest · crosby148' },
      show_reviews: true,
      show_stats: true,
      is_published: true,
    },
  ];

  const app_links: AppLink[] = [
    { id: 'lnk-1', business_id: DEMO_BUSINESS_ID, kind: 'eshop', title: 'Order Morning Beans & Gift Cards', url: '#shop', position: 1, is_visible: true },
    { id: 'lnk-2', business_id: DEMO_BUSINESS_ID, kind: 'booking', title: 'Book Friday Cupping Table', url: '#bookings', position: 2, is_visible: true },
    { id: 'lnk-3', business_id: DEMO_BUSINESS_ID, kind: 'reviews', title: 'Leave a Google Review', url: 'https://g.page/r/roast-crumb-crosby/review', position: 3, is_visible: true },
  ];

  const news_posts: NewsPost[] = [
    { id: 'nws-1', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, title: 'Kenya Nyeri AB now on pour-over', body: 'Bright blackcurrant and blood orange notes. Double points on 250g bags all week.', published_at: isoDaysAgo(2), notify_customers: true, created_at: isoDaysAgo(2) },
    { id: 'nws-2', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, title: 'West Village bar opens 30 mins earlier', body: 'Bleecker Street now opens at 07:00 weekdays for early commuters.', published_at: isoDaysAgo(7), notify_customers: false, created_at: isoDaysAgo(7) },
  ];

  const qr_codes: QrCodeRecord[] = [
    { id: 'qr-1', org_id: DEMO_ORG_ID, business_id: DEMO_BUSINESS_ID, location_id: loc1Id, purpose: 'join', program_id: progStampId, short_code: 'JOINRC1', target_url: `/?view=join&org=${DEMO_ORG_ID}&program=${progStampId}`, material: 'sign', scan_count: 184, created_at: isoDaysAgo(40) },
  ];

  const integration_connections: IntegrationConnection[] = [
    { id: 'int-1', org_id: DEMO_ORG_ID, kind: 'stripe', status: 'connected', external_account_id: 'acct_roast_demo', settings: {}, last_sync_at: isoDaysAgo(0, 6), created_at: isoDaysAgo(40) },
    { id: 'int-2', org_id: DEMO_ORG_ID, kind: 'google_business', status: 'connected', external_account_id: 'loc_crosby', settings: {}, last_sync_at: isoDaysAgo(1, 12), created_at: isoDaysAgo(35) },
  ];

  const webhook_endpoints: WebhookEndpoint[] = [
    { id: 'wh-1', org_id: DEMO_ORG_ID, url: 'https://hooks.roastandcrumb.example/pos-sync', secret_preview: 'whsec_••••9f2a', events: ['ledger.entry.created', 'card.issued', 'reward.redeemed'], is_active: true, created_at: isoDaysAgo(30) },
  ];

  const webhook_deliveries: WebhookDelivery[] = [
    { id: 1, endpoint_id: 'wh-1', event_type: 'ledger.entry.created', payload: { member_code: 'PM-RC-1042', delta: 1 }, response_code: 200, attempt: 1, delivered_at: isoDaysAgo(0, 9), created_at: isoDaysAgo(0, 9) },
  ];

  const data_jobs: DataJob[] = [
    { id: 'dj-1', org_id: DEMO_ORG_ID, direction: 'import', source: 'csv', entity: 'customers', status: 'done', rows_total: 42, rows_ok: 42, rows_failed: 0, created_at: isoDaysAgo(35), finished_at: isoDaysAgo(35) },
  ];

  let statId = 1;
  const daily_stats: DailyStat[] = Array.from({ length: 14 }, (_, idx) => {
    const daysAgo = 13 - idx;
    const visitsCount = 38 + ((idx * 7) % 24);
    const newCust = 3 + (idx % 5);
    const redeemed = 5 + (idx % 6);
    return {
      id: statId++,
      org_id: DEMO_ORG_ID,
      stat_date: dateKeyDaysAgo(daysAgo),
      location_id: null,
      program_id: null,
      new_customers: newCust,
      new_cards: newCust,
      active_cards: 120 + idx * 4,
      visits: visitsCount,
      returning_visits: Math.max(10, visitsCount - newCust),
      stamps_issued: visitsCount,
      points_issued: visitsCount * 24,
      rewards_redeemed: redeemed,
      coupons_issued: 2,
      coupons_redeemed: 1,
      spend_minor: visitsCount * 540,
      messages_sent: idx % 3 === 0 ? 18 : 4,
      reviews_requested: 2,
      wallet_installs: newCust,
    };
  });

  const audit_log: AuditLog[] = [
    { id: 1, org_id: DEMO_ORG_ID, actor_user_id: userOwnerId, actor_api_key_id: null, action: 'design.publish', entity_type: 'card_design_versions', entity_id: 'cdv-1-v2', changes: { summary: 'Published Espresso Obsidian & Crimson v2 and rolled out to existing passes.' }, ip_address: null, created_at: isoDaysAgo(12) },
    { id: 2, org_id: DEMO_ORG_ID, actor_user_id: userStaffId, actor_api_key_id: null, action: 'ledger.earn', entity_type: 'cards', entity_id: cards[0].id, changes: { summary: 'Stamped PM-RC-1042 (+1 stamp) at Crosby Flagship.' }, ip_address: null, created_at: isoDaysAgo(0, 9) },
  ];

  const data_requests: DataRequest[] = [
    { id: 'dr-1', org_id: DEMO_ORG_ID, customer_id: customers[1].id, kind: 'export', status: 'done', requested_at: isoDaysAgo(6), completed_at: isoDaysAgo(6) },
  ];

  return {
    industries,
    plans,
    plan_entitlements,
    design_templates,
    organizations: [org],
    businesses: [business],
    subscriptions,
    subscription_addons: [],
    users,
    org_members,
    locations,
    scanners,
    customers,
    customer_consents,
    tags,
    customer_tags,
    segments,
    segment_members,
    rewards,
    programs,
    program_tiers,
    program_milestones,
    card_designs,
    card_design_versions,
    cards,
    wallet_passes,
    coupon_templates,
    message_templates,
    campaigns,
    coupons,
    referrals,
    visits,
    ledger_entries,
    message_deliveries,
    conversations,
    conversation_messages,
    review_settings,
    review_requests,
    surveys,
    survey_responses,
    services,
    bookings,
    products,
    orders,
    order_items,
    gift_cards,
    customer_memberships,
    app_profiles,
    app_links,
    news_posts,
    qr_codes,
    integration_connections,
    webhook_endpoints,
    webhook_deliveries,
    data_jobs,
    daily_stats,
    audit_log,
    data_requests,
    _seq: {
      ledger_id: 7,
      consent_id: consentSeq,
      delivery_id: 3,
      conv_msg_id: 5,
      webhook_delivery_id: 2,
      daily_stat_id: statId,
      audit_id: 3,
    },
  };
}

class StoreManager {
  private db: PassmarkDatabase;

  constructor() {
    this.db = this.load();
  }

  private load(): PassmarkDatabase {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as PassmarkDatabase;
        if (parsed && Array.isArray(parsed.organizations) && parsed.organizations.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read persisted store, creating initial seed:', err);
    }
    const seed = createInitialSeed();
    this.persist(seed);
    return seed;
  }

  private persist(target: PassmarkDatabase = this.db): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(target, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  public getPublicPricing() {
    return {
      plans: this.db.plans.slice().sort((a, b) => a.sort_order - b.sort_order),
      entitlements: this.db.plan_entitlements,
      templates: this.db.design_templates,
      industries: this.db.industries,
    };
  }

  public getOrg(orgId: string): Organization {
    const org = this.db.organizations.find((o) => o.id === orgId);
    if (!org) throw new Error('Organization not found');
    return org;
  }

  public listOrgs(): Organization[] {
    return this.db.organizations;
  }

  public getLiveSubscription(orgId: string): { subscription: Subscription | undefined; plan: Plan } {
    const sub = this.db.subscriptions.find(
      (s) => s.org_id === orgId && (s.status === 'trialing' || s.status === 'active' || s.status === 'past_due'),
    );
    const plan =
      (sub ? this.db.plans.find((p) => p.id === sub.plan_id) : undefined) ||
      this.db.plans.find((p) => p.code === 'free')!;
    return { subscription: sub, plan };
  }

  // Mirrors SQL function org_entitlement_bool(p_org, p_key)
  public orgEntitlementBool(orgId: string, key: string): boolean {
    const { subscription, plan } = this.getLiveSubscription(orgId);
    if (subscription) {
      const hasAddon = this.db.subscription_addons.some(
        (a) => a.subscription_id === subscription.id && a.addon_code === key,
      );
      if (hasAddon) return true;
    }
    const ent = this.db.plan_entitlements.find((e) => e.plan_id === plan.id && e.key === key);
    if (ent && ent.bool_value !== null) return ent.bool_value;
    const freePlan = this.db.plans.find((p) => p.code === 'free')!;
    const freeEnt = this.db.plan_entitlements.find((e) => e.plan_id === freePlan.id && e.key === key);
    return Boolean(freeEnt?.bool_value);
  }

  // Mirrors SQL function org_entitlement_int(p_org, p_key) -> null = unlimited
  public orgEntitlementInt(orgId: string, key: string): number | null {
    const { subscription, plan } = this.getLiveSubscription(orgId);
    const addonExtra = subscription
      ? this.db.subscription_addons
          .filter((a) => a.subscription_id === subscription.id && a.addon_code === `extra_${key}`)
          .reduce((acc, a) => acc + a.quantity, 0)
      : 0;
    const ent = this.db.plan_entitlements.find((e) => e.plan_id === plan.id && e.key === key);
    if (ent) return ent.int_value !== null ? ent.int_value + addonExtra : null;
    const freePlan = this.db.plans.find((p) => p.code === 'free')!;
    const freeEnt = this.db.plan_entitlements.find((e) => e.plan_id === freePlan.id && e.key === key);
    return freeEnt?.int_value ?? null;
  }

  public assertEntitlementBool(orgId: string, key: string, requiredPlan: PlanCode, message: string) {
    if (!this.orgEntitlementBool(orgId, key)) {
      throw new EntitlementError('ENTITLEMENT_REQUIRED', key, requiredPlan, message);
    }
  }

  public assertPlanLimit(orgId: string, key: string, currentCount: number, requiredPlan: PlanCode, message: string) {
    const lim = this.orgEntitlementInt(orgId, key);
    if (lim !== null && currentCount >= lim) {
      throw new EntitlementError('PLAN_LIMIT_REACHED', key, requiredPlan, message);
    }
  }

  // Mirrors SQL downgrade_custom_layouts(p_org) trigger function: preserves layout_config!
  public downgradeCustomLayouts(orgId: string): number {
    if (this.orgEntitlementBool(orgId, 'custom_layout')) return 0;
    let count = 0;
    for (const d of this.db.card_designs) {
      if (d.org_id === orgId && d.layout_mode === 'custom') {
        d.layout_mode = 'template';
        d.updated_at = new Date().toISOString();
        count += 1;
      }
    }
    return count;
  }

  public addAudit(orgId: string, actorUserId: string | null, action: string, entityType: string, entityId: string | null, summary: string) {
    this.db.audit_log.push({
      id: this.db._seq.audit_id++,
      org_id: orgId,
      actor_user_id: actorUserId,
      actor_api_key_id: null,
      action,
      entity_type: entityType,
      entity_id: entityId,
      changes: { summary },
      ip_address: null,
      created_at: new Date().toISOString(),
    });
  }

  public getOrgSnapshot(orgId: string) {
    const org = this.getOrg(orgId);
    const business = this.db.businesses.find((b) => b.org_id === orgId)!;
    const { subscription, plan } = this.getLiveSubscription(orgId);
    const addons = subscription
      ? this.db.subscription_addons.filter((a) => a.subscription_id === subscription.id)
      : [];
    const entitlements = this.db.plan_entitlements.filter((e) => e.plan_id === plan.id);
    const locations = this.db.locations.filter((l) => l.org_id === orgId);
    const scanners = this.db.scanners.filter((s) => s.org_id === orgId);
    const programs = this.db.programs.filter((p) => p.org_id === orgId);
    const card_designs = this.db.card_designs.filter((d) => d.org_id === orgId);
    const card_design_versions = this.db.card_design_versions.filter((v) => v.org_id === orgId);
    const members = this.db.org_members
      .filter((m) => m.org_id === orgId)
      .map(({ pin_hash: _stripped, ...rest }) => rest);

    return {
      org,
      business,
      subscription: subscription || null,
      plan,
      addons,
      plans: this.db.plans.slice().sort((a, b) => a.sort_order - b.sort_order),
      all_entitlements: this.db.plan_entitlements,
      entitlements,
      industries: this.db.industries,
      templates: this.db.design_templates,
      locations,
      scanners,
      members,
      users: this.db.users.filter((u) => members.some((m) => m.user_id === u.id)),
      rewards: this.db.rewards.filter((r) => r.org_id === orgId),
      programs,
      program_tiers: this.db.program_tiers.filter((t) => programs.some((p) => p.id === t.program_id)),
      program_milestones: this.db.program_milestones.filter((m) => programs.some((p) => p.id === m.program_id)),
      card_designs,
      card_design_versions,
      customers: this.db.customers.filter((c) => c.org_id === orgId),
      customer_consents: this.db.customer_consents.filter((c) => c.org_id === orgId),
      tags: this.db.tags.filter((t) => t.org_id === orgId),
      customer_tags: this.db.customer_tags,
      segments: this.db.segments.filter((s) => s.org_id === orgId),
      data_requests: this.db.data_requests.filter((r) => r.org_id === orgId),
      cards: this.db.cards.filter((c) => c.org_id === orgId),
      wallet_passes: this.db.wallet_passes.filter((w) => w.org_id === orgId),
      visits: this.db.visits.filter((v) => v.org_id === orgId),
      ledger_entries: this.db.ledger_entries
        .filter((e) => e.org_id === orgId)
        .slice()
        .sort((a, b) => b.id - a.id),
      coupon_templates: this.db.coupon_templates.filter((t) => t.org_id === orgId),
      coupons: this.db.coupons.filter((c) => c.org_id === orgId),
      referrals: this.db.referrals.filter((r) => r.org_id === orgId),
      message_templates: this.db.message_templates.filter((t) => t.org_id === orgId),
      campaigns: this.db.campaigns.filter((c) => c.org_id === orgId),
      message_deliveries: this.db.message_deliveries
        .filter((m) => m.org_id === orgId)
        .slice()
        .sort((a, b) => b.id - a.id),
      conversations: this.db.conversations.filter((c) => c.org_id === orgId),
      conversation_messages: this.db.conversation_messages.filter((m) =>
        this.db.conversations.some((c) => c.org_id === orgId && c.id === m.conversation_id),
      ),
      review_settings: this.db.review_settings.filter((r) => r.org_id === orgId),
      review_requests: this.db.review_requests
        .filter((r) => r.org_id === orgId)
        .slice()
        .sort((a, b) => b.requested_at.localeCompare(a.requested_at)),
      surveys: this.db.surveys.filter((s) => s.org_id === orgId),
      survey_responses: this.db.survey_responses.filter((s) => s.org_id === orgId),
      services: this.db.services.filter((s) => s.org_id === orgId),
      bookings: this.db.bookings.filter((b) => b.org_id === orgId),
      products: this.db.products.filter((p) => p.org_id === orgId),
      orders: this.db.orders
        .filter((o) => o.org_id === orgId)
        .slice()
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      order_items: this.db.order_items.filter((oi) => this.db.orders.some((o) => o.org_id === orgId && o.id === oi.order_id)),
      gift_cards: this.db.gift_cards.filter((g) => g.org_id === orgId),
      app_profile:
        this.db.app_profiles.find((p) => p.org_id === orgId) || {
          business_id: business.id,
          org_id: orgId,
          slug: org.slug,
          custom_domain: null,
          title: org.name,
          tagline: 'Collect rewards in Apple Wallet and Google Wallet.',
          theme: { opening_hours: 'Daily 08:00-18:00', wifi_note: '' },
          show_reviews: true,
          show_stats: true,
          is_published: true,
        },
      app_links: this.db.app_links
        .filter((l) => l.business_id === business.id)
        .slice()
        .sort((a, b) => a.position - b.position),
      news_posts: this.db.news_posts
        .filter((n) => n.org_id === orgId)
        .slice()
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      qr_codes: this.db.qr_codes.filter((q) => q.org_id === orgId),
      integration_connections: this.db.integration_connections.filter((i) => i.org_id === orgId),
      webhook_endpoints: this.db.webhook_endpoints.filter((w) => w.org_id === orgId),
      webhook_deliveries: this.db.webhook_deliveries,
      data_jobs: this.db.data_jobs.filter((j) => j.org_id === orgId),
      daily_stats: this.db.daily_stats
        .filter((s) => s.org_id === orgId)
        .slice()
        .sort((a, b) => a.stat_date.localeCompare(b.stat_date)),
      audit_log: this.db.audit_log
        .filter((a) => a.org_id === orgId)
        .slice()
        .sort((a, b) => b.id - a.id),
      usage: {
        locations: locations.length,
        card_designs: card_designs.filter((d) => d.status !== 'archived').length,
        scanners: scanners.filter((s) => s.is_active).length,
        staff_users: members.length,
        active_cards: this.db.cards.filter((c) => c.org_id === orgId && c.status === 'active').length,
      },
    };
  }

  // Mirrors SQL function post_ledger_entry(...)
  public postLedgerEntry(params: {
    orgId: string;
    cardId: string;
    unit: LedgerUnit;
    entryType: LedgerType;
    amount: number; // nonzero signed integer
    source: EntrySource;
    locationId?: string | null;
    scannerId?: string | null;
    staffUserId?: string | null;
    spendMinor?: number;
    rewardId?: string | null;
    couponId?: string | null;
    reversesEntryId?: number | null;
    reason?: string;
    idempotencyKey?: string;
    bypassCooldown?: boolean;
  }): { duplicate: boolean; entry: LedgerEntry; card: Card; triggeredMessages: string[] } {
    if (params.amount === 0) throw new Error('Ledger entry amount must be nonzero');

    const card = this.db.cards.find((c) => c.id === params.cardId && c.org_id === params.orgId);
    if (!card) throw new Error('Card not found in tenant');

    if (params.idempotencyKey) {
      const existing = this.db.ledger_entries.find(
        (e) => e.org_id === params.orgId && e.idempotency_key === params.idempotencyKey,
      );
      if (existing) {
        return { duplicate: true, entry: existing, card, triggeredMessages: [] };
      }
    }

    if (card.status !== 'active') throw new Error(`Card is ${card.status}`);

    const program = this.db.programs.find((p) => p.id === card.program_id && p.org_id === params.orgId);
    if (!program) throw new Error('Program not found');

    const nowIso = new Date().toISOString();
    const todayKey = nowIso.slice(0, 10);

    // Program anti-fraud rules
    if (params.entryType === 'earn' && !params.bypassCooldown) {
      if (program.require_amount && (!params.spendMinor || params.spendMinor <= 0)) {
        throw new Error('Spend amount is required for this program');
      }
      if (program.max_earns_per_day !== null) {
        const todayCount = this.db.ledger_entries.filter(
          (e) =>
            e.org_id === params.orgId &&
            e.card_id === card.id &&
            e.entry_type === 'earn' &&
            e.created_at.slice(0, 10) === todayKey,
        ).length;
        if (todayCount >= program.max_earns_per_day) {
          throw new Error(`Daily earn limit reached (${program.max_earns_per_day}/day)`);
        }
      }
      if (card.last_activity_at && program.min_seconds_between_earns > 0) {
        const elapsedSec = Math.floor((Date.now() - new Date(card.last_activity_at).getTime()) / 1000);
        if (elapsedSec >= 0 && elapsedSec < program.min_seconds_between_earns) {
          const waitSec = program.min_seconds_between_earns - elapsedSec;
          const waitText = waitSec >= 60 ? `${Math.ceil(waitSec / 60)} min` : `${waitSec}s`;
          throw new Error(`Anti-fraud cooldown active: wait ${waitText} before next earn`);
        }
      }
    }

    const cur =
      params.unit === 'stamp'
        ? card.balance_stamps
        : params.unit === 'point'
          ? card.balance_points
          : card.balance_credit_minor;
    let nextBal = cur + params.amount;
    if (nextBal < 0) {
      throw new Error(`Insufficient ${params.unit} balance (have ${cur}, change ${params.amount})`);
    }

    const triggeredMessages: string[] = [];

    // Update card balances
    if (params.unit === 'stamp') {
      card.balance_stamps = nextBal;
      if (params.amount > 0 && (params.entryType === 'earn' || params.entryType === 'bonus')) {
        card.lifetime_stamps += params.amount;
      }
      // Stamp round completion & reward issuance
      const reqStamps = program.stamps_required || 0;
      if (params.entryType === 'earn' && reqStamps > 0 && card.balance_stamps >= reqStamps) {
        if (program.repeatable) {
          const rounds = Math.floor(card.balance_stamps / reqStamps);
          card.balance_stamps = card.balance_stamps % reqStamps;
          nextBal = card.balance_stamps;
          card.rounds_completed += rounds;
          // Auto-issue reward coupon
          if (program.config.reward_id) {
            for (let r = 0; r < rounds; r++) {
              this.db.coupons.push({
                id: crypto.randomUUID(),
                org_id: params.orgId,
                template_id: null,
                reward_id: program.config.reward_id,
                customer_id: card.customer_id,
                card_id: card.id,
                campaign_id: null,
                code: `RWD-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
                status: 'issued',
                reason: 'reward_redemption',
                issued_at: nowIso,
                expires_at: isoDaysAgo(-30),
                redeemed_at: null,
                redeemed_location_id: null,
                redeemed_by_user_id: null,
                redeemed_scanner_id: null,
              });
            }
          }
          triggeredMessages.push(`Round completed (+${rounds} reward coupon issued).`);
        }
      }
      // Mid-round milestones
      if (params.entryType === 'earn') {
        const milestones = this.db.program_milestones.filter((m) => m.program_id === program.id);
        for (const ms of milestones) {
          if (ms.threshold < (program.stamps_required || 999) && nextBal === ms.threshold) {
            triggeredMessages.push(`Milestone ${ms.threshold}: ${ms.label || 'Perk unlocked'}.`);
          }
        }
      }
    } else if (params.unit === 'point') {
      card.balance_points = nextBal;
      if (params.amount > 0 && (params.entryType === 'earn' || params.entryType === 'bonus')) {
        card.lifetime_points += params.amount;
      }
      const tiers = this.db.program_tiers
        .filter((t) => t.program_id === program.id)
        .slice()
        .sort((a, b) => b.threshold - a.threshold);
      if (tiers.length > 0) {
        const matched = tiers.find((t) => card.balance_points >= t.threshold);
        if (matched && matched.id !== card.current_tier_id) {
          card.current_tier_id = matched.id;
          triggeredMessages.push(`Tier upgraded to ${matched.name}!`);
        }
      }
    } else {
      card.balance_credit_minor = nextBal;
    }

    if (params.spendMinor && params.spendMinor > 0) {
      card.lifetime_spend_minor += params.spendMinor;
    }
    card.last_activity_at = nowIso;
    card.updated_at = nowIso;

    // Create visit row for counter interactions
    let visitId: string | null = null;
    if (params.entryType === 'earn' || params.entryType === 'redeem') {
      visitId = crypto.randomUUID();
      this.db.visits.push({
        id: visitId,
        org_id: params.orgId,
        customer_id: card.customer_id,
        location_id: params.locationId ?? null,
        scanner_id: params.scannerId ?? null,
        staff_user_id: params.staffUserId ?? null,
        source: params.source,
        spend_minor: params.spendMinor ?? null,
        currency: this.getOrg(params.orgId).default_currency,
        pos_ref: null,
        occurred_at: nowIso,
        metadata: {},
      });
      const cust = this.db.customers.find((c) => c.id === card.customer_id);
      if (cust) {
        cust.total_visits += 1;
        cust.last_visit_at = nowIso;
        if (params.spendMinor && params.spendMinor > 0) {
          cust.total_spend_minor += params.spendMinor;
        }
      }
    }

    const entry: LedgerEntry = {
      id: this.db._seq.ledger_id++,
      org_id: params.orgId,
      card_id: card.id,
      program_id: card.program_id,
      visit_id: visitId,
      unit: params.unit,
      entry_type: params.entryType,
      amount: params.amount,
      balance_after: nextBal,
      source: params.source,
      location_id: params.locationId ?? null,
      scanner_id: params.scannerId ?? null,
      staff_user_id: params.staffUserId ?? null,
      reward_id: params.rewardId ?? null,
      coupon_id: params.couponId ?? null,
      reverses_entry_id: params.reversesEntryId ?? null,
      reason: params.reason || null,
      idempotency_key: params.idempotencyKey || null,
      metadata: { spend_minor: params.spendMinor || 0 },
      created_at: nowIso,
    };

    this.db.ledger_entries.push(entry);

    // Update wallet pass tags
    this.db.wallet_passes
      .filter((w) => w.card_id === card.id)
      .forEach((w) => {
        w.last_updated_tag = `e-${entry.id}`;
      });

    // Update daily_stats rollup
    let stat = this.db.daily_stats.find(
      (s) => s.org_id === params.orgId && s.stat_date === todayKey && s.location_id === null && s.program_id === null,
    );
    if (!stat) {
      stat = {
        id: this.db._seq.daily_stat_id++,
        org_id: params.orgId,
        stat_date: todayKey,
        location_id: null,
        program_id: null,
        new_customers: 0,
        new_cards: 0,
        active_cards: this.db.cards.filter((c) => c.org_id === params.orgId && c.status === 'active').length,
        visits: 0,
        returning_visits: 0,
        stamps_issued: 0,
        points_issued: 0,
        rewards_redeemed: 0,
        coupons_issued: 0,
        coupons_redeemed: 0,
        spend_minor: 0,
        messages_sent: 0,
        reviews_requested: 0,
        wallet_installs: 0,
      };
      this.db.daily_stats.push(stat);
    }
    if (params.entryType === 'earn') {
      stat.visits += 1;
      stat.returning_visits += 1;
      stat.spend_minor += params.spendMinor || 0;
      if (params.unit === 'stamp') stat.stamps_issued += Math.max(0, params.amount);
      if (params.unit === 'point') stat.points_issued += Math.max(0, params.amount);
    } else if (params.entryType === 'redeem') {
      stat.rewards_redeemed += 1;
    }

    this.persist();
    return { duplicate: false, entry, card, triggeredMessages };
  }

  public reverseLedgerEntry(orgId: string, entryId: number, staffUserId: string | null) {
    const orig = this.db.ledger_entries.find((e) => e.id === entryId && e.org_id === orgId);
    if (!orig) throw new Error('Ledger entry not found');
    if (orig.entry_type === 'reversal') throw new Error('Cannot reverse a reversal entry');
    const already = this.db.ledger_entries.find((e) => e.org_id === orgId && e.reverses_entry_id === orig.id);
    if (already) throw new Error('Entry has already been reversed');

    return this.postLedgerEntry({
      orgId,
      cardId: orig.card_id,
      unit: orig.unit,
      entryType: 'reversal',
      amount: -orig.amount,
      source: 'scanner_app',
      locationId: orig.location_id,
      scannerId: orig.scanner_id,
      staffUserId,
      reversesEntryId: orig.id,
      reason: `Reversal of entry #${orig.id}${orig.reason ? `: ${orig.reason}` : ''}`,
      idempotencyKey: `reverse-${orig.id}`,
      bypassCooldown: true,
    });
  }

  public verifyMemberPin(orgId: string, pin: string) {
    const members = this.db.org_members.filter((m) => m.org_id === orgId);
    for (const m of members) {
      const user = this.db.users.find((u) => u.id === m.user_id && !u.disabled_at);
      if (user && verifyPin(pin, m.pin_hash)) {
        user.last_login_at = new Date().toISOString();
        this.persist();
        const { pin_hash: _s, ...safeMember } = m;
        return { member: safeMember, user };
      }
    }
    return null;
  }

  public findCardByMemberCode(orgId: string, memberCode: string) {
    const normalized = memberCode.trim().toUpperCase();
    const card = this.db.cards.find((c) => c.org_id === orgId && c.member_code.toUpperCase() === normalized);
    if (!card) return null;
    const customer = this.db.customers.find((c) => c.id === card.customer_id);
    const program = this.db.programs.find((p) => p.id === card.program_id);
    const design = this.db.card_designs.find((d) => d.id === card.design_id || (d.program_id === card.program_id && d.is_default));
    const passes = this.db.wallet_passes.filter((w) => w.card_id === card.id);
    const tiers = this.db.program_tiers.filter((t) => t.program_id === card.program_id);
    const coupons = this.db.coupons.filter((c) => c.customer_id === card.customer_id && c.org_id === orgId);
    const org = this.getOrg(orgId);
    const history = this.db.ledger_entries
      .filter((e) => e.org_id === orgId && e.card_id === card.id)
      .slice()
      .sort((a, b) => b.id - a.id);
    return { org, card, customer, program, design, passes, tiers, coupons, history };
  }

  public findCardGlobally(memberCode: string) {
    const normalized = memberCode.trim().toUpperCase();
    const card = this.db.cards.find((c) => c.member_code.toUpperCase() === normalized);
    if (!card) return null;
    return this.findCardByMemberCode(card.org_id, normalized);
  }

  public joinCustomer(params: {
    orgId: string;
    programId: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneE164: string;
    referralCode?: string;
    consents: { wallet_push: boolean; email: boolean; sms: boolean };
  }) {
    const org = this.getOrg(params.orgId);
    const program = this.db.programs.find((p) => p.id === params.programId && p.org_id === params.orgId);
    if (!program) throw new Error('Program not found');

    let referrer: Customer | undefined;
    if (params.referralCode?.trim()) {
      referrer = this.db.customers.find(
        (c) => c.org_id === params.orgId && c.referral_code.toUpperCase() === params.referralCode!.trim().toUpperCase(),
      );
    }

    const nowIso = new Date().toISOString();
    const existingCust = this.db.customers.find(
      (c) => c.org_id === params.orgId && c.email?.toLowerCase() === params.email.trim().toLowerCase() && !c.deleted_at,
    );

    const customer: Customer =
      existingCust || {
        id: crypto.randomUUID(),
        org_id: params.orgId,
        email: params.email.trim().toLowerCase(),
        phone_e164: params.phoneE164.trim() || null,
        first_name: params.firstName.trim(),
        last_name: params.lastName.trim() || null,
        nickname: `${params.firstName.trim()} ${params.lastName.trim().slice(0, 1)}`.trim(),
        birthday: null,
        locale: org.default_locale,
        referral_code: `${params.firstName.replace(/[^A-Za-z]/g, '').slice(0, 5).toUpperCase() || 'MEM'}${Math.floor(10 + Math.random() * 89)}`,
        referred_by_customer_id: referrer?.id ?? null,
        signup_source: 'qr',
        signup_location_id: this.db.locations.find((l) => l.org_id === params.orgId)?.id ?? null,
        custom_fields: {},
        email_opt_in: params.consents.email,
        sms_opt_in: params.consents.sms,
        whatsapp_opt_in: false,
        push_opt_in: params.consents.wallet_push,
        first_seen_at: nowIso,
        last_visit_at: null,
        total_visits: 0,
        total_spend_minor: 0,
        notes: null,
        deleted_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };

    if (!existingCust) {
      this.db.customers.push(customer);
      const todayKey = nowIso.slice(0, 10);
      const stat = this.db.daily_stats.find((d) => d.org_id === params.orgId && d.stat_date === todayKey && !d.location_id);
      if (stat) stat.new_customers += 1;
    }

    (['wallet_push', 'email', 'sms'] as const).forEach((ch) => {
      this.db.customer_consents.push({
        id: this.db._seq.consent_id++,
        org_id: params.orgId,
        customer_id: customer.id,
        channel: ch,
        granted: Boolean(params.consents[ch]),
        source: 'signup_form',
        created_at: nowIso,
      });
    });

    const design = this.db.card_designs.find((d) => d.program_id === program.id && d.is_default) || this.db.card_designs.find((d) => d.org_id === params.orgId);
    const memberCode = `PM-${org.slug.slice(0, 2).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`;
    const firstTier = this.db.program_tiers
      .filter((t) => t.program_id === program.id)
      .slice()
      .sort((a, b) => a.rank - b.rank)[0];

    const card: Card = {
      id: crypto.randomUUID(),
      org_id: params.orgId,
      customer_id: customer.id,
      program_id: program.id,
      design_id: design?.id ?? null,
      member_code: memberCode,
      status: 'active',
      balance_stamps: 0,
      balance_points: 0,
      balance_credit_minor: 0,
      lifetime_stamps: 0,
      lifetime_points: 0,
      lifetime_spend_minor: 0,
      rounds_completed: 0,
      current_tier_id: firstTier?.id ?? null,
      enrolled_location_id: customer.signup_location_id,
      enrolled_via: referrer ? 'invite' : 'qr',
      issued_at: nowIso,
      last_activity_at: null,
      expires_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    this.db.cards.push(card);

    this.db.wallet_passes.push(
      {
        id: crypto.randomUUID(),
        org_id: params.orgId,
        card_id: card.id,
        platform: 'apple',
        serial_number: `AP-${memberCode}`,
        auth_token: crypto.randomBytes(12).toString('hex'),
        pass_type_id: 'pass.cards.passmark.loyalty',
        last_updated_tag: 'v1',
        design_version: design?.current_version || 1,
        installed_at: nowIso,
        removed_at: null,
        created_at: nowIso,
      },
      {
        id: crypto.randomUUID(),
        org_id: params.orgId,
        card_id: card.id,
        platform: 'google',
        serial_number: `3388000000022901234.${memberCode.replace(/-/g, '_')}`,
        auth_token: null,
        pass_type_id: `3388000000022901234.${org.slug}`,
        last_updated_tag: 'v1',
        design_version: design?.current_version || 1,
        installed_at: nowIso,
        removed_at: null,
        created_at: nowIso,
      },
    );

    if (program.config.pass_layout === 'stamp' || program.type === 'stamp') {
      this.postLedgerEntry({
        orgId: params.orgId,
        cardId: card.id,
        unit: 'stamp',
        entryType: referrer ? 'bonus' : 'earn',
        amount: referrer ? 2 : 1,
        source: referrer ? 'referral' : 'system',
        reason: referrer ? `Welcome + referral bonus (${referrer.referral_code})` : 'Welcome join stamp',
        idempotencyKey: `join-${card.id}`,
        bypassCooldown: true,
      });
    } else if (program.config.pass_layout === 'points' || program.config.pass_layout === 'tier') {
      this.postLedgerEntry({
        orgId: params.orgId,
        cardId: card.id,
        unit: 'point',
        entryType: referrer ? 'bonus' : 'earn',
        amount: referrer ? 100 : 50,
        source: referrer ? 'referral' : 'system',
        reason: referrer ? `Welcome + referral bonus (${referrer.referral_code})` : 'Welcome bonus points',
        idempotencyKey: `join-${card.id}`,
        bypassCooldown: true,
      });
    } else if (program.config.pass_layout === 'multipass') {
      this.postLedgerEntry({
        orgId: params.orgId,
        cardId: card.id,
        unit: 'stamp',
        entryType: 'bonus',
        amount: program.stamps_required || 10,
        source: 'system',
        reason: 'Multipass bundle credits',
        idempotencyKey: `join-${card.id}`,
        bypassCooldown: true,
      });
    }

    if (referrer) {
      this.db.referrals.push({
        id: crypto.randomUUID(),
        org_id: params.orgId,
        program_id: program.id,
        referrer_customer_id: referrer.id,
        referred_customer_id: customer.id,
        status: 'rewarded',
        qualified_at: nowIso,
        referrer_coupon_id: null,
        referred_coupon_id: null,
        created_at: nowIso,
      });
      const refCard = this.db.cards.find((c) => c.org_id === params.orgId && c.customer_id === referrer!.id);
      if (refCard) {
        this.postLedgerEntry({
          orgId: params.orgId,
          cardId: refCard.id,
          unit: refCard.balance_points > 0 ? 'point' : 'stamp',
          entryType: 'bonus',
          amount: refCard.balance_points > 0 ? 100 : 1,
          source: 'referral',
          reason: `Referral reward for inviting ${customerDisplayName(customer)}`,
          idempotencyKey: `referrer-${card.id}`,
          bypassCooldown: true,
        });
      }
    }

    this.addAudit(params.orgId, null, 'card.issue', 'cards', card.id, `Issued card ${card.member_code} for ${customerDisplayName(customer)}`);
    this.persist();
    return { org, customer, card, program, design };
  }

  public createOnboardedOrg(input: {
    businessName: string;
    industryCode: string;
    currency: string;
    locationName: string;
    locationAddress: string;
    locationCity: string;
    templateCode: string;
    programName: string;
    passLayout: PassLayout;
    rewardTitle: string;
    targetValue: number;
    bgColor: string;
    fgColor: string;
    ownerName: string;
    ownerEmail: string;
    ownerPin: string;
  }) {
    const nowIso = new Date().toISOString();
    const orgId = crypto.randomUUID();
    const bizId = crypto.randomUUID();
    const slugBase = input.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shop';
    const slug = `${slugBase}-${Math.floor(100 + Math.random() * 899)}`;

    const starterPlan = this.db.plans.find((p) => p.code === 'starter')!;
    const tpl = this.db.design_templates.find((t) => t.code === input.templateCode || t.id === input.templateCode);

    const org: Organization = {
      id: orgId,
      name: input.businessName.trim(),
      slug,
      country_code: 'US',
      default_currency: input.currency || 'USD',
      timezone: 'UTC',
      default_locale: 'en',
      vat_number: null,
      status: 'active',
      parent_org_id: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const business: Business = {
      id: bizId,
      org_id: orgId,
      name: input.businessName.trim(),
      industry_code: input.industryCode || 'cafe',
      description: input.rewardTitle,
      brand_colors: { primary: input.bgColor, text: input.fgColor, label: '#C9A9AC' },
      website_url: null,
      social_links: {},
      default_locale: 'en',
      created_at: nowIso,
      updated_at: nowIso,
    };

    const subscription: Subscription = {
      id: crypto.randomUUID(),
      org_id: orgId,
      plan_id: starterPlan.id,
      status: 'trialing',
      interval: 'month',
      trial_ends_at: isoDaysAgo(-14),
      current_period_start: nowIso,
      current_period_end: isoDaysAgo(-14),
      cancel_at_period_end: false,
      stripe_customer_id: null,
      stripe_subscription_id: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const locId = crypto.randomUUID();
    const location: Location = {
      id: locId,
      org_id: orgId,
      business_id: bizId,
      name: input.locationName.trim(),
      address_line: input.locationAddress.trim(),
      city: input.locationCity.trim(),
      region: null,
      postal_code: null,
      country_code: 'US',
      latitude: null,
      longitude: null,
      geofence_radius_m: 150,
      timezone: 'UTC',
      opening_hours: {},
      phone: null,
      google_place_id: null,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const userId = crypto.randomUUID();
    const user: User = {
      id: userId,
      email: input.ownerEmail.trim().toLowerCase(),
      full_name: input.ownerName.trim(),
      locale: 'en',
      last_login_at: nowIso,
      disabled_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const member: OrgMemberRecord = {
      org_id: orgId,
      user_id: userId,
      role: 'owner',
      pin_hash: hashPin(input.ownerPin || '1234'),
      invited_at: nowIso,
      accepted_at: nowIso,
      user_email: user.email,
      user_full_name: user.full_name,
      location_ids: [],
    };

    const rewardId = crypto.randomUUID();
    const reward: Reward = {
      id: rewardId,
      org_id: orgId,
      name: input.rewardTitle.trim(),
      description: null,
      kind: 'free_item',
      discount_percent: null,
      value_minor: null,
      currency: org.default_currency,
      points_cost: input.passLayout === 'points' ? input.targetValue : null,
      valid_days: 30,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const programType: ProgramType =
      input.passLayout === 'points'
        ? 'points'
        : input.passLayout === 'tier'
          ? 'tiered_stamp'
          : input.passLayout === 'prepaid'
            ? 'cashback'
            : input.passLayout === 'membership'
              ? 'membership'
              : input.passLayout === 'multipass'
                ? 'reward_for_visit'
                : input.passLayout === 'coupon'
                  ? 'onboarding'
                  : 'stamp';

    const progId = crypto.randomUUID();
    const program: Program = {
      id: progId,
      org_id: orgId,
      business_id: bizId,
      name: input.programName.trim(),
      type: programType,
      status: 'active',
      description: input.rewardTitle.trim(),
      stamps_required: input.passLayout === 'stamp' || input.passLayout === 'multipass' ? input.targetValue || 8 : null,
      points_per_currency: input.passLayout === 'points' || input.passLayout === 'tier' ? 10 : null,
      cashback_percent: input.passLayout === 'prepaid' ? 10 : null,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: 600,
      max_earns_per_day: 4,
      allow_remote_stamp: true,
      require_amount: input.passLayout === 'points' || input.passLayout === 'tier',
      starts_at: null,
      ends_at: null,
      config: { reward_title: input.rewardTitle.trim(), reward_id: rewardId, pass_layout: input.passLayout, target_value: input.targetValue || 8 },
      created_by: userId,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const designId = crypto.randomUUID();
    const design: CardDesign = {
      id: designId,
      org_id: orgId,
      program_id: progId,
      name: `${input.programName.trim()} Card`,
      template_id: tpl?.id ?? null,
      layout: input.passLayout,
      status: 'published',
      current_version: 1,
      background_color: input.bgColor,
      foreground_color: input.fgColor,
      label_color: '#C9A9AC',
      stamp_icon_key: tpl?.config.stamp_icon || 'cup',
      overlay_key: tpl?.config.overlay || 'dots',
      label_text: {
        en: {
          logo: input.businessName.toUpperCase(),
          header: input.locationCity.toUpperCase(),
          footer: input.rewardTitle,
        },
      },
      back_fields: [],
      web_card_settings: { show_rewards: true, show_history: true },
      layout_mode: 'template',
      layout_config: {},
      is_default: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const dv: CardDesignVersion = {
      id: crypto.randomUUID(),
      org_id: orgId,
      design_id: designId,
      version: 1,
      snapshot: {
        name: design.name,
        layout: design.layout,
        background_color: input.bgColor,
        foreground_color: input.fgColor,
        label_color: '#C9A9AC',
        stamp_icon_key: design.stamp_icon_key || 'cup',
        overlay_key: design.overlay_key || 'dots',
        logo_text: input.businessName.toUpperCase(),
        header_label: input.locationCity.toUpperCase(),
        footer_note: input.rewardTitle,
        layout_mode: 'template',
        layout_config: {},
      },
      note: 'Onboarding initial publish',
      apply_to_existing: false,
      rollout_status: 'done',
      published_by: userId,
      published_at: nowIso,
    };

    this.db.organizations.push(org);
    this.db.businesses.push(business);
    this.db.subscriptions.push(subscription);
    this.db.locations.push(location);
    this.db.scanners.push({
      id: crypto.randomUUID(),
      org_id: orgId,
      location_id: locId,
      name: `${location.name} Scanner`,
      kind: 'app',
      hardware_uid: null,
      is_active: true,
      last_seen_at: nowIso,
      created_at: nowIso,
    });
    this.db.users.push(user);
    this.db.org_members.push(member);
    this.db.rewards.push(reward);
    this.db.programs.push(program);
    this.db.card_designs.push(design);
    this.db.card_design_versions.push(dv);
    this.db.app_profiles.push({
      business_id: bizId,
      org_id: orgId,
      slug,
      custom_domain: null,
      title: org.name,
      tagline: `Loyalty passes for ${location.name}.`,
      theme: { opening_hours: 'Mon-Sun 08:00-18:00', wifi_note: '' },
      show_reviews: true,
      show_stats: true,
      is_published: true,
    });
    this.db.qr_codes.push({
      id: crypto.randomUUID(),
      org_id: orgId,
      business_id: bizId,
      location_id: locId,
      purpose: 'join',
      program_id: progId,
      short_code: `J${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      target_url: `/?view=join&org=${orgId}&program=${progId}`,
      material: 'sign',
      scan_count: 0,
      created_at: nowIso,
    });
    this.addAudit(orgId, userId, 'org.create', 'organizations', orgId, `Onboarded ${org.name} with ${program.name}`);
    this.persist();
    return { org, business, location, program, design, designVersion: dv };
  }

  public createProgramAndDesign(
    orgId: string,
    payload: {
      name: string;
      passLayout: PassLayout;
      stampsRequired: number;
      rewardTitle: string;
      pointsPerCurrency: number;
      requireAmount: boolean;
      maxEarnsPerDay: number;
      cooldownSeconds: number;
    },
  ) {
    const activeDesigns = this.db.card_designs.filter((d) => d.org_id === orgId && d.status !== 'archived').length;
    const { plan } = this.getLiveSubscription(orgId);
    this.assertPlanLimit(
      orgId,
      'max_card_designs',
      activeDesigns,
      plan.code === 'free' ? 'starter' : plan.code === 'starter' ? 'growth' : 'scale',
      `Card design limit reached (${this.orgEntitlementInt(orgId, 'max_card_designs')} on your plan).`,
    );

    const nowIso = new Date().toISOString();
    const biz = this.db.businesses.find((b) => b.org_id === orgId)!;
    const rewardId = crypto.randomUUID();
    this.db.rewards.push({
      id: rewardId,
      org_id: orgId,
      name: payload.rewardTitle,
      description: null,
      kind: 'free_item',
      discount_percent: null,
      value_minor: null,
      currency: this.getOrg(orgId).default_currency,
      points_cost: null,
      valid_days: 30,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    });

    const progType: ProgramType =
      payload.passLayout === 'points'
        ? 'points'
        : payload.passLayout === 'tier'
          ? 'tiered_stamp'
          : payload.passLayout === 'prepaid'
            ? 'cashback'
            : payload.passLayout === 'membership'
              ? 'membership'
              : payload.passLayout === 'multipass'
                ? 'reward_for_visit'
                : payload.passLayout === 'coupon'
                  ? 'onboarding'
                  : 'stamp';

    const progId = crypto.randomUUID();
    const program: Program = {
      id: progId,
      org_id: orgId,
      business_id: biz.id,
      name: payload.name,
      type: progType,
      status: 'active',
      description: payload.rewardTitle,
      stamps_required: payload.stampsRequired || 8,
      points_per_currency: payload.pointsPerCurrency || 10,
      cashback_percent: null,
      spend_threshold_minor: null,
      visits_threshold: null,
      fixed_discount_percent: null,
      points_expire_days: null,
      repeatable: true,
      max_rounds: null,
      min_seconds_between_earns: payload.cooldownSeconds,
      max_earns_per_day: payload.maxEarnsPerDay,
      allow_remote_stamp: true,
      require_amount: payload.requireAmount,
      starts_at: null,
      ends_at: null,
      config: { reward_title: payload.rewardTitle, reward_id: rewardId, pass_layout: payload.passLayout, target_value: payload.stampsRequired },
      created_by: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const designId = crypto.randomUUID();
    const design: CardDesign = {
      id: designId,
      org_id: orgId,
      program_id: progId,
      name: `${payload.name} Design`,
      template_id: null,
      layout: payload.passLayout,
      status: 'published',
      current_version: 1,
      background_color: '#0B0B0B',
      foreground_color: '#FAF4F2',
      label_color: '#C9A9AC',
      stamp_icon_key: 'cup',
      overlay_key: 'dots',
      label_text: { en: { logo: this.getOrg(orgId).name.toUpperCase(), header: payload.passLayout.toUpperCase(), footer: payload.rewardTitle } },
      back_fields: [],
      web_card_settings: { show_rewards: true, show_history: true },
      layout_mode: 'template',
      layout_config: {},
      is_default: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    this.db.programs.push(program);
    this.db.card_designs.push(design);
    this.db.card_design_versions.push({
      id: crypto.randomUUID(),
      org_id: orgId,
      design_id: designId,
      version: 1,
      snapshot: {
        name: design.name,
        layout: design.layout,
        background_color: '#0B0B0B',
        foreground_color: '#FAF4F2',
        label_color: '#C9A9AC',
        stamp_icon_key: 'cup',
        overlay_key: 'dots',
        logo_text: this.getOrg(orgId).name.toUpperCase(),
        header_label: payload.passLayout.toUpperCase(),
        footer_note: payload.rewardTitle,
        layout_mode: 'template',
        layout_config: {},
      },
      note: 'Initial creation',
      apply_to_existing: false,
      rollout_status: 'done',
      published_by: null,
      published_at: nowIso,
    });

    this.addAudit(orgId, null, 'program.create', 'programs', progId, `Created program ${program.name} (${design.layout})`);
    this.persist();
    return { program, design };
  }

  public publishCardDesignVersion(
    orgId: string,
    input: {
      designId: string;
      layoutMode: DesignLayoutMode;
      bgColor: string;
      fgColor: string;
      labelColor: string;
      logoText: string;
      headerLabel: string;
      footerNote: string;
      overlayKey: string;
      stampIconKey: string;
      layoutConfig: CardDesign['layout_config'];
      applyToExisting: boolean;
    },
  ) {
    // Mirrors SQL enforce_design_entitlements trigger
    if (input.layoutMode === 'custom') {
      this.assertEntitlementBool(orgId, 'custom_layout', 'scale', 'Custom card layouts are not included in your plan (Scale plan required).');
    }

    const design = this.db.card_designs.find((d) => d.id === input.designId && d.org_id === orgId);
    if (!design) throw new Error('Card design not found');

    const nowIso = new Date().toISOString();
    const nextVersion = design.current_version + 1;

    design.layout_mode = input.layoutMode;
    design.background_color = input.bgColor;
    design.foreground_color = input.fgColor;
    design.label_color = input.labelColor;
    design.overlay_key = input.overlayKey;
    design.stamp_icon_key = input.stampIconKey;
    design.label_text = {
      en: {
        logo: input.logoText,
        header: input.headerLabel,
        footer: input.footerNote,
      },
    };
    // Preserve layout_config if supplied
    if (Object.keys(input.layoutConfig || {}).length > 0) {
      design.layout_config = input.layoutConfig;
    }
    design.current_version = nextVersion;
    design.status = 'published';
    design.updated_at = nowIso;

    const ver: CardDesignVersion = {
      id: crypto.randomUUID(),
      org_id: orgId,
      design_id: design.id,
      version: nextVersion,
      snapshot: {
        name: design.name,
        layout: design.layout,
        background_color: input.bgColor,
        foreground_color: input.fgColor,
        label_color: input.labelColor,
        stamp_icon_key: input.stampIconKey,
        overlay_key: input.overlayKey,
        logo_text: input.logoText,
        header_label: input.headerLabel,
        footer_note: input.footerNote,
        layout_mode: design.layout_mode,
        layout_config: design.layout_config,
      },
      note: input.applyToExisting ? 'Published & applied to existing wallet passes' : 'Published for new cards',
      apply_to_existing: input.applyToExisting,
      rollout_status: input.applyToExisting ? 'done' : 'not_requested',
      published_by: null,
      published_at: nowIso,
    };

    this.db.card_design_versions.push(ver);

    let updatedCardsCount = 0;
    if (input.applyToExisting) {
      const affectedCardIds = new Set(
        this.db.cards.filter((c) => c.org_id === orgId && (c.design_id === design.id || c.program_id === design.program_id)).map((c) => c.id),
      );
      this.db.wallet_passes
        .filter((w) => affectedCardIds.has(w.card_id))
        .forEach((w) => {
          w.design_version = nextVersion;
          w.last_updated_tag = `dv-${nextVersion}`;
        });
      updatedCardsCount = affectedCardIds.size;
    }

    this.addAudit(
      orgId,
      null,
      'design.publish',
      'card_design_versions',
      ver.id,
      `Published ${design.name} v${nextVersion}${input.applyToExisting ? ` and updated ${updatedCardsCount} wallet passes` : ''}`,
    );
    this.persist();
    return { design, designVersion: ver, updatedCardsCount };
  }

  public applyDesignVersionToCards(orgId: string, versionId: string) {
    const ver = this.db.card_design_versions.find((v) => v.id === versionId && v.org_id === orgId);
    if (!ver) throw new Error('Design version not found');
    const design = this.db.card_designs.find((d) => d.id === ver.design_id && d.org_id === orgId);
    if (!design) throw new Error('Card design not found');

    ver.apply_to_existing = true;
    ver.rollout_status = 'done';
    design.current_version = ver.version;
    design.background_color = ver.snapshot.background_color;
    design.foreground_color = ver.snapshot.foreground_color;
    design.label_color = ver.snapshot.label_color;
    design.stamp_icon_key = ver.snapshot.stamp_icon_key;
    design.overlay_key = ver.snapshot.overlay_key;

    const affectedIds = new Set(
      this.db.cards.filter((c) => c.org_id === orgId && (c.design_id === design.id || c.program_id === design.program_id)).map((c) => c.id),
    );
    this.db.wallet_passes
      .filter((w) => affectedIds.has(w.card_id))
      .forEach((w) => {
        w.design_version = ver.version;
        w.last_updated_tag = `dv-${ver.version}`;
      });

    this.addAudit(orgId, null, 'design.apply', 'card_design_versions', ver.id, `Applied v${ver.version} to ${affectedIds.size} cards`);
    this.persist();
    return { updatedCardsCount: affectedIds.size };
  }

  public sendCampaign(orgId: string, campaignId: string) {
    this.assertEntitlementBool(orgId, 'campaigns', 'growth', 'Campaigns & automations require the Growth plan.');
    const cmp = this.db.campaigns.find((c) => c.id === campaignId && c.org_id === orgId);
    if (!cmp) throw new Error('Campaign not found');

    const nowIso = new Date().toISOString();
    let targets = this.db.customers.filter((c) => c.org_id === orgId && !c.deleted_at);
    if (cmp.segment_id) {
      const segIds = new Set(this.db.segment_members.filter((sm) => sm.segment_id === cmp.segment_id).map((sm) => sm.customer_id));
      if (segIds.size > 0) targets = targets.filter((c) => segIds.has(c.id));
    }

    let delivered = 0;
    let skipped = 0;

    for (const cust of targets) {
      const consented =
        cmp.channel === 'wallet_push'
          ? cust.push_opt_in
          : cmp.channel === 'email'
            ? cust.email_opt_in
            : cmp.channel === 'sms'
              ? cust.sms_opt_in
              : false;

      if (consented) delivered += 1;
      else skipped += 1;

      this.db.message_deliveries.push({
        id: this.db._seq.delivery_id++,
        org_id: orgId,
        campaign_id: cmp.id,
        customer_id: cust.id,
        card_id: this.db.cards.find((c) => c.customer_id === cust.id && c.org_id === orgId)?.id ?? null,
        template_id: cmp.template_id,
        channel: cmp.channel,
        status: consented ? 'delivered' : 'failed',
        provider_message_id: consented ? `msg_${crypto.randomBytes(4).toString('hex')}` : null,
        error: consented ? null : `Skipped: customer opted out of ${cmp.channel}`,
        cost_minor: 0,
        queued_at: nowIso,
        sent_at: consented ? nowIso : null,
        delivered_at: consented ? nowIso : null,
        opened_at: null,
        clicked_at: null,
      });
    }

    cmp.status = cmp.kind === 'one_off' ? 'done' : 'running';
    cmp.updated_at = nowIso;
    this.addAudit(orgId, null, 'campaign.send', 'campaigns', cmp.id, `Dispatched "${cmp.name}": ${delivered} delivered, ${skipped} skipped (opt-out)`);
    this.persist();
    return { campaign: cmp, delivered, skipped };
  }

  public createCampaign(
    orgId: string,
    payload: {
      name: string;
      kind: 'one_off' | 'automation';
      trigger: Campaign['trigger'];
      channel: ChannelType;
      segmentId: string | null;
      subject: string;
      body: string;
      sendWindowFrom: string;
      sendWindowTo: string;
      cooldownDays: number;
    },
  ) {
    this.assertEntitlementBool(orgId, 'campaigns', 'growth', 'Campaigns & automations require the Growth plan.');
    const nowIso = new Date().toISOString();
    const tplId = crypto.randomUUID();
    this.db.message_templates.push({
      id: tplId,
      org_id: orgId,
      name: payload.name,
      channel: payload.channel,
      locale: 'en',
      subject: payload.subject,
      body: payload.body,
      cta_url: null,
      created_at: nowIso,
      updated_at: nowIso,
    });
    const cmp: Campaign = {
      id: crypto.randomUUID(),
      org_id: orgId,
      business_id: this.db.businesses.find((b) => b.org_id === orgId)?.id ?? null,
      name: payload.name,
      kind: payload.kind,
      trigger: payload.kind === 'automation' ? payload.trigger || 'win_back' : null,
      trigger_config: {},
      channel: payload.channel,
      fallback_channel: 'email',
      template_id: tplId,
      coupon_template_id: null,
      segment_id: payload.segmentId,
      program_id: null,
      status: 'draft',
      scheduled_at: null,
      send_window: { from: payload.sendWindowFrom, to: payload.sendWindowTo },
      recurrence: null,
      cooldown_days: payload.cooldownDays,
      audience_estimate: null,
      created_by: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.db.campaigns.push(cmp);
    this.persist();
    return cmp;
  }

  public replyToConversation(orgId: string, conversationId: string, body: string, staffUserId: string | null) {
    const conv = this.db.conversations.find((c) => c.id === conversationId && c.org_id === orgId);
    if (!conv) throw new Error('Conversation not found');
    const cust = this.db.customers.find((c) => c.id === conv.customer_id);
    const hasConsent =
      conv.channel === 'wallet_push' ? cust?.push_opt_in : conv.channel === 'email' ? cust?.email_opt_in : cust?.sms_opt_in;
    if (!hasConsent) throw new Error(`Customer has opted out of ${conv.channel}.`);

    const nowIso = new Date().toISOString();
    const msg: ConversationMessage = {
      id: this.db._seq.conv_msg_id++,
      conversation_id: conv.id,
      direction: 'out',
      body,
      sent_by_user_id: staffUserId,
      created_at: nowIso,
      read_at: nowIso,
    };
    this.db.conversation_messages.push(msg);
    conv.last_message_at = nowIso;
    this.persist();
    return { conv, msg };
  }

  public processDataRequest(orgId: string, customerId: string, kind: 'export' | 'erase') {
    const customer = this.db.customers.find((c) => c.id === customerId && c.org_id === orgId);
    if (!customer) throw new Error('Customer not found');
    const nowIso = new Date().toISOString();

    const dr: DataRequest = {
      id: crypto.randomUUID(),
      org_id: orgId,
      customer_id: customerId,
      kind,
      status: 'done',
      requested_at: nowIso,
      completed_at: nowIso,
    };
    this.db.data_requests.push(dr);

    if (kind === 'export') {
      const exportBundle = {
        exported_at: nowIso,
        customer,
        consents: this.db.customer_consents.filter((c) => c.customer_id === customerId && c.org_id === orgId),
        cards: this.db.cards.filter((c) => c.customer_id === customerId && c.org_id === orgId),
        ledger_entries: this.db.ledger_entries.filter((e) =>
          this.db.cards.some((c) => c.id === e.card_id && c.customer_id === customerId),
        ),
      };
      this.addAudit(orgId, null, 'gdpr.export', 'customers', customerId, `Exported GDPR bundle for ${customerDisplayName(customer)}`);
      this.persist();
      return { request: dr, exportBundle };
    }

    // GDPR anonymize while keeping immutable ledger_entries
    customer.first_name = 'Erased';
    customer.last_name = customer.id.slice(0, 6);
    customer.nickname = `Erased-${customer.id.slice(0, 4)}`;
    customer.email = null;
    customer.phone_e164 = null;
    customer.email_opt_in = false;
    customer.sms_opt_in = false;
    customer.push_opt_in = false;
    customer.deleted_at = nowIso;
    this.db.cards
      .filter((c) => c.customer_id === customerId && c.org_id === orgId)
      .forEach((c) => {
        c.status = 'blocked';
      });
    this.addAudit(orgId, null, 'gdpr.erase', 'customers', customerId, `Anonymized customer ${customerId} & blocked cards`);
    this.persist();
    return { request: dr, exportBundle: null };
  }

  public addLocation(orgId: string, payload: { name: string; addressLine: string; city: string; googleReviewUrl?: string }) {
    const existing = this.db.locations.filter((l) => l.org_id === orgId);
    const { plan } = this.getLiveSubscription(orgId);
    this.assertPlanLimit(
      orgId,
      'max_locations',
      existing.length,
      plan.code === 'free' ? 'starter' : plan.code === 'starter' ? 'growth' : 'scale',
      `Location limit reached (${this.orgEntitlementInt(orgId, 'max_locations')} on your plan).`,
    );

    const nowIso = new Date().toISOString();
    const biz = this.db.businesses.find((b) => b.org_id === orgId)!;
    const loc: Location = {
      id: crypto.randomUUID(),
      org_id: orgId,
      business_id: biz.id,
      name: payload.name.trim(),
      address_line: payload.addressLine.trim(),
      city: payload.city.trim(),
      region: null,
      postal_code: null,
      country_code: 'US',
      latitude: null,
      longitude: null,
      geofence_radius_m: 150,
      timezone: 'UTC',
      opening_hours: {},
      phone: null,
      google_place_id: null,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.db.locations.push(loc);
    if (payload.googleReviewUrl?.trim()) {
      this.db.review_settings.push({
        location_id: loc.id,
        org_id: orgId,
        review_url: payload.googleReviewUrl.trim(),
        trigger_event: 'second_visit',
        trigger_n: null,
        only_if_happy: true,
        is_enabled: true,
      });
    }
    this.addAudit(orgId, null, 'location.create', 'locations', loc.id, `Added location ${loc.name}`);
    this.persist();
    return loc;
  }

  public addStaffMember(orgId: string, payload: { fullName: string; email: string; role: MemberRole; locationId: string | null; pin: string }) {
    const existingCount = this.db.org_members.filter((m) => m.org_id === orgId).length;
    const { plan } = this.getLiveSubscription(orgId);
    this.assertPlanLimit(
      orgId,
      'max_staff_users',
      existingCount,
      plan.code === 'free' ? 'starter' : plan.code === 'starter' ? 'growth' : 'scale',
      `Staff user limit reached (${this.orgEntitlementInt(orgId, 'max_staff_users')} on your plan).`,
    );

    const nowIso = new Date().toISOString();
    const userId = crypto.randomUUID();
    const user: User = {
      id: userId,
      email: payload.email.trim().toLowerCase(),
      full_name: payload.fullName.trim(),
      locale: 'en',
      last_login_at: null,
      disabled_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    const member: OrgMemberRecord = {
      org_id: orgId,
      user_id: userId,
      role: payload.role,
      pin_hash: hashPin(payload.pin),
      invited_at: nowIso,
      accepted_at: nowIso,
      user_email: user.email,
      user_full_name: user.full_name,
      location_ids: payload.locationId ? [payload.locationId] : [],
    };
    this.db.users.push(user);
    this.db.org_members.push(member);
    this.addAudit(orgId, null, 'member.invite', 'org_members', userId, `Added staff ${user.full_name} (${member.role})`);
    this.persist();
    const { pin_hash: _s, ...safe } = member;
    return safe;
  }

  public createCoupon(orgId: string, payload: { code: string; name: string; terms: string; daysValid: number }) {
    this.assertEntitlementBool(orgId, 'coupons', 'starter', 'Coupons require the Starter plan or above.');
    const nowIso = new Date().toISOString();
    const biz = this.db.businesses.find((b) => b.org_id === orgId)!;
    const rewardId = this.db.rewards.find((r) => r.org_id === orgId)?.id || crypto.randomUUID();

    const tpl: CouponTemplate = {
      id: crypto.randomUUID(),
      org_id: orgId,
      business_id: biz.id,
      reward_id: rewardId,
      name: payload.name,
      audience: 'all',
      segment_id: null,
      valid_days: payload.daysValid,
      valid_from: nowIso,
      valid_until: isoDaysAgo(-payload.daysValid),
      days_of_week: null,
      start_time: null,
      end_time: null,
      requires_purchase: false,
      single_use: true,
      max_issued: 200,
      share_slug: payload.code.toLowerCase(),
      terms: payload.terms,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const firstCust = this.db.customers.find((c) => c.org_id === orgId && !c.deleted_at);
    const coupon: Coupon = {
      id: crypto.randomUUID(),
      org_id: orgId,
      template_id: tpl.id,
      reward_id: rewardId,
      customer_id: firstCust?.id || 'unassigned',
      card_id: this.db.cards.find((c) => c.customer_id === firstCust?.id)?.id ?? null,
      campaign_id: null,
      code: payload.code.trim().toUpperCase(),
      status: 'issued',
      reason: 'manual',
      issued_at: nowIso,
      expires_at: isoDaysAgo(-payload.daysValid),
      redeemed_at: null,
      redeemed_location_id: null,
      redeemed_by_user_id: null,
      redeemed_scanner_id: null,
    };

    this.db.coupon_templates.push(tpl);
    this.db.coupons.push(coupon);
    this.addAudit(orgId, null, 'coupon.create', 'coupons', coupon.id, `Created coupon ${coupon.code}`);
    this.persist();
    return { template: tpl, coupon };
  }

  public redeemCouponByCode(orgId: string, code: string, staffUserId: string | null, locationId: string | null) {
    const cpn = this.db.coupons.find((c) => c.org_id === orgId && c.code.toUpperCase() === code.trim().toUpperCase());
    if (!cpn) throw new Error(`Coupon ${code} not found`);
    if (cpn.status !== 'issued') throw new Error(`Coupon is ${cpn.status}`);
    if (cpn.expires_at && new Date(cpn.expires_at).getTime() < Date.now()) throw new Error('Coupon has expired');
    cpn.status = 'redeemed';
    cpn.redeemed_at = new Date().toISOString();
    cpn.redeemed_by_user_id = staffUserId;
    cpn.redeemed_location_id = locationId;
    this.addAudit(orgId, staffUserId, 'coupon.redeem', 'coupons', cpn.id, `Redeemed coupon ${cpn.code}`);
    this.persist();
    return cpn;
  }

  public submitReview(orgId: string, input: { customerId: string; locationId: string | null; rating: number; comment: string }) {
    const { plan } = this.getLiveSubscription(orgId);
    const hasPaidReviews = plan.code !== 'free';
    const loc =
      this.db.locations.find((l) => l.id === input.locationId && l.org_id === orgId) ||
      this.db.locations.find((l) => l.org_id === orgId)!;
    const rs = this.db.review_settings.find((r) => r.location_id === loc.id && r.is_enabled);
    const routedToGoogle = Boolean(hasPaidReviews && rs?.review_url && (!rs.only_if_happy || input.rating >= 4));

    const rr: ReviewRequest = {
      id: crypto.randomUUID(),
      org_id: orgId,
      customer_id: input.customerId,
      location_id: loc.id,
      shown_via: 'card',
      requested_at: new Date().toISOString(),
      clicked_at: routedToGoogle ? new Date().toISOString() : null,
      internal_rating: input.rating,
    };
    this.db.review_requests.push(rr);
    this.persist();
    return { reviewRequest: rr, googleReviewUrl: routedToGoogle ? rs?.review_url || null : null };
  }

  public createBooking(orgId: string, input: { locationId: string; customerId: string; serviceId: string | null; partySize: number; startsAt: string; notes: string }) {
    const nowIso = new Date().toISOString();
    const starts = new Date(input.startsAt);
    const ends = new Date(starts.getTime() + 45 * 60_000);
    const b: Booking = {
      id: crypto.randomUUID(),
      org_id: orgId,
      location_id: input.locationId,
      customer_id: input.customerId,
      service_id: input.serviceId,
      resource_id: null,
      party_size: input.partySize,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      status: 'confirmed',
      source: 'app',
      notes: input.notes,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.db.bookings.push(b);
    this.persist();
    return b;
  }

  public updateBookingStatus(orgId: string, bookingId: string, status: Booking['status']) {
    const b = this.db.bookings.find((x) => x.id === bookingId && x.org_id === orgId);
    if (!b) throw new Error('Booking not found');
    b.status = status;
    b.updated_at = new Date().toISOString();
    this.persist();
    return b;
  }

  public createProduct(orgId: string, input: { name: string; kind: Product['kind']; priceMinor: number; description: string }) {
    const nowIso = new Date().toISOString();
    const org = this.getOrg(orgId);
    const biz = this.db.businesses.find((b) => b.org_id === orgId)!;
    const p: Product = {
      id: crypto.randomUUID(),
      org_id: orgId,
      business_id: biz.id,
      kind: input.kind,
      name: input.name,
      description: input.description,
      price_minor: input.priceMinor,
      currency: org.default_currency,
      credit_minor: input.kind === 'gift_card' ? input.priceMinor : null,
      uses_included: input.kind === 'prepaid_bundle' ? 10 : null,
      validity_days: 365,
      renew_interval: input.kind === 'membership' ? 'month' : null,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.db.products.push(p);
    this.persist();
    return p;
  }

  public createOrder(orgId: string, input: { productId: string; customerName: string; buyerEmail: string; paymentIntent?: string }) {
    const prod = this.db.products.find((p) => p.id === input.productId && p.org_id === orgId);
    if (!prod) throw new Error('Product not found');
    const nowIso = new Date().toISOString();
    const cust = this.db.customers.find((c) => c.org_id === orgId && c.email?.toLowerCase() === input.buyerEmail.trim().toLowerCase());
    const fee = Math.round(prod.price_minor * 0.0099);

    const order: Order = {
      id: crypto.randomUUID(),
      org_id: orgId,
      customer_id: cust?.id ?? null,
      buyer_email: input.buyerEmail.trim().toLowerCase(),
      status: 'paid',
      currency: prod.currency,
      subtotal_minor: prod.price_minor,
      platform_fee_minor: fee,
      total_minor: prod.price_minor,
      stripe_payment_intent: input.paymentIntent || `pi_pm_${crypto.randomBytes(6).toString('hex')}`,
      paid_at: nowIso,
      created_at: nowIso,
    };
    this.db.orders.push(order);
    this.db.order_items.push({
      id: crypto.randomUUID(),
      order_id: order.id,
      product_id: prod.id,
      quantity: 1,
      unit_price_minor: prod.price_minor,
      recipient_name: input.customerName.trim(),
      recipient_email: input.buyerEmail.trim().toLowerCase(),
      gift_message: null,
    });

    if (prod.kind === 'gift_card') {
      this.db.gift_cards.push({
        id: crypto.randomUUID(),
        org_id: orgId,
        code: `GIFT${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        currency: prod.currency,
        initial_minor: prod.credit_minor || prod.price_minor,
        balance_minor: prod.credit_minor || prod.price_minor,
        status: 'active',
        purchaser_customer_id: cust?.id ?? null,
        recipient_customer_id: null,
        expires_at: isoDaysAgo(-365),
        created_at: nowIso,
      });
    }

    this.addAudit(orgId, null, 'order.paid', 'orders', order.id, `Paid order for ${prod.name}`);
    this.persist();
    return order;
  }

  public updateMiniApp(
    orgId: string,
    input: {
      title: string;
      tagline: string;
      openingHours: string;
      wifiNote: string;
      links?: { title: string; url: string }[];
      newPost?: { title: string; body: string };
    },
  ) {
    const biz = this.db.businesses.find((b) => b.org_id === orgId)!;
    let profile = this.db.app_profiles.find((p) => p.org_id === orgId);
    if (!profile) {
      profile = {
        business_id: biz.id,
        org_id: orgId,
        slug: this.getOrg(orgId).slug,
        custom_domain: null,
        title: input.title,
        tagline: input.tagline,
        theme: { opening_hours: input.openingHours, wifi_note: input.wifiNote },
        show_reviews: true,
        show_stats: true,
        is_published: true,
      };
      this.db.app_profiles.push(profile);
    } else {
      profile.title = input.title;
      profile.tagline = input.tagline;
      profile.theme = { opening_hours: input.openingHours, wifi_note: input.wifiNote };
    }

    if (input.links) {
      this.db.app_links = this.db.app_links.filter((l) => l.business_id !== biz.id);
      input.links.forEach((l, idx) => {
        this.db.app_links.push({
          id: crypto.randomUUID(),
          business_id: biz.id,
          kind: 'link',
          title: l.title,
          url: l.url,
          position: idx + 1,
          is_visible: true,
        });
      });
    }

    if (input.newPost && input.newPost.title.trim()) {
      const nowIso = new Date().toISOString();
      this.db.news_posts.push({
        id: crypto.randomUUID(),
        org_id: orgId,
        business_id: biz.id,
        title: input.newPost.title.trim(),
        body: input.newPost.body.trim(),
        published_at: nowIso,
        notify_customers: false,
        created_at: nowIso,
      });
    }

    this.persist();
    return {
      app_profile: profile,
      app_links: this.db.app_links.filter((l) => l.business_id === biz.id),
      news_posts: this.db.news_posts.filter((n) => n.org_id === orgId),
    };
  }

  public addWebhook(orgId: string, url: string, events: string[]) {
    this.assertEntitlementBool(orgId, 'api_access', 'growth', 'Webhooks & API access require the Growth plan.');
    const wh: WebhookEndpoint = {
      id: crypto.randomUUID(),
      org_id: orgId,
      url: url.trim(),
      secret_preview: `whsec_••••${crypto.randomBytes(2).toString('hex')}`,
      events,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    this.db.webhook_endpoints.push(wh);
    this.addAudit(orgId, null, 'webhook.create', 'webhook_endpoints', wh.id, `Added webhook ${wh.url}`);
    this.persist();
    return wh;
  }

  public testWebhook(orgId: string, webhookId: string) {
    const wh = this.db.webhook_endpoints.find((w) => w.id === webhookId && w.org_id === orgId);
    if (!wh) throw new Error('Webhook not found');
    const nowIso = new Date().toISOString();
    const delivery: WebhookDelivery = {
      id: this.db._seq.webhook_delivery_id++,
      endpoint_id: wh.id,
      event_type: 'webhook.ping',
      payload: { org_id: orgId, ping: true },
      response_code: 200,
      attempt: 1,
      delivered_at: nowIso,
      created_at: nowIso,
    };
    this.db.webhook_deliveries.push(delivery);
    this.persist();
    return delivery;
  }

  public updatePlan(orgId: string, planCode: PlanCode, interval: BillingInterval, addonCodes?: string[]) {
    const plan = this.db.plans.find((p) => p.code === planCode);
    if (!plan) throw new Error('Plan not found');

    let sub = this.db.subscriptions.find(
      (s) => s.org_id === orgId && (s.status === 'trialing' || s.status === 'active' || s.status === 'past_due'),
    );
    const nowIso = new Date().toISOString();
    if (!sub) {
      sub = {
        id: crypto.randomUUID(),
        org_id: orgId,
        plan_id: plan.id,
        status: 'active',
        interval,
        trial_ends_at: null,
        current_period_start: nowIso,
        current_period_end: isoDaysAgo(interval === 'year' ? -365 : -30),
        cancel_at_period_end: false,
        stripe_customer_id: null,
        stripe_subscription_id: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      this.db.subscriptions.push(sub);
    } else {
      sub.plan_id = plan.id;
      sub.interval = interval;
      sub.status = 'active';
      sub.updated_at = nowIso;
    }

    if (addonCodes) {
      this.db.subscription_addons = this.db.subscription_addons.filter((a) => a.subscription_id !== sub!.id);
      for (const code of addonCodes) {
        this.db.subscription_addons.push({
          id: crypto.randomUUID(),
          subscription_id: sub.id,
          addon_code: code,
          quantity: 1,
          unit_price_minor: 1500,
        });
      }
    }

    // Mirrors SQL trigger trg_subscriptions_downgrade -> downgrade_custom_layouts(orgId)
    const downgradedCount = this.downgradeCustomLayouts(orgId);
    this.addAudit(
      orgId,
      null,
      'subscription.update',
      'subscriptions',
      sub.id,
      `Switched to ${plan.name} (${interval})${downgradedCount > 0 ? ` — reverted ${downgradedCount} custom card design(s) to template while preserving layout_config` : ''}`,
    );
    this.persist();
    return { subscription: sub, plan, downgradedCount };
  }

  public importCustomersCsv(orgId: string, rows: { first_name: string; last_name: string; email: string; phone?: string }[]) {
    const nowIso = new Date().toISOString();
    let imported = 0;
    for (const r of rows) {
      if (!r.email) continue;
      const exists = this.db.customers.some(
        (c) => c.org_id === orgId && c.email?.toLowerCase() === r.email.trim().toLowerCase() && !c.deleted_at,
      );
      if (exists) continue;
      this.db.customers.push({
        id: crypto.randomUUID(),
        org_id: orgId,
        email: r.email.trim().toLowerCase(),
        phone_e164: r.phone?.trim() || null,
        first_name: r.first_name.trim(),
        last_name: r.last_name?.trim() || null,
        nickname: r.first_name.trim(),
        birthday: null,
        locale: 'en',
        referral_code: `IMP${Math.floor(100 + Math.random() * 899)}`,
        referred_by_customer_id: null,
        signup_source: 'import',
        signup_location_id: null,
        custom_fields: {},
        email_opt_in: false,
        sms_opt_in: false,
        whatsapp_opt_in: false,
        push_opt_in: true,
        first_seen_at: nowIso,
        last_visit_at: null,
        total_visits: 0,
        total_spend_minor: 0,
        notes: 'Imported via CSV',
        deleted_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      });
      imported += 1;
    }
    this.db.data_jobs.push({
      id: crypto.randomUUID(),
      org_id: orgId,
      direction: 'import',
      source: 'csv',
      entity: 'customers',
      status: 'done',
      rows_total: rows.length,
      rows_ok: imported,
      rows_failed: rows.length - imported,
      created_at: nowIso,
      finished_at: nowIso,
    });
    this.addAudit(orgId, null, 'customer.import', 'data_jobs', null, `Imported ${imported} customers via CSV`);
    this.persist();
    return { importedCount: imported };
  }
}

export const store = new StoreManager();
