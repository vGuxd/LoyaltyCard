import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  Cookie,
  Download,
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
    programName: 'Espresso Stamp Card',
    headerLabel: '8TH POUR FREE',
    bgColor: '#0B0B0B',
    fgColor: '#FAF4F2',
    stripPattern: 'dots',
    stampIcon: 'cup',
    initialValue: 5,
    targetValue: 8,
    stepAmount: 1,
    summary: 'Classic buy-7-get-1-free stamp card with automatic round reset and mid-way milestones.',
    actionLabel: 'Simulate Checkout Stamp (+1)',
  },
  points: {
    label: 'Points',
    orgName: 'Roast & Crumb',
    programName: 'Roastery Bean Points',
    headerLabel: '10 PTS PER $1',
    bgColor: '#6B1118',
    fgColor: '#FAF4F2',
    stripPattern: 'hatch',
    stampIcon: 'star',
    initialValue: 340,
    targetValue: 500,
    stepAmount: 50,
    summary: 'Award points per dollar spent; unlock retail vouchers automatically at threshold.',
    actionLabel: 'Add $5 Spend (+50 pts)',
  },
  tier: {
    label: 'Tier',
    orgName: 'Atelier Barber',
    programName: 'Chair Club Tiers',
    headerLabel: 'OBSIDIAN · RESERVE · CRIMSON',
    bgColor: '#0B0B0B',
    fgColor: '#FAF4F2',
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
    bgColor: '#6B1118',
    fgColor: '#FAF4F2',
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
    bgColor: '#0B0B0B',
    fgColor: '#FAF4F2',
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
    bgColor: '#6B1118',
    fgColor: '#FAF4F2',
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
    programName: 'Welcome Cardamom Knot',
    headerLabel: 'SINGLE USE',
    bgColor: '#0B0B0B',
    fgColor: '#FAF4F2',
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

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PassLayout>('stamp');
  const [cardValue, setCardValue] = useState<number>(CARD_SHOWCASE_DATA.stamp.initialValue);
  const [cardFlipped, setCardFlipped] = useState(false);

  const [activeAlertIdx, setActiveAlertIdx] = useState(0);
  const [alertTriggerCount, setAlertTriggerCount] = useState(0);

  const [radarPos, setRadarPos] = useState<{ x: number; y: number }>({ x: 52, y: 48 });
  const [radarManualInside, setRadarManualInside] = useState<boolean | null>(null);

  const [posterBusiness, setPosterBusiness] = useState('Roast & Crumb');
  const [posterHeadline, setPosterHeadline] = useState('Your 8th coffee is on us.');
  const [posterSubline, setPosterSubline] = useState('Scan to save your loyalty card in seconds.');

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
    <div className="min-h-screen bg-[#0B0B0B] text-[#FAF4F2]">
      {/* 1. STICKY HEADER */}
      <header className="sticky top-0 z-40 border-b-[1.5px] border-[#8E1B24] bg-[#0B0B0B]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-[#FAF4F2]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] text-sm font-black text-[#FAF4F2]">
              P
            </span>
            <span>Passmark</span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-[#FAF4F2] md:flex">
            <a href="#product" className="hover:text-[#B8232E]">
              Product
            </a>
            <a href="#pricing" className="hover:text-[#B8232E]">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => setPartnersOpen(true)}
              className="hover:text-[#B8232E] cursor-pointer"
            >
              Partners
            </button>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#FAF4F2] hover:bg-[#151011] whitespace-nowrap cursor-pointer"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-5 py-2.5 text-sm font-bold text-[#FAF4F2] transition-colors hover:bg-[#FAF4F2] hover:text-[#0B0B0B] whitespace-nowrap cursor-pointer"
            >
              Start for free
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="rounded-[12px] border-[1.5px] border-[#FAF4F2]/40 p-2 text-[#FAF4F2] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-4 py-4 md:hidden space-y-3">
            <a href="#product" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-base font-semibold">
              Product
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-base font-semibold">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPartnersOpen(true);
              }}
              className="block w-full py-2 text-left text-base font-semibold"
            >
              Partners
            </button>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="rounded-full border-[1.5px] border-[#FAF4F2] px-5 py-2.5 text-sm font-bold text-[#FAF4F2]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-5 py-2.5 text-sm font-bold text-[#FAF4F2]"
              >
                Start for free
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION (Obsidian Black) */}
      <section id="top" className="bg-[#0B0B0B] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#8E1B24]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#8E1B24] bg-[#151011] px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-[#FAF4F2]">
              <Sparkles className="h-3.5 w-3.5 text-[#B8232E]" />
              Apple Wallet & Google Wallet Ready
            </div>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.03] tracking-tight sm:text-6xl">
              Bring first-time guests back like regulars.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#C9A9AC]">
              Digital stamp, points, tier, prepaid, and membership cards saved to your customer’s phone wallet in one scan—zero app to download.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-7 py-3.5 text-base font-bold text-[#FAF4F2] transition-colors hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
              >
                Create your card in 1 minute
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setBookCallOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] px-6 py-3.5 text-base font-bold text-[#FAF4F2] transition-colors hover:bg-[#8E1B24] cursor-pointer"
              >
                Book a call
              </button>
            </div>

            <p className="mt-4 font-mono text-xs text-[#C9A9AC]">
              14-day free trial · No payment details · Live at your counter in minutes
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#8E1B24]/50 pt-6">
              <span className="font-mono text-xs uppercase text-[#C9A9AC]">Try the live workspaces:</span>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="rounded-full border-[1.5px] border-[#8E1B24] bg-[#151011] px-4 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
              >
                Merchant Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="rounded-full border-[1.5px] border-[#8E1B24] bg-[#151011] px-4 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
              >
                Staff Scanner PWA
              </button>
              <button
                type="button"
                onClick={() => onNavigate('card', { code: 'PM-RC-1042' })}
                className="rounded-full border-[1.5px] border-[#8E1B24] bg-[#151011] px-4 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
              >
                Customer Card (Clara)
              </button>
            </div>
          </div>

          {/* Right side interactive phone wallet screen mockup */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="w-full max-w-[360px] rounded-[34px] border-[2px] border-[#8E1B24] bg-[#151011] p-4 pm-shadow-red">
              <div className="mb-3 flex items-center justify-between px-2 font-mono text-[11px] text-[#C9A9AC]">
                <span>09:41</span>
                <span>WALLET · TAP TO SWITCH</span>
                <span>100%</span>
              </div>
              <div className="space-y-3">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setHeroFrontCard((prev) => (prev === 'roast' ? 'pilates' : 'roast'));
                    setHeroFlipped(false);
                  }}
                  className="w-full rounded-[14px] border-[1.5px] border-[#FAF4F2]/40 bg-[#6B1118] px-4 py-2.5 text-left text-[#FAF4F2] flex items-center justify-between cursor-pointer hover:border-[#FAF4F2]"
                >
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#C9A9AC]">
                      {heroFrontCard === 'roast' ? 'Stacked Pass · Click to Bring Forward' : 'Swapped Pass · Click for Roast & Crumb'}
                    </div>
                    <div className="font-display text-sm font-bold">
                      {heroFrontCard === 'roast' ? 'Form Pilates · 7 Credits' : 'Roast & Crumb · 6/8 Stamps'}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold">SWAP</span>
                </motion.button>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroFrontCard}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    {heroFrontCard === 'roast' ? (
                      <WalletPassPreview
                        orgName="Roast & Crumb"
                        programName="Espresso Stamp Card"
                        passLayout="stamp"
                        memberName="Clara Osei"
                        memberCode="PM-RC-1042"
                        bgColor="#0B0B0B"
                        fgColor="#FAF4F2"
                        labelColor="#C9A9AC"
                        currentValue={6}
                        targetValue={8}
                        roundsCompleted={2}
                        flipped={heroFlipped}
                        onFlip={() => setHeroFlipped((f) => !f)}
                      />
                    ) : (
                      <WalletPassPreview
                        orgName="Form Pilates"
                        programName="10-Class Bundle"
                        passLayout="multipass"
                        memberName="Clara Osei"
                        memberCode="PM-FP-2290"
                        bgColor="#8E1B24"
                        fgColor="#FAF4F2"
                        labelColor="#FAF4F2"
                        headerLabel="SOHO STUDIO"
                        stripPattern="grid"
                        stampIcon="ticket"
                        currentValue={7}
                        targetValue={10}
                        roundsCompleted={1}
                        flipped={heroFlipped}
                        onFlip={() => setHeroFlipped((f) => !f)}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. INTERACTIVE CARD SHOWCASE (Velvet Red) */}
      <section id="product" className="bg-[#8E1B24] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#0B0B0B]">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#FAF4F2]/80">
              7 Wallet Formats
            </div>
            <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-5xl">
              Pick a card to see it work.
            </h2>
            <p className="mt-3 text-base text-[#FAF4F2]/90">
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
                  className={`relative rounded-full border-[1.5px] px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'border-[#0B0B0B] text-[#FAF4F2]' : 'border-[#FAF4F2]/50 bg-[#6B1118] text-[#FAF4F2] hover:border-[#FAF4F2]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="showcaseTabPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#0B0B0B]"
                    />
                  )}
                  <span className="relative z-10">{CARD_SHOWCASE_DATA[key].label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-10 grid grid-cols-1 items-center gap-10 rounded-[24px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] p-6 text-[#FAF4F2] sm:p-10 lg:grid-cols-12 pm-shadow-black">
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
                    labelColor="#C9A9AC"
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
              <div className="inline-block rounded-full border-[1.5px] border-[#8E1B24] bg-[#8E1B24] px-3 py-1 font-mono text-xs font-bold uppercase text-[#FAF4F2]">
                {showcase.label} Card
              </div>
              <h3 className="font-display text-3xl font-extrabold">{showcase.programName}</h3>
              <p className="text-base leading-relaxed text-[#C9A9AC]">
                {showcase.summary}{' '}
                {(activeTab === 'stamp' || activeTab === 'multipass') && 'Click any individual stamp circle or move your mouse across the pass to inspect tilt.'}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleSimulateShowcase}
                  className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-6 py-3 text-sm font-bold text-[#FAF4F2] transition-colors hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
                >
                  {showcase.actionLabel}
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setCardFlipped((f) => !f)}
                  className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2]/60 px-5 py-3 text-sm font-bold text-[#FAF4F2] hover:border-[#FAF4F2] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Flip card
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. A CARD FOR EVERY KIND OF REGULAR (Obsidian Black) */}
      <section className="bg-[#0B0B0B] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#8E1B24]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 flex justify-center">
            <WalletPassPreview
              orgName="Roast & Crumb"
              programName="Saturday Pastry Stamps"
              passLayout="stamp"
              memberName="Marcus Lindqvist"
              memberCode="PM-RC-1088"
              bgColor="#8E1B24"
              fgColor="#FAF4F2"
              labelColor="#FAF4F2"
              stripPattern="hatch"
              stampIcon="cup"
              currentValue={7}
              targetValue={8}
              roundsCompleted={1}
            />
          </div>
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              A card for every kind of regular.
            </h2>
            <p className="text-base leading-relaxed text-[#C9A9AC]">
              Whether they walk in every morning for a flat white or book a monthly chair, their card lives right next to their payment cards—never lost in a wallet drawer.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <AppleWalletBadge tone="dark" onClick={() => onNavigate('card', { code: 'PM-RC-1042' })} />
              <GoogleWalletBadge tone="red" onClick={() => onNavigate('card', { code: 'PM-RC-1042' })} />
            </div>
            <p className="font-mono text-xs text-[#C9A9AC]">
              100% native Wallet integration · Instant web card fallback on any browser
            </p>
          </div>
        </div>
      </section>

      {/* 5. LOCK-SCREEN OFFERS (Velvet Red) */}
      <section className="bg-[#8E1B24] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#0B0B0B]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#FAF4F2]/80">
              <Bell className="h-4 w-4" />
              Zero App · Zero SMS Fees
            </div>
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              Your next offer, on their lock screen.
            </h2>
            <p className="text-base leading-relaxed text-[#FAF4F2]/90">
              Update card text or trigger an automated win-back alert, and Apple & Google Wallet deliver a native banner directly to customers who opted in.
            </p>
            <ul className="space-y-3 pt-2 text-sm">
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0B0B0B]" />
                <span>Automated 14-day and 30-day win-back nudges with consent enforcement.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0B0B0B]" />
                <span>Birthday treats and double-stamp happy hour promos sent with one click.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0B0B0B]" />
                <span>No app install friction, email bounce filters, or per-SMS surcharges.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            {(() => {
              const alerts = [
                {
                  time: '08:15',
                  title: '2x Stamps Until 11:00am',
                  body: 'Only 2 stamps left for your free signature espresso. Flash your card at Crosby or West Village.',
                  label: 'Morning Boost',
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
                <div className="w-full max-w-sm rounded-[26px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] p-6 text-[#FAF4F2] pm-shadow-black">
                  <div className="text-center font-mono text-xs text-[#C9A9AC]">Tuesday, {currentAlert.time}</div>
                  <div className="mt-1 text-center font-display text-5xl font-extrabold tabular-nums">
                    {currentAlert.time}
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeAlertIdx}-${alertTriggerCount}`}
                      initial={{ opacity: 0, y: -14, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                      className="mt-6 rounded-[18px] border-[1.5px] border-[#8E1B24] bg-[#6B1118] p-4 text-[#FAF4F2]"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-2">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-[6px] bg-[#0B0B0B] text-[10px] font-black text-[#FAF4F2]">
                            R
                          </span>
                          ROAST & CRUMB
                        </span>
                        <span className="font-mono text-[10px] text-[#C9A9AC]">now</span>
                      </div>
                      <div className="mt-2 font-display text-base font-bold">{currentAlert.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#FAF4F2]/90">{currentAlert.body}</p>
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
                            ? 'border-[#FAF4F2] bg-[#8E1B24] text-[#FAF4F2]'
                            : 'border-[#6B1118] bg-[#151011] text-[#C9A9AC] hover:border-[#FAF4F2]'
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

      {/* 6. NEARBY ALERT WITH CURSOR-REACTIVE GEOFENCE RADAR (Obsidian Black) */}
      <section className="bg-[#0B0B0B] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#8E1B24]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 order-2 lg:order-1 flex justify-center">
            {(() => {
              const dist = Math.hypot(radarPos.x - 50, radarPos.y - 50);
              const insideZone = radarManualInside !== null ? radarManualInside : dist <= 28;
              return (
                <div className="w-full max-w-sm rounded-[22px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-5 pm-shadow-red">
                  <div className="flex items-center justify-between border-b border-[#8E1B24]/50 pb-3">
                    <div className="flex items-center gap-2 font-mono text-xs font-bold">
                      <MapPin className="h-4 w-4 text-[#B8232E]" />
                      150m Geofence Zone
                    </div>
                    <span className="font-mono text-[10px] text-[#C9A9AC]">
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
                    className="relative mt-4 h-36 w-full overflow-hidden rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] cursor-crosshair select-none"
                  >
                    {/* Street grid SVG */}
                    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
                      <defs>
                        <pattern id="radar-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#C9A9AC" strokeWidth="1" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#radar-grid)" />
                    </svg>

                    {/* 150m circle around store center */}
                    <div
                      className={`pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-dashed transition-colors ${
                        insideZone ? 'border-[#FAF4F2] bg-[#8E1B24]/30' : 'border-[#8E1B24]'
                      }`}
                    />
                    {/* Store center marker */}
                    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#FAF4F2] bg-[#8E1B24] font-display text-xs font-black">
                      R
                    </div>
                    {/* Shopper cursor dot */}
                    <motion.div
                      animate={{ left: `${radarPos.x}%`, top: `${radarPos.y}%` }}
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-[2px] border-[#0B0B0B] bg-[#FAF4F2]"
                    />
                  </div>

                  <AnimatePresence mode="wait">
                    {insideZone ? (
                      <motion.div
                        key="inside"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="mt-4 rounded-[14px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-4 text-[#FAF4F2]"
                      >
                        <div className="font-display text-sm font-bold">You’re steps from Roast & Crumb</div>
                        <p className="mt-1 text-xs text-[#FAF4F2]/90">
                          1 free Cardamom Knot voucher ready to scan at Crosby Flagship.
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="outside"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="mt-4 rounded-[14px] border-[1.5px] border-[#6B1118] bg-[#0B0B0B] p-4 text-[#C9A9AC]"
                      >
                        <div className="font-display text-sm font-bold text-[#FAF4F2]">Outside geofence</div>
                        <p className="mt-1 text-xs">
                          Move your cursor into the center circle (or tap the map) to trigger the lock-screen pass alert.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <p className="mt-3 font-mono text-[11px] text-[#C9A9AC]">
                    Illustrative lock-screen proximity preview (Apple Wallet relevant locations; 150m default radius in schema).
                  </p>
                </div>
              );
            })()}
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 space-y-4">
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              Remind regulars when they walk past your door.
            </h2>
            <p className="text-base leading-relaxed text-[#C9A9AC]">
              Pin shop coordinates on each location record. Move your pointer across the 150m zone preview to see how Apple Wallet surfaces a loyalty card automatically when a regular walks nearby.
            </p>
          </div>
        </div>
      </section>

      {/* 7. REFERRALS (Velvet Red) */}
      <section className="bg-[#8E1B24] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#0B0B0B]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#FAF4F2]/80">
              <Share2 className="h-4 w-4" />
              Built-in Word of Mouth
            </div>
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              Regulars invite friends. Both get rewarded.
            </h2>
            <p className="text-base leading-relaxed text-[#FAF4F2]/90">
              Every card carries a unique invite link. When a friend joins and completes their first scan, both accounts receive bonus stamps or points via immutable ledger entries.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('join', { ref: 'CLARA8' })}
              className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-6 py-3 text-sm font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
            >
              Test Invite Join Link (Ref: CLARA8)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[18px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] p-6 text-[#FAF4F2]">
              <div className="font-mono text-xs text-[#C9A9AC]">REFERRER · CLARA8</div>
              <div className="mt-2 font-display text-2xl font-extrabold">+1 Bonus Stamp</div>
              <p className="mt-2 text-xs text-[#C9A9AC]">
                Automatically posted to Clara’s card when her friend joins.
              </p>
            </div>
            <div className="rounded-[18px] border-[1.5px] border-[#FAF4F2] bg-[#6B1118] p-6 text-[#FAF4F2]">
              <div className="font-mono text-xs text-[#C9A9AC]">FRIEND · NEW SIGNUP</div>
              <div className="mt-2 font-display text-2xl font-extrabold">+2 Welcome Stamps</div>
              <p className="mt-2 text-xs text-[#FAF4F2]/90">
                Instant head start saved inside Apple Wallet or Google Wallet.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. HOW IT WORKS: 4 STEPS (Obsidian Black) */}
      <section className="bg-[#0B0B0B] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#8E1B24]">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl">
            <div className="font-mono text-xs uppercase tracking-widest text-[#B8232E]">How It Works</div>
            <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-5xl">Four steps from till to wallet.</h2>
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
                className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-6 text-[#FAF4F2] pm-shadow-red transition-colors hover:border-[#FAF4F2]"
              >
                <div className="font-mono text-sm font-bold text-[#B8232E]">{step.n}</div>
                <h3 className="mt-4 font-display text-2xl font-extrabold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C9A9AC]">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. QR POSTER BUILDER PREVIEW (Velvet Red) */}
      <section className="bg-[#8E1B24] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#0B0B0B]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[#FAF4F2]/80">
              <QrCode className="h-4 w-4" />
              Ready To Print & Share
            </div>
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              Counter QR posters & Instagram Stories in one click.
            </h2>
            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold uppercase">Shop Name</label>
                <input
                  value={posterBusiness}
                  onChange={(e) => setPosterBusiness(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-4 py-2.5 text-sm font-medium text-[#FAF4F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase">Poster Headline</label>
                <input
                  value={posterHeadline}
                  onChange={(e) => setPosterHeadline(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-4 py-2.5 text-sm font-medium text-[#FAF4F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase">Subline</label>
                <input
                  value={posterSubline}
                  onChange={(e) => setPosterSubline(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-4 py-2.5 text-sm font-medium text-[#FAF4F2]"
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
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-5 py-2.5 text-sm font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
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
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] px-5 py-2.5 text-sm font-bold text-[#FAF4F2] hover:bg-[#0B0B0B] cursor-pointer"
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
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] px-5 py-2.5 text-sm font-bold text-[#FAF4F2] hover:bg-[#0B0B0B] cursor-pointer"
              >
                Instagram Story (9:16)
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-sm rounded-[24px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] p-8 text-center text-[#FAF4F2] pm-shadow-black">
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#C9A9AC]">
                {posterBusiness}
              </div>
              <h3 className="mt-2 font-display text-2xl font-extrabold leading-tight">{posterHeadline}</h3>
              <p className="mt-2 text-xs text-[#C9A9AC]">{posterSubline}</p>
              <div className="mx-auto mt-6 inline-block rounded-[18px] border-[1.5px] border-[#8E1B24] bg-[#FAF4F2] p-4">
                <img
                  src={`/api/qr/svg?text=${encodeURIComponent(posterJoinText)}`}
                  alt="Generated QR code for counter poster"
                  className="h-44 w-44 block"
                />
              </div>
              <div className="mt-5 font-mono text-[11px] font-bold">1. SCAN · 2. ADD TO WALLET · 3. COLLECT</div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. GOOGLE REVIEW REQUESTS (Obsidian Black) */}
      <section className="bg-[#0B0B0B] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#8E1B24]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-block rounded-full border-[1.5px] border-[#8E1B24] bg-[#8E1B24] px-3 py-1 font-mono text-xs font-bold uppercase text-[#FAF4F2]">
              Paid Plans Feature
            </div>
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              Turn happy checkouts into five-star Google reviews.
            </h2>
            <p className="text-base leading-relaxed text-[#C9A9AC]">
              Prompt regulars after their 2nd visit or reward redemption. Four- and five-star ratings link straight to Google Maps; lower scores route privately to your team inbox.
            </p>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-md rounded-[22px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-6 pm-shadow-red">
              <div className="font-mono text-xs uppercase text-[#C9A9AC]">Interactive Review Preview</div>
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
                    className={`flex h-11 w-11 items-center justify-center rounded-[12px] border-[1.5px] transition-colors cursor-pointer ${
                      previewRating >= n
                        ? 'border-[#FAF4F2] bg-[#8E1B24] text-[#FAF4F2]'
                        : 'border-[#8E1B24] bg-[#0B0B0B] text-[#C9A9AC]'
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
                  className="mt-5 rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] p-4 text-xs"
                >
                  {previewRating >= 4 ? (
                    <div>
                      <div className="font-bold">Routed to public Google Review URL</div>
                      <p className="mt-1 text-[#C9A9AC]">
                        “Love hearing that! Mind leaving us a quick 5-second Google review?”
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="font-bold">Routed to private manager feedback</div>
                      <p className="mt-1 text-[#C9A9AC]">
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

      {/* 11. FREE-TRIAL BANNER (Velvet Red) */}
      <section className="bg-[#8E1B24] text-[#FAF4F2] py-14 px-4 sm:px-6 border-b-[1.5px] border-[#0B0B0B]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Launch your counter QR in 60 seconds.
            </h2>
            <p className="mt-2 text-sm text-[#FAF4F2]/90">
              14-day free trial on paid plans. No payment details required.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="rounded-full border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-7 py-3.5 text-sm font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] whitespace-nowrap cursor-pointer"
          >
            Start your free trial
          </button>
        </div>
      </section>

      {/* 12. PRICING SECTION (Obsidian Black — Driven live from plans & plan_entitlements) */}
      <section id="pricing" className="bg-[#0B0B0B] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#8E1B24]">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-[#B8232E]">Transparent Plans</div>
              <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-5xl">Simple pricing as you grow.</h2>
            </div>

            <div className="inline-flex rounded-full border-[1.5px] border-[#8E1B24] bg-[#151011] p-1">
              {(['month', 'year'] as const).map((cycle) => {
                const active = billingCycle === cycle;
                return (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`relative rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
                      active ? 'text-[#FAF4F2]' : 'text-[#C9A9AC] hover:text-[#FAF4F2]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="billingTogglePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#8E1B24]"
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
                  className={`flex flex-col justify-between rounded-[22px] border-[1.5px] p-7 ${
                    isPopular
                      ? 'border-[#FAF4F2] bg-[#8E1B24] text-[#FAF4F2] pm-shadow-black'
                      : 'border-[#8E1B24] bg-[#151011] text-[#FAF4F2]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-extrabold">{plan.name}</h3>
                      {isPopular && (
                        <span className="rounded-full border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#FAF4F2]">
                          Most popular
                        </span>
                      )}
                    </div>
                    <p className={`mt-2 text-sm ${isPopular ? 'text-[#FAF4F2]/90' : 'text-[#C9A9AC]'}`}>
                      {plan.trial_days}-day free trial · Cancel anytime
                    </p>

                    <div className="mt-6 flex items-baseline gap-2">
                      <span className="font-display text-4xl font-extrabold tabular-nums">
                        {formatMoney(priceMinor, plan.currency)}
                      </span>
                      <span className="text-xs opacity-80">
                        / month {billingCycle === 'year' ? '(billed annually)' : ''}
                      </span>
                    </div>

                    <ul className="mt-6 space-y-2.5 border-t border-current/20 pt-5 text-sm">
                      {planEnts.map((ent) => {
                        const enabled = ent.bool_value !== false;
                        const label = ENTITLEMENT_LABELS[ent.key] || ent.key;
                        return (
                          <li key={ent.key} className={`flex items-center justify-between gap-3 ${!enabled ? 'opacity-50' : ''}`}>
                            <span className="flex items-center gap-2">
                              {enabled ? <Check className="h-4 w-4 shrink-0" /> : <X className="h-4 w-4 shrink-0" />}
                              {label}
                            </span>
                            <span className="font-mono text-xs font-bold">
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
                    className={`mt-8 w-full rounded-full border-[1.5px] py-3 text-sm font-bold transition-colors cursor-pointer ${
                      isPopular
                        ? 'border-[#0B0B0B] bg-[#0B0B0B] text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B]'
                        : 'border-[#FAF4F2] bg-[#8E1B24] text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B]'
                    }`}
                  >
                    Start {plan.trial_days}-day free trial
                  </button>
                </motion.div>
              );
            })}
          </div>

          {freePlan && (
            <div className="mt-6 rounded-[18px] border-[1.5px] border-[#8E1B24] bg-[#151011] px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <span className="font-display font-bold">Free sandbox plan ($0)</span>
                <span className="ml-2 text-[#C9A9AC]">
                  1 location, 1 card design, web cards included (upgrade to Starter+ for native Apple & Google Wallet passes).
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="font-mono text-xs font-bold underline cursor-pointer"
              >
                Try onboarding
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 13. FAQ ACCORDION (Velvet Red) */}
      <section className="bg-[#8E1B24] text-[#FAF4F2] py-16 sm:py-24 px-4 sm:px-6 border-b-[1.5px] border-[#0B0B0B]">
        <div className="mx-auto max-w-4xl">
          <h2 className="font-display text-3xl font-extrabold sm:text-5xl">Questions owners ask before switching.</h2>
          <div className="mt-10 divide-y divide-[#0B0B0B]/30 rounded-[20px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-display text-lg font-bold text-[#FAF4F2] hover:bg-[#151011] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#B8232E]' : ''}`} />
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
                        <div className="px-6 pb-5 text-sm leading-relaxed text-[#C9A9AC]">{item.a}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 14. FINAL CTA & FOOTER (Obsidian Black) */}
      <footer className="bg-[#0B0B0B] text-[#FAF4F2] pt-16 pb-12 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-[24px] border-[1.5px] border-[#8E1B24] bg-[#8E1B24] p-8 sm:p-12 text-[#FAF4F2] flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Ready to put your card on every phone?</h2>
              <p className="mt-2 text-sm text-[#FAF4F2]/90">
                Publish your branded pass, download your counter QR poster, and start scanning today.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="rounded-full border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-7 py-3.5 text-sm font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] whitespace-nowrap cursor-pointer"
            >
              Create your card free
            </button>
          </div>

          <div className="mt-14 grid grid-cols-2 gap-8 border-t border-[#8E1B24]/50 pt-10 text-sm sm:grid-cols-4">
            <div>
              <div className="font-display text-base font-extrabold">Passmark</div>
              <p className="mt-2 text-xs text-[#C9A9AC]">
                Wallet-native loyalty cards & checkout scanner for independent hospitality, retail, and studios.
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#8E1B24] bg-[#151011] px-3 py-1 font-mono text-[11px]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#B8232E]" />
                GDPR Ready
              </div>
            </div>

            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#C9A9AC]">Resources</div>
              <ul className="mt-3 space-y-2 text-xs">
                <li><button type="button" onClick={() => onNavigate('onboarding')} className="hover:underline cursor-pointer">Card Wizard</button></li>
                <li><button type="button" onClick={() => onNavigate('dashboard')} className="hover:underline cursor-pointer">Merchant Demo</button></li>
                <li><button type="button" onClick={() => onNavigate('scanner')} className="hover:underline cursor-pointer">Staff Scanner PWA</button></li>
                <li><button type="button" onClick={() => onNavigate('join')} className="hover:underline cursor-pointer">Customer Join Page</button></li>
              </ul>
            </div>

            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#C9A9AC]">Help & Contact</div>
              <ul className="mt-3 space-y-2 text-xs">
                <li><button type="button" onClick={() => setBookCallOpen(true)} className="hover:underline cursor-pointer">Book a setup call</button></li>
                <li><button type="button" onClick={() => setPartnersOpen(true)} className="hover:underline cursor-pointer">Agency Partners</button></li>
                <li><a href="mailto:hello@passmark.cards" className="hover:underline">hello@passmark.cards</a></li>
              </ul>
            </div>

            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#C9A9AC]">Legal & Privacy</div>
              <ul className="mt-3 space-y-2 text-xs">
                <li><button type="button" onClick={() => setCookieOpen(true)} className="hover:underline cursor-pointer flex items-center gap-1.5"><Cookie className="h-3.5 w-3.5" /> Cookie Preferences</button></li>
                <li><span className="text-[#C9A9AC]">Data Processing Addendum</span></li>
                <li><span className="text-[#C9A9AC]">Row-Level Tenant Isolation</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#8E1B24]/30 pt-6 font-mono text-xs text-[#C9A9AC]">
            <span>© {new Date().getFullYear()} Passmark Loyalty Systems</span>
            <span>Obsidian Black · Velvet Crimson · Zero App Friction</span>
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
              className="w-80 rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] text-[#FAF4F2] pm-shadow-red overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#8E1B24] bg-[#8E1B24] px-4 py-3">
                <span className="font-display text-sm font-bold">Ask us</span>
                <button type="button" onClick={() => setChatOpen(false)} aria-label="Close chat" className="cursor-pointer">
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
                      m.from === 'bot' ? 'bg-[#151011] border border-[#8E1B24] text-[#FAF4F2]' : 'bg-[#8E1B24] text-[#FAF4F2] ml-6'
                    }`}
                  >
                    {m.text}
                  </motion.div>
                ))}
              </div>
              <form onSubmit={handleChatSubmit} className="flex border-t border-[#8E1B24]">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#FAF4F2] outline-none"
                />
                <button type="submit" className="bg-[#8E1B24] px-4 text-xs font-bold text-[#FAF4F2] cursor-pointer">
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
              className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-5 py-3 text-sm font-bold text-[#FAF4F2] pm-shadow-black hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              Ask us
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Modals: Book a call, Partners, Cookie preferences */}
      {bookCallOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0B]/85 p-4">
          <div className="w-full max-w-md rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-6 text-[#FAF4F2] pm-shadow-black">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold">Book a 15-minute counter walkthrough</h3>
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
                <input required placeholder="Your name" className="w-full rounded-[12px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-[#FAF4F2]" />
                <input required type="email" placeholder="Work email" className="w-full rounded-[12px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-[#FAF4F2]" />
                <button type="submit" className="w-full rounded-full bg-[#0B0B0B] py-3 text-sm font-bold text-[#FAF4F2] cursor-pointer">
                  Request Walkthrough
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-[12px] bg-[#0B0B0B] p-4 text-sm">
                Request saved! Meanwhile, try <button type="button" onClick={() => { setBookCallOpen(false); onNavigate('onboarding'); }} className="underline font-bold">the 1-minute card wizard</button>.
              </div>
            )}
          </div>
        </div>
      )}

      {partnersOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0B]/85 p-4">
          <div className="w-full max-w-md rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] p-6 text-[#FAF4F2] pm-shadow-red">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold">Agency & POS Partners</h3>
              <button type="button" onClick={() => setPartnersOpen(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <p className="mt-3 text-sm text-[#C9A9AC]">
              Passmark supports multi-tenant <code className="font-mono text-[#FAF4F2]">parent_org_id</code> reseller hierarchies so hospitality agencies and POS consultants can manage client loyalty programs from one workspace.
            </p>
            <button type="button" onClick={() => setPartnersOpen(false)} className="mt-5 w-full rounded-full bg-[#8E1B24] py-2.5 text-sm font-bold text-[#FAF4F2] cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}

      {cookieOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0B]/85 p-4">
          <div className="w-full max-w-md rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] p-6 text-[#FAF4F2] pm-shadow-red">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold">Cookie Preferences</h3>
              <button type="button" onClick={() => setCookieOpen(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <label className="flex items-center justify-between rounded-[12px] border border-[#8E1B24] p-3">
                <span><Lock className="inline h-3.5 w-3.5 mr-1.5" />Essential session cookies</span>
                <input type="checkbox" checked disabled className="accent-[#8E1B24]" />
              </label>
              <label className="flex items-center justify-between rounded-[12px] border border-[#8E1B24] p-3 cursor-pointer">
                <span>Product analytics</span>
                <input type="checkbox" checked={cookies.analytics} onChange={(e) => setCookies((c) => ({ ...c, analytics: e.target.checked }))} className="accent-[#8E1B24]" />
              </label>
              <label className="flex items-center justify-between rounded-[12px] border border-[#8E1B24] p-3 cursor-pointer">
                <span>Marketing preferences</span>
                <input type="checkbox" checked={cookies.marketing} onChange={(e) => setCookies((c) => ({ ...c, marketing: e.target.checked }))} className="accent-[#8E1B24]" />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('passmark_cookie_prefs', JSON.stringify(cookies));
                setCookieOpen(false);
              }}
              className="mt-5 w-full rounded-full bg-[#8E1B24] py-2.5 text-sm font-bold text-[#FAF4F2] cursor-pointer"
            >
              Save preferences
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
