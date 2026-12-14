import React, { useId, useRef } from 'react';
import { Check, Coffee, Crown, Gift, Star, Ticket } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import type { PassLayout } from '../shared/types.ts';

export interface WalletPassPreviewProps {
  orgName: string;
  programName: string;
  passLayout: PassLayout;
  memberName?: string;
  memberCode?: string;
  bgColor?: string;
  fgColor?: string;
  labelColor?: string;
  headerLabel?: string;
  footerNote?: string;
  stripPattern?: 'dots' | 'hatch' | 'grid' | 'solid';
  stampIcon?: 'cup' | 'star' | 'check' | 'ticket' | 'crown';
  currentValue?: number;
  targetValue?: number;
  tierName?: string;
  roundsCompleted?: number;
  currency?: string;
  flipped?: boolean;
  onFlip?: () => void;
  onSlotClick?: (slotIndex: number) => void;
  interactiveTilt?: boolean;
  showTierBadge?: boolean;
  showNextMilestone?: boolean;
  variant?: 'wallet' | 'app';
}

function renderStampIcon(icon: WalletPassPreviewProps['stampIcon'], filled: boolean, isRewardSlot: boolean) {
  if (isRewardSlot && !filled) {
    return <Gift className="h-[18px] w-[18px] text-[#EDD9B5]" strokeWidth={1.6} />;
  }
  const color = filled ? '#081822' : '#9DB3BF';
  const props = { className: 'h-[18px] w-[18px]', style: { color, opacity: filled ? 1 : 0.38 } };
  switch (icon) {
    case 'star':
      return <Star {...props} fill={filled ? color : 'none'} />;
    case 'crown':
      return <Crown {...props} />;
    case 'ticket':
      return <Ticket {...props} />;
    case 'check':
      return <Check {...props} strokeWidth={2.5} />;
    case 'cup':
    default:
      return <Coffee {...props} fill={filled ? color : 'none'} strokeWidth={filled ? 1.8 : 1.5} />;
  }
}

