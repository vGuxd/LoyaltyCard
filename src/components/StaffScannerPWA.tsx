import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Camera,
  Check,
  CreditCard,
  Gift,
  Lock,
  MinusCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Search,
  Ticket,
  WifiOff,
} from 'lucide-react';
import { formatDateTime, formatMoney } from '../lib/format.ts';
import {
  customerDisplayName,
  type Card,
  type CardDesign,
  type Coupon,
  type Customer,
  type LedgerEntry,
  type Location,
  type OrgMemberRecord,
  type Organization,
  type Program,
  type ProgramTier,
  type User,
} from '../shared/types.ts';
import type { AppView } from './MarketingSite.tsx';

interface StaffScannerPWAProps {
  orgId: string;
  onNavigate: (view: AppView, params?: Record<string, string>) => void;
}

interface LookupPayload {
  org: Organization;
  card: Card;
  customer: Customer;
  program: Program;
  design?: CardDesign;
  tiers: ProgramTier[];
  coupons: Coupon[];
  history: LedgerEntry[];
}

interface QueuedScan {
  idempotencyKey: string;
  cardId: string;
  memberCode: string;
  action: 'earn' | 'redeem_reward' | 'topup' | 'spend' | 'multipass_use' | 'coupon_redeem';
  amount: number;
  spendMinor: number;
}

const OFFLINE_QUEUE_KEY = 'passmark_scanner_offline_queue_v2';

