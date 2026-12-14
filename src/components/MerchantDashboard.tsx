import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CreditCard,
  Download,
  FileText,
  History,
  Inbox,
  Layers,
  Lock,
  MapPin,
  Megaphone,
  Palette,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Ticket,
  Upload,
  Users,
  Webhook,
} from 'lucide-react';
import {
  exportQrPosterPng,
  exportQrPosterPrintPdf,
  formatDateTime,
  formatMoney,
  formatShortDate,
  getPublicOrigin,
} from '../lib/format.ts';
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
  type DailyStat,
  type DataJob,
  type DataRequest,
  type DesignLayoutMode,
  type GiftCard,
  type IntegrationConnection,
  type LedgerEntry,
  type Location,
  type MessageDelivery,
  type NewsPost,
  type Order,
  type OrgMemberRecord,
  type Organization,
  type PassLayout,
  type Plan,
  type PlanCode,
  type PlanEntitlement,
  type Product,
  type Program,
  type ProgramMilestone,
  type ProgramTier,
  type QrCodeRecord,
  type ReviewRequest,
  type ReviewSetting,
  type Reward,
  type Scanner,
  type Segment,
  type Service,
  type Subscription,
  type SubscriptionAddon,
  type Survey,
  type Tag,
  type WebhookDelivery,
  type WebhookEndpoint,
} from '../shared/types.ts';
import type { AppView } from './MarketingSite.tsx';
import { WalletPassPreview } from './WalletPassPreview.tsx';

type SectionId =
  | 'home'
  | 'customers'
  | 'programs'
  | 'designer'
  | 'coupons'
  | 'campaigns'
  | 'inbox'
  | 'reviews'
  | 'bookings'
  | 'shop'
  | 'miniapp'
  | 'qr'
  | 'staff'
  | 'webhooks'
  | 'imports'
  | 'billing'
  | 'audit';

interface DashboardSnapshot {
  org: Organization;
  business: Business;
  subscription: Subscription | null;
  plan: Plan;
  addons: SubscriptionAddon[];
  plans: Plan[];
  all_entitlements: PlanEntitlement[];
  entitlements: PlanEntitlement[];
  templates: unknown[];
  locations: Location[];
  scanners: Scanner[];
  members: OrgMemberRecord[];
  rewards: Reward[];
  programs: Program[];
  program_tiers: ProgramTier[];
  program_milestones: ProgramMilestone[];
  card_designs: CardDesign[];
  card_design_versions: CardDesignVersion[];
  customers: Customer[];
  customer_consents: CustomerConsent[];
  tags: Tag[];
  customer_tags: { customer_id: string; tag_id: string }[];
  segments: Segment[];
  data_requests: DataRequest[];
  cards: Card[];
  ledger_entries: LedgerEntry[];
  coupon_templates: CouponTemplate[];
  coupons: Coupon[];
  campaigns: Campaign[];
  message_deliveries: MessageDelivery[];
  conversations: Conversation[];
  conversation_messages: ConversationMessage[];
  review_settings: ReviewSetting[];
  review_requests: ReviewRequest[];
  surveys: Survey[];
  services: Service[];
  bookings: Booking[];
  products: Product[];
  orders: Order[];
  gift_cards: GiftCard[];
  app_profile: AppProfile;
  app_links: AppLink[];
  news_posts: NewsPost[];
  qr_codes: QrCodeRecord[];
  integration_connections: IntegrationConnection[];
  webhook_endpoints: WebhookEndpoint[];
  webhook_deliveries: WebhookDelivery[];
  data_jobs: DataJob[];
  daily_stats: DailyStat[];
  audit_log: AuditLog[];
  usage: {
    locations: number;
    card_designs: number;
    scanners: number;
    staff_users: number;
    active_cards: number;
  };
}

interface MerchantDashboardProps {
  orgId: string;
  merchantToken: string | null;
  onTokenChange: (orgId: string, token: string) => void;
  onNavigate: (view: AppView, params?: Record<string, string>) => void;
}

const NAV_ITEMS: { id: SectionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home & Stats', icon: Sparkles },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'programs', label: 'Programs', icon: Layers },
  { id: 'designer', label: 'Card Designer', icon: Palette },
  { id: 'coupons', label: 'Coupons', icon: Ticket },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'shop', label: 'Online Shop', icon: ShoppingBag },
  { id: 'miniapp', label: 'Mini-App', icon: Store },
  { id: 'qr', label: 'QR Posters', icon: QrCode },
  { id: 'staff', label: 'Staff & Sites', icon: MapPin },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'imports', label: 'CSV Import/Export', icon: Upload },
  { id: 'billing', label: 'Plan & Billing', icon: CreditCard },
  { id: 'audit', label: 'Audit Log', icon: History },
];

