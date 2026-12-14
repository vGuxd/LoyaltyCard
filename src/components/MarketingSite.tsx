import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Cookie,
  Download,
  Gift,
  Home,
  Lock,
  MapPin,
  Menu,
  MessageSquare,
  QrCode,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { exportQrPosterPng, exportQrPosterPrintPdf, formatMoney, getPublicOrigin } from '../lib/format.ts';
import type { PassLayout, Plan, PlanEntitlement } from '../shared/types.ts';
import { AppleWalletBadge, GoogleWalletBadge } from './WalletBadges.tsx';
import { WalletPassPreview } from './WalletPassPreview.tsx';

export type AppView = 'marketing' | 'dashboard' | 'onboarding' | 'scanner' | 'join' | 'card';

interface MarketingSiteProps {
  onNavigate: (view: AppView, params?: Record<string, string>) => void;
}

const CARD_SHOWCASE_DATA: Record<
  PassLayout,
  {
    label: string;
    orgName: string;
    programName: string;
    headerLabel: string;
    bgColor: string;
    fgColor: string;
    stripPattern: 'dots' | 'hatch' | 'grid' | 'solid';
    stampIcon: 'cup' | 'star' | 'check' | 'ticket' | 'crown';
    initialValue: number;
    targetValue: number;
    stepAmount: number;
    tierName?: string;
    summary: string;
    actionLabel: string;
  }
> = {
  stamp: {
    label: 'Stamp',
    orgName: 'Roast & Crumb',
    programName: 'Loyalty Card',
    headerLabel: '10TH COFFEE FREE',
    bgColor: '#102836',
    fgColor: '#F7F4EC',
    stripPattern: 'dots',
    stampIcon: 'cup',
    initialValue: 7,
    targetValue: 10,
    stepAmount: 1,
    summary: 'Classic buy-9-get-1-free stamp card with automatic round reset and mid-way milestones.',
    actionLabel: 'Simulate Checkout Stamp (+1)',
  },
  points: {
    label: 'Points',
    orgName: 'Roast & Crumb',
    programName: 'Roastery Bean Points',
    headerLabel: '10 PTS PER $1',
    bgColor: '#0C212C',
    fgColor: '#F7F4EC',
    stripPattern: 'hatch',
    stampIcon: 'star',
    initialValue: 420,
    targetValue: 500,
    stepAmount: 50,
    summary: 'Award points per dollar spent; unlock retail vouchers automatically at threshold.',
    actionLabel: 'Add $5 Spend (+50 pts)',
  },
  tier: {
    label: 'Tier',
    orgName: 'Atelier Barber',
    programName: 'Chair Club Tiers',
    headerLabel: 'NAVY · SLATE · CHAMPAGNE',
    bgColor: '#132F3F',
    fgColor: '#F7F4EC',
    stripPattern: 'grid',
    stampIcon: 'crown',
    initialValue: 1180,
    targetValue: 1500,
    stepAmount: 180,
    tierName: 'Reserve',
    summary: 'Reward your highest-spending regulars with escalating multipliers and priority perks.',
    actionLabel: 'Add Visit (+180 pts)',
  },
  prepaid: {
    label: 'Prepaid',
    orgName: 'Bistro Marais',
    programName: 'House Tab Prepaid',
    headerLabel: 'LOAD $50 GET $55',
    bgColor: '#102836',
    fgColor: '#F7F4EC',
    stripPattern: 'solid',
    stampIcon: 'check',
    initialValue: 3850,
    targetValue: 5500,
    stepAmount: 1000,
    summary: 'Turn regulars into upfront cashflow with bonus credit on prepaid wallet top-ups.',
    actionLabel: 'Top Up +$10',
  },
  membership: {
    label: 'Membership',
    orgName: 'Roast & Crumb',
    programName: 'Unlimited Filter Club',
    headerLabel: 'MONTHLY PASS',
    bgColor: '#0B1E29',
    fgColor: '#F7F4EC',
    stripPattern: 'dots',
    stampIcon: 'crown',
    initialValue: 1,
    targetValue: 1,
    stepAmount: 0,
    summary: 'Recurring monthly coffee clubs, studio passes, or VIP memberships billed via Stripe.',
    actionLabel: 'Flip Pass Details',
  },
  multipass: {
    label: 'Multipass',
    orgName: 'Form Pilates',
    programName: '10-Class Bundle',
    headerLabel: 'SESSION CREDITS',
    bgColor: '#132F3F',
    fgColor: '#F7F4EC',
    stripPattern: 'grid',
    stampIcon: 'ticket',
    initialValue: 7,
    targetValue: 10,
    stepAmount: -1,
    summary: 'Pre-sold bundles of 5, 10, or 20 coffees, haircuts, or studio classes checked off at reception.',
    actionLabel: 'Check In (-1 credit)',
  },
  coupon: {
    label: 'Coupon',
    orgName: 'Roast & Crumb',
    programName: 'Exclusive Offer · 20% OFF',
    headerLabel: 'SINGLE USE',
    bgColor: '#102836',
    fgColor: '#F7F4EC',
    stripPattern: 'hatch',
    stampIcon: 'ticket',
    initialValue: 1,
    targetValue: 1,
    stepAmount: 0,
    summary: 'Trackable one-time promo vouchers saved directly in Apple Wallet and Google Wallet.',
    actionLabel: 'Flip Coupon Terms',
  },
};

const FAQ_ITEMS = [
  {
    q: 'Which mobile wallets are supported?',
    a: 'Every Passmark card works natively with Apple Wallet on iPhone and Apple Watch, and Google Wallet on Android. Customers without either app get an instant web card link.',
  },
  {
    q: 'Do my customers need to download an app?',
    a: 'No. Customers scan your counter QR code, fill in two quick fields, accept consent, and tap Add to Apple Wallet or Google Wallet in under 20 seconds.',
  },
  {
    q: 'How do my staff scan cards at the till?',
    a: 'Open the Passmark Staff Scanner PWA on any tablet, phone, or POS browser, sign in with a 4-digit PIN, scan the customer QR code, and tap to stamp, log spend, or redeem.',
  },
  {
    q: 'Who owns the customer data?',
    a: 'You do. Every customer profile, consent timestamp, and ledger transaction belongs to your organization and can be exported anytime.',
  },
  {
    q: 'Is Passmark GDPR compliant?',
    a: 'Yes. We log explicit per-channel consent (wallet push, email, SMS), honor opt-outs before any campaign sends, and include one-click GDPR export and anonymization.',
  },
  {
    q: 'Can I cancel my subscription anytime?',
    a: 'Yes. Paid plans have no lock-in fees, and you can switch plans or export your member list anytime.',
  },
  {
    q: 'Can I switch from another loyalty program or paper punch cards?',
    a: 'Yes. Import existing customers via CSV with starting balances, or issue a migration QR poster that honors their current stamp count.',
  },
  {
    q: 'Are there extra costs for SMS or WhatsApp?',
    a: 'Lock-screen Apple and Google Wallet push notifications are included. Optional SMS or WhatsApp messaging credits are only used if you enable those channels.',
  },
  {
    q: 'Does it support multiple shop locations?',
    a: 'Yes. Passes work across all counters automatically while visits, staff PINs, scanners, and Google review routing track per location.',
  },
  {
    q: 'Can we use custom card layouts?',
    a: 'Apple and Google enforce clean wallet pass layouts where you customize brand colors, strip artwork, and fields. Custom web card block layouts unlock on the Scale plan.',
  },
];