export const WalletPassPreview: React.FC<WalletPassPreviewProps> = ({
  orgName,
  programName,
  passLayout,
  memberName = 'Amine M.',
  memberCode = 'PM-RC-1042',
  bgColor = '#102836',
  fgColor = '#F7F4EC',
  labelColor = '#EDD9B5',
  headerLabel = 'CROSBY · WEST VILLAGE',
  footerNote = 'Tap at checkout to earn and redeem.',
  stripPattern = 'solid',
  stampIcon = 'cup',
  currentValue = 7,
  targetValue = 10,
  tierName = 'Reserve Gold',
  roundsCompleted = 2,
  currency = 'USD',
  flipped = false,
  onFlip,
  onSlotClick,
  interactiveTilt = true,
  showTierBadge = true,
  showNextMilestone = true,
  variant = 'wallet',
}) => {
  const patternId = useId();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { stiffness: 260, damping: 22 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-7, 7]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactiveTilt || shouldReduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const isLightGoldCard = bgColor.toUpperCase() === '#EDD9B5';
  const cardSurface = bgColor === '#0B0B0B' ? '#102836' : bgColor === '#8E1B24' || bgColor === '#6B1118' ? '#132F3F' : bgColor;
  const resolvedFg = isLightGoldCard ? '#081822' : fgColor === '#FAF4F2' ? '#F7F4EC' : fgColor;
  const resolvedLabel = isLightGoldCard ? '#0C212C' : labelColor === '#C9A9AC' ? '#EDD9B5' : labelColor;
  const borderCol = isLightGoldCard ? 'rgba(8, 24, 34, 0.28)' : 'rgba(237, 217, 181, 0.4)';
  const insetLineCol = isLightGoldCard ? 'rgba(8, 24, 34, 0.2)' : 'rgba(237, 217, 181, 0.22)';

  const balanceText = (() => {
    switch (passLayout) {
      case 'stamp':
        return `${currentValue} / ${targetValue}`;
      case 'points':
        return `${currentValue.toLocaleString('en-US')} pts`;
      case 'tier':
        return `${tierName} · ${currentValue.toLocaleString('en-US')} pts`;
      case 'prepaid':
        return `${currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$'}${(currentValue / 100).toFixed(2)}`;
      case 'membership':
        return 'Active · Daily Brew';
      case 'multipass':
        return `${currentValue} of ${targetValue} Left`;
      case 'coupon':
        return '1 Offer Ready';
    }
  })();

  const cardBackgroundStyle = isLightGoldCard
    ? cardSurface
    : `radial-gradient(110% 90% at 88% 14%, rgba(28, 69, 92, 0.65) 0%, rgba(14, 36, 50, 0.92) 55%, rgba(9, 25, 36, 0.98) 100%)`;

  const motionTiltProps =
    interactiveTilt && !shouldReduceMotion
      ? {
          style: {
            background: cardBackgroundStyle,
            color: resolvedFg,
            borderColor: borderCol,
            rotateX,
            rotateY,
            transformPerspective: 900,
          },
          whileTap: onFlip ? { scale: 0.985 } : undefined,
        }
      : {
          style: { background: cardBackgroundStyle, color: resolvedFg, borderColor: borderCol },
        };

  if (flipped) {
    return (
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onFlip}
        role={onFlip ? 'button' : undefined}
        tabIndex={onFlip ? 0 : undefined}
        onKeyDown={(e) => {
          if (onFlip && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onFlip();
          }
        }}
        {...motionTiltProps}
        className={`relative w-full max-w-[360px] rounded-[26px] border p-5 pm-shadow-black ${onFlip ? 'cursor-pointer' : ''}`}
      >
        <div className="flex items-center justify-between pb-3">
          <span className="font-display text-sm font-bold uppercase tracking-tight">{orgName}</span>
          <span className="font-mono text-xs" style={{ color: resolvedLabel }}>
            PASS DETAILS
          </span>
        </div>
        <div className="h-px w-full" style={{ backgroundColor: insetLineCol }} />
        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="space-y-2.5 text-xs min-w-0">
            <div>
              <div className="font-mono text-[10px] uppercase" style={{ color: resolvedLabel }}>
                Member
              </div>
              <div className="mt-0.5 font-semibold truncate">{memberName}</div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase" style={{ color: resolvedLabel }}>
                Checkout Code
              </div>
              <div className="mt-0.5 font-mono font-bold tracking-wider">{memberCode}</div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase" style={{ color: resolvedLabel }}>
                Rounds
              </div>
              <div className="mt-0.5 font-mono font-semibold">{roundsCompleted} completed</div>
            </div>
          </div>
          <div className="shrink-0 rounded-[14px] border border-[#EDD9B5]/40 bg-[#F7F4EC] p-2.5">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" aria-label="QR Code">
              <rect x="2" y="2" width="7" height="7" stroke="#081822" strokeWidth="2" />
              <rect x="4.5" y="4.5" width="2" height="2" fill="#081822" />
              <rect x="15" y="2" width="7" height="7" stroke="#081822" strokeWidth="2" />
              <rect x="17.5" y="4.5" width="2" height="2" fill="#081822" />
              <rect x="2" y="15" width="7" height="7" stroke="#081822" strokeWidth="2" />
              <rect x="4.5" y="17.5" width="2" height="2" fill="#081822" />
              <rect x="11" y="4" width="2" height="4" fill="#081822" />
              <rect x="11" y="11" width="4" height="4" fill="#081822" />
              <rect x="17" y="12" width="5" height="2" fill="#081822" />
              <rect x="12" y="18" width="4" height="4" fill="#081822" />
              <rect x="18" y="17" width="4" height="5" fill="#081822" />
            </svg>
          </div>
        </div>
        <div className="mt-3 text-[11px] leading-relaxed opacity-85">{footerNote}</div>
        {onFlip && (
          <>
            <div className="mt-4 h-px w-full" style={{ backgroundColor: insetLineCol }} />
            <div className="pt-3 text-center font-mono text-[11px]" style={{ color: resolvedLabel }}>
              Tap card to flip back
            </div>
          </>
        )}
      </motion.div>
    );
  }

  const ratio = Math.min(1, Math.max(0.12, currentValue / Math.max(1, targetValue)));
  const totalSlots = Math.min(Math.max(targetValue, 2), 10);
  const remainingCount = Math.max(0, totalSlots - currentValue);
  const stampCaption =
    remainingCount === 0
      ? 'Reward unlocked at checkout!'
      : variant === 'app' && footerNote && footerNote.toLowerCase().includes('stamp')
        ? footerNote
        : `${remainingCount} stamp${remainingCount === 1 ? '' : 's'} to get a free coffee`;

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onFlip}
      role={onFlip ? 'button' : undefined}
      tabIndex={onFlip ? 0 : undefined}
      onKeyDown={(e) => {
        if (onFlip && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onFlip();
        }
      }}
      {...motionTiltProps}
      className={`relative w-full max-w-[360px] overflow-hidden rounded-[26px] border pm-shadow-black ${onFlip ? 'cursor-pointer' : ''}`}
    >
      {/* Subtle geometric facet wireframe inside the card matching reference */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" viewBox="0 0 360 280" preserveAspectRatio="none">
        <path d="M 190 0 L 360 115" stroke={resolvedLabel} strokeOpacity="0.09" strokeWidth="1" fill="none" />
        <path d="M 360 45 L 110 280" stroke={resolvedLabel} strokeOpacity="0.08" strokeWidth="1" fill="none" />
      </svg>

      {variant === 'wallet' && stripPattern !== 'solid' && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-10" aria-hidden="true">
          <defs>
            {stripPattern === 'dots' && (
              <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="1" fill={resolvedLabel} />
              </pattern>
            )}
            {stripPattern === 'hatch' && (
              <pattern id={patternId} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="12" stroke={resolvedLabel} strokeWidth="1" />
              </pattern>
            )}
            {stripPattern === 'grid' && (
              <pattern id={patternId} width="18" height="18" patternUnits="userSpaceOnUse">
                <path d="M 18 0 L 0 0 0 18" fill="none" stroke={resolvedLabel} strokeWidth="0.8" />
              </pattern>
            )}
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      )}

      {variant === 'wallet' && (
        <>
          <div className="relative z-10 flex items-center justify-between px-5 pt-4 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-display text-xs font-extrabold"
                style={{
                  borderColor: resolvedLabel,
                  backgroundColor: isLightGoldCard ? '#E2CCA4' : '#0B1E29',
                  color: resolvedLabel,
                }}
              >
                {orgName.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-bold tracking-tight">{orgName}</div>
                <div className="truncate text-[11px]" style={{ color: isLightGoldCard ? '#102836' : '#9DB3BF' }}>
                  {headerLabel}
                </div>
              </div>
            </div>
            {showTierBadge && (
              <div className="text-right shrink-0">
                <div className="font-mono text-[10px] uppercase" style={{ color: resolvedLabel }}>
                  {passLayout}
                </div>
                <div className="font-mono text-xs font-bold">{roundsCompleted} rounds</div>
              </div>
            )}
          </div>
          <div className="relative z-10 mx-5 h-px" style={{ backgroundColor: insetLineCol }} />
        </>
      )}

      {/* Main Stamp / Points Section (no harsh full-width border-y lines) */}
      <div className={`relative z-10 px-5 ${variant === 'app' ? 'py-5' : 'py-4'}`}>
        {passLayout === 'stamp' || passLayout === 'multipass' ? (
          <div>
            <div className="mb-4 flex items-center justify-between text-sm font-medium">
              <span className="inline-flex items-center gap-2.5">
                <Coffee className="h-5 w-5" style={{ color: '#EDD9B5' }} strokeWidth={1.7} />
                <span className="tracking-tight" style={{ color: resolvedFg }}>
                  {programName}
                </span>
              </span>
              <span className="font-semibold tabular-nums" style={{ color: '#EDD9B5' }}>
                {currentValue} / {totalSlots}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2.5 place-items-center">
              {Array.from({ length: totalSlots }).map((_, i) => {
                const filled = i < currentValue;
                const isRewardSlot = i === totalSlots - 1;
                return (
                  <motion.div
                    key={`${i}-${filled ? 'on' : 'off'}`}
                    initial={filled && !shouldReduceMotion ? { scale: 0.72, opacity: 0.7 } : false}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={onSlotClick && !shouldReduceMotion ? { scale: 1.12 } : undefined}
                    whileTap={onSlotClick && !shouldReduceMotion ? { scale: 0.92 } : undefined}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    onClick={(e) => {
                      if (onSlotClick) {
                        e.stopPropagation();
                        onSlotClick(i);
                      }
                    }}
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                      filled
                        ? 'bg-[#EDD9B5] border border-[#EDD9B5]'
                        : isRewardSlot
                          ? 'bg-transparent border-[1.5px] border-[#EDD9B5]'
                          : 'bg-transparent border border-dashed border-[#9DB3BF]/38'
                    } ${onSlotClick ? 'cursor-pointer' : ''}`}
                  >
                    {renderStampIcon(stampIcon, filled, isRewardSlot)}
                  </motion.div>
                );
              })}
            </div>

            {/* Inset flanking horizontal hairlines matching reference picture */}
            <div className="mt-5 flex items-center gap-3.5 px-1">
              <span className="h-px flex-1" style={{ backgroundColor: insetLineCol }} />
              <span className="shrink-0 text-xs font-medium tracking-tight" style={{ color: isLightGoldCard ? '#102836' : '#E2ECEF' }}>
                {stampCaption}
              </span>
              <span className="h-px flex-1" style={{ backgroundColor: insetLineCol }} />
            </div>
          </div>
        ) : (
          <div className="py-1">
            <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: resolvedLabel }}>
              {programName}
            </div>
            <motion.div
              key={balanceText}
              initial={!shouldReduceMotion ? { y: 4, opacity: 0.6 } : false}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.16 }}
              className="mt-1 font-display text-2xl font-extrabold tabular-nums tracking-tight"
            >
              {balanceText}
            </motion.div>
            {showNextMilestone && (
              <div className="mt-3">
                <div
                  className="h-2 w-full overflow-hidden rounded-full border"
                  style={{ borderColor: borderCol, backgroundColor: '#081822' }}
                >
                  <motion.div
                    className="h-full w-full origin-left rounded-full"
                    animate={{ scaleX: ratio }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                    style={{ backgroundColor: '#EDD9B5' }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {variant === 'wallet' && (
        <>
          <div className="relative z-10 mx-5 h-px" style={{ backgroundColor: insetLineCol }} />
          <div className="relative z-10 px-5 py-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="font-mono text-[10px] uppercase" style={{ color: resolvedLabel }}>
                  Member
                </div>
                <div className="mt-0.5 truncate font-semibold">{memberName}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-[10px] uppercase" style={{ color: resolvedLabel }}>
                  Balance
                </div>
                <div className="mt-0.5 font-mono font-bold tabular-nums">{balanceText}</div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-[16px] border border-[#EDD9B5]/35 bg-[#F7F4EC] px-4 py-3 text-[#081822]">
              <div className="text-left">
                <div className="font-mono text-[10px] uppercase font-bold text-[#102836]/75">Checkout Code</div>
                <div className="font-mono text-sm font-bold tracking-wider">{memberCode}</div>
              </div>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-label="QR Code">
                <rect x="2" y="2" width="7" height="7" stroke="#081822" strokeWidth="2" />
                <rect x="4.5" y="4.5" width="2" height="2" fill="#081822" />
                <rect x="15" y="2" width="7" height="7" stroke="#081822" strokeWidth="2" />
                <rect x="17.5" y="4.5" width="2" height="2" fill="#081822" />
                <rect x="2" y="15" width="7" height="7" stroke="#081822" strokeWidth="2" />
                <rect x="4.5" y="17.5" width="2" height="2" fill="#081822" />
                <rect x="11" y="4" width="2" height="4" fill="#081822" />
                <rect x="11" y="11" width="4" height="4" fill="#081822" />
                <rect x="17" y="12" width="5" height="2" fill="#081822" />
                <rect x="12" y="18" width="4" height="4" fill="#081822" />
                <rect x="18" y="17" width="4" height="5" fill="#081822" />
              </svg>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
};