export const StaffScannerPWA: React.FC<StaffScannerPWAProps> = ({ orgId, onNavigate }) => {
  const [pin, setPin] = useState('');
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(`pm_scanner_tok_${orgId}`));
  const [staffLabel, setStaffLabel] = useState<string>(
    () => sessionStorage.getItem(`pm_scanner_lbl_${orgId}`) || '',
  );
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocId, setSelectedLocId] = useState<string>('');
  const [memberCodeInput, setMemberCodeInput] = useState('PM-RC-1042');
  const [lookup, setLookup] = useState<LookupPayload | null>(null);
  const [spendDollars, setSpendDollars] = useState('12.50');
  const [couponInput, setCouponInput] = useState('MORNINGKNOT');
  const [lastIdempKey, setLastIdempKey] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [queuedScans, setQueuedScans] = useState<QueuedScan[]>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? (JSON.parse(raw) as QueuedScan[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queuedScans));
  }, [queuedScans]);

  useEffect(() => {
    fetch(`/api/public/org/${encodeURIComponent(orgId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.locations)) {
          setLocations(data.locations);
          if (data.locations[0]?.id && !selectedLocId) {
            setSelectedLocId(data.locations[0].id);
          }
        }
      })
      .catch(() => {});
  }, [orgId]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handlePinLogin = async (enteredPin: string) => {
    setError(null);
    setBusy(true);
    try {
      const resp = await fetch('/api/scanner/pin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId, pin: enteredPin }),
      });
      const data = (await resp.json()) as {
        token: string;
        user: User;
        member: OrgMemberRecord;
        locations: Location[];
        error?: string;
      };
      if (!resp.ok) throw new Error(data.error || 'Invalid PIN');

      const lbl = `${data.user.full_name || data.user.email} (${data.member.role})`;
      setToken(data.token);
      setStaffLabel(lbl);
      sessionStorage.setItem(`pm_scanner_tok_${orgId}`, data.token);
      sessionStorage.setItem(`pm_scanner_lbl_${orgId}`, lbl);
      if (Array.isArray(data.locations) && data.locations.length > 0) {
        setLocations(data.locations);
        setSelectedLocId(data.locations[0].id);
      }
      setNotice(`Signed in as ${lbl}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN login failed');
    } finally {
      setBusy(false);
    }
  };

  const fetchCard = async (codeToFetch = memberCodeInput) => {
    if (!token || !codeToFetch.trim()) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const resp = await fetch(`/api/scanner/lookup/${encodeURIComponent(codeToFetch.trim())}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await resp.json();
      if (resp.status === 401) {
        setToken(null);
        sessionStorage.removeItem(`pm_scanner_tok_${orgId}`);
        throw new Error('Scanner session expired. Please re-enter PIN.');
      }
      if (!resp.ok) throw new Error(data.error || 'Member code not found');
      setLookup(data as LookupPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (token && !lookup) {
      void fetchCard('PM-RC-1042');
    }
  }, [token]);

  const toggleCamera = async () => {
    if (cameraActive) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraActive(true);
    } catch {
      setError('Camera permission denied or unavailable. Enter or tap a member code below.');
    }
  };

  const dispatchScan = async (
    action: QueuedScan['action'],
    overrideKey?: string,
    overrideCoupon?: string,
  ) => {
    if (!lookup || !token) return;
    const key = overrideKey || `scan-${lookup.card.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const spendMinor = Math.max(0, Math.round((parseFloat(spendDollars) || 0) * 100));

    setLastIdempKey(key);
    setError(null);
    setNotice(null);
    setBusy(true);

    if (!navigator.onLine) {
      setQueuedScans((prev) => [
        ...prev,
        {
          idempotencyKey: key,
          cardId: lookup.card.id,
          memberCode: lookup.card.member_code,
          action,
          amount: 1,
          spendMinor,
        },
      ]);
      setNotice('Offline mode: queued checkout scan with idempotency key.');
      setBusy(false);
      return;
    }

    try {
      const resp = await fetch('/api/scanner/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cardId: lookup.card.id,
          locationId: selectedLocId || null,
          action,
          amount: 1,
          spendMinor,
          idempotencyKey: key,
          couponCode: overrideCoupon,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Scan failed');

      if (data.duplicate) {
        setNotice(`Idempotent replay prevented duplicate posting (key ${key.slice(0, 18)}...).`);
      } else {
        setNotice(
          Array.isArray(data.triggeredMessages) && data.triggeredMessages.length > 0
            ? data.triggeredMessages.join(' · ')
            : 'Checkout ledger updated.',
        );
      }
      await fetchCard(lookup.card.member_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout scan error');
    } finally {
      setBusy(false);
    }
  };

  const replayOfflineQueue = async () => {
    if (!token || queuedScans.length === 0) return;
    setBusy(true);
    let synced = 0;
    const remaining: QueuedScan[] = [];
    for (const q of queuedScans) {
      try {
        const resp = await fetch('/api/scanner/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            cardId: q.cardId,
            locationId: selectedLocId || null,
            action: q.action,
            amount: q.amount,
            spendMinor: q.spendMinor,
            idempotencyKey: q.idempotencyKey,
          }),
        });
        if (resp.ok) synced += 1;
        else remaining.push(q);
      } catch {
        remaining.push(q);
      }
    }
    setQueuedScans(remaining);
    setNotice(`Synced ${synced} queued offline scan(s).`);
    if (lookup) await fetchCard(lookup.card.member_code);
    setBusy(false);
  };

  const reverseEntry = async (entryId: number) => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const resp = await fetch('/api/scanner/reverse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ entryId }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not reverse entry');
      setNotice(`Append-only reversal posted for ledger entry #${entryId}.`);
      if (lookup) await fetchCard(lookup.card.member_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reversal failed');
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen pm-geo-bg bg-[#081822] text-[#F7F4EC] flex flex-col">
        <header className="border-b border-[#EDD9B5]/20 px-4 py-4 flex items-center justify-between bg-[#081822]/90">
          <button
            type="button"
            onClick={() => onNavigate('marketing')}
            className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/40 bg-[#102836] px-3.5 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#EDD9B5]" /> Home
          </button>
          <div className="font-display text-sm font-bold uppercase tracking-wider text-[#EDD9B5]">
            Staff Scanner PWA
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard', { org: orgId })}
            className="rounded-full border border-[#EDD9B5]/35 bg-[#102836] px-3.5 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
          >
            Dashboard
          </button>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="rounded-[24px] border border-[#EDD9B5]/35 bg-[#102836] p-6 sm:p-8 pm-shadow-black">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#EDD9B5]">
              <Lock className="h-4 w-4 text-[#EDD9B5]" /> Counter Authentication
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">Enter Staff PIN</h1>
            <p className="mt-1 text-xs text-[#9DB3BF]">
              Demo PINs: <code className="font-mono text-[#EDD9B5]">1234</code> Owner ·{' '}
              <code className="font-mono text-[#EDD9B5]">2345</code> Manager ·{' '}
              <code className="font-mono text-[#EDD9B5]">4567</code> Barista
            </p>

            {error && (
              <div className="mt-4 rounded-[12px] border border-[#EDD9B5]/60 bg-[#132F3F] p-3 text-xs font-semibold text-[#EDD9B5]">
                {error}
              </div>
            )}

            <div className="mt-5 rounded-[14px] border border-[#EDD9B5]/35 bg-[#081822] py-3 text-center font-mono text-3xl font-bold tracking-[0.4em] text-[#EDD9B5]">
              {pin ? '•'.repeat(pin.length) : '----'}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Go'].map((k) => (
                <motion.button
                  key={k}
                  type="button"
                  disabled={busy}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.93 }}
                  transition={{ duration: 0.12 }}
                  onClick={() => {
                    if (k === 'Clear') setPin('');
                    else if (k === 'Go') void handlePinLogin(pin);
                    else if (pin.length < 6) {
                      const next = pin + k;
                      setPin(next);
                      if (next.length === 4) void handlePinLogin(next);
                    }
                  }}
                  className={`rounded-[14px] border py-3 font-display text-lg font-bold transition-colors cursor-pointer ${
                    k === 'Go'
                      ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822] hover:bg-[#F4E4C8]'
                      : 'border-[#EDD9B5]/25 bg-[#081822] text-[#F7F4EC] hover:border-[#EDD9B5] hover:bg-[#132F3F]'
                  }`}
                >
                  {k}
                </motion.button>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const layout = lookup?.design?.layout || lookup?.program?.config.pass_layout || 'stamp';
  const target = lookup?.program.stamps_required || lookup?.program.config.target_value || 10;
  const currency = lookup?.org.default_currency || 'USD';

  return (
    <div className="min-h-screen pm-geo-bg bg-[#081822] text-[#F7F4EC]">
      <header className="border-b border-[#EDD9B5]/20 bg-[#102836]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('marketing')}
              className="rounded-full border border-[#EDD9B5]/40 bg-[#081822] p-2 hover:border-[#EDD9B5] cursor-pointer"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-4 w-4 text-[#EDD9B5]" />
            </button>
            <div>
              <div className="font-display text-base font-bold tracking-tight">
                {lookup?.org.name || 'Passmark'} · Counter Scanner
              </div>
              <div className="font-mono text-[11px] text-[#9DB3BF]">{staffLabel}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {locations.length > 0 && (
              <select
                value={selectedLocId}
                onChange={(e) => setSelectedLocId(e.target.value)}
                className="rounded-full border border-[#EDD9B5]/35 bg-[#081822] px-3.5 py-1.5 text-xs font-semibold text-[#F7F4EC]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => {
                setToken(null);
                setPin('');
                sessionStorage.removeItem(`pm_scanner_tok_${orgId}`);
              }}
              className="rounded-full border border-[#EDD9B5]/35 bg-[#081822] px-3.5 py-1.5 text-xs font-semibold hover:border-[#EDD9B5] cursor-pointer"
            >
              Lock PIN
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard', { org: orgId })}
              className="rounded-full bg-[#EDD9B5] px-4 py-1.5 text-xs font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
            >
              Merchant View
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left column: Scan / Member Lookup */}
        <section className="space-y-5 lg:col-span-5">
          {queuedScans.length > 0 && (
            <div className="flex items-center justify-between rounded-[16px] border border-[#EDD9B5]/50 bg-[#132F3F] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#EDD9B5]">
                <WifiOff className="h-4 w-4" />
                {queuedScans.length} offline scan(s) queued
              </div>
              <button
                type="button"
                onClick={replayOfflineQueue}
                className="rounded-full bg-[#EDD9B5] px-3 py-1 text-xs font-bold text-[#081822] cursor-pointer"
              >
                Sync Now
              </button>
            </div>
          )}

          <div className="rounded-[22px] border border-[#EDD9B5]/30 bg-[#102836] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase text-[#EDD9B5]">Scan or Enter Code</span>
              <button
                type="button"
                onClick={toggleCamera}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#EDD9B5]/35 bg-[#081822] px-3 py-1 text-xs font-semibold hover:border-[#EDD9B5] cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-[#EDD9B5]" />
                {cameraActive ? 'Close Camera' : 'Camera QR'}
              </button>
            </div>

            {cameraActive && (
              <div className="mt-4 overflow-hidden rounded-[14px] border border-[#EDD9B5]/40 bg-[#081822]">
                <video ref={videoRef} autoPlay playsInline muted className="h-48 w-full object-cover" />
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchCard(memberCodeInput);
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={memberCodeInput}
                onChange={(e) => setMemberCodeInput(e.target.value)}
                placeholder="PM-RC-1042"
                className="flex-1 rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-[14px] bg-[#EDD9B5] px-4 py-2.5 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
              >
                <Search className="h-4 w-4" /> Find
              </button>
            </form>

            <div className="mt-4">
              <div className="font-mono text-[10px] uppercase text-[#9DB3BF]">Quick test cards</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  { code: 'PM-RC-1042', label: 'Stamp · Clara' },
                  { code: 'PM-RC-1088', label: 'Points · Marcus' },
                  { code: 'PM-RC-1104', label: 'Tier · Nadia' },
                  { code: 'PM-RC-1139', label: 'Prepaid · Theo' },
                  { code: 'PM-RC-1172', label: 'Multi · Sora' },
                ].map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setMemberCodeInput(c.code);
                      void fetchCard(c.code);
                    }}
                    className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold cursor-pointer transition-colors ${
                      lookup?.card.member_code === c.code
                        ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822]'
                        : 'border-[#EDD9B5]/25 bg-[#081822] text-[#9DB3BF] hover:border-[#EDD9B5] hover:text-[#F7F4EC]'
                    }`}
                  >
                    {c.code} · {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[22px] border border-[#EDD9B5]/25 bg-[#102836] p-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#EDD9B5]">
              <Ticket className="h-4 w-4" /> Redeem Promo Coupon
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="flex-1 rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-3.5 py-2 font-mono text-sm uppercase text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
              />
              <button
                type="button"
                disabled={busy || !lookup}
                onClick={() => void dispatchScan('coupon_redeem', undefined, couponInput)}
                className="rounded-[14px] border border-[#EDD9B5]/40 bg-[#081822] px-4 py-2 text-xs font-bold text-[#EDD9B5] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer transition-colors"
              >
                Redeem Code
              </button>
            </div>
          </div>
        </section>

        {/* Right column: Active Card & Actions */}
        <section className="space-y-5 lg:col-span-7">
          <AnimatePresence>
            {error && (
              <motion.div
                key="scan-err"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="rounded-[14px] border border-[#EDD9B5]/60 bg-[#132F3F] p-4 text-sm font-semibold text-[#EDD9B5]"
              >
                {error}
              </motion.div>
            )}
            {notice && (
              <motion.div
                key="scan-notice"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="flex items-center gap-2 rounded-[14px] border border-[#EDD9B5]/40 bg-[#102836] p-4 text-sm font-semibold text-[#F7F4EC]"
              >
                <Check className="h-4 w-4 text-[#EDD9B5] shrink-0" />
                <span>{notice}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {lookup ? (
            <>
              <motion.div
                key={lookup.card.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="rounded-[24px] border border-[#EDD9B5]/40 bg-[#132F3F] p-6 pm-shadow-black"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-xs uppercase tracking-widest text-[#EDD9B5]">
                      {lookup.program.name} · {layout.toUpperCase()}
                    </div>
                    <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F7F4EC]">
                      {customerDisplayName(lookup.customer)}
                    </h2>
                    <div className="mt-1 font-mono text-xs text-[#9DB3BF]">
                      {lookup.card.member_code} · {lookup.customer.total_visits} total visits
                    </div>
                  </div>
                  <div className="rounded-[16px] border border-[#EDD9B5]/35 bg-[#081822] px-4 py-3 text-right">
                    <div className="font-mono text-[10px] uppercase text-[#9DB3BF]">Current Balance</div>
                    <div className="font-display text-2xl font-bold tabular-nums text-[#EDD9B5]">
                      {layout === 'prepaid'
                        ? formatMoney(lookup.card.balance_credit_minor, currency)
                        : layout === 'points' || layout === 'tier'
                          ? `${lookup.card.balance_points} pts`
                          : `${lookup.card.balance_stamps} / ${target}`}
                    </div>
                  </div>
                </div>

                {lookup.card.current_tier_id && (
                  <div className="mt-3 inline-flex rounded-full border border-[#EDD9B5]/45 bg-[#081822] px-3 py-1 text-xs font-bold text-[#EDD9B5]">
                    Tier:{' '}
                    {lookup.tiers.find((t) => t.id === lookup.card.current_tier_id)?.name || 'Member'}
                  </div>
                )}

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {(layout === 'points' || layout === 'tier' || layout === 'prepaid') && (
                    <label className="sm:col-span-2 flex items-center justify-between rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5">
                      <span className="text-xs font-semibold uppercase text-[#9DB3BF]">Receipt amount ($)</span>
                      <input
                        type="number"
                        step="0.50"
                        min="0"
                        value={spendDollars}
                        onChange={(e) => setSpendDollars(e.target.value)}
                        className="w-28 bg-transparent text-right font-mono text-base font-bold text-[#EDD9B5] focus:outline-none"
                      />
                    </label>
                  )}

                  {layout === 'prepaid' ? (
                    <>
                      <motion.button
                        type="button"
                        disabled={busy}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => void dispatchScan('topup')}
                        className="flex items-center justify-center gap-2 rounded-full bg-[#EDD9B5] px-5 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Top Up Balance
                      </motion.button>
                      <motion.button
                        type="button"
                        disabled={busy}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => void dispatchScan('spend')}
                        className="flex items-center justify-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#081822] px-5 py-3 text-sm font-bold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
                      >
                        <CreditCard className="h-4 w-4 text-[#EDD9B5]" /> Deduct Order
                      </motion.button>
                    </>
                  ) : layout === 'multipass' ? (
                    <motion.button
                      type="button"
                      disabled={busy}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => void dispatchScan('multipass_use')}
                      className="sm:col-span-2 flex items-center justify-center gap-2 rounded-full bg-[#EDD9B5] px-5 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                    >
                      <MinusCircle className="h-4 w-4" /> Check Off 1 Visit From Bundle
                    </motion.button>
                  ) : (
                    <>
                      <motion.button
                        type="button"
                        disabled={busy}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => void dispatchScan('earn')}
                        className="flex items-center justify-center gap-2 rounded-full bg-[#EDD9B5] px-5 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                      >
                        <ScanLine className="h-4 w-4" />{' '}
                        {layout === 'points' || layout === 'tier' ? 'Award Points' : 'Issue Stamp (+1)'}
                      </motion.button>
                      <motion.button
                        type="button"
                        disabled={busy}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => void dispatchScan('redeem_reward')}
                        className="flex items-center justify-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#081822] px-5 py-3 text-sm font-bold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
                      >
                        <Gift className="h-4 w-4 text-[#EDD9B5]" /> Redeem Reward
                      </motion.button>
                    </>
                  )}
                </div>

                {lastIdempKey && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDD9B5]/20 pt-3">
                    <span className="font-mono text-[11px] text-[#9DB3BF]">
                      Key: {lastIdempKey.slice(0, 22)}...
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void dispatchScan('earn', lastIdempKey)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#EDD9B5]/40 bg-[#081822] px-3 py-1 text-[11px] font-bold text-[#EDD9B5] hover:bg-[#EDD9B5] hover:text-[#081822] cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" /> Replay Last Key (Test Idempotency)
                    </button>
                  </div>
                )}
              </motion.div>

              {/* Ledger History with Append-Only Reversal */}
              <div className="rounded-[22px] border border-[#EDD9B5]/30 bg-[#102836] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold">Immutable Card Ledger</h3>
                  <span className="font-mono text-xs text-[#9DB3BF]">{lookup.history.length} entries</span>
                </div>

                <div className="mt-4 divide-y divide-[#EDD9B5]/15">
                  {lookup.history.map((entry) => {
                    const alreadyReversed = lookup.history.some((x) => x.reverses_entry_id === entry.id);
                    const canReverse = entry.entry_type !== 'reversal' && !alreadyReversed;
                    return (
                      <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full border border-[#EDD9B5]/35 bg-[#081822] px-2 py-0.5 font-mono text-[10px] uppercase text-[#EDD9B5]">
                              {entry.entry_type}
                            </span>
                            <span className="font-semibold text-[#F7F4EC]">{entry.reason || entry.unit}</span>
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-[#9DB3BF]">
                            #{entry.id} · {formatDateTime(entry.created_at)} · balance after: {entry.balance_after}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-bold tabular-nums text-[#EDD9B5]">
                            {entry.amount > 0 ? `+${entry.amount}` : entry.amount} {entry.unit}
                          </span>
                          {canReverse ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void reverseEntry(entry.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#EDD9B5]/40 px-2.5 py-1 font-mono text-[11px] text-[#F7F4EC] hover:border-[#EDD9B5] hover:bg-[#081822] cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3 text-[#EDD9B5]" /> Undo
                            </button>
                          ) : (
                            <span className="font-mono text-[10px] uppercase text-[#9DB3BF]">
                              {alreadyReversed ? 'Reversed' : 'Reversal'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-[22px] border border-[#EDD9B5]/30 bg-[#102836] p-10 text-center text-sm text-[#9DB3BF]">
              Look up a member code on the left to inspect balance and record checkout activity.
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
