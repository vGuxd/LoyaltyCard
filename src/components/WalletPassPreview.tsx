import React, { useId, useRef } from 'react';
import { Check, Coffee, Crown, Star, Ticket } from 'lucide-react';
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
}

function renderStampIcon(icon: WalletPassPreviewProps['stampIcon'], filled: boolean, fg: string, bg: string) {
  const color = filled ? bg : fg;
  const props = { className: 'h-4 w-4', style: { color } };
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
      return <Coffee {...props} />;
  }
}

export const WalletPassPreview: React.FC<WalletPassPreviewProps> = ({
  orgName,
  programName,
  passLayout,
  memberName = 'Clara Osei',
  memberCode = 'PM-RC-1042',
  bgColor = '#0B0B0B',
  fgColor = '#FAF4F2',
  labelColor = '#C9A9AC',
  headerLabel = 'CROSBY · WEST VILLAGE',
  footerNote = 'Tap at checkout to earn and redeem.',
  stripPattern = 'dots',
  stampIcon = 'cup',
  currentValue = 6,
  targetValue = 8,
  tierName = 'Crimson VIP',
  roundsCompleted = 2,
  currency = 'USD',
  flipped = false,
  onFlip,
  onSlotClick,
  interactiveTilt = true,
  showTierBadge = true,
  showNextMilestone = true,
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

  const isRedBg = bgColor.toUpperCase() === '#8E1B24' || bgColor.toUpperCase() === '#6B1118';
  const borderCol = isRedBg ? '#0B0B0B' : '#FAF4F2';
  const subtleSurface = isRedBg ? '#6B1118' : '#151011';

  const balanceText = (() => {
    switch (passLayout) {
      case 'stamp':
        return `${currentValue} / ${targetValue} Stamps`;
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

  const motionTiltProps = interactiveTilt && !shouldReduceMotion
    ? {
        style: {
          backgroundColor: bgColor,
          color: fgColor,
          borderColor: borderCol,
          rotateX,
          rotateY,
          transformPerspective: 900,
        },
        whileTap: onFlip ? { scale: 0.985 } : undefined,
      }
    : {
        style: { backgroundColor: bgColor, color: fgColor, borderColor: borderCol },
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
        className={`relative w-full max-w-[340px] rounded-[20px] border-[1.5px] p-5 ${onFlip ? 'cursor-pointer' : ''}`}
      >
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: labelColor }}>
          <span className="font-display text-sm font-bold uppercase tracking-tight">{orgName}</span>
          <span className="font-mono text-xs" style={{ color: labelColor }}>
            PASS DETAILS
          </span>
        </div>
        <div className="mt-4 space-y-3 text-xs">
          <div>
            <div className="font-mono text-[10px] uppercase" style={{ color: labelColor }}>
              Program
            </div>
            <div className="mt-0.5 font-semibold">{programName}</div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase" style={{ color: labelColor }}>
              Member Code
            </div>
            <div className="mt-0.5 font-mono font-bold">{memberCode}</div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase" style={{ color: labelColor }}>
              Terms & Locations
            </div>
            <div className="mt-0.5 leading-relaxed opacity-90">{footerNote}</div>
          </div>
        </div>
        {onFlip && (
          <div className="mt-5 border-t pt-3 text-center font-mono text-[11px]" style={{ borderColor: labelColor }}>
            Tap pass to flip back
          </div>
        )}
      </motion.div>
    );
  }

  const ratio = Math.min(1, Math.max(0.12, currentValue / Math.max(1, targetValue)));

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
      className={`relative w-full max-w-[340px] overflow-hidden rounded-[20px] border-[1.5px] ${onFlip ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border-[1.5px] font-display text-xs font-extrabold"
            style={{
              borderColor: fgColor,
              backgroundColor: isRedBg ? '#0B0B0B' : '#8E1B24',
              color: '#FAF4F2',
            }}
          >
            {orgName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold tracking-tight">{orgName}</div>
            <div className="truncate text-[11px]" style={{ color: labelColor }}>
              {headerLabel}
            </div>
          </div>
        </div>
        {showTierBadge && (
          <div className="text-right shrink-0">
            <div className="font-mono text-[10px] uppercase" style={{ color: labelColor }}>
              {passLayout}
            </div>
            <div className="font-mono text-xs font-bold">{roundsCompleted} rounds</div>
          </div>
        )}
      </div>

      {/* Strip section with SVG pattern (zero gradients) */}
      <div
        className="relative border-y-[1.5px] px-5 py-4"
        style={{ borderColor: borderCol, backgroundColor: subtleSurface }}
      >
        {stripPattern !== 'solid' && (
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            aria-hidden="true"
          >
            <defs>
              {stripPattern === 'dots' && (
                <pattern id={patternId} width="14" height="14" patternUnits="userSpaceOnUse">
                  <circle cx="3" cy="3" r="1.3" fill={fgColor} />
                </pattern>
              )}
              {stripPattern === 'hatch' && (
                <pattern id={patternId} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="10" stroke={fgColor} strokeWidth="1.5" />
                </pattern>
              )}
              {stripPattern === 'grid' && (
                <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse">
                  <path d="M 16 0 L 0 0 0 16" fill="none" stroke={fgColor} strokeWidth="1" />
                </pattern>
              )}
            </defs>
            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
          </svg>
        )}

        <div className="relative z-10">
          {passLayout === 'stamp' || passLayout === 'multipass' ? (
            <div>
              <div className="mb-2.5 flex items-center justify-between text-xs font-semibold">
                <span>{programName}</span>
                <span className="font-mono tabular-nums">
                  {currentValue}/{targetValue}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: Math.min(targetValue, 10) }).map((_, i) => {
                  const filled = i < currentValue;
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
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] transition-colors ${
                        onSlotClick ? 'cursor-pointer' : ''
                      }`}
                      style={{
                        borderColor: filled ? '#FAF4F2' : fgColor,
                        backgroundColor: filled ? '#8E1B24' : bgColor,
                      }}
                    >
                      {renderStampIcon(stampIcon, filled, fgColor, '#FAF4F2')}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-1">
              <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: labelColor }}>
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
                  <div className="h-2 w-full overflow-hidden rounded-full border" style={{ borderColor: fgColor, backgroundColor: bgColor }}>
                    <motion.div
                      className="h-full w-full origin-left"
                      animate={{ scaleX: ratio }}
                      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                      style={{
                        backgroundColor: isRedBg ? '#FAF4F2' : '#8E1B24',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fields + QR Code Footer */}
      <div className="px-5 py-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="font-mono text-[10px] uppercase" style={{ color: labelColor }}>
              Member
            </div>
            <div className="mt-0.5 truncate font-semibold">{memberName}</div>
          </div>
          <div className="text-right">
            <div className="font-mono text-[10px] uppercase" style={{ color: labelColor }}>
              Balance
            </div>
            <div className="mt-0.5 font-mono font-bold tabular-nums">{balanceText}</div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-[14px] border-[1.5px] border-[#0B0B0B] bg-[#FAF4F2] px-4 py-3 text-[#0B0B0B]">
          <div className="text-left">
            <div className="font-mono text-[10px] uppercase text-[#8E1B24]">Checkout Code</div>
            <div className="font-mono text-sm font-bold tracking-wider">{memberCode}</div>
          </div>
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" aria-label="QR Code">
            <rect x="2" y="2" width="7" height="7" stroke="#0B0B0B" strokeWidth="2" />
            <rect x="4.5" y="4.5" width="2" height="2" fill="#0B0B0B" />
            <rect x="15" y="2" width="7" height="7" stroke="#0B0B0B" strokeWidth="2" />
            <rect x="17.5" y="4.5" width="2" height="2" fill="#0B0B0B" />
            <rect x="2" y="15" width="7" height="7" stroke="#0B0B0B" strokeWidth="2" />
            <rect x="4.5" y="17.5" width="2" height="2" fill="#0B0B0B" />
            <rect x="11" y="4" width="2" height="4" fill="#0B0B0B" />
            <rect x="11" y="11" width="4" height="4" fill="#0B0B0B" />
            <rect x="17" y="12" width="5" height="2" fill="#0B0B0B" />
            <rect x="12" y="18" width="4" height="4" fill="#0B0B0B" />
            <rect x="18" y="17" width="4" height="5" fill="#0B0B0B" />
          </svg>
        </div>
      </div>
    </motion.div>
  );
};
