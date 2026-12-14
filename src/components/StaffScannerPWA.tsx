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
      <div className="min-h-screen bg-[#0B0B0B] text-[#FAF4F2] flex flex-col">
        <header className="border-b-[1.5px] border-[#8E1B24] px-4 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('marketing')}
            className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </button>
          <div className="font-display text-sm font-bold uppercase tracking-wider text-[#C9A9AC]">
            Staff Scanner PWA
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard', { org: orgId })}
            className="rounded-full border-[1.5px] border-[#8E1B24] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
          >
            Dashboard
          </button>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <div className="rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#151011] p-6 sm:p-8 pm-shadow-red">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#C9A9AC]">
              <Lock className="h-4 w-4 text-[#8E1B24]" /> Counter Authentication
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight">Enter Staff PIN</h1>
            <p className="mt-1 text-xs text-[#C9A9AC]">
              Demo PINs: <code className="font-mono text-[#FAF4F2]">1234</code> Owner ·{' '}
              <code className="font-mono text-[#FAF4F2]">2345</code> Manager ·{' '}
              <code className="font-mono text-[#FAF4F2]">4567</code> Barista
            </p>

            {error && (
              <div className="mt-4 rounded-[12px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-3 text-xs font-semibold text-[#FAF4F2]">
                {error}
              </div>
            )}

            <div className="mt-5 rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] py-3 text-center font-mono text-3xl font-extrabold tracking-[0.4em]">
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
                  className={`rounded-[14px] border-[1.5px] py-3 font-display text-lg font-bold transition-colors cursor-pointer ${
                    k === 'Go'
                      ? 'border-[#FAF4F2] bg-[#8E1B24] text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B]'
                      : 'border-[#6B1118] bg-[#0B0B0B] text-[#FAF4F2] hover:border-[#FAF4F2] hover:bg-[#8E1B24]'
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
  const target = lookup?.program.stamps_required || lookup?.program.config.target_value || 8;
  const currency = lookup?.org.default_currency || 'USD';

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#FAF4F2]">
      <header className="border-b-[1.5px] border-[#8E1B24] bg-[#151011]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('marketing')}
              className="rounded-full border-[1.5px] border-[#FAF4F2] p-2 hover:bg-[#8E1B24] cursor-pointer"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="font-display text-base font-extrabold tracking-tight">
                {lookup?.org.name || 'Passmark'} · Counter Scanner
              </div>
              <div className="font-mono text-[11px] text-[#C9A9AC]">{staffLabel}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {locations.length > 0 && (
              <select
                value={selectedLocId}
                onChange={(e) => setSelectedLocId(e.target.value)}
                className="rounded-full border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-3.5 py-1.5 text-xs font-semibold text-[#FAF4F2]"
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
              className="rounded-full border-[1.5px] border-[#FAF4F2] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
            >
              Lock PIN
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard', { org: orgId })}
              className="rounded-full border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-3.5 py-1.5 text-xs font-bold hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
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
            <div className="flex items-center justify-between rounded-[16px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-4">
              <div className="flex items-center gap-2 text-xs font-bold">
                <WifiOff className="h-4 w-4" />
                {queuedScans.length} offline scan(s) queued
              </div>
              <button
                type="button"
                onClick={replayOfflineQueue}
                className="rounded-full border-[1.5px] border-[#0B0B0B] bg-[#FAF4F2] px-3 py-1 text-xs font-bold text-[#0B0B0B] cursor-pointer"
              >
                Sync Now
              </button>
            </div>
          )}

          <div className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase text-[#C9A9AC]">Scan or Enter Code</span>
              <button
                type="button"
                onClick={toggleCamera}
                className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-3 py-1 text-xs font-semibold hover:bg-[#8E1B24] cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                {cameraActive ? 'Close Camera' : 'Camera QR'}
              </button>
            </div>

            {cameraActive && (
              <div className="mt-4 overflow-hidden rounded-[14px] border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B]">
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
                className="flex-1 rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-[#FAF4F2]"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-[14px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] px-4 py-2.5 text-sm font-bold hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
              >
                <Search className="h-4 w-4" /> Find
              </button>
            </form>

            <div className="mt-4">
              <div className="font-mono text-[10px] uppercase text-[#C9A9AC]">Quick test cards</div>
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
                    className={`rounded-full border-[1.5px] px-3 py-1 font-mono text-[11px] font-semibold cursor-pointer ${
                      lookup?.card.member_code === c.code
                        ? 'border-[#FAF4F2] bg-[#8E1B24] text-[#FAF4F2]'
                        : 'border-[#6B1118] bg-[#0B0B0B] text-[#C9A9AC] hover:border-[#FAF4F2] hover:text-[#FAF4F2]'
                    }`}
                  >
                    {c.code} · {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[20px] border-[1.5px] border-[#6B1118] bg-[#151011] p-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#C9A9AC]">
              <Ticket className="h-4 w-4 text-[#8E1B24]" /> Redeem Promo Coupon
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="flex-1 rounded-[14px] border-[1.5px] border-[#8E1B24] bg-[#0B0B0B] px-3.5 py-2 font-mono text-sm uppercase text-[#FAF4F2]"
              />
              <button
                type="button"
                disabled={busy || !lookup}
                onClick={() => void dispatchScan('coupon_redeem', undefined, couponInput)}
                className="rounded-[14px] border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-4 py-2 text-xs font-bold hover:bg-[#8E1B24] cursor-pointer"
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
                className="rounded-[14px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-4 text-sm font-semibold"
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
                className="flex items-center gap-2 rounded-[14px] border-[1.5px] border-[#FAF4F2] bg-[#151011] p-4 text-sm font-semibold text-[#FAF4F2]"
              >
                <Check className="h-4 w-4 text-[#8E1B24] shrink-0" />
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
                className="rounded-[20px] border-[1.5px] border-[#FAF4F2] bg-[#8E1B24] p-6 pm-shadow-ivory"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-xs uppercase tracking-widest text-[#FAF4F2]/80">
                      {lookup.program.name} · {layout.toUpperCase()}
                    </div>
                    <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#FAF4F2]">
                      {customerDisplayName(lookup.customer)}
                    </h2>
                    <div className="mt-1 font-mono text-xs text-[#FAF4F2]/80">
                      {lookup.card.member_code} · {lookup.customer.total_visits} total visits
                    </div>
                  </div>
                  <div className="rounded-[16px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-4 py-3 text-right">
                    <div className="font-mono text-[10px] uppercase text-[#C9A9AC]">Current Balance</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums text-[#FAF4F2]">
                      {layout === 'prepaid'
                        ? formatMoney(lookup.card.balance_credit_minor, currency)
                        : layout === 'points' || layout === 'tier'
                          ? `${lookup.card.balance_points} pts`
                          : `${lookup.card.balance_stamps} / ${target}`}
                    </div>
                  </div>
                </div>

                {lookup.card.current_tier_id && (
                  <div className="mt-3 inline-flex rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-3 py-1 text-xs font-bold">
                    Tier:{' '}
                    {lookup.tiers.find((t) => t.id === lookup.card.current_tier_id)?.name || 'Member'}
                  </div>
                )}

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {(layout === 'points' || layout === 'tier' || layout === 'prepaid') && (
                    <label className="sm:col-span-2 flex items-center justify-between rounded-[14px] border-[1.5px] border-[#0B0B0B] bg-[#0B0B0B] px-4 py-2.5">
                      <span className="text-xs font-semibold uppercase text-[#C9A9AC]">Receipt amount ($)</span>
                      <input
                        type="number"
                        step="0.50"
                        min="0"
                        value={spendDollars}
                        onChange={(e) => setSpendDollars(e.target.value)}
                        className="w-28 bg-transparent text-right font-mono text-base font-bold text-[#FAF4F2] focus:outline-none"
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
                        className="flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#0B0B0B] bg-[#FAF4F2] px-5 py-3 text-sm font-bold text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FAF4F2] cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Top Up Balance
                      </motion.button>
                      <motion.button
                        type="button"
                        disabled={busy}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => void dispatchScan('spend')}
                        className="flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-5 py-3 text-sm font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
                      >
                        <CreditCard className="h-4 w-4" /> Deduct Order
                      </motion.button>
                    </>
                  ) : layout === 'multipass' ? (
                    <motion.button
                      type="button"
                      disabled={busy}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => void dispatchScan('multipass_use')}
                      className="sm:col-span-2 flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#0B0B0B] bg-[#FAF4F2] px-5 py-3 text-sm font-bold text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FAF4F2] cursor-pointer"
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
                        className="flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#0B0B0B] bg-[#FAF4F2] px-5 py-3 text-sm font-bold text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FAF4F2] cursor-pointer"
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
                        className="flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-5 py-3 text-sm font-bold text-[#FAF4F2] hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
                      >
                        <Gift className="h-4 w-4" /> Redeem Reward
                      </motion.button>
                    </>
                  )}
                </div>

                {lastIdempKey && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#FAF4F2]/30 pt-3">
                    <span className="font-mono text-[11px] text-[#FAF4F2]/80">
                      Key: {lastIdempKey.slice(0, 22)}...
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void dispatchScan('earn', lastIdempKey)}
                      className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#FAF4F2] bg-[#0B0B0B] px-3 py-1 text-[11px] font-bold hover:bg-[#FAF4F2] hover:text-[#0B0B0B] cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" /> Replay Last Key (Test Idempotency)
                    </button>
                  </div>
                )}
              </motion.div>

              {/* Ledger History with Append-Only Reversal */}
              <div className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold">Immutable Card Ledger</h3>
                  <span className="font-mono text-xs text-[#C9A9AC]">{lookup.history.length} entries</span>
                </div>

                <div className="mt-4 divide-y divide-[#6B1118]">
                  {lookup.history.map((entry) => {
                    const alreadyReversed = lookup.history.some((x) => x.reverses_entry_id === entry.id);
                    const canReverse = entry.entry_type !== 'reversal' && !alreadyReversed;
                    return (
                      <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full border border-[#8E1B24] bg-[#0B0B0B] px-2 py-0.5 font-mono text-[10px] uppercase">
                              {entry.entry_type}
                            </span>
                            <span className="font-semibold text-[#FAF4F2]">{entry.reason || entry.unit}</span>
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-[#C9A9AC]">
                            #{entry.id} · {formatDateTime(entry.created_at)} · balance after: {entry.balance_after}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-bold tabular-nums text-[#FAF4F2]">
                            {entry.amount > 0 ? `+${entry.amount}` : entry.amount} {entry.unit}
                          </span>
                          {canReverse ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void reverseEntry(entry.id)}
                              className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-[#FAF4F2] px-2.5 py-1 font-mono text-[11px] hover:bg-[#8E1B24] cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" /> Undo
                            </button>
                          ) : (
                            <span className="font-mono text-[10px] uppercase text-[#C9A9AC]">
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
            <div className="rounded-[20px] border-[1.5px] border-[#8E1B24] bg-[#151011] p-10 text-center text-sm text-[#C9A9AC]">
              Look up a member code on the left to inspect balance and record checkout activity.
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
