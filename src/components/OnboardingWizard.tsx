import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Download, FileText, Smartphone, Sparkles } from 'lucide-react';
import { exportQrPosterPng, exportQrPosterPrintPdf, getPublicOrigin } from '../lib/format.ts';
import type { DesignTemplate, Industry, PassLayout } from '../shared/types.ts';
import type { AppView } from './MarketingSite.tsx';
import { WalletPassPreview } from './WalletPassPreview.tsx';

interface OnboardingWizardProps {
  onNavigate: (view: AppView, params?: Record<string, string>) => void;
  onOrgCreated: (orgId: string, token: string) => void;
}

const PASS_LAYOUT_OPTIONS: { layout: PassLayout; label: string; hint: string; defaultTarget: number; defaultReward: string }[] = [
  { layout: 'stamp', label: 'Stamp Card', hint: 'Buy X, get 1 free', defaultTarget: 10, defaultReward: 'Free Signature Coffee' },
  { layout: 'points', label: 'Points Ledger', hint: '10 pts per $1 spent', defaultTarget: 500, defaultReward: '$5 Off Next Order' },
  { layout: 'tier', label: 'VIP Tiers', hint: 'Navy -> Slate -> Champagne VIP', defaultTarget: 1500, defaultReward: 'VIP Perk & Priority Access' },
  { layout: 'prepaid', label: 'Prepaid Tab', hint: 'Pre-loaded house balance + bonus', defaultTarget: 5000, defaultReward: '10% Top-Up Bonus' },
  { layout: 'membership', label: 'Membership', hint: 'Daily or monthly club pass', defaultTarget: 1, defaultReward: 'Daily Member Benefit' },
  { layout: 'multipass', label: 'Multi-Pass Bundle', hint: '10-visit pre-paid bundle', defaultTarget: 10, defaultReward: '10 Pre-Paid Sessions' },
  { layout: 'coupon', label: 'Single-Use Coupon', hint: 'First-visit or win-back voucher', defaultTarget: 1, defaultReward: '20% OFF Next Coffee' },
];

