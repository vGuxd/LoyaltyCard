import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  ShoppingBag,
  Star,
  Store,
  Ticket,
} from 'lucide-react';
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

interface JoinProps {
  orgId: string;
  initialProgramId?: string;
  initialReferralCode?: string;
  onNavigate: (view: AppView, params?: Record<string, string>) => void;
}

export const CustomerJoinPage: React.FC<JoinProps> = ({
  orgId,
  initialProgramId,
  initialReferralCode,
  onNavigate,
}) => {
  const [org, setOrg] = useState<Organization | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [designs, setDesigns] = useState<CardDesign[]>([]);
  const [programId, setProgramId] = useState<string>(initialProgramId || '');
  const [firstName, setFirstName] = useState('Jordan');
  const [lastName, setLastName] = useState('Mercer');
  const [email, setEmail] = useState('jordan.mercer@example.com');
  const [phoneE164, setPhoneE164] = useState('+12125550194');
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
    <div className="min-h-screen bg-[#0B0B0B] text-[#FAF4F2]">
      <header className="border-b-[1.5px] border-[#8E1B24] px-4 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('marketing')}
          className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Home
        </button>
        <div className="font-display text-base font-extrabold tracking-tight">{org?.name || 'Join Loyalty'}</div>
        <button
          type="button"
          onClick={() => onNavigate('card', { code: 'PM-RC-1042' })}
          className="rounded-full border-[1.5px] border-[#8E1B24] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
        >
          Sample Card
        </button>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          {issued ? (
            <div className="rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-6 sm:p-8 pm-shadow-ivory">
              <div className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-3 py-1 text-xs font-bold">
                <Check className="h-3.5 w-3.5" /> Wallet Pass Issued
              </div>
              <h1 className="mt-4 font-display text-3xl font-extrabold">
                Welcome, {customerDisplayName(issued.customer)}
              </h1>
              <p className="mt-1 text-sm text-[#FAF4F2]/90">
                Code <code className="rounded bg-[#0B0B0B] px-2 py-0.5 font-mono font-bold">{issued.card.member_code}</code> is active immediately.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 rounded-[16px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] p-5">
                <img
                  src={issued.qrDataUrl}
                  alt="Member QR Code"
                  className="h-32 w-32 rounded-[12px] border-[1.5px] border-[#FAF4F2] bg-[#FAF4F2] p-1"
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
                      <GoogleWalletBadge tone="red" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('card', { code: issued.card.member_code })}
                    className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-5 py-2 text-xs font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
                  >
                    Open Live Web Card <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleJoin}
              className="rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#151011] p-6 sm:p-8 pm-shadow-red"
            >
              <div className="font-mono text-xs uppercase tracking-widest text-[#C9A9AC]">Zero App Required</div>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                Save {org?.name || 'this card'} to your wallet
              </h1>

              {error && (
                <div className="mt-4 rounded-[12px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-3 text-xs font-semibold">
                  {error}
                </div>
              )}

              {programs.length > 1 && (
                <label className="mt-5 block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A9AC]">Select Card Program</span>
                  <select
                    value={activeProg?.id || ''}
                    onChange={(e) => setProgramId(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-4 py-2.5 text-sm text-[#FAF4F2]"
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
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A9AC]">First name</span>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-4 py-2.5 text-sm text-[#FAF4F2]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A9AC]">Last name</span>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-4 py-2.5 text-sm text-[#FAF4F2]"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A9AC]">Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-4 py-2.5 text-sm text-[#FAF4F2]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A9AC]">Phone (optional)</span>
                  <input
                    type="tel"
                    value={phoneE164}
                    onChange={(e) => setPhoneE164(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-4 py-2.5 text-sm text-[#FAF4F2]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A9AC]">Invite code (try CLARA8)</span>
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 w-full rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-4 py-2.5 font-mono text-sm uppercase text-[#FAF4F2]"
                  />
                </label>
              </div>

              <div className="mt-5 space-y-2.5 rounded-[14px] border-[1.5px] border-[#6B1118] bg-[#0B0B0B] p-4 text-xs">
                <div className="font-mono uppercase text-[10px] text-[#C9A9AC]">GDPR Communication Consents</div>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentWallet}
                    onChange={(e) => setConsentWallet(e.target.checked)}
                    className="accent-[#8E1B24]"
                  />
                  <span>Lock-screen wallet pass updates & reward alerts</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentEmail}
                    onChange={(e) => setConsentEmail(e.target.checked)}
                    className="accent-[#8E1B24]"
                  />
                  <span>Email receipts & seasonal drops</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentSms}
                    onChange={(e) => setConsentSms(e.target.checked)}
                    className="accent-[#8E1B24]"
                  />
                  <span>SMS alerts (optional)</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || !activeProg}
                className="mt-6 w-full rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] py-3.5 text-sm font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
              >
                {submitting ? 'Issuing Wallet Pass...' : 'Create & Save Loyalty Pass'}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 flex justify-center">
          <WalletPassPreview
            orgName={org?.name || 'Roast & Crumb'}
            programName={activeProg?.name || 'Loyalty Pass'}
            passLayout={activeDesign?.layout || activeProg?.config.pass_layout || 'stamp'}
            bgColor={activeDesign?.background_color || '#0B0B0B'}
            fgColor={activeDesign?.foreground_color || '#FAF4F2'}
            labelColor={activeDesign?.label_color || '#C9A9AC'}
            memberName={`${firstName} ${lastName}`.trim() || 'Guest'}
            memberCode={issued?.card.member_code || 'PM-NEW-CARD'}
            currentValue={issued?.card.balance_stamps || 1}
            targetValue={activeProg?.stamps_required || activeProg?.config.target_value || 8}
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
    applePass: Record<string, unknown>;
    googlePass: { saveUrl: string };
    app_profile: AppProfile;
    app_links: AppLink[];
    news_posts: NewsPost[];
    products: Product[];
    locations: Location[];
    hasPaidReviews: boolean;
  } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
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
      <div className="min-h-screen bg-[#0B0B0B] text-[#FAF4F2] flex items-center justify-center">
        <div className="font-mono text-sm text-[#C9A9AC]">Loading wallet pass {memberCode}...</div>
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
  const targetValue = data.program.stamps_required || data.program.config.target_value || 8;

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
    <div className="min-h-screen bg-[#0B0B0B] text-[#FAF4F2]">
      <header className="border-b-[1.5px] border-[#8E1B24] bg-[#151011] px-4 py-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('marketing')}
          className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Home
        </button>
        <div className="font-display text-sm font-bold">{data.org.name} · Member Pass</div>
        <button
          type="button"
          onClick={() => onNavigate('scanner', { org: data.org.id })}
          className="rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-3.5 py-1.5 text-xs font-bold hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
        >
          Staff Scan View
        </button>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12">
        {/* Wallet Pass Column */}
        <section className="space-y-5 lg:col-span-5 flex flex-col items-center">
          <WalletPassPreview
            orgName={data.org.name}
            programName={data.program.name}
            passLayout={layout}
            bgColor={data.design?.background_color || '#0B0B0B'}
            fgColor={data.design?.foreground_color || '#FAF4F2'}
            labelColor={data.design?.label_color || '#C9A9AC'}
            headerLabel={data.design?.label_text?.en?.header || 'MEMBER PASS'}
            footerNote={data.design?.label_text?.en?.footer || 'Tap at checkout.'}
            memberName={customerDisplayName(data.customer)}
            memberCode={data.card.member_code}
            currentValue={currentValue}
            targetValue={targetValue}
            roundsCompleted={data.card.rounds_completed}
            currency={data.org.default_currency}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
          />

          <div className="flex flex-wrap justify-center gap-3">
            <a href={`/api/wallet/apple/${encodeURIComponent(data.card.member_code)}`} download>
              <AppleWalletBadge tone="red" />
            </a>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([JSON.stringify(data.googlePass, null, 2)], { type: 'application/json' });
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

          <div className="w-full max-w-[340px] rounded-[18px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-4 text-center">
            <img
              src={data.qrDataUrl}
              alt="Checkout QR"
              className="mx-auto h-36 w-36 rounded-[12px] border-[1.5px] border-[#FAF4F2] bg-[#FAF4F2] p-1"
            />
            <div className="mt-2 font-mono text-xs font-bold">{data.card.member_code}</div>
          </div>

          {/* Referral Share */}
          <div className="w-full max-w-[340px] rounded-[18px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider">Invite Friends · Both Earn Bonus</div>
            <div className="mt-1 font-display text-lg font-extrabold">Code: {data.customer.referral_code}</div>
            <button
              type="button"
              onClick={() => {
                const link = `${getPublicOrigin()}/?view=join&org=${data.org.id}&ref=${data.customer.referral_code}`;
                void navigator.clipboard.writeText(link);
                setCopiedRef(true);
                setTimeout(() => setCopiedRef(false), 1800);
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#0B0B0B] bg-[#FAF4F2] py-2 text-xs font-bold text-[#0B0B0B] cursor-pointer"
            >
              {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedRef ? 'Invite Link Copied' : 'Copy Referral Link'}
            </button>
          </div>
        </section>

        {/* Mini-App, Shop, Coupons, Reviews & Activity */}
        <section className="space-y-6 lg:col-span-7">
          {/* Storefront Mini-App */}
          <div className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-6">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#C9A9AC]">
              <Store className="h-4 w-4 text-[#8E1B24]" /> Business Mini-App & News
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold">{data.app_profile.title || data.org.name}</h2>
            <p className="mt-1 text-sm text-[#C9A9AC]">{data.app_profile.tagline}</p>
            <div className="mt-2 font-mono text-xs text-[#FAF4F2]">
              Hours: {data.app_profile.theme?.opening_hours || 'Daily 08:00-18:00'}
            </div>

            {data.app_links.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {data.app_links.map((l) => (
                  <a
                    key={l.id}
                    href={l.url || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#8E1B24]"
                  >
                    {l.title} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}

            {data.news_posts.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-[#6B1118] pt-4">
                {data.news_posts.map((n) => (
                  <div key={n.id} className="rounded-[12px] border border-[#6B1118] bg-[#0B0B0B] p-3">
                    <div className="font-display text-sm font-bold">{n.title}</div>
                    <p className="mt-0.5 text-xs text-[#C9A9AC]">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Coupons */}
          {data.coupons.length > 0 && (
            <div className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#C9A9AC]">
                <Ticket className="h-4 w-4 text-[#8E1B24]" /> Active Coupons
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {data.coupons.map((c) => (
                  <div key={c.id} className="rounded-[14px] border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-[#FAF4F2]">{c.code}</span>
                      <span className="rounded-full border border-[#8E1B24] bg-[#8E1B24] px-2 py-0.5 font-mono text-[10px] uppercase">
                        {c.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#C9A9AC] capitalize">{c.reason.replaceAll('_', ' ')}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mini-Shop */}
          {data.products.length > 0 && (
            <div className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#C9A9AC]">
                <ShoppingBag className="h-4 w-4 text-[#8E1B24]" /> Digital Gift Cards & Bundles
              </div>
              {shopNotice && (
                <div className="mt-3 rounded-[12px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-3 text-xs font-semibold">
                  {shopNotice}
                </div>
              )}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {data.products.map((p) => (
                  <div key={p.id} className="rounded-[14px] border-[1.5px] border-[#6B1118] bg-[#0B0B0B] p-4 flex flex-col justify-between">
                    <div>
                      <div className="font-display text-sm font-bold">{p.name}</div>
                      <p className="mt-1 text-xs text-[#C9A9AC]">{p.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void buyProduct(p.id)}
                      className="mt-3 inline-flex items-center justify-between rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-4 py-2 text-xs font-bold hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
                    >
                      <span>Buy Now</span>
                      <span className="font-mono">{formatMoney(p.price_minor, p.currency)}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Review Capture */}
          <div className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-6">
            <div className="font-mono text-xs uppercase text-[#C9A9AC]">How was your visit today?</div>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`rounded-full border-[1.5px] p-2 cursor-pointer ${
                    n <= rating
                      ? 'border-[#FAF4F2] bg-[#8E1B24] text-[#FAF4F2]'
                      : 'border-[#6B1118] bg-[#0B0B0B] text-[#C9A9AC]'
                  }`}
                >
                  <Star className="h-4 w-4" fill={n <= rating ? '#FAF4F2' : 'none'} />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Optional note for the team..."
              className="mt-3 w-full rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-3.5 py-2 text-xs text-[#FAF4F2]"
            />
            <button
              type="button"
              onClick={submitReview}
              className="mt-3 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-5 py-2 text-xs font-bold hover:bg-[#8E1B24] cursor-pointer"
            >
              Send Rating
            </button>
            {reviewNotice && <p className="mt-2 text-xs text-[#C9A9AC]">{reviewNotice}</p>}
            {googleUrl && (
              <a
                href={googleUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-4 py-1.5 text-xs font-bold"
              >
                Post to Google Reviews <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {/* Activity History */}
          <div className="rounded-[20px] border-[1.5px] border-[#6B1118] bg-[#151011] p-6">
            <div className="flex items-center justify-between">
              <div className="font-display text-base font-bold">Pass Activity</div>
              <a
                href={`/api/wallet/apple/${encodeURIComponent(data.card.member_code)}`}
                download
                className="inline-flex items-center gap-1 font-mono text-xs text-[#C9A9AC] hover:text-[#FAF4F2]"
              >
                <Download className="h-3.5 w-3.5" /> .pass.json
              </a>
            </div>
            <div className="mt-3 divide-y divide-[#6B1118]">
              {data.history.map((e) => (
                <div key={e.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <div className="font-semibold">{e.reason || e.entry_type}</div>
                    <div className="font-mono text-[10px] text-[#C9A9AC]">{formatDateTime(e.created_at)}</div>
                  </div>
                  <div className="font-mono font-bold tabular-nums">
                    {e.amount > 0 ? `+${e.amount}` : e.amount} {e.unit}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
