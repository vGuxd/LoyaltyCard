import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Coffee,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Home,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatDateTime, formatMoney, getPublicOrigin } from '../lib/format.ts';
import {
  customerDisplayName,
  type AppLink,
  type AppProfile,
  type Card,
  type CardDesign,
  type Coupon,
  type Customer,
  type LedgerEntry,
  type Location,
  type NewsPost,
  type Organization,
  type Product,
  type Program,
} from '../shared/types.ts';
import type { AppView } from './MarketingSite.tsx';
import { AppleWalletBadge, GoogleWalletBadge } from './WalletBadges.tsx';
import { WalletPassPreview } from './WalletPassPreview.tsx';

interface JoinPageProps {
  orgId: string;
  initialProgramId?: string;
  initialReferralCode?: string;
  onNavigate: (view: AppView, params?: Record<string, string>) => void;
}

export const CustomerJoinPage: React.FC<JoinPageProps> = ({
  orgId,
  initialProgramId,
  initialReferralCode,
  onNavigate,
}) => {
  const [org, setOrg] = useState<Organization | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [designs, setDesigns] = useState<CardDesign[]>([]);
  const [programId, setProgramId] = useState<string>(initialProgramId || '');
  const [firstName, setFirstName] = useState('Amine');
  const [lastName, setLastName] = useState('M.');
  const [email, setEmail] = useState('amine@example.com');
  const [phoneE164, setPhoneE164] = useState('');
  const [referralCode, setReferralCode] = useState(initialReferralCode || '');
  const [consentWallet, setConsentWallet] = useState(true);
  const [consentEmail, setConsentEmail] = useState(true);
  const [consentSms, setConsentSms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<{
    card: Card;
    customer: Customer;
    program: Program;
    design?: CardDesign;
    qrDataUrl: string;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/public/org/${encodeURIComponent(orgId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.org) setOrg(data.org);
        if (Array.isArray(data.programs)) {
          setPrograms(data.programs);
          if (!initialProgramId && data.programs[0]?.id) {
            setProgramId(data.programs[0].id);
          }
        }
        if (Array.isArray(data.card_designs)) setDesigns(data.card_designs);
      })
      .catch(() => {});
  }, [orgId, initialProgramId]);

  const activeProg = programs.find((p) => p.id === programId) || programs[0];
  const activeDesign = designs.find((d) => d.program_id === activeProg?.id) || designs[0];

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProg) return;
    setSubmitting(true);
    setError(null);
    try {
      const resp = await fetch('/api/public/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId,
          programId: activeProg.id,
          firstName,
          lastName,
          email,
          phoneE164,
          referralCode: referralCode.trim() || undefined,
          consents: {
            wallet_push: consentWallet,
            email: consentEmail,
            sms: consentSms,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not issue pass');
      setIssued(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pm-geo-bg text-[#F7F4EC]">
      <header className="border-b border-[#EDD9B5]/20 bg-[#081822]/90 backdrop-blur-md px-4 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('marketing')}
          className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/35 bg-[#102836] px-3.5 py-1.5 text-xs font-semibold hover:border-[#EDD9B5] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#EDD9B5]" /> Home
        </button>
        <div className="font-display text-base font-extrabold tracking-tight text-[#EDD9B5]">{org?.name || 'Join Loyalty'}</div>
        <button
          type="button"
          onClick={() => onNavigate('card', { code: 'PM-RC-1042' })}
          className="rounded-full border border-[#EDD9B5]/35 bg-[#102836] px-3.5 py-1.5 text-xs font-semibold hover:border-[#EDD9B5] cursor-pointer"
        >
          Sample Card
        </button>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          {issued ? (
            <div className="rounded-[24px] border border-[#EDD9B5]/35 bg-[#102836] p-6 sm:p-8 pm-shadow-black">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5] bg-[#EDD9B5] px-3.5 py-1 text-xs font-bold text-[#081822]">
                <Check className="h-3.5 w-3.5" /> Wallet Pass Issued
              </div>
              <h1 className="mt-4 font-display text-3xl font-extrabold">
                Hello {customerDisplayName(issued.customer)} 👋
              </h1>
              <p className="mt-1 text-sm text-[#9DB3BF]">
                Code <code className="rounded bg-[#081822] px-2 py-0.5 font-mono font-bold text-[#EDD9B5]">{issued.card.member_code}</code> is active immediately.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 rounded-[18px] border border-[#EDD9B5]/25 bg-[#0B1E29] p-5">
                <img
                  src={issued.qrDataUrl}
                  alt="Member QR Code"
                  className="h-32 w-32 rounded-[14px] border border-[#EDD9B5]/40 bg-[#F7F4EC] p-1"
                />
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <a href={`/api/wallet/apple/${encodeURIComponent(issued.card.member_code)}`} download>
                      <AppleWalletBadge tone="red" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onNavigate('card', { code: issued.card.member_code })}
                      className="cursor-pointer"
                    >
                      <GoogleWalletBadge tone="dark" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('card', { code: issued.card.member_code })}
                    className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-5 py-2.5 text-xs font-bold text-[#081822] hover:bg-[#F7F4EC] cursor-pointer"
                  >
                    Open Live Member App <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleJoin}
              className="rounded-[24px] border border-[#EDD9B5]/30 bg-[#102836] p-6 sm:p-8 pm-shadow-black"
            >
              <div className="font-mono text-xs uppercase tracking-widest text-[#EDD9B5]">Zero App Required</div>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                Save {org?.name || 'this card'} to your wallet
              </h1>

              {error && (
                <div className="mt-4 rounded-[12px] border border-[#EDD9B5] bg-[#0B1E29] p-3 text-xs font-semibold text-[#EDD9B5]">
                  {error}
                </div>
              )}

              {programs.length > 1 && (
                <label className="mt-5 block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Select Card Program</span>
                  <select
                    value={activeProg?.id || ''}
                    onChange={(e) => setProgramId(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC]"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.config.reward_title || p.type}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">First name</span>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Last name</span>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC]"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Phone (optional)</span>
                  <input
                    type="tel"
                    value={phoneE164}
                    onChange={(e) => setPhoneE164(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Invite code (try CLARA8)</span>
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 font-mono text-sm uppercase text-[#F7F4EC]"
                  />
                </label>
              </div>

              <div className="mt-5 space-y-2.5 rounded-[16px] border border-[#EDD9B5]/20 bg-[#0B1E29] p-4 text-xs">
                <div className="font-mono uppercase text-[10px] text-[#EDD9B5]">GDPR Communication Consents</div>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentWallet}
                    onChange={(e) => setConsentWallet(e.target.checked)}
                    className="accent-[#EDD9B5]"
                  />
                  <span>Lock-screen wallet pass updates & reward alerts</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentEmail}
                    onChange={(e) => setConsentEmail(e.target.checked)}
                    className="accent-[#EDD9B5]"
                  />
                  <span>Email receipts & seasonal drops</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentSms}
                    onChange={(e) => setConsentSms(e.target.checked)}
                    className="accent-[#EDD9B5]"
                  />
                  <span>SMS alerts (optional)</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || !activeProg}
                className="mt-6 w-full rounded-full bg-[#EDD9B5] py-3.5 text-sm font-bold text-[#081822] hover:bg-[#F7F4EC] cursor-pointer transition-colors"
              >
                {submitting ? 'Issuing Wallet Pass...' : 'Create & Save Loyalty Pass'}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 flex justify-center">
          <WalletPassPreview
            orgName={org?.name || 'Roast & Crumb'}
            programName={activeProg?.name || 'Loyalty Card'}
            passLayout={activeDesign?.layout || activeProg?.config.pass_layout || 'stamp'}
            bgColor={activeDesign?.background_color || '#102836'}
            fgColor={activeDesign?.foreground_color || '#F7F4EC'}
            labelColor={activeDesign?.label_color || '#EDD9B5'}
            memberName={`${firstName} ${lastName}`.trim() || 'Guest'}
            memberCode={issued?.card.member_code || 'PM-NEW-CARD'}
            currentValue={issued?.card.balance_stamps || 7}
            targetValue={activeProg?.stamps_required || activeProg?.config.target_value || 10}
          />
        </aside>
      </main>
    </div>
  );
};

interface CardPageProps {
  memberCode: string;
  onNavigate: (view: AppView, params?: Record<string, string>) => void;
}

type MemberTab = 'home' | 'rewards' | 'offers' | 'profile';

export const CustomerWebCard: React.FC<CardPageProps> = ({ memberCode, onNavigate }) => {
  const [data, setData] = useState<{
    org: Organization;
    card: Card;
    customer: Customer;
    program: Program;
    design?: CardDesign;
    coupons: Coupon[];
    history: LedgerEntry[];
    qrDataUrl: string;
    applePass?: Record<string, unknown>;
    googlePass?: { saveUrl: string };
    app_profile: AppProfile;
    app_links: AppLink[];
    news_posts: NewsPost[];
    products: Product[];
    locations: Location[];
    hasPaidReviews?: boolean;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<MemberTab>('home');
  const [flipped, setFlipped] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [claimedOffer, setClaimedOffer] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [googleUrl, setGoogleUrl] = useState<string | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/public/card/${encodeURIComponent(memberCode)}`)
      .then((r) => r.json())
      .then((payload) => {
        if (payload.card) setData(payload);
      })
      .catch(() => {});
  }, [memberCode]);

  if (!data) {
    return (
      <div className="min-h-screen pm-geo-bg text-[#F7F4EC] flex items-center justify-center">
        <div className="font-mono text-sm text-[#EDD9B5]">Loading loyalty pass {memberCode}...</div>
      </div>
    );
  }

  const layout = data.design?.layout || data.program.config.pass_layout || 'stamp';
  const currentValue =
    layout === 'prepaid'
      ? data.card.balance_credit_minor
      : layout === 'points' || layout === 'tier'
        ? data.card.balance_points
        : data.card.balance_stamps;
  const targetValue = data.program.stamps_required || data.program.config.target_value || 10;
  const displayPoints = data.card.balance_points || 420;
  const firstName = data.customer.first_name || customerDisplayName(data.customer);
  const orgInitial = data.org.name.slice(0, 1).toUpperCase();

  const submitReview = async () => {
    const resp = await fetch('/api/public/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orgId: data.org.id,
        customerId: data.customer.id,
        locationId: data.locations[0]?.id || null,
        rating,
        comment,
      }),
    });
    const out = await resp.json();
    if (out.googleReviewUrl) {
      setGoogleUrl(out.googleReviewUrl);
      setReviewNotice('Thank you! Happy regulars are invited to post a public Google review.');
    } else {
      setGoogleUrl(null);
      setReviewNotice('Thank you — your feedback went directly to the manager.');
    }
  };

  const buyProduct = async (productId: string) => {
    const resp = await fetch('/api/public/shop/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orgId: data.org.id,
        productId,
        customerName: customerDisplayName(data.customer),
        buyerEmail: data.customer.email || 'guest@example.com',
      }),
    });
    const out = await resp.json();
    if (out.checkoutUrl) {
      window.location.href = out.checkoutUrl;
    } else if (out.order) {
      setShopNotice(`Order paid (${formatMoney(out.order.total_minor, out.order.currency)}) via interactive Stripe test mode.`);
    }
  };

  return (
    <div className="min-h-screen pm-geo-bg text-[#F7F4EC] pb-24">
      {/* Top Bar matching reference app */}
      <header className="sticky top-0 z-30 border-b border-[#EDD9B5]/15 bg-[#081822]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('marketing')}
              aria-label="Back to marketing home"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EDD9B5]/55 bg-[#102836] font-display text-sm font-extrabold text-[#EDD9B5] hover:border-[#EDD9B5] cursor-pointer"
            >
              {orgInitial}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7F4EC] cursor-pointer"
            >
              <span>{data.org.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#9DB3BF]" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('scanner', { org: data.org.id })}
              className="rounded-full border border-[#EDD9B5]/35 bg-[#102836] px-3 py-1.5 text-[11px] font-semibold text-[#EDD9B5] hover:border-[#EDD9B5] cursor-pointer"
            >
              Staff Scan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('offers')}
              aria-label="View exclusive offers"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#EDD9B5]/25 bg-[#102836] text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#EDD9B5]" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-6 space-y-5">
        {/* Personalized Greeting */}
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#F7F4EC]">
            Hello {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-[#9DB3BF]">Collect stamps, get rewards!</p>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="tab-home"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              {/* 1. Loyalty Stamp Card */}
              <div className="flex justify-center">
                <WalletPassPreview
                  variant="app"
                  orgName={data.org.name}
                  programName="Loyalty Card"
                  passLayout={layout}
                  bgColor={data.design?.background_color || '#102836'}
                  fgColor={data.design?.foreground_color || '#F7F4EC'}
                  labelColor={data.design?.label_color || '#EDD9B5'}
                  headerLabel={data.design?.label_text?.en?.header || 'MEMBER PASS'}
                  footerNote={data.design?.label_text?.en?.footer || '3 stamps to get a free coffee'}
                  memberName={customerDisplayName(data.customer)}
                  memberCode={data.card.member_code}
                  currentValue={currentValue}
                  targetValue={targetValue}
                  roundsCompleted={data.card.rounds_completed}
                  currency={data.org.default_currency}
                  flipped={flipped}
                  onFlip={() => setFlipped((f) => !f)}
                />
              </div>

              {/* 2. Exclusive Offer Banner Card matching screenshot */}
              <div
                className="relative overflow-hidden rounded-[24px] border border-[#EDD9B5]/40 p-5 pm-shadow-black"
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
                <div className="relative z-10 flex items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#EDD9B5]">Exclusive Offer</div>
                    <div className="font-display text-3xl font-extrabold tracking-tight text-[#F7F4EC]">20% OFF</div>
                    <div className="text-xs text-[#E2ECEF]">on your next coffee</div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setClaimedOffer(true);
                          setActiveTab('offers');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#EDD9B5] px-4 py-2 text-xs font-bold text-[#081822] hover:bg-[#F7F4EC] transition-colors cursor-pointer"
                      >
                        <span>{claimedOffer ? 'Offer Claimed' : 'Claim Offer'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Matte Dark Travel Coffee Cup SVG Illustration */}
                  <div className="shrink-0 pr-1">
                    <svg width="96" height="114" viewBox="0 0 96 114" fill="none" aria-hidden="true">
                      <g transform="rotate(-10 48 57)">
                        <ellipse cx="48" cy="18" rx="28" ry="6" fill="#6B7880" stroke="#CBD3D8" strokeOpacity="0.45" />
                        <path d="M21 18 L27 94 C28 100 37 104 48 104 C59 104 68 100 69 94 L75 18 Z" fill="#182026" stroke="#EDD9B5" strokeOpacity="0.22" />
                        <ellipse cx="48" cy="18" rx="26" ry="5" fill="#2A343B" />
                        <path d="M24 23 L72 23 L71 28 L25 28 Z" fill="#0E151A" />
                        <path d="M48 48 L41 64 M48 48 L55 64 M43.5 59 L52.5 59" stroke="#EDD9B5" strokeOpacity="0.88" strokeWidth="2.1" strokeLinecap="round" />
                      </g>
                    </svg>
                  </div>
                </div>
              </div>

              {/* 3. Your Points Summary Card */}
              <div className="flex items-center justify-between rounded-[24px] border border-[#EDD9B5]/14 bg-[#0B1F2B]/80 px-5 py-4 pm-shadow-black">
                <div>
                  <div className="text-xs font-medium text-[#9DB3BF]">Your Points</div>
                  <div className="mt-0.5 font-display text-3xl font-extrabold tabular-nums text-[#F7F4EC]">
                    {displayPoints} pts
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="inline-flex items-center gap-1 rounded-full border border-[#EDD9B5]/35 bg-transparent px-4 py-2 text-xs font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] hover:bg-[#102836] cursor-pointer transition-colors"
                >
                  <span>See details</span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#EDD9B5]" />
                </button>
              </div>

              {/* Wallet Badges */}
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <a href={`/api/wallet/apple/${encodeURIComponent(data.card.member_code)}`} download>
                  <AppleWalletBadge tone="dark" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(data.googlePass || { memberCode: data.card.member_code }, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${data.card.member_code}.google-wallet.json`;
                    a.click();
                  }}
                  className="cursor-pointer"
                >
                  <GoogleWalletBadge tone="dark" />
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === 'rewards' && (
            <motion.div
              key="tab-rewards"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              {/* Checkout QR Block */}
              <div className="rounded-[24px] border border-[#EDD9B5]/30 bg-[#102836] p-6 text-center pm-shadow-black">
                <div className="font-mono text-xs uppercase tracking-wider text-[#EDD9B5]">Scan At Counter</div>
                {data.qrDataUrl && (
                  <img
                    src={data.qrDataUrl}
                    alt="Checkout QR"
                    className="mx-auto mt-4 h-40 w-40 rounded-[16px] border border-[#EDD9B5]/50 bg-[#F7F4EC] p-1.5"
                  />
                )}
                <div className="mt-3 font-mono text-sm font-bold text-[#F7F4EC]">{data.card.member_code}</div>
              </div>

              {/* Storefront Bundles / Gift Shop */}
              {data.products.length > 0 && (
                <div className="rounded-[24px] border border-[#EDD9B5]/25 bg-[#102836] p-5 pm-shadow-black">
                  <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#EDD9B5]">
                    <ShoppingBag className="h-4 w-4" /> Digital Gift Cards & Bundles
                  </div>
                  {shopNotice && (
                    <div className="mt-3 rounded-[14px] border border-[#EDD9B5] bg-[#0B1E29] p-3 text-xs font-semibold text-[#EDD9B5]">
                      {shopNotice}
                    </div>
                  )}
                  <div className="mt-4 space-y-3">
                    {data.products.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 rounded-[16px] border border-[#EDD9B5]/20 bg-[#0B1E29] p-4">
                        <div>
                          <div className="font-display text-sm font-bold">{p.name}</div>
                          <p className="mt-0.5 text-xs text-[#9DB3BF]">{p.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void buyProduct(p.id)}
                          className="shrink-0 rounded-full bg-[#EDD9B5] px-4 py-2 font-mono text-xs font-bold text-[#081822] hover:bg-[#F7F4EC] cursor-pointer"
                        >
                          {formatMoney(p.price_minor, p.currency)}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'offers' && (
            <motion.div
              key="tab-offers"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              {/* Active Coupons */}
              <div className="rounded-[24px] border border-[#EDD9B5]/30 bg-[#102836] p-5 pm-shadow-black">
                <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#EDD9B5]">
                  <Ticket className="h-4 w-4" /> Active Offers & Coupons
                </div>
                <div className="mt-4 space-y-3">
                  {claimedOffer && (
                    <div className="rounded-[16px] border border-[#EDD9B5] bg-[#0B1E29] p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-[#EDD9B5]">NEXT20</span>
                        <span className="rounded-full bg-[#EDD9B5] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#081822]">
                          Claimed
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#9DB3BF]">20% OFF on your next specialty coffee</div>
                    </div>
                  )}
                  {data.coupons.map((c) => (
                    <div key={c.id} className="rounded-[16px] border border-[#EDD9B5]/25 bg-[#0B1E29] p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-[#F7F4EC]">{c.code}</span>
                        <span className="rounded-full bg-[#EDD9B5] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#081822]">
                          {c.status}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#9DB3BF] capitalize">{c.reason.replaceAll('_', ' ')}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Referral Card */}
              <div className="rounded-[24px] border border-[#EDD9B5]/30 bg-[#102836] p-5 pm-shadow-black">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#EDD9B5]">Invite Friends · Both Earn Bonus</div>
                <div className="mt-1 font-display text-lg font-extrabold">Code: {data.customer.referral_code}</div>
                <button
                  type="button"
                  onClick={() => {
                    const link = `${getPublicOrigin()}/?view=join&org=${data.org.id}&ref=${data.customer.referral_code}`;
                    void navigator.clipboard.writeText(link);
                    setCopiedRef(true);
                    setTimeout(() => setCopiedRef(false), 1800);
                  }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#EDD9B5] py-2.5 text-xs font-bold text-[#081822] hover:bg-[#F7F4EC] cursor-pointer"
                >
                  {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedRef ? 'Invite Link Copied' : 'Copy Referral Link'}
                </button>
              </div>

              {/* News */}
              {data.news_posts.length > 0 && (
                <div className="rounded-[24px] border border-[#EDD9B5]/25 bg-[#102836] p-5 pm-shadow-black">
                  <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#EDD9B5]">
                    <Store className="h-4 w-4" /> Store Updates
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {data.news_posts.map((n) => (
                      <div key={n.id} className="rounded-[14px] border border-[#EDD9B5]/20 bg-[#0B1E29] p-3.5">
                        <div className="font-display text-sm font-bold">{n.title}</div>
                        <p className="mt-0.5 text-xs text-[#9DB3BF]">{n.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              key="tab-profile"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              {/* Review Capture */}
              <div className="rounded-[24px] border border-[#EDD9B5]/25 bg-[#102836] p-5 pm-shadow-black">
                <div className="font-mono text-xs uppercase text-[#EDD9B5]">How was your visit today?</div>
                <div className="mt-3 flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className={`rounded-full border p-2.5 cursor-pointer transition-colors ${
                        n <= rating
                          ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822]'
                          : 'border-[#EDD9B5]/25 bg-[#081822] text-[#9DB3BF]'
                      }`}
                    >
                      <Star className="h-4 w-4" fill={n <= rating ? '#081822' : 'none'} />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional note for the team..."
                  className="mt-3 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2.5 text-xs text-[#F7F4EC]"
                />
                <button
                  type="button"
                  onClick={submitReview}
                  className="mt-3 rounded-full bg-[#EDD9B5] px-5 py-2 text-xs font-bold text-[#081822] hover:bg-[#F7F4EC] cursor-pointer"
                >
                  Send Rating
                </button>
                {reviewNotice && <p className="mt-2 text-xs text-[#9DB3BF]">{reviewNotice}</p>}
                {googleUrl && (
                  <a
                    href={googleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#EDD9B5] bg-[#0B1E29] px-4 py-1.5 text-xs font-bold text-[#EDD9B5]"
                  >
                    Post to Google Reviews <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {/* Activity History */}
              <div className="rounded-[24px] border border-[#EDD9B5]/25 bg-[#102836] p-5 pm-shadow-black">
                <div className="flex items-center justify-between">
                  <div className="font-display text-base font-bold">Pass Activity</div>
                  <a
                    href={`/api/wallet/apple/${encodeURIComponent(data.card.member_code)}`}
                    download
                    className="inline-flex items-center gap-1 font-mono text-xs text-[#EDD9B5] hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" /> .pass.json
                  </a>
                </div>
                <div className="mt-3 divide-y divide-[#EDD9B5]/15">
                  {data.history.map((e) => (
                    <div key={e.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <div className="font-semibold">{e.reason || e.entry_type}</div>
                        <div className="font-mono text-[10px] text-[#9DB3BF]">{formatDateTime(e.created_at)}</div>
                      </div>
                      <div className="font-mono font-bold tabular-nums text-[#EDD9B5]">
                        {e.amount > 0 ? `+${e.amount}` : e.amount} {e.unit}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom 4-Tab Navigation Bar matching reference screenshot */}
      <nav aria-label="Member navigation" className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none">
        <div className="pointer-events-auto mx-auto grid max-w-lg grid-cols-4 rounded-t-[24px] border-t border-x border-[#EDD9B5]/25 bg-[#07151E]/95 px-2 pt-2.5 pb-2 backdrop-blur-md">
          {[
            { id: 'home' as const, label: 'Home', icon: Home },
            { id: 'rewards' as const, label: 'Rewards', icon: Gift },
            { id: 'offers' as const, label: 'Offers', icon: Tag },
            { id: 'profile' as const, label: 'Profile', icon: UserIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="relative flex flex-col items-center gap-1 py-1 text-[11px] font-medium cursor-pointer"
              >
                <Icon className={`h-5 w-5 transition-colors ${active ? 'text-[#EDD9B5]' : 'text-[#9DB3BF]'}`} />
                <span className={active ? 'text-[#EDD9B5]' : 'text-[#9DB3BF]'}>{tab.label}</span>
                {active && (
                  <motion.span
                    layoutId="customerTabUnderline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="mt-0.5 h-[2px] w-12 rounded-full bg-[#EDD9B5]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