const COLOR_PRESETS = [
  { name: 'Midnight Slate', bg: '#102836', fg: '#F7F4EC' },
  { name: 'Deep Navy', bg: '#081822', fg: '#F7F4EC' },
  { name: 'Petrol Teal', bg: '#132F3F', fg: '#F7F4EC' },
  { name: 'Harbor Dark', bg: '#0B1E29', fg: '#F7F4EC' },
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ onNavigate, onOrgCreated }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [templates, setTemplates] = useState<DesignTemplate[]>([]);

  const [businessName, setBusinessName] = useState('Roast & Crumb Bakehouse');
  const [industryCode, setIndustryCode] = useState('cafe');
  const [currency, setCurrency] = useState('USD');
  const [locationName, setLocationName] = useState('Downtown Flagship');
  const [locationAddress, setLocationAddress] = useState('42 Mercer Street');
  const [locationCity, setLocationCity] = useState('New York');

  const [templateCode, setTemplateCode] = useState('cafe_classic');
  const [programName, setProgramName] = useState('Loyalty Card');
  const [passLayout, setPassLayout] = useState<PassLayout>('stamp');
  const [rewardTitle, setRewardTitle] = useState('Free Signature Coffee');
  const [targetValue, setTargetValue] = useState(10);
  const [bgColor, setBgColor] = useState('#102836');
  const [fgColor, setFgColor] = useState('#F7F4EC');

  const [ownerName, setOwnerName] = useState('Amine Mahlous');
  const [ownerEmail, setOwnerEmail] = useState('amine@roastandcrumb.co');
  const [ownerPin, setOwnerPin] = useState('1234');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    orgId: string;
    programId: string;
    token: string;
    joinUrl: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/public/pricing')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.industries)) setIndustries(data.industries);
        if (Array.isArray(data.templates)) setTemplates(data.templates);
      })
      .catch(() => {});
  }, []);

  const applyTemplate = (tpl: DesignTemplate) => {
    setTemplateCode(tpl.code);
    setPassLayout(tpl.layout);
    setBgColor(tpl.config.background || '#102836');
    setFgColor(tpl.config.foreground || '#F7F4EC');
    const matched = PASS_LAYOUT_OPTIONS.find((o) => o.layout === tpl.layout);
    if (matched) {
      setTargetValue(matched.defaultTarget);
      setRewardTitle(matched.defaultReward);
    }
  };

  const handlePublish = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          industryCode,
          currency,
          locationName,
          locationAddress,
          locationCity,
          templateCode,
          programName,
          passLayout,
          rewardTitle,
          targetValue: Number(targetValue) || 10,
          bgColor,
          fgColor,
          ownerName,
          ownerEmail,
          ownerPin,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not publish loyalty program');
      }
      const origin = getPublicOrigin();
      const joinUrl = `${origin}/?view=join&org=${data.org.id}&program=${data.program.id}`;
      setCreatedResult({
        orgId: data.org.id,
        programId: data.program.id,
        token: data.token,
        joinUrl,
      });
      onOrgCreated(data.org.id, data.token);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create organization');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pm-geo-bg bg-[#081822] text-[#F7F4EC]">
      <header className="border-b border-[#EDD9B5]/20 bg-[#081822]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('marketing')}
              className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/40 bg-[#102836] px-3.5 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#EDD9B5]" /> Back
            </button>
            <div className="font-display text-lg font-bold tracking-tight">
              PASS<span className="text-[#EDD9B5]">MARK</span> · Launch Studio
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-[#9DB3BF]">
            {[
              { n: 1, label: 'Business & Site' },
              { n: 2, label: 'Program & Template' },
              { n: 3, label: 'Brand & Owner PIN' },
              { n: 4, label: 'Live QR Poster' },
            ].map((s) => (
              <span
                key={s.n}
                className={`rounded-full border px-3 py-1 ${
                  step === s.n
                    ? 'border-[#EDD9B5] bg-[#EDD9B5] font-bold text-[#081822]'
                    : step > s.n
                      ? 'border-[#EDD9B5]/45 bg-[#102836] text-[#EDD9B5]'
                      : 'border-[#EDD9B5]/20 bg-[#0B1E29] text-[#9DB3BF]'
                }`}
              >
                {s.n}. {s.label}
              </span>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {error && (
            <div className="mb-6 rounded-[16px] border border-[#EDD9B5]/60 bg-[#132F3F] p-4 text-sm font-medium text-[#EDD9B5]">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="rounded-[24px] border border-[#EDD9B5]/35 bg-[#102836] p-6 sm:p-8 pm-shadow-black">
              <div className="font-mono text-xs uppercase tracking-widest text-[#EDD9B5]">Step 1 of 3</div>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Tell us about your business
              </h1>
              <p className="mt-2 text-sm text-[#9DB3BF]">
                Your first location and storefront metadata are provisioned with tenant-scoped PostgreSQL ledger security.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Business name</span>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Industry</span>
                  <select
                    value={industryCode}
                    onChange={(e) => setIndustryCode(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  >
                    {(industries.length > 0
                      ? industries
                      : [
                          { code: 'cafe', name: 'Cafe & Bakery' },
                          { code: 'restaurant', name: 'Restaurant' },
                          { code: 'salon', name: 'Salon & Barber' },
                          { code: 'fitness', name: 'Fitness & Yoga' },
                          { code: 'spa', name: 'Spa & Wellness' },
                          { code: 'retail', name: 'Boutique Retail' },
                        ]
                    ).map((ind) => (
                      <option key={ind.code} value={ind.code}>
                        {ind.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Currency</span>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">First counter / location name</span>
                  <input
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Street address</span>
                  <input
                    type="text"
                    value={locationAddress}
                    onChange={(e) => setLocationAddress(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">City</span>
                  <input
                    type="text"
                    value={locationCity}
                    onChange={(e) => setLocationCity(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-6 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                >
                  Choose Program & Template <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="rounded-[24px] border border-[#EDD9B5]/35 bg-[#102836] p-6 sm:p-8 pm-shadow-black">
              <div className="font-mono text-xs uppercase tracking-widest text-[#EDD9B5]">Step 2 of 3</div>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Pick an industry template & wallet pass type
              </h1>

              {templates.length > 0 && (
                <div className="mt-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Design templates</div>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                    {templates.map((tpl) => {
                      const active = templateCode === tpl.code;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          className={`rounded-[14px] border p-3 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822]'
                              : 'border-[#EDD9B5]/25 bg-[#081822] text-[#F7F4EC] hover:border-[#EDD9B5]'
                          }`}
                        >
                          <div className="font-display text-sm font-bold">{tpl.name}</div>
                          <div className="mt-1 font-mono text-[11px] uppercase opacity-80">{tpl.layout}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Pass mechanics</div>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {PASS_LAYOUT_OPTIONS.map((opt) => {
                    const active = passLayout === opt.layout;
                    return (
                      <button
                        key={opt.layout}
                        type="button"
                        onClick={() => {
                          setPassLayout(opt.layout);
                          setTargetValue(opt.defaultTarget);
                          setRewardTitle(opt.defaultReward);
                        }}
                        className={`rounded-[14px] border px-4 py-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#EDD9B5] bg-[#EDD9B5] text-[#081822]'
                            : 'border-[#EDD9B5]/25 bg-[#081822] text-[#F7F4EC] hover:border-[#EDD9B5]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold">{opt.label}</span>
                          {active && <Check className="h-4 w-4" />}
                        </div>
                        <div className="mt-0.5 text-xs opacity-80">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Program title</span>
                  <input
                    type="text"
                    value={programName}
                    onChange={(e) => setProgramName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Reward headline</span>
                  <input
                    type="text"
                    value={rewardTitle}
                    onChange={(e) => setRewardTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Goal / threshold</span>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={targetValue}
                    onChange={(e) => setTargetValue(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>
              </div>

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full border border-[#EDD9B5]/40 px-5 py-2.5 text-sm font-semibold hover:bg-[#081822] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-6 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                >
                  Colors & Owner Setup <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="rounded-[24px] border border-[#EDD9B5]/35 bg-[#102836] p-6 sm:p-8 pm-shadow-black">
              <div className="font-mono text-xs uppercase tracking-widest text-[#EDD9B5]">Step 3 of 3</div>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Brand palette & staff PIN
              </h1>

              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Pass color preset</div>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {COLOR_PRESETS.map((preset) => {
                    const active = bgColor.toUpperCase() === preset.bg.toUpperCase();
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          setBgColor(preset.bg);
                          setFgColor(preset.fg);
                        }}
                        className={`rounded-[14px] border p-3 text-left cursor-pointer ${
                          active ? 'border-[#EDD9B5] ring-1 ring-[#EDD9B5]' : 'border-[#EDD9B5]/25'
                        }`}
                        style={{ backgroundColor: preset.bg, color: preset.fg }}
                      >
                        <div className="font-display text-xs font-bold">{preset.name}</div>
                        <div className="mt-1 font-mono text-[10px] text-[#EDD9B5]">{preset.bg}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Owner full name</span>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Owner email</span>
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 text-sm text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9DB3BF]">Checkout Scanner PIN (4–6 digits)</span>
                  <input
                    type="text"
                    maxLength={6}
                    value={ownerPin}
                    onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, ''))}
                    className="mt-1.5 w-full max-w-xs rounded-[14px] border border-[#EDD9B5]/30 bg-[#081822] px-4 py-2.5 font-mono text-base font-bold text-[#F7F4EC] focus:border-[#EDD9B5] focus:outline-none"
                  />
                </label>
              </div>

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-full border border-[#EDD9B5]/40 px-5 py-2.5 text-sm font-semibold hover:bg-[#081822] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePublish}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-7 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  {submitting ? 'Publishing Workspace...' : 'Publish Loyalty Card'}
                </button>
              </div>
            </div>
          )}

          {step === 4 && createdResult && (
            <div className="rounded-[24px] border border-[#EDD9B5]/50 bg-[#132F3F] p-6 sm:p-8 pm-shadow-black">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-3.5 py-1 text-xs font-bold text-[#081822]">
                <Check className="h-3.5 w-3.5" /> Live on 14-day free Starter trial
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#F7F4EC]">
                {businessName} is live. Print your counter QR poster.
              </h1>
              <p className="mt-2 text-sm text-[#E2ECEF]">
                Customers scan at the counter to install Apple Wallet or Google Wallet passes in seconds. Staff sign in with PIN{' '}
                <code className="rounded bg-[#081822] px-1.5 py-0.5 font-mono font-bold text-[#EDD9B5]">{ownerPin}</code>.
              </p>

              <div className="mt-6 grid gap-6 rounded-[18px] border border-[#EDD9B5]/25 bg-[#081822] p-6 sm:grid-cols-2 items-center">
                <div className="mx-auto rounded-[16px] border border-[#EDD9B5] bg-[#F7F4EC] p-3">
                  <img
                    src={`/api/qr/svg?text=${encodeURIComponent(createdResult.joinUrl)}`}
                    alt="Join QR Poster Code"
                    className="h-48 w-48"
                  />
                </div>
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() =>
                      exportQrPosterPng({
                        businessName,
                        headline: programName,
                        subline: rewardTitle,
                        joinUrl: createdResult.joinUrl,
                        variant: 'poster',
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#EDD9B5] px-4 py-2.5 text-xs font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Download A4 PNG Poster
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportQrPosterPng({
                        businessName,
                        headline: programName,
                        subline: rewardTitle,
                        joinUrl: createdResult.joinUrl,
                        variant: 'story',
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#EDD9B5]/40 bg-[#102836] px-4 py-2.5 text-xs font-bold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-[#EDD9B5]" /> Download 9:16 Story PNG
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportQrPosterPrintPdf({
                        businessName,
                        headline: programName,
                        subline: rewardTitle,
                        joinUrl: createdResult.joinUrl,
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#EDD9B5]/40 bg-[#0C212C] px-4 py-2.5 text-xs font-bold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#EDD9B5]" /> Download Printable HTML/PDF
                  </button>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard', { org: createdResult.orgId })}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EDD9B5] px-6 py-3 text-sm font-bold text-[#081822] hover:bg-[#F4E4C8] cursor-pointer"
                >
                  Open Merchant Dashboard <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('join', { org: createdResult.orgId, program: createdResult.programId })
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-[#EDD9B5]/45 bg-[#081822] px-6 py-3 text-sm font-bold text-[#F7F4EC] hover:border-[#EDD9B5] cursor-pointer"
                >
                  Test Customer Join Flow
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Wallet Pass Preview Rail */}
        <aside className="lg:col-span-5">
          <div className="sticky top-8 rounded-[24px] border border-[#EDD9B5]/30 bg-[#102836] p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-[#9DB3BF]">
                Live Wallet Preview
              </span>
              <span className="rounded-full border border-[#EDD9B5]/40 bg-[#081822] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#EDD9B5]">
                {passLayout}
              </span>
            </div>
            <div className="flex justify-center">
              <WalletPassPreview
                orgName={businessName || 'Your Business'}
                programName={programName || 'Loyalty Card'}
                passLayout={passLayout}
                bgColor={bgColor}
                fgColor={fgColor}
                labelColor="#9DB3BF"
                headerLabel={locationCity.toUpperCase()}
                footerNote={rewardTitle}
                currentValue={passLayout === 'points' || passLayout === 'tier' ? 420 : passLayout === 'prepaid' ? 3500 : 7}
                targetValue={Number(targetValue) || 10}
                currency={currency}
                memberName="Sample Regular"
                memberCode="PM-NEW-1001"
              />
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