export const MerchantDashboard: React.FC<MerchantDashboardProps> = ({
  orgId,
  merchantToken,
  onTokenChange,
  onNavigate,
}) => {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [snap, setSnap] = useState<DashboardSnapshot | null>(null);
  const [section, setSection] = useState<SectionId>('home');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upgradePrompt, setUpgradePrompt] = useState<{ requiredPlan: PlanCode; message: string } | null>(null);
  const [hoveredStatIdx, setHoveredStatIdx] = useState<number | null>(null);

  // Customers state
  const [custQuery, setCustQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('all');
  const [selectedCustId, setSelectedCustId] = useState<string | null>(null);
  const [gdprExportJson, setGdprExportJson] = useState<string | null>(null);

  // Programs form
  const [newProgName, setNewProgName] = useState('Weekend Espresso Stamps');
  const [newProgLayout, setNewProgLayout] = useState<PassLayout>('stamp');
  const [newProgTarget, setNewProgTarget] = useState(8);
  const [newProgReward, setNewProgReward] = useState('Free Espresso or Matcha');

  // Designer state
  const [selectedDesignId, setSelectedDesignId] = useState<string>('');
  const [dLayoutMode, setDLayoutMode] = useState<DesignLayoutMode>('template');
  const [dBg, setDBg] = useState("#102836");
  const [dFg, setDFg] = useState("#F7F4EC");
  const [dLabelColor, setDLabelColor] = useState("#9DB3BF");
  const [dLogoText, setDLogoText] = useState('ROAST & CRUMB');
  const [dHeader, setDHeader] = useState('CROSBY · WEST VILLAGE');
  const [dFooter, setDFooter] = useState('Collect 8 stamps for any pour.');
  const [dOverlay, setDOverlay] = useState<'dots' | 'hatch' | 'grid' | 'solid'>('dots');
  const [dIcon, setDIcon] = useState<'cup' | 'star' | 'check' | 'ticket' | 'crown'>('cup');
  const [dShowTierBadge, setDShowTierBadge] = useState(true);
  const [dShowNextMilestone, setDShowNextMilestone] = useState(true);
  const [applyModalVersionId, setApplyModalVersionId] = useState<string | null>(null);

  // Coupons form
  const [cpnCode, setCpnCode] = useState('CRIMSON25');
  const [cpnName, setCpnName] = useState('Afternoon Espresso 25% Off');
  const [cpnTerms, setCpnTerms] = useState('Valid daily 2pm–5pm');

  // Campaigns form
  const [cmpName, setCmpName] = useState('Double Stamps Tuesday');
  const [cmpKind, setCmpKind] = useState<'one_off' | 'automation'>('one_off');
  const [cmpChannel, setCmpChannel] = useState<ChannelType>('wallet_push');
  const [cmpSegmentId, setCmpSegmentId] = useState<string>('');
  const [cmpSubject, setCmpSubject] = useState('2x Stamps Today Only');
  const [cmpBody, setCmpBody] = useState('Tap your wallet card at checkout before 6pm.');

  // Inbox reply
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [replyBody, setReplyBody] = useState('');

  // Bookings / Shop / Mini-app / Staff / Webhooks / Imports forms
  const [newLocName, setNewLocName] = useState('');
  const [newLocAddr, setNewLocAddr] = useState('');
  const [newLocCity, setNewLocCity] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('6789');

  const [newProdName, setNewProdName] = useState('');
  const [newProdKind, setNewProdKind] = useState<'gift_card' | 'membership' | 'prepaid_bundle' | 'item'>('gift_card');
  const [newProdPrice, setNewProdPrice] = useState('35.00');

  const [miniTitle, setMiniTitle] = useState('');
  const [miniTagline, setMiniTagline] = useState('');
  const [miniHours, setMiniHours] = useState('');
  const [newsTitle, setNewsTitle] = useState('');
  const [newsBody, setNewsBody] = useState('');

  const [whUrl, setWhUrl] = useState('https://hooks.example.com/passmark');
  const [csvText, setCsvText] = useState(
    'first_name,last_name,email,phone\nAmina,Khoury,amina.k@example.com,+12125550911\nLucas,Meyer,lucas.m@example.com,+12125550922',
  );

  const loadSnapshot = useCallback(async () => {
    try {
      const [orgsResp, snapResp] = await Promise.all([
        fetch('/api/orgs'),
        fetch(`/api/dashboard/snapshot?orgId=${encodeURIComponent(orgId)}`),
      ]);
      const orgsData = await orgsResp.json();
      if (Array.isArray(orgsData.organizations)) setOrgs(orgsData.organizations);

      const snapData = (await snapResp.json()) as DashboardSnapshot & { error?: string };
      if (!snapResp.ok) throw new Error(snapData.error || 'Could not load dashboard');
      setSnap(snapData);

      if (snapData.card_designs.length > 0 && !selectedDesignId) {
        const d = snapData.card_designs[0];
        setSelectedDesignId(d.id);
        setDLayoutMode(d.layout_mode);
        setDBg(d.background_color || "#102836");
        setDFg(d.foreground_color || "#F7F4EC");
        setDLabelColor(d.label_color || "#9DB3BF");
        setDLogoText(d.label_text?.en?.logo || snapData.org.name.toUpperCase());
        setDHeader(d.label_text?.en?.header || 'MEMBER PASS');
        setDFooter(d.label_text?.en?.footer || '');
        setDOverlay((d.overlay_key as 'dots' | 'hatch' | 'grid' | 'solid') || 'dots');
        setDIcon((d.stamp_icon_key as 'cup' | 'star' | 'check' | 'ticket' | 'crown') || 'cup');
        setDShowTierBadge(Boolean(d.layout_config?.show_tier_badge ?? true));
        setDShowNextMilestone(Boolean(d.layout_config?.show_next_milestone ?? true));
      }
      if (!cmpSegmentId && snapData.segments[0]?.id) setCmpSegmentId(snapData.segments[0].id);
      if (!activeConvId && snapData.conversations[0]?.id) setActiveConvId(snapData.conversations[0].id);
      if (!miniTitle) {
        setMiniTitle(snapData.app_profile.title || snapData.org.name);
        setMiniTagline(snapData.app_profile.tagline || '');
        setMiniHours(snapData.app_profile.theme?.opening_hours || 'Daily 08:00-18:00');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dashboard failed to load');
    }
  }, [orgId]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  // Auto-authenticate owner session when entering dashboard
  const ensureToken = useCallback(async (): Promise<string> => {
    if (merchantToken) return merchantToken;
    const resp = await fetch('/api/auth/merchant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.token) throw new Error(data.error || 'Merchant auth failed');
    onTokenChange(orgId, data.token);
    return data.token as string;
  }, [merchantToken, orgId, onTokenChange]);

  useEffect(() => {
    if (!merchantToken) {
      void ensureToken().catch(() => {});
    }
  }, [merchantToken, ensureToken]);

  const apiMutate = async (url: string, method: 'POST' | 'PATCH', body?: Record<string, unknown>) => {
    setError(null);
    setBanner(null);
    setUpgradePrompt(null);
    setBusy(true);
    try {
      const tok = await ensureToken();
      const resp = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await resp.json();
      if (resp.status === 403 && (data.code === 'ENTITLEMENT_REQUIRED' || data.code === 'PLAN_LIMIT_REACHED')) {
        setUpgradePrompt({ requiredPlan: data.requiredPlan || 'scale', message: data.error });
        return null;
      }
      if (!resp.ok) throw new Error(data.error || 'Action failed');
      await loadSnapshot();
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const hasBool = (key: string): boolean => {
    if (!snap) return false;
    const addonHit = snap.addons.some((a) => a.addon_code === key);
    if (addonHit) return true;
    const found = snap.entitlements.find((e) => e.key === key);
    return Boolean(found?.bool_value);
  };

  const getIntLim = (key: string): number | null => {
    if (!snap) return null;
    const found = snap.entitlements.find((e) => e.key === key);
    if (!found || found.int_value === null) return null;
    const extra = snap.addons
      .filter((a) => a.addon_code === `extra_${key}`)
      .reduce((acc, a) => acc + a.quantity, 0);
    return found.int_value + extra;
  };

  const selectedDesign = useMemo(
    () => snap?.card_designs.find((d) => d.id === selectedDesignId) || snap?.card_designs[0] || null,
    [snap, selectedDesignId],
  );

  useEffect(() => {
    if (selectedDesign) {
      setDLayoutMode(selectedDesign.layout_mode);
      setDBg(selectedDesign.background_color || "#102836");
      setDFg(selectedDesign.foreground_color || "#F7F4EC");
      setDLabelColor(selectedDesign.label_color || "#9DB3BF");
      setDLogoText(selectedDesign.label_text?.en?.logo || snap?.org.name.toUpperCase() || '');
      setDHeader(selectedDesign.label_text?.en?.header || '');
      setDFooter(selectedDesign.label_text?.en?.footer || '');
      setDOverlay((selectedDesign.overlay_key as 'dots' | 'hatch' | 'grid' | 'solid') || 'dots');
      setDIcon((selectedDesign.stamp_icon_key as 'cup' | 'star' | 'check' | 'ticket' | 'crown') || 'cup');
      setDShowTierBadge(Boolean(selectedDesign.layout_config?.show_tier_badge ?? true));
      setDShowNextMilestone(Boolean(selectedDesign.layout_config?.show_next_milestone ?? true));
    }
  }, [selectedDesign?.id]);

  const filteredCustomers = useMemo(() => {
    if (!snap) return [];
    const q = custQuery.trim().toLowerCase();
    return snap.customers.filter((c) => {
      const nameMatch =
        !q ||
        customerDisplayName(c).toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        c.referral_code.toLowerCase().includes(q);
      if (!nameMatch) return false;
      if (segmentFilter === 'all') return true;
      if (segmentFilter === 'regulars') return c.total_visits >= 5;
      if (segmentFilter === 'inactive') {
        if (!c.last_visit_at) return false;
        return Date.now() - new Date(c.last_visit_at).getTime() > 14 * 86_400_000;
      }
      if (segmentFilter === 'erased') return Boolean(c.deleted_at);
      return true;
    });
  }, [snap, custQuery, segmentFilter]);

  if (!snap) {
    return (
      <div className="min-h-screen bg-[#081822] text-[#F7F4EC] flex items-center justify-center">
        <div className="font-mono text-sm text-[#9DB3BF]">Loading merchant workspace...</div>
      </div>
    );
  }

  const latestStats = snap.daily_stats.slice(-7);
  const todayStat = snap.daily_stats[snap.daily_stats.length - 1];
  const maxVisits = Math.max(1, ...latestStats.map((s) => s.visits));
  const joinUrl = `${getPublicOrigin()}/?view=join&org=${snap.org.id}&program=${snap.programs[0]?.id || ''}`;

  const customLayoutAllowed = hasBool('custom_layout');
  const couponsAllowed = hasBool('coupons');
  const apiAllowed = hasBool('api_access');

  return (
    <div className="min-h-screen pm-geo-bg bg-[#081822] text-[#F7F4EC]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b-[1.5px] border-[#EDD9B5]/30 bg-[#081822]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('marketing')}
              className="rounded-full border-[1.5px] border-[#EDD9B5]/45 p-2 text-[#F7F4EC] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
              aria-label="Back to landing site"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="font-display text-base font-extrabold tracking-tight">
                {snap.org.name}
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#9DB3BF]">
                <span>{snap.plan.name} Plan</span>
                <span>·</span>
                <span>{snap.usage.active_cards} active cards</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {orgs.length > 1 && (
              <select
                value={snap.org.id}
                onChange={(e) => {
                  onTokenChange(e.target.value, '');
                  onNavigate('dashboard', { org: e.target.value });
                }}
                className="rounded-full border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] px-3 py-1.5 text-xs font-semibold text-[#F7F4EC]"
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onNavigate('scanner', { org: snap.org.id })}
              className="rounded-full bg-[#EDD9B5] px-4 py-1.5 text-xs font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
            >
              Open Staff Scanner
            </button>
            <button
              type="button"
              onClick={() => onNavigate('join', { org: snap.org.id, program: snap.programs[0]?.id || '' })}
              className="rounded-full border-[1.5px] border-[#EDD9B5]/45 px-4 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
            >
              Customer Join View
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <nav aria-label="Dashboard sections" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSection(item.id)}
                  className={`relative flex items-center gap-2.5 rounded-[14px] border-[1.5px] px-3.5 py-2.5 text-left text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#EDD9B5] text-[#081822] pm-shadow-black'
                      : 'border-[#EDD9B5]/20 bg-[#102836] text-[#9DB3BF] hover:border-[#EDD9B5]/45 hover:text-[#F7F4EC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dashNavActive"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-[12px] bg-[#EDD9B5]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4 shrink-0" />
                  <span className="relative z-10 truncate">{item.label}</span>
                </motion.button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Panel */}
        <main className="space-y-6 lg:col-span-9 min-w-0">
          <AnimatePresence>
            {banner && (
              <motion.div
                key="dash-banner"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="flex items-center gap-2 rounded-[14px] border border-[#EDD9B5]/60 bg-[#132F3F] p-4 text-sm font-semibold text-[#F7F4EC]"
              >
                <Check className="h-4 w-4 shrink-0" />
                <span>{banner}</span>
              </motion.div>
            )}
            {error && (
              <motion.div
                key="dash-error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="rounded-[14px] border border-[#EDD9B5]/60 bg-[#132F3F] p-4 text-sm font-semibold text-[#EDD9B5]"
              >
                {error}
              </motion.div>
            )}
            {upgradePrompt && (
              <motion.div
                key="dash-upgrade"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#EDD9B5]/60 bg-[#132F3F] p-5 pm-shadow-black"
              >
                <div>
                  <div className="font-mono text-xs uppercase tracking-wider text-[#F7F4EC]/80">
                    Plan Upgrade Required ({upgradePrompt.requiredPlan.toUpperCase()})
                  </div>
                  <div className="mt-1 font-display text-lg font-bold">{upgradePrompt.message}</div>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setSection('billing')}
                  className="rounded-full bg-[#EDD9B5] px-5 py-2 text-xs font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                >
                  Review Plans & Upgrade
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 1. HOME */}
          {section === 'home' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Today's Visits", value: todayStat?.visits ?? 0, sub: `${todayStat?.returning_visits ?? 0} returning` },
                  { label: 'New Customers', value: todayStat?.new_customers ?? 0, sub: 'Added today' },
                  { label: 'Rewards Redeemed', value: todayStat?.rewards_redeemed ?? 0, sub: 'Today at checkout' },
                  {
                    label: 'Tracked Revenue',
                    value: formatMoney(
                      latestStats.reduce((a, s) => a + s.spend_minor, 0),
                      snap.org.default_currency,
                    ),
                    sub: 'Last 7 days',
                  },
                ].map((kpi) => (
                  <motion.div
                    key={kpi.label}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.16 }}
                    className="rounded-[18px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-5 hover:border-[#EDD9B5]/45 transition-colors"
                  >
                    <div className="font-mono text-[11px] uppercase text-[#9DB3BF]">{kpi.label}</div>
                    <div className="mt-2 font-display text-3xl font-extrabold tabular-nums">{kpi.value}</div>
                    <div className="mt-1 text-xs text-[#9DB3BF]">{kpi.sub}</div>
                  </motion.div>
                ))}
              </div>

              {/* Hatched/Solid Bar Chart (Zero gradients, black/crimson/alabaster patterns) */}
              <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold">7-Day Counter Traffic (daily_stats)</h2>
                    <p className="text-xs text-[#9DB3BF]">Visits (solid champagne gold) vs. Rewards redeemed (hatched ivory)</p>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-3 border border-[#EDD9B5] bg-[#EDD9B5]" /> Visits
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-3 border border-[#F7F4EC] bg-[#081822]" /> Redeemed
                    </span>
                  </div>
                </div>

                <div className="mt-6">
                  <svg
                    viewBox="0 0 700 220"
                    className="w-full h-56"
                    role="img"
                    aria-label="7-day visits and redemptions bar chart"
                    onMouseLeave={() => setHoveredStatIdx(null)}
                  >
                    <defs>
                      <pattern id="pm-chart-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <line x1="0" y1="0" x2="0" y2="8" stroke="#F7F4EC" strokeWidth="2" />
                      </pattern>
                    </defs>
                    {latestStats.map((s, i) => {
                      const xBase = 24 + i * 96;
                      const vH = Math.max(8, Math.round((s.visits / maxVisits) * 145));
                      const rH = Math.max(4, Math.round(((s.rewards_redeemed * 3) / maxVisits) * 145));
                      const isHovered = hoveredStatIdx === i;
                      return (
                        <g
                          key={s.id}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredStatIdx(i)}
                          onClick={() => setHoveredStatIdx(isHovered ? null : i)}
                        >
                          <rect
                            x={xBase - 10}
                            y={10}
                            width="82"
                            height="198"
                            rx="10"
                            fill={isHovered ? '#081822' : 'transparent'}
                            stroke={isHovered ? '#EDD9B5' : 'transparent'}
                            strokeWidth="1.5"
                          />
                          <rect
                            x={xBase}
                            y={175 - vH}
                            width="30"
                            height={vH}
                            fill={isHovered ? '#F4E4C8' : '#EDD9B5'}
                            stroke="#081822"
                            strokeWidth={isHovered ? '2' : '1.5'}
                            rx="4"
                          />
                          <rect
                            x={xBase + 36}
                            y={175 - rH}
                            width="26"
                            height={rH}
                            fill="url(#pm-chart-hatch)"
                            stroke="#F7F4EC"
                            strokeWidth={isHovered ? '2' : '1.5'}
                            rx="4"
                          />
                          <text x={xBase + 15} y={170 - vH} textAnchor="middle" fill="#F7F4EC" fontSize="11" fontFamily="monospace">
                            {s.visits}
                          </text>
                          <text
                            x={xBase + 31}
                            y={198}
                            textAnchor="middle"
                            fill={isHovered ? '#EDD9B5' : '#9DB3BF'}
                            fontSize="11"
                            fontFamily="monospace"
                          >
                            {formatShortDate(s.stat_date)}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  <div className="mt-3 min-h-[46px] rounded-[14px] border-[1.5px] border-[#EDD9B5]/20 bg-[#081822] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <AnimatePresence mode="wait">
                      {hoveredStatIdx !== null && latestStats[hoveredStatIdx] ? (
                        <motion.div
                          key={latestStats[hoveredStatIdx].id}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.14 }}
                          className="flex w-full flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <span className="font-mono font-bold text-[#F7F4EC]">
                            {formatShortDate(latestStats[hoveredStatIdx].stat_date)}
                          </span>
                          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#9DB3BF]">
                            <span>
                              Visits: <strong className="text-[#F7F4EC]">{latestStats[hoveredStatIdx].visits}</strong>
                            </span>
                            <span>
                              Returning:{' '}
                              <strong className="text-[#F7F4EC]">{latestStats[hoveredStatIdx].returning_visits}</strong>
                            </span>
                            <span>
                              Redeemed:{' '}
                              <strong className="text-[#F7F4EC]">{latestStats[hoveredStatIdx].rewards_redeemed}</strong>
                            </span>
                            <span>
                              Revenue:{' '}
                              <strong className="text-[#F7F4EC]">
                                {formatMoney(latestStats[hoveredStatIdx].spend_minor, snap.org.default_currency)}
                              </strong>
                            </span>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="chart-hint"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.14 }}
                          className="font-mono text-[11px] text-[#9DB3BF]"
                        >
                          Hover or click any day column above to inspect visits, returning regulars, redemptions, and revenue.
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Recent Audit */}
              <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/20 bg-[#102836] p-6">
                <h3 className="font-display text-lg font-bold">Latest Ledger & Audit Activity</h3>
                <div className="mt-3 divide-y divide-[#EDD9B5]/15">
                  {snap.audit_log.slice(0, 5).map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                      <div>
                        <span className="rounded border border-[#EDD9B5]/30 bg-[#081822] px-2 py-0.5 font-mono text-[10px]">
                          {a.action}
                        </span>{' '}
                        <span className="ml-2 text-[#F7F4EC]">
                          {String(a.changes?.['summary'] || a.entity_type)}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#9DB3BF]">{formatDateTime(a.created_at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. CUSTOMERS & GDPR */}
          {section === 'customers' && (
            <div className="space-y-5">
              <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-extrabold">Customers & GDPR Consents</h2>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={custQuery}
                      onChange={(e) => setCustQuery(e.target.value)}
                      placeholder="Search name, email, ref code..."
                      className="rounded-full border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-4 py-1.5 text-xs text-[#F7F4EC]"
                    />
                    <select
                      value={segmentFilter}
                      onChange={(e) => setSegmentFilter(e.target.value)}
                      className="rounded-full border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-1.5 text-xs text-[#F7F4EC]"
                    >
                      <option value="all">All members ({snap.customers.length})</option>
                      <option value="regulars">Regulars (5+ visits)</option>
                      <option value="inactive">Inactive (14+ days)</option>
                      <option value="erased">GDPR Erased</option>
                    </select>
                  </div>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b-[1.5px] border-[#EDD9B5]/30 font-mono text-[11px] uppercase text-[#9DB3BF]">
                      <tr>
                        <th className="py-2.5 pr-3">Customer</th>
                        <th className="py-2.5 pr-3">Visits / Spend</th>
                        <th className="py-2.5 pr-3">Opt-Ins</th>
                        <th className="py-2.5 text-right">GDPR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDD9B5]/15">
                      {filteredCustomers.map((c) => (
                        <tr key={c.id} className={selectedCustId === c.id ? 'bg-[#081822]' : ''}>
                          <td className="py-3 pr-3">
                            <button
                              type="button"
                              onClick={() => setSelectedCustId(c.id)}
                              className="text-left font-bold text-[#F7F4EC] hover:underline cursor-pointer"
                            >
                              {customerDisplayName(c)}
                            </button>
                            <div className="font-mono text-[11px] text-[#9DB3BF]">
                              {c.email || 'Erased PII'} · Ref {c.referral_code}
                            </div>
                          </td>
                          <td className="py-3 pr-3 font-mono tabular-nums">
                            {c.total_visits} visits · {formatMoney(c.total_spend_minor, snap.org.default_currency)}
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                              <span className={`rounded border px-2 py-0.5 ${c.push_opt_in ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822] font-bold' : 'border-[#EDD9B5]/20 text-[#9DB3BF]'}`}>
                                Wallet
                              </span>
                              <span className={`rounded border px-2 py-0.5 ${c.email_opt_in ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822] font-bold' : 'border-[#EDD9B5]/20 text-[#9DB3BF]'}`}>
                                Email
                              </span>
                              <span className={`rounded border px-2 py-0.5 ${c.sms_opt_in ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822] font-bold' : 'border-[#EDD9B5]/20 text-[#9DB3BF]'}`}>
                                SMS
                              </span>
                            </div>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                  const out = await apiMutate('/api/gdpr/request', 'POST', {
                                    customerId: c.id,
                                    kind: 'export',
                                  });
                                  if (out?.exportBundle) {
                                    setGdprExportJson(JSON.stringify(out.exportBundle, null, 2));
                                    setBanner(`GDPR export completed for ${customerDisplayName(c)}.`);
                                  }
                                }}
                                className="rounded-full border border-[#EDD9B5]/45 px-2.5 py-1 font-mono text-[10px] text-[#F7F4EC] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
                              >
                                Export
                              </button>
                              {!c.deleted_at && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={async () => {
                                    const out = await apiMutate('/api/gdpr/request', 'POST', {
                                      customerId: c.id,
                                      kind: 'erase',
                                    });
                                    if (out) setBanner('Customer PII anonymized via GDPR data_requests while preserving ledger integrity.');
                                  }}
                                  className="rounded-full border border-[#EDD9B5]/30 px-2.5 py-1 font-mono text-[10px] text-[#9DB3BF] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
                                >
                                  Erase
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {gdprExportJson && (
                  <div className="mt-5 rounded-[14px] border-[1.5px] border-[#EDD9B5]/45 bg-[#081822] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold">GDPR Subject Data Bundle</span>
                      <button
                        type="button"
                        onClick={() => setGdprExportJson(null)}
                        className="font-mono text-xs text-[#9DB3BF] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <pre className="mt-2 max-h-48 overflow-auto font-mono text-[11px] text-[#9DB3BF]">
                      {gdprExportJson}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. PROGRAMS */}
          {section === 'programs' && (
            <div className="space-y-6">
              <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6">
                <h2 className="font-display text-2xl font-extrabold">Active Loyalty Programs</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {snap.programs.map((p) => (
                    <div key={p.id} className="rounded-[16px] border-[1.5px] border-[#EDD9B5]/20 bg-[#081822] p-4">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-2.5 py-0.5 font-mono text-[10px] uppercase">
                          {p.config.pass_layout || p.type}
                        </span>
                        <span className="font-mono text-[11px] text-[#9DB3BF]">
                          Cooldown {p.min_seconds_between_earns}s · Max {p.max_earns_per_day ?? '∞'}/day
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold">{p.name}</h3>
                      <p className="mt-1 text-xs text-[#9DB3BF]">{p.config.reward_title || p.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6">
                <h3 className="font-display text-lg font-bold">Create New Program & Wallet Card</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newProgName}
                    onChange={(e) => setNewProgName(e.target.value)}
                    placeholder="Program name"
                    className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2 text-xs text-[#F7F4EC]"
                  />
                  <select
                    value={newProgLayout}
                    onChange={(e) => setNewProgLayout(e.target.value as PassLayout)}
                    className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2 text-xs text-[#F7F4EC]"
                  >
                    <option value="stamp">Stamp Card</option>
                    <option value="points">Points Ledger</option>
                    <option value="tier">VIP Tiers</option>
                    <option value="prepaid">Prepaid Tab</option>
                    <option value="membership">Membership</option>
                    <option value="multipass">Multipass Bundle</option>
                    <option value="coupon">Coupon</option>
                  </select>
                  <input
                    type="text"
                    value={newProgReward}
                    onChange={(e) => setNewProgReward(e.target.value)}
                    placeholder="Reward headline"
                    className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2 text-xs text-[#F7F4EC]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newProgTarget}
                    onChange={(e) => setNewProgTarget(Number(e.target.value))}
                    className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2 text-xs text-[#F7F4EC]"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const out = await apiMutate('/api/programs', 'POST', {
                      name: newProgName,
                      passLayout: newProgLayout,
                      stampsRequired: newProgTarget,
                      rewardTitle: newProgReward,
                    });
                    if (out) setBanner(`Created program "${newProgName}" and published initial card design.`);
                  }}
                  className="mt-4 inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-5 py-2 text-xs font-bold hover:bg-[#F4E4C8] hover:text-[#081822] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Program
                </button>
              </div>
            </div>
          )}

          {/* 4. CARD DESIGNER */}
          {section === 'designer' && selectedDesign && (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <div className="space-y-5 lg:col-span-7 rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-extrabold">Wallet Card Designer</h2>
                  <select
                    value={selectedDesign.id}
                    onChange={(e) => setSelectedDesignId(e.target.value)}
                    className="rounded-full border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-1.5 text-xs text-[#F7F4EC]"
                  >
                    {snap.card_designs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} (v{d.current_version})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Layout mode selector with Scale gate */}
                <div className="rounded-[14px] border-[1.5px] border-[#EDD9B5]/20 bg-[#081822] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase text-[#9DB3BF]">Layout Mode</span>
                    {!customLayoutAllowed && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#9DB3BF]">
                        <Lock className="h-3 w-3 text-[#EDD9B5]" /> Custom requires Scale plan
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {(['template', 'custom'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          if (mode === 'custom' && !customLayoutAllowed) {
                            setUpgradePrompt({
                              requiredPlan: 'scale',
                              message:
                                'Custom Apple & Google Wallet pass layout positioning requires the Scale plan (custom_layout entitlement).',
                            });
                            return;
                          }
                          setDLayoutMode(mode);
                        }}
                        className={`rounded-[12px] border-[1.5px] py-2 text-xs font-bold capitalize cursor-pointer ${
                          dLayoutMode === mode
                            ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822] font-bold'
                            : 'border-[#EDD9B5]/20 bg-[#102836] text-[#9DB3BF]'
                        }`}
                      >
                        {mode} Mode {mode === 'custom' && !customLayoutAllowed ? '(Scale)' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <label className="block">
                    <span className="text-[#9DB3BF]">Pass Background Color</span>
                    <div className="mt-1.5 flex gap-2">
                      {['#102836', '#081822', '#132F3F', '#0B1E29'].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setDBg(col)}
                          style={{ backgroundColor: col }}
                          className={`h-8 w-8 rounded-full border-[1.5px] cursor-pointer ${
                            dBg.toUpperCase() === col ? 'border-[#EDD9B5]/45' : 'border-[#EDD9B5]/20'
                          }`}
                          aria-label={`Set color ${col}`}
                        />
                      ))}
                    </div>
                  </label>
                  <label className="block">
                    <span className="text-[#9DB3BF]">Strip SVG Pattern</span>
                    <select
                      value={dOverlay}
                      onChange={(e) => setDOverlay(e.target.value as 'dots' | 'hatch' | 'grid' | 'solid')}
                      className="mt-1.5 w-full rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-[#F7F4EC]"
                    >
                      <option value="dots">Dots Matrix</option>
                      <option value="hatch">Diagonal Hatch</option>
                      <option value="grid">Architectural Grid</option>
                      <option value="solid">Flat Solid</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[#9DB3BF]">Logo Text</span>
                    <input
                      type="text"
                      value={dLogoText}
                      onChange={(e) => setDLogoText(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-[#F7F4EC]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[#9DB3BF]">Header Location Label</span>
                    <input
                      type="text"
                      value={dHeader}
                      onChange={(e) => setDHeader(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-[#F7F4EC]"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[#9DB3BF]">Back-of-Pass Terms</span>
                    <input
                      type="text"
                      value={dFooter}
                      onChange={(e) => setDFooter(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-[#F7F4EC]"
                    />
                  </label>
                </div>

                {dLayoutMode === 'custom' && (
                  <div className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/45 bg-[#081822] p-3 text-xs space-y-2">
                    <div className="font-mono text-[10px] uppercase text-[#9DB3BF]">Custom Layout Fields (Saved in layout_config)</div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={dShowTierBadge} onChange={(e) => setDShowTierBadge(e.target.checked)} />
                      <span>Show pass type & completed rounds badge</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={dShowNextMilestone} onChange={(e) => setDShowNextMilestone(e.target.checked)} />
                      <span>Show progress bar to next milestone</span>
                    </label>
                  </div>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const out = await apiMutate('/api/designs/publish', 'POST', {
                      designId: selectedDesign.id,
                      layoutMode: dLayoutMode,
                      bgColor: dBg,
                      fgColor: dFg,
                      labelColor: dLabelColor,
                      logoText: dLogoText,
                      headerLabel: dHeader,
                      footerNote: dFooter,
                      overlayKey: dOverlay,
                      stampIconKey: dIcon,
                      layoutConfig: {
                        show_tier_badge: dShowTierBadge,
                        show_next_milestone: dShowNextMilestone,
                      },
                      applyToExisting: false,
                    });
                    if (out?.version) {
                      setBanner(`Published Card Design v${out.version.version}. Apply below to push to existing passes.`);
                    }
                  }}
                  className="w-full rounded-full border-[1.5px] border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] py-3 text-xs font-bold hover:bg-[#F4E4C8] hover:text-[#081822] cursor-pointer"
                >
                  Publish New Design Version
                </button>

                {/* Version History */}
                <div className="border-t border-[#EDD9B5]/20 pt-4">
                  <div className="font-mono text-xs uppercase text-[#9DB3BF]">Published Version History</div>
                  <div className="mt-2.5 space-y-2">
                    {snap.card_design_versions
                      .filter((v) => v.design_id === selectedDesign.id)
                      .slice()
                      .reverse()
                      .map((v) => (
                        <div key={v.id} className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/20 bg-[#081822] p-3 text-xs">
                          <div>
                            <div className="font-mono font-bold">
                              v{v.version} · {v.snapshot.layout_mode} · {v.rollout_status}
                            </div>
                            <div className="text-[#9DB3BF]">{v.note || formatDateTime(v.published_at)}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setApplyModalVersionId(v.id)}
                            className="rounded-full border border-[#EDD9B5]/45 px-3 py-1 font-mono text-[10px] text-[#F7F4EC] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
                          >
                            Apply to existing cards
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center">
                <WalletPassPreview
                  orgName={dLogoText || snap.org.name}
                  programName={selectedDesign.name}
                  passLayout={selectedDesign.layout}
                  bgColor={dBg}
                  fgColor={dFg}
                  labelColor={dLabelColor}
                  headerLabel={dHeader}
                  footerNote={dFooter}
                  stripPattern={dOverlay}
                  stampIcon={dIcon}
                  showTierBadge={dShowTierBadge}
                  showNextMilestone={dShowNextMilestone}
                />
              </div>

              {applyModalVersionId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081822]/85 p-4">
                  <div className="max-w-md rounded-[20px] border-[1.5px] border-[#EDD9B5]/45 bg-[#102836] p-6 pm-shadow-black">
                    <h3 className="font-display text-xl font-bold">Push pass design update to existing wallets?</h3>
                    <p className="mt-2 text-xs text-[#9DB3BF]">
                      This increments APNs & Google Wallet push tags for all active cards bound to this design.
                    </p>
                    <div className="mt-5 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setApplyModalVersionId(null)}
                        className="rounded-full border border-[#EDD9B5]/45 px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          const vId = applyModalVersionId;
                          setApplyModalVersionId(null);
                          const out = await apiMutate(`/api/designs/${vId}/apply`, 'POST');
                          if (out) setBanner(`Updated ${out.updatedCardsCount} active wallet passes.`);
                        }}
                        className="rounded-full bg-[#EDD9B5] px-5 py-2 text-xs font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                      >
                        Confirm Push
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. COUPONS */}
          {section === 'coupons' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-extrabold">Coupons & Promo Codes</h2>
                {!couponsAllowed && (
                  <span className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-3 py-1 font-mono text-[10px]">
                    Starter+ Required
                  </span>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={cpnCode}
                  onChange={(e) => setCpnCode(e.target.value)}
                  placeholder="CODE"
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 font-mono text-xs uppercase"
                />
                <input
                  type="text"
                  value={cpnName}
                  onChange={(e) => setCpnName(e.target.value)}
                  placeholder="Offer title"
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={cpnTerms}
                  onChange={(e) => setCpnTerms(e.target.value)}
                  placeholder="Terms"
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const out = await apiMutate('/api/coupons', 'POST', {
                    code: cpnCode,
                    name: cpnName,
                    terms: cpnTerms,
                    daysValid: 30,
                  });
                  if (out) setBanner(`Issued coupon ${out.coupon.code}`);
                }}
                className="rounded-full border-[1.5px] border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-5 py-2 text-xs font-bold cursor-pointer"
              >
                Create & Issue Coupon
              </button>
              <div className="grid gap-3 sm:grid-cols-2">
                {snap.coupons.map((c) => (
                  <div key={c.id} className="rounded-[14px] border border-[#EDD9B5]/20 bg-[#081822] p-4 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-sm font-bold">{c.code}</div>
                      <div className="text-xs text-[#9DB3BF]">
                        {c.reason} · {formatShortDate(c.issued_at)}
                      </div>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${c.status === 'issued' ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822] font-bold' : 'border-[#EDD9B5]/20 text-[#9DB3BF]'}`}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. CAMPAIGNS */}
          {section === 'campaigns' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-5">
              <h2 className="font-display text-2xl font-extrabold">Campaigns & Wallet Push Automations</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={cmpName}
                  onChange={(e) => setCmpName(e.target.value)}
                  placeholder="Campaign title"
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                />
                <select
                  value={cmpKind}
                  onChange={(e) => setCmpKind(e.target.value as 'one_off' | 'automation')}
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                >
                  <option value="one_off">One-off Broadcast</option>
                  <option value="automation">Triggered Automation</option>
                </select>
                <select
                  value={cmpChannel}
                  onChange={(e) => setCmpChannel(e.target.value as ChannelType)}
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                >
                  <option value="wallet_push">Wallet Lock-Screen Push (Free)</option>
                  <option value="email">Email</option>
                  <option value="sms">SMS</option>
                </select>
                <select
                  value={cmpSegmentId}
                  onChange={(e) => setCmpSegmentId(e.target.value)}
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                >
                  {snap.segments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.member_count ?? 0})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={cmpSubject}
                  onChange={(e) => setCmpSubject(e.target.value)}
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs sm:col-span-2"
                />
                <textarea
                  value={cmpBody}
                  onChange={(e) => setCmpBody(e.target.value)}
                  rows={2}
                  className="rounded-[12px] border-[1.5px] border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs sm:col-span-2"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const out = await apiMutate('/api/campaigns', 'POST', {
                    name: cmpName,
                    kind: cmpKind,
                    channel: cmpChannel,
                    segmentId: cmpSegmentId || null,
                    subject: cmpSubject,
                    body: cmpBody,
                  });
                  if (out) setBanner(`Saved campaign "${cmpName}" with opt-out & send-window rules.`);
                }}
                className="rounded-full border-[1.5px] border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-5 py-2 text-xs font-bold cursor-pointer"
              >
                Create Campaign
              </button>

              <div className="space-y-3">
                {snap.campaigns.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#EDD9B5]/20 bg-[#081822] p-4 text-xs">
                    <div>
                      <div className="font-display text-base font-bold">{c.name}</div>
                      <div className="font-mono text-[11px] text-[#9DB3BF]">
                        {c.channel} · {c.kind} · window {c.send_window?.from}-{c.send_window?.to} · cooldown {c.cooldown_days ?? 7}d
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        const out = await apiMutate(`/api/campaigns/${c.id}/send`, 'POST');
                        if (out) {
                          setBanner(`Delivered ${out.sentCount} messages (skipped ${out.skippedOptOut} opted-out members).`);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-4 py-1.5 font-bold cursor-pointer"
                    >
                      <Send className="h-3 w-3" /> Send Now
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. INBOX */}
          {section === 'inbox' && (
            <div className="grid gap-5 rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 sm:grid-cols-12">
              <div className="space-y-2 sm:col-span-5">
                <h2 className="font-display text-xl font-bold">Member Conversations</h2>
                {snap.conversations.map((conv) => {
                  const cust = snap.customers.find((c) => c.id === conv.customer_id);
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setActiveConvId(conv.id)}
                      className={`w-full rounded-[14px] border-[1.5px] p-3 text-left text-xs cursor-pointer ${
                        activeConvId === conv.id ? 'border-[#EDD9B5] bg-[#132F3F] text-[#EDD9B5]' : 'border-[#EDD9B5]/20 bg-[#081822] text-[#F7F4EC]'
                      }`}
                    >
                      <div className="font-bold">{customerDisplayName(cust)}</div>
                      <div className="font-mono text-[10px] opacity-80">
                        {conv.channel} · {conv.status}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-col justify-between rounded-[16px] border border-[#EDD9B5]/20 bg-[#081822] p-4 sm:col-span-7">
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {snap.conversation_messages
                    .filter((m) => m.conversation_id === activeConvId)
                    .map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-[12px] p-3 text-xs ${
                          m.direction === 'out'
                            ? 'ml-8 bg-[#EDD9B5] text-[#081822] font-medium'
                            : 'mr-8 border border-[#EDD9B5]/20 bg-[#102836]'
                        }`}
                      >
                        <div>{m.body}</div>
                        <div className="mt-1 font-mono text-[10px] opacity-70">{formatDateTime(m.created_at)}</div>
                      </div>
                    ))}
                </div>
                {activeConvId && (
                  <div className="mt-4 flex gap-2">
                    <input
                      type="text"
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Write reply..."
                      className="flex-1 rounded-full border border-[#EDD9B5]/30 bg-[#102836] px-4 py-2 text-xs text-[#F7F4EC]"
                    />
                    <button
                      type="button"
                      disabled={busy || !replyBody.trim()}
                      onClick={async () => {
                        const out = await apiMutate(`/api/conversations/${activeConvId}/reply`, 'POST', {
                          body: replyBody,
                        });
                        if (out) setReplyBody('');
                      }}
                      className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 8. REVIEWS */}
          {section === 'reviews' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-5">
              <h2 className="font-display text-2xl font-extrabold">Google Review Capture & Surveys</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {snap.review_settings.map((rs) => {
                  const loc = snap.locations.find((l) => l.id === rs.location_id);
                  return (
                    <div key={rs.location_id} className="rounded-[14px] border border-[#EDD9B5]/20 bg-[#081822] p-4 text-xs">
                      <div className="font-bold">{loc?.name || 'Location'}</div>
                      <div className="mt-1 font-mono text-[11px] text-[#9DB3BF]">
                        Trigger: {rs.trigger_event} · Happy-only routing: {rs.only_if_happy ? 'On (4-5★)' : 'Off'}
                      </div>
                      <div className="mt-2 truncate font-mono text-[11px] text-[#F7F4EC]">{rs.review_url}</div>
                    </div>
                  );
                })}
              </div>
              <div className="space-y-2">
                <div className="font-mono text-xs uppercase text-[#9DB3BF]">Recent Ratings</div>
                {snap.review_requests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/20 bg-[#081822] px-4 py-2.5 text-xs">
                    <span>Rating: {r.internal_rating ?? '-'} / 5 ★</span>
                    <span className="font-mono text-[11px] text-[#9DB3BF]">
                      {r.clicked_at ? 'Routed to Google' : 'Private Manager Feedback'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. BOOKINGS */}
          {section === 'bookings' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-4">
              <h2 className="font-display text-2xl font-extrabold">Reservations & Tasting Sessions</h2>
              <div className="space-y-2.5">
                {snap.bookings.map((b) => {
                  const cust = snap.customers.find((c) => c.id === b.customer_id);
                  const svc = snap.services.find((s) => s.id === b.service_id);
                  return (
                    <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#EDD9B5]/20 bg-[#081822] p-4 text-xs">
                      <div>
                        <div className="font-bold">
                          {customerDisplayName(cust)} · {svc?.name || 'Reservation'} (Party {b.party_size})
                        </div>
                        <div className="font-mono text-[11px] text-[#9DB3BF]">
                          {formatDateTime(b.starts_at)} · {b.notes}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-2.5 py-0.5 font-mono text-[10px] uppercase">
                          {b.status}
                        </span>
                        {b.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => void apiMutate(`/api/bookings/${b.id}`, 'PATCH', { status: 'completed' })}
                            className="rounded-full border border-[#EDD9B5]/45 px-3 py-1 text-[10px] font-bold text-[#F7F4EC] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
                          >
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 10. SHOP */}
          {section === 'shop' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-5">
              <h2 className="font-display text-2xl font-extrabold">Online Shop, Gift Cards & Orders</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  placeholder="Product name"
                  className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                />
                <select
                  value={newProdKind}
                  onChange={(e) => setNewProdKind(e.target.value as 'gift_card' | 'membership' | 'prepaid_bundle' | 'item')}
                  className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 text-xs"
                >
                  <option value="gift_card">Digital Gift Card</option>
                  <option value="prepaid_bundle">Prepaid Multipass Bundle</option>
                  <option value="membership">Membership Pass</option>
                  <option value="item">Retail Item</option>
                </select>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="1"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="w-24 rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy || !newProdName.trim()}
                    onClick={async () => {
                      const out = await apiMutate('/api/shop/products', 'POST', {
                        name: newProdName,
                        kind: newProdKind,
                        priceMinor: Math.round((parseFloat(newProdPrice) || 25) * 100),
                      });
                      if (out) {
                        setNewProdName('');
                        setBanner('Added product to storefront.');
                      }
                    }}
                    className="flex-1 rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {snap.products.map((p) => (
                  <div key={p.id} className="rounded-[14px] border border-[#EDD9B5]/20 bg-[#081822] p-4 text-xs">
                    <div className="font-mono text-[10px] uppercase text-[#9DB3BF]">{p.kind.replaceAll('_', ' ')}</div>
                    <div className="mt-1 font-display text-sm font-bold">{p.name}</div>
                    <div className="mt-2 font-mono text-base font-extrabold">{formatMoney(p.price_minor, p.currency)}</div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#EDD9B5]/20 pt-4">
                <div className="font-mono text-xs uppercase text-[#9DB3BF]">Recent Orders ({snap.orders.length})</div>
                <div className="mt-2 space-y-2">
                  {snap.orders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/20 bg-[#081822] px-4 py-2 text-xs">
                      <span>
                        {o.buyer_email} · <code className="font-mono text-[11px]">{o.stripe_payment_intent}</code>
                      </span>
                      <span className="font-mono font-bold">
                        {formatMoney(o.total_minor, o.currency)} ({o.status})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 11. MINIAPP */}
          {section === 'miniapp' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-4">
              <h2 className="font-display text-2xl font-extrabold">Customer Mini-App & News Feed</h2>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <input
                  type="text"
                  value={miniTitle}
                  onChange={(e) => setMiniTitle(e.target.value)}
                  placeholder="Headline"
                  className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2"
                />
                <input
                  type="text"
                  value={miniHours}
                  onChange={(e) => setMiniHours(e.target.value)}
                  placeholder="Opening hours"
                  className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2"
                />
                <input
                  type="text"
                  value={miniTagline}
                  onChange={(e) => setMiniTagline(e.target.value)}
                  placeholder="Tagline"
                  className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 sm:col-span-2"
                />
                <input
                  type="text"
                  value={newsTitle}
                  onChange={(e) => setNewsTitle(e.target.value)}
                  placeholder="Optional new announcement title"
                  className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2"
                />
                <input
                  type="text"
                  value={newsBody}
                  onChange={(e) => setNewsBody(e.target.value)}
                  placeholder="Announcement body"
                  className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const out = await apiMutate('/api/miniapp', 'POST', {
                    title: miniTitle,
                    tagline: miniTagline,
                    openingHours: miniHours,
                    newPost: newsTitle.trim() ? { title: newsTitle, body: newsBody } : undefined,
                  });
                  if (out) {
                    setNewsTitle('');
                    setNewsBody('');
                    setBanner('Updated mini-app profile and news feed.');
                  }
                }}
                className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-5 py-2 text-xs font-bold cursor-pointer"
              >
                Save Mini-App
              </button>
            </div>
          )}

          {/* 12. QR CODES */}
          {section === 'qr' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 grid gap-6 sm:grid-cols-2 items-center">
              <div className="mx-auto rounded-[18px] border border-[#EDD9B5] bg-[#F7F4EC] p-4">
                <img
                  src={`/api/qr/svg?text=${encodeURIComponent(joinUrl)}`}
                  alt="Counter Join QR"
                  className="h-52 w-52"
                />
              </div>
              <div className="space-y-3">
                <h2 className="font-display text-2xl font-extrabold">Counter QR Poster Studio</h2>
                <p className="text-xs text-[#9DB3BF]">
                  Every poster routes to your tenant-scoped Apple & Google Wallet join URL without app downloads.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    exportQrPosterPng({
                      businessName: snap.org.name,
                      headline: snap.programs[0]?.name || 'Loyalty Pass',
                      subline: snap.programs[0]?.config.reward_title || 'Save to Wallet',
                      joinUrl,
                      variant: 'poster',
                    })
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] py-2.5 text-xs font-bold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export Counter Poster PNG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportQrPosterPng({
                      businessName: snap.org.name,
                      headline: snap.programs[0]?.name || 'Loyalty Pass',
                      subline: snap.programs[0]?.config.reward_title || 'Save to Wallet',
                      joinUrl,
                      variant: 'story',
                    })
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#081822] py-2.5 text-xs font-bold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export 9:16 Instagram Story PNG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportQrPosterPrintPdf({
                      businessName: snap.org.name,
                      headline: snap.programs[0]?.name || 'Loyalty Pass',
                      subline: snap.programs[0]?.config.reward_title || 'Save to Wallet',
                      joinUrl,
                    })
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#081822] py-2.5 text-xs font-bold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" /> Download Printable HTML/PDF
                </button>
              </div>
            </div>
          )}

          {/* 13. STAFF & LOCATIONS */}
          {section === 'staff' && (
            <div className="space-y-6">
              <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold">Locations ({snap.locations.length} / {getIntLim('max_locations') ?? '∞'})</h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <input type="text" value={newLocName} onChange={(e) => setNewLocName(e.target.value)} placeholder="Location name" className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2" />
                  <input type="text" value={newLocAddr} onChange={(e) => setNewLocAddr(e.target.value)} placeholder="Street address" className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2" />
                  <div className="flex gap-2">
                    <input type="text" value={newLocCity} onChange={(e) => setNewLocCity(e.target.value)} placeholder="City" className="flex-1 rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2" />
                    <button
                      type="button"
                      disabled={busy || !newLocName.trim()}
                      onClick={async () => {
                        const out = await apiMutate('/api/locations', 'POST', {
                          name: newLocName,
                          addressLine: newLocAddr || '100 Main St',
                          city: newLocCity || 'New York',
                        });
                        if (out) {
                          setNewLocName('');
                          setNewLocAddr('');
                          setNewLocCity('');
                          setBanner('Added location.');
                        }
                      }}
                      className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-4 py-2 font-bold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {snap.locations.map((l) => (
                    <div key={l.id} className="rounded-[12px] border border-[#EDD9B5]/20 bg-[#081822] p-3 text-xs">
                      <div className="font-bold">{l.name}</div>
                      <div className="text-[#9DB3BF]">
                        {l.address_line}, {l.city}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold">Staff & Scanner PINs ({snap.members.length} / {getIntLim('max_staff_users') ?? '∞'})</h2>
                <div className="grid gap-3 sm:grid-cols-4 text-xs">
                  <input type="text" value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} placeholder="Full name" className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2" />
                  <input type="email" value={newStaffEmail} onChange={(e) => setNewStaffEmail(e.target.value)} placeholder="Email" className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2" />
                  <input type="text" maxLength={6} value={newStaffPin} onChange={(e) => setNewStaffPin(e.target.value.replace(/\D/g, ''))} placeholder="4-digit PIN" className="rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 font-mono" />
                  <button
                    type="button"
                    disabled={busy || !newStaffName.trim() || !newStaffEmail.trim()}
                    onClick={async () => {
                      const out = await apiMutate('/api/staff', 'POST', {
                        fullName: newStaffName,
                        email: newStaffEmail,
                        role: 'staff',
                        locationId: snap.locations[0]?.id || null,
                        pin: newStaffPin || '6789',
                      });
                      if (out) {
                        setNewStaffName('');
                        setNewStaffEmail('');
                        setBanner('Added staff member.');
                      }
                    }}
                    className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-4 py-2 font-bold cursor-pointer"
                  >
                    Invite Staff
                  </button>
                </div>
                <div className="space-y-2">
                  {snap.members.map((m) => (
                    <div key={m.user_id} className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/20 bg-[#081822] px-4 py-2.5 text-xs">
                      <div>
                        <span className="font-bold">{m.user_full_name || m.user_email}</span>
                        <span className="ml-2 text-[#9DB3BF]">{m.user_email}</span>
                      </div>
                      <span className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-2.5 py-0.5 font-mono text-[10px] uppercase">
                        {m.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 14. WEBHOOKS */}
          {section === 'webhooks' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-extrabold">Webhooks & POS Integrations</h2>
                {!apiAllowed && (
                  <span className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-3 py-1 font-mono text-[10px]">
                    Growth+ Required
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={whUrl}
                  onChange={(e) => setWhUrl(e.target.value)}
                  className="flex-1 rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3 py-2 font-mono text-xs"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const out = await apiMutate('/api/webhooks', 'POST', {
                      url: whUrl,
                      events: ['ledger.posted', 'coupon.redeemed'],
                    });
                    if (out) setBanner('Registered webhook endpoint.');
                  }}
                  className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  Add Endpoint
                </button>
              </div>
              <div className="space-y-2">
                {snap.webhook_endpoints.map((w) => (
                  <div key={w.id} className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/20 bg-[#081822] p-3 text-xs">
                    <div>
                      <div className="font-mono font-bold">{w.url}</div>
                      <div className="text-[#9DB3BF]">Events: {w.events.join(', ')}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const out = await apiMutate(`/api/webhooks/${w.id}/test`, 'POST');
                        if (out) setBanner(`Delivered webhook ping (HTTP ${out.delivery.response_code}).`);
                      }}
                      className="rounded-full border border-[#EDD9B5]/45 px-3 py-1 font-mono text-[10px] text-[#F7F4EC] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
                    >
                      Send Test Ping
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 15. IMPORTS/EXPORTS */}
          {section === 'imports' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6 space-y-4">
              <h2 className="font-display text-2xl font-extrabold">CSV Import & Data Jobs</h2>
              <textarea
                rows={4}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] p-3 font-mono text-xs text-[#F7F4EC]"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const lines = csvText.trim().split('\n').slice(1);
                    const rows = lines
                      .map((l) => l.split(',').map((s) => s.trim()))
                      .filter((cols) => cols[2])
                      .map((cols) => ({
                        first_name: cols[0] || 'Member',
                        last_name: cols[1] || '',
                        email: cols[2],
                        phone: cols[3] || undefined,
                      }));
                    const out = await apiMutate('/api/customers/import', 'POST', { rows });
                    if (out) setBanner(`Imported ${out.importedCount} customer record(s).`);
                  }}
                  className="rounded-full border border-[#EDD9B5]/45 bg-[#EDD9B5] text-[#081822] px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  Run CSV Import
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(snap.customers, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${snap.org.slug}-customers.json`;
                    a.click();
                  }}
                  className="rounded-full border border-[#EDD9B5]/45 bg-[#081822] px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  Download Customers JSON
                </button>
              </div>
              <div className="space-y-2">
                {snap.data_jobs.map((j) => (
                  <div key={j.id} className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/20 bg-[#081822] px-4 py-2 text-xs">
                    <span>
                      {j.direction.toUpperCase()} · {j.entity} ({j.rows_ok}/{j.rows_total} rows)
                    </span>
                    <span className="font-mono text-[#9DB3BF]">{j.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 16. BILLING */}
          {section === 'billing' && (
            <div className="space-y-5 rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6">
              <div>
                <h2 className="font-display text-2xl font-extrabold">Subscription Plan & Entitlements</h2>
                <p className="mt-1 text-xs text-[#9DB3BF]">
                  All feature gates and usage caps read directly from PostgreSQL <code className="font-mono">plans</code> and{' '}
                  <code className="font-mono">plan_entitlements</code>. Downgrading from Scale preserves custom{' '}
                  <code className="font-mono">layout_config</code> while safely reverting active passes to template mode.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {snap.plans.map((pl) => {
                  const isCurrent = pl.id === snap.plan.id;
                  return (
                    <div
                      key={pl.id}
                      className={`rounded-[16px] border-[1.5px] p-4 flex flex-col justify-between ${
                        isCurrent ? 'border-[#EDD9B5] bg-[#132F3F] text-[#F7F4EC]' : 'border-[#EDD9B5]/20 bg-[#081822] text-[#F7F4EC]'
                      }`}
                    >
                      <div>
                        <div className="font-display text-lg font-extrabold">{pl.name}</div>
                        <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                          {formatMoney(pl.price_month_minor, pl.currency)}/mo
                        </div>
                        <div className="mt-3 space-y-1 font-mono text-[11px] opacity-90">
                          {snap.all_entitlements
                            .filter((e) => e.plan_id === pl.id && e.int_value !== null)
                            .slice(0, 4)
                            .map((e) => (
                              <div key={e.key}>
                                {e.key.replace('max_', '')}: {e.int_value}
                              </div>
                            ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || isCurrent}
                        onClick={async () => {
                          const interval: BillingInterval = snap.subscription?.interval || 'month';
                          const out = await apiMutate('/api/billing/plan', 'POST', {
                            planCode: pl.code,
                            interval,
                          });
                          if (out) {
                            setBanner(
                              `Switched to ${pl.name}${
                                out.downgradedCount > 0
                                  ? ` — reverted ${out.downgradedCount} custom card design(s) to template while preserving layout_config.`
                                  : '.'
                              }`,
                            );
                          }
                        }}
                        className={`mt-4 w-full rounded-full border-[1.5px] py-2 text-xs font-bold cursor-pointer ${
                          isCurrent
                            ? 'border-[#EDD9B5]/40 bg-[#081822] text-[#EDD9B5]'
                            : 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822] hover:bg-[#F4E4C8]'
                        }`}
                      >
                        {isCurrent ? 'Current Plan' : `Switch to ${pl.name}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 17. AUDIT LOG */}
          {section === 'audit' && (
            <div className="rounded-[20px] border-[1.5px] border-[#EDD9B5]/30 bg-[#102836] p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#EDD9B5]" />
                <h2 className="font-display text-2xl font-extrabold">Immutable Audit Log</h2>
              </div>
              <div className="mt-4 divide-y divide-[#EDD9B5]/15">
                {snap.audit_log.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <span className="rounded border border-[#EDD9B5]/30 bg-[#081822] px-2 py-0.5 font-mono text-[10px]">
                        {a.action}
                      </span>
                      <span className="ml-2">{String(a.changes?.['summary'] || `${a.entity_type} #${a.entity_id || ''}`)}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#9DB3BF]">{formatDateTime(a.created_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