const ENTITLEMENT_LABELS: Record<string, string> = {
  max_locations: 'Locations',
  max_card_designs: 'Card designs',
  max_scanners: 'Staff scanners',
  max_staff_users: 'Staff logins',
  wallet_passes: 'Apple & Google Wallet passes',
  campaigns: 'Campaigns & automations',
  coupons: 'Digital coupons',
  api_access: 'Webhooks & API access',
  custom_layout: 'Custom web card layout',
};

export const MarketingSite: React.FC<MarketingSiteProps> = ({ onNavigate }) => {
  const [heroFrontCard, setHeroFrontCard] = useState<'roast' | 'pilates'>('roast');
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [heroOfferClaimed, setHeroOfferClaimed] = useState(false);
  const [heroPhoneTab, setHeroPhoneTab] = useState<'home' | 'rewards' | 'offers' | 'profile'>('home');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PassLayout>('stamp');
  const [cardValue, setCardValue] = useState<number>(CARD_SHOWCASE_DATA.stamp.initialValue);
  const [cardFlipped, setCardFlipped] = useState(false);

  const [activeAlertIdx, setActiveAlertIdx] = useState(0);
  const [alertTriggerCount, setAlertTriggerCount] = useState(0);

  const [radarPos, setRadarPos] = useState<{ x: number; y: number }>({ x: 52, y: 48 });
  const [radarManualInside, setRadarManualInside] = useState<boolean | null>(null);

  const [posterBusiness, setPosterBusiness] = useState('Roast & Crumb');
  const [posterHeadline, setPosterHeadline] = useState('Your 10th coffee is on us.');
  const [posterSubline, setPosterSubline] = useState('Collect stamps, get rewards in seconds.');

  const [plans, setPlans] = useState<Plan[]>([]);
  const [entitlements, setEntitlements] = useState<PlanEntitlement[]>([]);
  const [billingCycle, setBillingCycle] = useState<'month' | 'year'>('year');

  const [previewRating, setPreviewRating] = useState<number>(5);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [bookCallOpen, setBookCallOpen] = useState(false);
  const [bookCallSent, setBookCallSent] = useState(false);
  const [partnersOpen, setPartnersOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ from: 'bot' | 'user'; text: string }[]>([
    { from: 'bot', text: 'Ask anything about Apple Wallet passes, counter QR setup, or plans.' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [cookieOpen, setCookieOpen] = useState(false);
  const [cookies, setCookies] = useState(() => {
    try {
      const saved = localStorage.getItem('passmark_cookie_prefs');
      if (saved) return JSON.parse(saved) as { essential: boolean; analytics: boolean; marketing: boolean };
    } catch {
      // ignore
    }
    return { essential: true, analytics: true, marketing: false };
  });

  useEffect(() => {
    fetch('/api/public/pricing')
      .then((r) => r.json())
      .then((data: { plans: Plan[]; entitlements: PlanEntitlement[] }) => {
        setPlans(data.plans || []);
        setEntitlements(data.entitlements || []);
      })
      .catch(() => {});
  }, []);

  const showcase = CARD_SHOWCASE_DATA[activeTab];
  const posterJoinText = `${getPublicOrigin()}/?view=join&org=11111111-1111-4111-8111-111111111111&biz=${encodeURIComponent(posterBusiness)}`;

  const handleSelectTab = (tab: PassLayout) => {
    setActiveTab(tab);
    setCardValue(CARD_SHOWCASE_DATA[tab].initialValue);
    setCardFlipped(false);
  };

  const handleSimulateShowcase = () => {
    if (showcase.stepAmount === 0) {
      setCardFlipped((f) => !f);
      return;
    }
    setCardValue((prev) => {
      const next = prev + showcase.stepAmount;
      if (activeTab === 'stamp' && next > showcase.targetValue) return 1;
      if (activeTab === 'multipass' && next < 0) return showcase.targetValue;
      return next;
    });
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    let reply = 'Passmark includes a 14-day free trial on Starter, Growth, and Scale—no card needed to publish your counter QR.';
    if (lower.includes('apple') || lower.includes('google') || lower.includes('wallet')) {
      reply = 'Customers tap Add to Apple Wallet or Add to Google Wallet from any QR scan. Zero app download needed.';
    } else if (lower.includes('price') || lower.includes('cost') || lower.includes('plan')) {
      reply = 'Starter starts at $33/mo, Growth (with automations & webhooks) is $74/mo, and Scale (custom layout + 10 locations) is $95/mo. Annual billing saves 2 months.';
    } else if (lower.includes('scan') || lower.includes('staff') || lower.includes('pos')) {
      reply = 'Open the Staff Scanner PWA on any phone or tablet, enter your 4-digit staff PIN (try 1234 or 4567 in the demo), and scan.';
    }
    setChatMessages((prev) => [...prev, { from: 'user', text: trimmed }, { from: 'bot', text: reply }]);
    setChatInput('');
  };

  const paidPlans = plans.filter((p) => p.code !== 'free');
  const freePlan = plans.find((p) => p.code === 'free');

  return (
    <div className="min-h-screen bg-[#081822] text-[#F7F4EC]">
      {/* 1. STICKY HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#EDD9B5]/20 bg-[#081822]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[#F7F4EC]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EDD9B5]/65 bg-[#0C212C] text-sm font-bold text-[#EDD9B5]">
              P
            </span>
            <span>Passmark</span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#9DB3BF] md:flex">
            <a href="#product" className="hover:text-[#EDD9B5] transition-colors">
              Product
            </a>
            <a href="#pricing" className="hover:text-[#EDD9B5] transition-colors">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => setPartnersOpen(true)}
              className="hover:text-[#EDD9B5] transition-colors cursor-pointer"
            >
              Partners
            </button>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="rounded-full px-4 py-2 text-sm font-medium text-[#F7F4EC] hover:bg-[#102836] whitespace-nowrap cursor-pointer"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="rounded-full bg-[#EDD9B5] px-5 py-2.5 text-sm font-bold text-[#081822] transition-colors hover:bg-[#F4E4C8] whitespace-nowrap cursor-pointer"
            >
              Start for free
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="rounded-[12px] border border-[#EDD9B5]/35 p-2 text-[#F7F4EC] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#EDD9B5]/20 bg-[#081822] px-4 py-4 md:hidden space-y-3">
            <a href="#product" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-base font-medium">
              Product
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-base font-medium">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPartnersOpen(true);
              }}
              className="block w-full py-2 text-left text-base font-medium"
            >
              Partners
            </button>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="rounded-full border border-[#EDD9B5]/45 px-5 py-2.5 text-sm font-semibold text-[#F7F4EC]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="rounded-full bg-[#EDD9B5] px-5 py-2.5 text-sm font-bold text-[#081822]"
              >
                Start for free
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION (Midnight Navy + Champagne Gold Wireframe) */}
      <section id="top" className="pm-geo-bg bg-[#081822] text-[#F7F4EC] py-14 sm:py-22 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/35 bg-[#102836] px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-[#EDD9B5]">
              <Sparkles className="h-3.5 w-3.5 text-[#EDD9B5]" />
              Apple Wallet & Google Wallet Ready
            </div>
            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.04] tracking-tight sm:text-6xl text-[#F7F4EC]">
              Bring first-time guests back like regulars.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#9DB3BF]">
              Collect stamps, unlock points, and deliver exclusive offers directly to your customer’s phone wallet in one scan—zero app to download.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-7 py-3.5 text-base font-bold text-[#081822] transition-colors hover:bg-[#F4E4C8] cursor-pointer"
              >
                Create your card in 1 minute
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setBookCallOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#102836]/75 px-6 py-3.5 text-base font-semibold text-[#F7F4EC] transition-colors hover:border-[#EDD9B5] hover:bg-[#132F3F] cursor-pointer"
              >
                Book a call
              </button>
            </div>

            <p className="mt-4 font-mono text-xs text-[#9DB3BF]">
              14-day free trial · No payment details · Live at your counter in minutes
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#EDD9B5]/15 pt-6">
              <span className="font-mono text-xs uppercase text-[#9DB3BF]">Try the live workspaces:</span>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="rounded-full border border-[#EDD9B5]/30 bg-[#102836] px-4 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
              >
                Merchant Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="rounded-full border border-[#EDD9B5]/30 bg-[#102836] px-4 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
              >
                Staff Scanner PWA
              </button>
              <button
                type="button"
                onClick={() => onNavigate('card', { code: 'PM-RC-1042' })}
                className="rounded-full border border-[#EDD9B5]/50 bg-[#132F3F] px-4 py-1.5 text-xs font-semibold text-[#EDD9B5] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer transition-colors"
              >
                Customer App (Clara)
              </button>
            </div>
          </div>

          {/* Right side interactive mobile loyalty experience matching reference screenshot */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6 flex justify-center"
          >
            <div className="relative w-full max-w-[390px] rounded-[40px] border-[2px] border-[#EDD9B5]/35 bg-[#081822] pm-geo-bg overflow-hidden pm-shadow-black">
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Status bar */}
                <div className="flex items-center justify-between px-2 font-mono text-[11px] font-semibold text-[#F7F4EC]">
                  <span>9:41</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] tracking-wider text-[#9DB3BF]">WALLET APP</span>
                    <span className="inline-flex h-2.5 w-5 rounded-[3px] border border-[#F7F4EC]/80 p-[1px]">
                      <span className="h-full w-full rounded-[1px] bg-[#F7F4EC]" />
                    </span>
                  </div>
                </div>

                {/* App Header: Circular logo badge + Store switcher + Notification bell */}
                <div className="flex items-center justify-between pt-0.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EDD9B5]/70 bg-[#0C212C] font-display text-sm font-bold text-[#EDD9B5]">
                      {heroFrontCard === 'roast' ? 'RC' : 'FP'}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHeroFrontCard((prev) => (prev === 'roast' ? 'pilates' : 'roast'));
                        setHeroFlipped(false);
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7F4EC] hover:text-[#EDD9B5] cursor-pointer"
                      title="Switch between member cards"
                    >
                      <span>{heroFrontCard === 'roast' ? 'Roast & Crumb' : 'Form Pilates'}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-[#9DB3BF]" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('card', { code: 'PM-RC-1042' })}
                    aria-label="Open full customer card"
                    className="relative p-1.5 text-[#F7F4EC] hover:text-[#EDD9B5] cursor-pointer"
                  >
                    <Bell className="h-5 w-5" />
                    <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#EDD9B5] ring-2 ring-[#081822]" />
                  </button>
                </div>

                {/* Greeting */}
                <div className="pt-0.5">
                  <div className="font-display text-2xl font-bold tracking-tight text-[#F7F4EC]">
                    Hello Clara 👋
                  </div>
                  <p className="text-xs text-[#9DB3BF]">Collect stamps, get rewards!</p>
                </div>

                <AnimatePresence mode="wait">
                  {heroPhoneTab === 'home' && (
                    <motion.div
                      key={`hero-home-${heroFrontCard}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-3"
                    >
                      {heroFrontCard === 'roast' ? (
                        <WalletPassPreview
                          variant="app"
                          orgName="Roast & Crumb"
                          programName="Loyalty Card"
                          passLayout="stamp"
                          memberName="Clara Osei"
                          memberCode="PM-RC-1042"
                          bgColor="#102836"
                          fgColor="#F7F4EC"
                          labelColor="#9DB3BF"
                          currentValue={7}
                          targetValue={10}
                          roundsCompleted={2}
                          footerNote="3 stamps to get a free coffee"
                          flipped={heroFlipped}
                          onFlip={() => setHeroFlipped((f) => !f)}
                        />
                      ) : (
                        <WalletPassPreview
                          variant="app"
                          orgName="Form Pilates"
                          programName="10-Class Bundle"
                          passLayout="multipass"
                          memberName="Clara Osei"
                          memberCode="PM-FP-2290"
                          bgColor="#132F3F"
                          fgColor="#F7F4EC"
                          labelColor="#9DB3BF"
                          headerLabel="SOHO STUDIO"
                          stripPattern="solid"
                          stampIcon="ticket"
                          currentValue={7}
                          targetValue={10}
                          roundsCompleted={1}
                          footerNote="3 sessions to complete your bundle"
                          flipped={heroFlipped}
                          onFlip={() => setHeroFlipped((f) => !f)}
                        />
                      )}

                      {/* Exclusive Offer Banner with Diagonal Facets + Coffee Tumbler */}
                      <div
                        className="relative overflow-hidden rounded-[24px] border border-[#EDD9B5]/40 p-4 sm:p-5"
                        style={{
                          background: 'radial-gradient(120% 100% at 15% 20%, #143344 0%, #0D222F 60%, #0A1B26 100%)',
                        }}
                      >
                        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" viewBox="0 0 400 200" preserveAspectRatio="none">
                          <path d="M 145 200 Q 245 108 400 22 L 400 200 Z" fill="#091B26" fillOpacity="0.62" />
                          <path d="M 210 0 L 325 200" stroke="#EDD9B5" strokeOpacity="0.14" strokeWidth="1" fill="none" />
                          <path d="M 275 0 L 118 200" stroke="#EDD9B5" strokeOpacity="0.11" strokeWidth="1" fill="none" />
                          <path d="M 188 200 L 400 108" stroke="#EDD9B5" strokeOpacity="0.58" strokeWidth="1.2" fill="none" />
                        </svg>
                        <div className="relative z-10 max-w-[66%]">
                          <div className="text-xs font-medium text-[#EDD9B5]">Exclusive Offer</div>
                          <div className="mt-0.5 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#F7F4EC]">
                            20% OFF
                          </div>
                          <div className="text-xs text-[#E2ECEF]">on your next coffee</div>
                          <button
                            type="button"
                            onClick={() => setHeroOfferClaimed((v) => !v)}
                            className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#EDD9B5] px-4 py-1.5 text-xs font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer transition-colors"
                          >
                            {heroOfferClaimed ? 'Offer Claimed ✓' : 'Claim Offer →'}
                          </button>
                        </div>
                        <svg
                          viewBox="0 0 110 130"
                          className="pointer-events-none absolute -bottom-2 right-2 h-28 w-24 drop-shadow-[0_12px_18px_rgba(0,0,0,0.6)]"
                          aria-hidden="true"
                        >
                          <g transform="rotate(-8 55 65)">
                            <rect x="26" y="14" width="58" height="14" rx="5" fill="#7D878E" />
                            <rect x="30" y="8" width="50" height="8" rx="3" fill="#B8C1C7" />
                            <path d="M27 28 H83 L76 116 C75 121 71 124 66 124 H44 C39 124 35 121 34 116 Z" fill="#171C20" stroke="#EDD9B5" strokeOpacity="0.18" />
                            <path d="M55 56 L46 76 H50 L55 65 L60 76 H64 Z" fill="#EDD9B5" opacity="0.9" />
                          </g>
                        </svg>
                      </div>

                      {/* Your Points card */}
                      <div className="flex items-center justify-between rounded-[24px] border border-[#EDD9B5]/14 bg-[#0B1F2B]/80 px-4 py-3.5">
                        <div>
                          <div className="text-xs font-medium text-[#9DB3BF]">Your Points</div>
                          <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#F7F4EC]">
                            420 pts
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('card', { code: 'PM-RC-1042' })}
                          className="inline-flex items-center gap-1 rounded-full border border-[#EDD9B5]/35 bg-transparent px-3.5 py-1.5 text-xs font-medium text-[#F7F4EC] hover:border-[#EDD9B5] hover:bg-[#102836] cursor-pointer transition-colors"
                        >
                          See details <ChevronRight className="h-3.5 w-3.5 text-[#EDD9B5]" />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {heroPhoneTab !== 'home' && (
                    <motion.div
                      key={`hero-sub-${heroPhoneTab}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="rounded-[20px] border border-[#EDD9B5]/30 bg-[#102836] p-5 space-y-3"
                    >
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[#EDD9B5]">
                        {heroPhoneTab === 'rewards'
                          ? 'Unlocked & Upcoming Rewards'
                          : heroPhoneTab === 'offers'
                            ? 'Member-Only Wallet Offers'
                            : 'Member Pass Details'}
                      </div>
                      <div className="font-display text-lg font-bold text-[#F7F4EC]">
                        {heroPhoneTab === 'rewards'
                          ? 'Free Signature Espresso at 10 stamps'
                          : heroPhoneTab === 'offers'
                            ? '20% OFF + Double Stamp Mornings'
                            : 'Clara Osei · PM-RC-1042'}
                      </div>
                      <p className="text-xs leading-relaxed text-[#9DB3BF]">
                        {heroPhoneTab === 'rewards'
                          ? '3 more stamps left in this round. Scan your counter QR pass to claim automatically.'
                          : heroPhoneTab === 'offers'
                            ? 'Saved directly inside Apple Wallet & Google Wallet with real-time lock-screen updates.'
                            : 'Opted into lock-screen pass notifications · Preferred site: Crosby Flagship.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('card', { code: 'PM-RC-1042' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#EDD9B5] px-4 py-2 text-xs font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                      >
                        Open Live Customer App <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 4-tab mobile bottom bar with curved hairline top edge */}
              <div className="rounded-t-[24px] border-t border-[#EDD9B5]/25 bg-[#07151E]/95 px-2 pt-3 pb-2.5">
                <div className="grid grid-cols-4">
                  {[
                    { id: 'home', label: 'Home', icon: Home },
                    { id: 'rewards', label: 'Rewards', icon: Gift },
                    { id: 'offers', label: 'Offers', icon: Tag },
                    { id: 'profile', label: 'Profile', icon: UserIcon },
                  ].map((t) => {
                    const Icon = t.icon;
                    const active = heroPhoneTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setHeroPhoneTab(t.id as 'home' | 'rewards' | 'offers' | 'profile')}
                        className={`flex flex-col items-center gap-1 pb-1 text-[11px] font-medium cursor-pointer transition-colors ${
                          active ? 'text-[#EDD9B5]' : 'text-[#9DB3BF] hover:text-[#F7F4EC]'
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                        <span>{t.label}</span>
                        <span
                          className={`mt-0.5 h-[2px] w-11 rounded-full transition-opacity ${
                            active ? 'bg-[#EDD9B5] opacity-100' : 'opacity-0'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="mx-auto mt-1.5 h-1 w-28 rounded-full bg-[#F7F4EC]/90" />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. INTERACTIVE CARD SHOWCASE (Elevated Petrol Slate) */}
      <section id="product" className="pm-geo-bg bg-[#0D212D] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#EDD9B5]">
              7 Wallet Formats
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Pick a card to see it work.
            </h2>
            <p className="mt-3 text-base text-[#9DB3BF]">
              Switch between all seven native pass formats, simulate a checkout scan, or tap the card to flip its details.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {(Object.keys(CARD_SHOWCASE_DATA) as PassLayout[]).map((key) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTab(key)}
                  className={`relative rounded-full border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#EDD9B5] text-[#081822]'
                      : 'border-[#EDD9B5]/30 bg-[#081822]/75 text-[#F7F4EC] hover:border-[#EDD9B5]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="showcaseTabPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#EDD9B5]"
                    />
                  )}
                  <span className="relative z-10">{CARD_SHOWCASE_DATA[key].label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-10 grid grid-cols-1 items-center gap-10 rounded-[26px] border border-[#EDD9B5]/30 bg-[#081822] p-6 text-[#F7F4EC] sm:p-10 lg:grid-cols-12 pm-shadow-black">
            <div className="lg:col-span-6 flex justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeTab}-${cardFlipped ? 'back' : 'front'}`}
                  initial={{ opacity: 0, rotateY: cardFlipped ? -14 : 14, scale: 0.97 }}
                  animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                  exit={{ opacity: 0, rotateY: cardFlipped ? 14 : -14, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  className="w-full flex justify-center"
                >
                  <WalletPassPreview
                    orgName={showcase.orgName}
                    programName={showcase.programName}
                    passLayout={activeTab}
                    headerLabel={showcase.headerLabel}
                    bgColor={showcase.bgColor}
                    fgColor={showcase.fgColor}
                    labelColor="#9DB3BF"
                    stripPattern={showcase.stripPattern}
                    stampIcon={showcase.stampIcon}
                    currentValue={cardValue}
                    targetValue={showcase.targetValue}
                    tierName={showcase.tierName}
                    flipped={cardFlipped}
                    onFlip={() => setCardFlipped((f) => !f)}
                    onSlotClick={
                      activeTab === 'stamp' || activeTab === 'multipass'
                        ? (idx) => setCardValue(idx + 1 === cardValue ? idx : idx + 1)
                        : undefined
                    }
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="inline-block rounded-full border border-[#EDD9B5]/50 bg-[#102836] px-3.5 py-1 font-mono text-xs font-bold uppercase text-[#EDD9B5]">
                {showcase.label} Card
              </div>
              <h3 className="font-display text-3xl font-bold text-[#F7F4EC]">{showcase.programName}</h3>
              <p className="text-base leading-relaxed text-[#9DB3BF]">
                {showcase.summary}{' '}
                {(activeTab === 'stamp' || activeTab === 'multipass') &&
                  'Click any individual stamp circle or move your mouse across the pass to inspect tilt.'}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleSimulateShowcase}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-6 py-3 text-sm font-bold text-[#081822] transition-colors hover:bg-[#F4E4C8] cursor-pointer"
                >
                  {showcase.actionLabel}
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setCardFlipped((f) => !f)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#102836] px-5 py-3 text-sm font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4 text-[#EDD9B5]" />
                  Flip card
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. A CARD FOR EVERY KIND OF REGULAR */}
      <section className="bg-[#081822] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 flex justify-center">
            <WalletPassPreview
              orgName="Roast & Crumb"
              programName="Saturday Pastry Stamps"
              passLayout="stamp"
              memberName="Marcus Lindqvist"
              memberCode="PM-RC-1088"
              bgColor="#132F3F"
              fgColor="#F7F4EC"
              labelColor="#9DB3BF"
              stripPattern="hatch"
              stampIcon="cup"
              currentValue={9}
              targetValue={10}
              roundsCompleted={1}
            />
          </div>
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-display text-3xl font-bold sm:text-5xl">
              A card for every kind of regular.
            </h2>
            <p className="text-base leading-relaxed text-[#9DB3BF]">
              Whether they walk in every morning for a flat white or book a monthly chair, their card lives right next to their payment cards—never lost in a wallet drawer.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <AppleWalletBadge tone="dark" onClick={() => onNavigate('card', { code: 'PM-RC-1042' })} />
              <GoogleWalletBadge tone="gold" onClick={() => onNavigate('card', { code: 'PM-RC-1042' })} />
            </div>
            <p className="font-mono text-xs text-[#9DB3BF]">
              100% native Wallet integration · Instant web card fallback on any browser
            </p>
          </div>
        </div>
      </section>

      {/* 5. LOCK-SCREEN OFFERS */}
      <section className="pm-geo-bg bg-[#0D212D] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#EDD9B5]">
              <Bell className="h-4 w-4" />
              Zero App · Zero SMS Fees
            </div>
            <h2 className="font-display text-3xl font-bold sm:text-5xl">
              Your next offer, on their lock screen.
            </h2>
            <p className="text-base leading-relaxed text-[#9DB3BF]">
              Update card text or trigger an automated win-back alert, and Apple & Google Wallet deliver a native banner directly to customers who opted in.
            </p>
            <ul className="space-y-3 pt-2 text-sm text-[#F7F4EC]">
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#EDD9B5]" />
                <span>Automated 14-day and 30-day win-back nudges with consent enforcement.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#EDD9B5]" />
                <span>Birthday treats and 20% off offers sent with one click.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#EDD9B5]" />
                <span>No app install friction, email bounce filters, or per-SMS surcharges.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            {(() => {
              const alerts = [
                {
                  time: '08:15',
                  title: 'Exclusive Offer: 20% OFF Today',
                  body: 'Claim 20% off your next coffee before noon. Flash your card at Crosby or West Village.',
                  label: '20% Offer',
                },
                {
                  time: '14:00',
                  title: '14-Day Win-Back: Free Oat Upgrade',
                  body: 'We miss seeing your mug at the bar. Stop by this week for a complimentary oat pour.',
                  label: 'Win-Back',
                },
                {
                  time: '09:00',
                  title: 'Happy Birthday, Clara',
                  body: 'Your complimentary Cardamom Knot voucher is loaded inside your Apple Wallet pass.',
                  label: 'Birthday',
                },
              ];
              const currentAlert = alerts[activeAlertIdx % alerts.length];
              return (
                <div className="w-full max-w-sm rounded-[28px] border border-[#EDD9B5]/35 bg-[#081822] p-6 text-[#F7F4EC] pm-shadow-black">
                  <div className="text-center font-mono text-xs text-[#9DB3BF]">Tuesday, {currentAlert.time}</div>
                  <div className="mt-1 text-center font-display text-5xl font-bold tabular-nums">
                    {currentAlert.time}
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeAlertIdx}-${alertTriggerCount}`}
                      initial={{ opacity: 0, y: -14, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                      className="mt-6 rounded-[18px] border border-[#EDD9B5]/40 bg-[#102836] p-4 text-[#F7F4EC]"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-2">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#EDD9B5]/60 bg-[#081822] text-[10px] font-bold text-[#EDD9B5]">
                            R
                          </span>
                          ROAST & CRUMB
                        </span>
                        <span className="font-mono text-[10px] text-[#9DB3BF]">now</span>
                      </div>
                      <div className="mt-2 font-display text-base font-bold text-[#EDD9B5]">{currentAlert.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#E2ECEF]">{currentAlert.body}</p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                    {alerts.map((al, idx) => (
                      <button
                        key={al.label}
                        type="button"
                        onClick={() => {
                          setActiveAlertIdx(idx);
                          setAlertTriggerCount((c) => c + 1);
                        }}
                        className={`rounded-full border px-3 py-1 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                          activeAlertIdx === idx
                            ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822]'
                            : 'border-[#EDD9B5]/25 bg-[#102836] text-[#9DB3BF] hover:border-[#EDD9B5]'
                        }`}
                      >
                        {al.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* 6. NEARBY ALERT WITH CURSOR-REACTIVE GEOFENCE RADAR */}
      <section className="bg-[#081822] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 order-2 lg:order-1 flex justify-center">
            {(() => {
              const dist = Math.hypot(radarPos.x - 50, radarPos.y - 50);
              const insideZone = radarManualInside !== null ? radarManualInside : dist <= 28;
              return (
                <div className="w-full max-w-sm rounded-[24px] border border-[#EDD9B5]/35 bg-[#102836] p-5 pm-shadow-black">
                  <div className="flex items-center justify-between border-b border-[#EDD9B5]/15 pb-3">
                    <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#F7F4EC]">
                      <MapPin className="h-4 w-4 text-[#EDD9B5]" />
                      150m Geofence Zone
                    </div>
                    <span className="font-mono text-[10px] text-[#EDD9B5]">
                      {insideZone ? 'INSIDE RADIUS' : 'MOVE CURSOR NEAR SHOP'}
                    </span>
                  </div>

                  {/* Interactive cursor geofence radar */}
                  <div
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const nx = Math.min(92, Math.max(8, ((e.clientX - rect.left) / rect.width) * 100));
                      const ny = Math.min(92, Math.max(8, ((e.clientY - rect.top) / rect.height) * 100));
                      setRadarManualInside(null);
                      setRadarPos({ x: nx, y: ny });
                    }}
                    onClick={() => setRadarManualInside((prev) => !(prev ?? insideZone))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setRadarManualInside((prev) => !(prev ?? insideZone));
                      }
                    }}
                    aria-label="Interactive 150m store geofence preview — move mouse or press enter to toggle proximity alert"
                    className="relative mt-4 h-36 w-full overflow-hidden rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] cursor-crosshair select-none"
                  >
                    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-20" aria-hidden="true">
                      <defs>
                        <pattern id="radar-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#EDD9B5" strokeWidth="1" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#radar-grid)" />
                    </svg>

                    <div
                      className={`pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-dashed transition-colors ${
                        insideZone ? 'border-[#EDD9B5] bg-[#EDD9B5]/15' : 'border-[#EDD9B5]/45'
                      }`}
                    />
                    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-[#EDD9B5] bg-[#0C212C] font-display text-xs font-bold text-[#EDD9B5]">
                      R
                    </div>
                    <motion.div
                      animate={{ left: `${radarPos.x}%`, top: `${radarPos.y}%` }}
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-[2px] border-[#081822] bg-[#EDD9B5]"
                    />
                  </div>

                  <AnimatePresence mode="wait">
                    {insideZone ? (
                      <motion.div
                        key="inside"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="mt-4 rounded-[14px] border border-[#EDD9B5]/60 bg-[#132F3F] p-4 text-[#F7F4EC]"
                      >
                        <div className="font-display text-sm font-bold text-[#EDD9B5]">You’re steps from Roast & Crumb</div>
                        <p className="mt-1 text-xs text-[#E2ECEF]">
                          20% OFF offer & loyalty card ready to scan at Crosby Flagship.
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="outside"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="mt-4 rounded-[14px] border border-[#EDD9B5]/20 bg-[#081822] p-4 text-[#9DB3BF]"
                      >
                        <div className="font-display text-sm font-bold text-[#F7F4EC]">Outside geofence</div>
                        <p className="mt-1 text-xs">
                          Move your cursor into the center circle (or tap the map) to trigger the lock-screen pass alert.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <p className="mt-3 font-mono text-[11px] text-[#9DB3BF]">
                    Illustrative lock-screen proximity preview (Apple Wallet relevant locations; 150m default radius in schema).
                  </p>
                </div>
              );
            })()}
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 space-y-4">
            <h2 className="font-display text-3xl font-bold sm:text-5xl">
              Remind regulars when they walk past your door.
            </h2>
            <p className="text-base leading-relaxed text-[#9DB3BF]">
              Pin shop coordinates on each location record. Move your pointer across the 150m zone preview to see how Apple Wallet surfaces a loyalty card automatically when a regular walks nearby.
            </p>
          </div>
        </div>
      </section>

      {/* 7. REFERRALS */}
      <section className="pm-geo-bg bg-[#0D212D] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#EDD9B5]">
              <Share2 className="h-4 w-4" />
              Built-in Word of Mouth
            </div>
            <h2 className="font-display text-3xl font-bold sm:text-5xl">
              Regulars invite friends. Both get rewarded.
            </h2>
            <p className="text-base leading-relaxed text-[#9DB3BF]">
              Every card carries a unique invite link. When a friend joins and completes their first scan, both accounts receive bonus stamps or points via immutable ledger entries.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('join', { ref: 'CLARA8' })}
              className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-6 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer transition-colors"
            >
              Test Invite Join Link (Ref: CLARA8)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[20px] border border-[#EDD9B5]/25 bg-[#102836] p-6 text-[#F7F4EC]">
              <div className="font-mono text-xs text-[#EDD9B5]">REFERRER · CLARA8</div>
              <div className="mt-2 font-display text-2xl font-bold">+1 Bonus Stamp</div>
              <p className="mt-2 text-xs text-[#9DB3BF]">
                Automatically posted to Clara’s card when her friend joins.
              </p>
            </div>
            <div className="rounded-[20px] border border-[#EDD9B5]/50 bg-[#132F3F] p-6 text-[#F7F4EC]">
              <div className="font-mono text-xs text-[#EDD9B5]">FRIEND · NEW SIGNUP</div>
              <div className="mt-2 font-display text-2xl font-bold">+2 Welcome Stamps</div>
              <p className="mt-2 text-xs text-[#E2ECEF]">
                Instant head start saved inside Apple Wallet or Google Wallet.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. HOW IT WORKS: 4 STEPS */}
      <section className="bg-[#081822] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl">
            <div className="font-mono text-xs uppercase tracking-widest text-[#EDD9B5]">How It Works</div>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Four steps from till to wallet.</h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { n: '01', title: 'Scan', body: 'Display your counter tent QR poster or checkout table sticker.' },
              { n: '02', title: 'Join', body: 'Customer enters name and email in 15 seconds with clear GDPR toggles.' },
              { n: '03', title: 'Save', body: 'Card saves natively to Apple Wallet, Google Wallet, or mobile browser.' },
              { n: '04', title: 'Return', body: 'Staff scan in 1 tap at checkout; ledger & milestones update live.' },
            ].map((step, i) => (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.24, delay: i * 0.06 }}
                whileHover={{ y: -5 }}
                className="rounded-[22px] border border-[#EDD9B5]/25 bg-[#102836] p-6 text-[#F7F4EC] transition-colors hover:border-[#EDD9B5]/60"
              >
                <div className="font-mono text-sm font-bold text-[#EDD9B5]">{step.n}</div>
                <h3 className="mt-4 font-display text-2xl font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9DB3BF]">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. QR POSTER BUILDER PREVIEW */}
      <section className="pm-geo-bg bg-[#0D212D] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[#EDD9B5]">
              <QrCode className="h-4 w-4" />
              Ready To Print & Share
            </div>
            <h2 className="font-display text-3xl font-bold sm:text-5xl">
              Counter QR posters & Instagram Stories in one click.
            </h2>
            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#9DB3BF]">Shop Name</label>
                <input
                  value={posterBusiness}
                  onChange={(e) => setPosterBusiness(e.target.value)}
                  className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm font-medium text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#9DB3BF]">Poster Headline</label>
                <input
                  value={posterHeadline}
                  onChange={(e) => setPosterHeadline(e.target.value)}
                  className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm font-medium text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#9DB3BF]">Subline</label>
                <input
                  value={posterSubline}
                  onChange={(e) => setPosterSubline(e.target.value)}
                  className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm font-medium text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  void exportQrPosterPng({
                    businessName: posterBusiness,
                    headline: posterHeadline,
                    subline: posterSubline,
                    joinUrl: posterJoinText,
                    variant: 'poster',
                  })
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-5 py-2.5 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  void exportQrPosterPrintPdf({
                    businessName: posterBusiness,
                    headline: posterHeadline,
                    subline: posterSubline,
                    joinUrl: posterJoinText,
                  })
                }
                className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/40 bg-[#102836] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
              >
                Print PDF / HTML
              </button>
              <button
                type="button"
                onClick={() =>
                  void exportQrPosterPng({
                    businessName: posterBusiness,
                    headline: posterHeadline,
                    subline: posterSubline,
                    joinUrl: posterJoinText,
                    variant: 'story',
                  })
                }
                className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/40 bg-[#102836] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
              >
                Instagram Story (9:16)
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-sm rounded-[26px] border border-[#EDD9B5]/35 bg-[#081822] p-8 text-center text-[#F7F4EC] pm-shadow-black">
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#EDD9B5]">
                {posterBusiness}
              </div>
              <h3 className="mt-2 font-display text-2xl font-bold leading-tight">{posterHeadline}</h3>
              <p className="mt-2 text-xs text-[#9DB3BF]">{posterSubline}</p>
              <div className="mx-auto mt-6 inline-block rounded-[18px] border border-[#EDD9B5] bg-[#F7F4EC] p-4">
                <img
                  src={`/api/qr/svg?text=${encodeURIComponent(posterJoinText)}`}
                  alt="Generated QR code for counter poster"
                  className="h-44 w-44 block"
                />
              </div>
              <div className="mt-5 font-mono text-[11px] font-bold text-[#EDD9B5]">
                1. SCAN · 2. ADD TO WALLET · 3. COLLECT
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. GOOGLE REVIEW REQUESTS */}
      <section className="bg-[#081822] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-block rounded-full border border-[#EDD9B5]/40 bg-[#102836] px-3.5 py-1 font-mono text-xs font-bold uppercase text-[#EDD9B5]">
              Paid Plans Feature
            </div>
            <h2 className="font-display text-3xl font-bold sm:text-5xl">
              Turn happy checkouts into five-star Google reviews.
            </h2>
            <p className="text-base leading-relaxed text-[#9DB3BF]">
              Prompt regulars after their 2nd visit or reward redemption. Four- and five-star ratings link straight to Google Maps; lower scores route privately to your team inbox.
            </p>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-md rounded-[24px] border border-[#EDD9B5]/35 bg-[#102836] p-6 pm-shadow-black">
              <div className="font-mono text-xs uppercase text-[#EDD9B5]">Interactive Review Preview</div>
              <div className="mt-2 font-display text-xl font-bold">How was Crosby Flagship today?</div>
              <div className="mt-4 flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <motion.button
                    key={n}
                    type="button"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setPreviewRating(n)}
                    aria-label={`Rate ${n} stars`}
                    className={`flex h-11 w-11 items-center justify-center rounded-[12px] border transition-colors cursor-pointer ${
                      previewRating >= n
                        ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822]'
                        : 'border-[#EDD9B5]/30 bg-[#081822] text-[#9DB3BF]'
                    }`}
                  >
                    <Star className="h-5 w-5" fill={previewRating >= n ? 'currentColor' : 'none'} />
                  </motion.button>
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={previewRating >= 4 ? 'public' : 'private'}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="mt-5 rounded-[14px] border border-[#EDD9B5]/25 bg-[#081822] p-4 text-xs"
                >
                  {previewRating >= 4 ? (
                    <div>
                      <div className="font-bold text-[#EDD9B5]">Routed to public Google Review URL</div>
                      <p className="mt-1 text-[#9DB3BF]">
                        “Love hearing that! Mind leaving us a quick 5-second Google review?”
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="font-bold text-[#F7F4EC]">Routed to private manager feedback</div>
                      <p className="mt-1 text-[#9DB3BF]">
                        Captured inside your dashboard so a manager can follow up directly.
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* 11. FREE-TRIAL BANNER (Warm Champagne Banner) */}
      <section className="bg-[#EDD9B5] text-[#081822] py-14 px-4 sm:px-6 border-b border-[#081822]/20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Launch your counter QR in 60 seconds.
            </h2>
            <p className="mt-2 text-sm font-medium text-[#081822]/80">
              14-day free trial on paid plans. No payment details required.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="rounded-full bg-[#081822] px-7 py-3.5 text-sm font-bold text-[#EDD9B5] hover:bg-[#102836] whitespace-nowrap cursor-pointer"
          >
            Start your free trial
          </button>
        </div>
      </section>

      {/* 12. PRICING SECTION */}
      <section id="pricing" className="pm-geo-bg bg-[#081822] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-[#EDD9B5]">Transparent Plans</div>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Simple pricing as you grow.</h2>
            </div>

            <div className="inline-flex rounded-full border border-[#EDD9B5]/35 bg-[#102836] p-1">
              {(['month', 'year'] as const).map((cycle) => {
                const active = billingCycle === cycle;
                return (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`relative rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
                      active ? 'text-[#081822]' : 'text-[#9DB3BF] hover:text-[#F7F4EC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="billingTogglePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#EDD9B5]"
                      />
                    )}
                    <span className="relative z-10">
                      {cycle === 'month' ? 'Monthly' : 'Yearly (2 mos free)'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {paidPlans.map((plan) => {
              const planEnts = entitlements.filter((e) => e.plan_id === plan.id);
              const priceMinor = billingCycle === 'month' ? plan.price_month_minor : Math.round(plan.price_year_minor / 12);
              const isPopular = plan.code === 'growth';

              return (
                <motion.div
                  key={plan.id}
                  whileHover={{ y: -5 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className={`flex flex-col justify-between rounded-[24px] border p-7 ${
                    isPopular
                      ? 'border-[#EDD9B5] bg-[#132F3F] text-[#F7F4EC] pm-shadow-black'
                      : 'border-[#EDD9B5]/25 bg-[#102836] text-[#F7F4EC]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold">{plan.name}</h3>
                      {isPopular && (
                        <span className="rounded-full bg-[#EDD9B5] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#081822]">
                          Most popular
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-[#9DB3BF]">
                      {plan.trial_days}-day free trial · Cancel anytime
                    </p>

                    <div className="mt-6 flex items-baseline gap-2">
                      <span className="font-display text-4xl font-bold tabular-nums text-[#EDD9B5]">
                        {formatMoney(priceMinor, plan.currency)}
                      </span>
                      <span className="text-xs text-[#9DB3BF]">
                        / month {billingCycle === 'year' ? '(billed annually)' : ''}
                      </span>
                    </div>

                    <ul className="mt-6 space-y-2.5 border-t border-[#EDD9B5]/15 pt-5 text-sm">
                      {planEnts.map((ent) => {
                        const enabled = ent.bool_value !== false;
                        const label = ENTITLEMENT_LABELS[ent.key] || ent.key;
                        return (
                          <li key={ent.key} className={`flex items-center justify-between gap-3 ${!enabled ? 'opacity-45' : ''}`}>
                            <span className="flex items-center gap-2">
                              {enabled ? <Check className="h-4 w-4 shrink-0 text-[#EDD9B5]" /> : <X className="h-4 w-4 shrink-0 text-[#9DB3BF]" />}
                              {label}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#EDD9B5]">
                              {ent.int_value !== null ? ent.int_value.toLocaleString('en-US') : ent.bool_value ? 'Included' : '—'}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('onboarding')}
                    className={`mt-8 w-full rounded-full py-3 text-sm font-bold transition-colors cursor-pointer ${
                      isPopular
                        ? 'bg-[#EDD9B5] text-[#081822] hover:bg-[#F4E4C8]'
                        : 'border border-[#EDD9B5]/50 bg-[#081822] text-[#F7F4EC] hover:bg-[#EDD9B5] hover:text-[#081822]'
                    }`}
                  >
                    Start {plan.trial_days}-day free trial
                  </button>
                </motion.div>
              );
            })}
          </div>

          {freePlan && (
            <div className="mt-6 rounded-[20px] border border-[#EDD9B5]/25 bg-[#102836] px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <span className="font-display font-bold text-[#F7F4EC]">Free sandbox plan ($0)</span>
                <span className="ml-2 text-[#9DB3BF]">
                  1 location, 1 card design, web cards included (upgrade to Starter+ for native Apple & Google Wallet passes).
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="font-mono text-xs font-bold text-[#EDD9B5] underline cursor-pointer"
              >
                Try onboarding
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 13. FAQ ACCORDION */}
      <section className="bg-[#0D212D] text-[#F7F4EC] py-16 sm:py-24 px-4 sm:px-6 border-b border-[#EDD9B5]/15">
        <div className="mx-auto max-w-4xl">
          <h2 className="font-display text-3xl font-bold sm:text-5xl">Questions owners ask before switching.</h2>
          <div className="mt-10 divide-y divide-[#EDD9B5]/15 rounded-[22px] border border-[#EDD9B5]/30 bg-[#081822] overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-display text-lg font-bold text-[#F7F4EC] hover:bg-[#102836] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#EDD9B5]' : 'text-[#9DB3BF]'}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 text-sm leading-relaxed text-[#9DB3BF]">{item.a}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 14. FINAL CTA & FOOTER */}
      <footer className="bg-[#081822] text-[#F7F4EC] pt-16 pb-12 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-[26px] border border-[#EDD9B5]/45 bg-[#102836] p-8 sm:p-12 text-[#F7F4EC] flex flex-col justify-between gap-6 md:flex-row md:items-center pm-shadow-black">
            <div>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">Ready to put your card on every phone?</h2>
              <p className="mt-2 text-sm text-[#9DB3BF]">
                Publish your branded pass, download your counter QR poster, and start scanning today.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="rounded-full bg-[#EDD9B5] px-7 py-3.5 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] whitespace-nowrap cursor-pointer"
            >
              Create your card free
            </button>
          </div>

          <div className="mt-14 grid grid-cols-2 gap-8 border-t border-[#EDD9B5]/15 pt-10 text-sm sm:grid-cols-4">
            <div>
              <div className="font-display text-base font-bold text-[#EDD9B5]">Passmark</div>
              <p className="mt-2 text-xs text-[#9DB3BF]">
                Wallet-native loyalty cards & checkout scanner for independent hospitality, retail, and studios.
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#EDD9B5]/35 bg-[#102836] px-3 py-1 font-mono text-[11px]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#EDD9B5]" />
                GDPR Ready
              </div>
            </div>

            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#EDD9B5]">Resources</div>
              <ul className="mt-3 space-y-2 text-xs text-[#9DB3BF]">
                <li><button type="button" onClick={() => onNavigate('onboarding')} className="hover:text-[#F7F4EC] cursor-pointer">Card Wizard</button></li>
                <li><button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#F7F4EC] cursor-pointer">Merchant Demo</button></li>
                <li><button type="button" onClick={() => onNavigate('scanner')} className="hover:text-[#F7F4EC] cursor-pointer">Staff Scanner PWA</button></li>
                <li><button type="button" onClick={() => onNavigate('join')} className="hover:text-[#F7F4EC] cursor-pointer">Customer Join Page</button></li>
              </ul>
            </div>

            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#EDD9B5]">Help & Contact</div>
              <ul className="mt-3 space-y-2 text-xs text-[#9DB3BF]">
                <li><button type="button" onClick={() => setBookCallOpen(true)} className="hover:text-[#F7F4EC] cursor-pointer">Book a setup call</button></li>
                <li><button type="button" onClick={() => setPartnersOpen(true)} className="hover:text-[#F7F4EC] cursor-pointer">Agency Partners</button></li>
                <li><a href="mailto:hello@passmark.cards" className="hover:text-[#F7F4EC]">hello@passmark.cards</a></li>
              </ul>
            </div>

            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#EDD9B5]">Legal & Privacy</div>
              <ul className="mt-3 space-y-2 text-xs text-[#9DB3BF]">
                <li><button type="button" onClick={() => setCookieOpen(true)} className="hover:text-[#F7F4EC] cursor-pointer flex items-center gap-1.5"><Cookie className="h-3.5 w-3.5" /> Cookie Preferences</button></li>
                <li><span>Data Processing Addendum</span></li>
                <li><span>Row-Level Tenant Isolation</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#EDD9B5]/15 pt-6 font-mono text-xs text-[#9DB3BF]">
            <span>© {new Date().getFullYear()} Passmark Loyalty Systems</span>
            <span>Midnight Navy · Champagne Gold · Zero App Friction</span>
          </div>
        </div>
      </footer>

      {/* 15. FLOATING ASK US CHAT BUBBLE */}
      <div className="fixed bottom-5 right-5 z-50">
        <AnimatePresence mode="wait">
          {chatOpen ? (
            <motion.div
              key="chat-drawer"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="w-80 rounded-[22px] border border-[#EDD9B5]/45 bg-[#081822] text-[#F7F4EC] pm-shadow-black overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#EDD9B5]/20 bg-[#102836] px-4 py-3">
                <span className="font-display text-sm font-bold text-[#EDD9B5]">Ask us</span>
                <button type="button" onClick={() => setChatOpen(false)} aria-label="Close chat" className="cursor-pointer text-[#9DB3BF] hover:text-[#F7F4EC]">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-60 space-y-2 overflow-y-auto p-4 text-xs">
                {chatMessages.map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14 }}
                    className={`rounded-[12px] px-3 py-2 ${
                      m.from === 'bot'
                        ? 'bg-[#102836] border border-[#EDD9B5]/25 text-[#F7F4EC]'
                        : 'bg-[#EDD9B5] text-[#081822] font-medium ml-6'
                    }`}
                  >
                    {m.text}
                  </motion.div>
                ))}
              </div>
              <form onSubmit={handleChatSubmit} className="flex border-t border-[#EDD9B5]/20">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 bg-[#081822] px-3 py-2.5 text-xs text-[#F7F4EC] outline-none"
                />
                <button type="submit" className="bg-[#EDD9B5] px-4 text-xs font-bold text-[#081822] cursor-pointer">
                  Send
                </button>
              </form>
            </motion.div>
          ) : (
            <motion.button
              key="chat-fab"
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setChatOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/60 bg-[#102836] px-5 py-3 text-sm font-bold text-[#EDD9B5] pm-shadow-black hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              Ask us
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Modals: Book a call, Partners, Cookie preferences */}
      {bookCallOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081822]/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[22px] border border-[#EDD9B5]/45 bg-[#102836] p-6 text-[#F7F4EC] pm-shadow-black">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Book a 15-minute counter walkthrough</h3>
              <button type="button" onClick={() => setBookCallOpen(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            {!bookCallSent ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setBookCallSent(true);
                }}
                className="mt-4 space-y-3"
              >
                <input required placeholder="Your name" className="w-full rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2.5 text-sm text-[#F7F4EC]" />
                <input required type="email" placeholder="Work email" className="w-full rounded-[12px] border border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2.5 text-sm text-[#F7F4EC]" />
                <button type="submit" className="w-full rounded-full bg-[#EDD9B5] py-3 text-sm font-bold text-[#081822] cursor-pointer">
                  Request Walkthrough
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-[12px] bg-[#081822] p-4 text-sm">
                Request saved! Meanwhile, try{' '}
                <button type="button" onClick={() => { setBookCallOpen(false); onNavigate('onboarding'); }} className="underline font-bold text-[#EDD9B5]">
                  the 1-minute card wizard
                </button>.
              </div>
            )}
          </div>
        </div>
      )}

      {partnersOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081822]/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[22px] border border-[#EDD9B5]/45 bg-[#102836] p-6 text-[#F7F4EC] pm-shadow-black">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Agency & POS Partners</h3>
              <button type="button" onClick={() => setPartnersOpen(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <p className="mt-3 text-sm text-[#9DB3BF]">
              Passmark supports multi-tenant <code className="font-mono text-[#EDD9B5]">parent_org_id</code> reseller hierarchies so hospitality agencies and POS consultants can manage client loyalty programs from one workspace.
            </p>
            <button type="button" onClick={() => setPartnersOpen(false)} className="mt-5 w-full rounded-full bg-[#EDD9B5] py-2.5 text-sm font-bold text-[#081822] cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}

      {cookieOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081822]/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[22px] border border-[#EDD9B5]/45 bg-[#102836] p-6 text-[#F7F4EC] pm-shadow-black">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Cookie Preferences</h3>
              <button type="button" onClick={() => setCookieOpen(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <label className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/25 bg-[#081822] p-3">
                <span><Lock className="inline h-3.5 w-3.5 mr-1.5 text-[#EDD9B5]" />Essential session cookies</span>
                <input type="checkbox" checked disabled className="accent-[#EDD9B5]" />
              </label>
              <label className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/25 bg-[#081822] p-3 cursor-pointer">
                <span>Product analytics</span>
                <input type="checkbox" checked={cookies.analytics} onChange={(e) => setCookies((c) => ({ ...c, analytics: e.target.checked }))} className="accent-[#EDD9B5]" />
              </label>
              <label className="flex items-center justify-between rounded-[12px] border border-[#EDD9B5]/25 bg-[#081822] p-3 cursor-pointer">
                <span>Marketing preferences</span>
                <input type="checkbox" checked={cookies.marketing} onChange={(e) => setCookies((c) => ({ ...c, marketing: e.target.checked }))} className="accent-[#EDD9B5]" />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('passmark_cookie_prefs', JSON.stringify(cookies));
                setCookieOpen(false);
              }}
              className="mt-5 w-full rounded-full bg-[#EDD9B5] py-2.5 text-sm font-bold text-[#081822] cursor-pointer"
            >
              Save preferences
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
