import React from 'react';

interface BadgeProps {
  onClick?: () => void;
  tone?: 'dark' | 'red' | 'gold';
  className?: string;
}

export const AppleWalletBadge: React.FC<BadgeProps> = ({
  onClick,
  tone = 'dark',
  className = '',
}) => {
  const baseClass =
    tone === 'dark'
      ? 'bg-[#102836] text-[#F7F4EC] border-[#EDD9B5]/35 hover:border-[#EDD9B5] hover:bg-[#153547]'
      : 'bg-[#EDD9B5] text-[#081822] border-[#EDD9B5] hover:bg-[#F7F4EC] hover:text-[#081822]';

  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={`inline-flex items-center gap-3 rounded-[16px] border px-4 py-2.5 transition-colors whitespace-nowrap shrink-0 ${baseClass} ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <svg width="24" height="20" viewBox="0 0 24 20" fill="none" aria-hidden="true">
        <rect x="1" y="2" width="22" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" />
        <path d="M1 6.5H23" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 10H19" stroke="currentColor" strokeWidth="1.6" />
        <rect x="14.5" y="12.5" width="5" height="2.5" rx="1" fill="currentColor" />
      </svg>
      <span className="flex flex-col items-start leading-none text-left">
        <span className="text-[10px] font-medium tracking-tight opacity-80">Add to</span>
        <span className="text-sm font-bold tracking-tight">Apple Wallet</span>
      </span>
    </Comp>
  );
};

export const GoogleWalletBadge: React.FC<BadgeProps> = ({
  onClick,
  tone = 'dark',
  className = '',
}) => {
  const baseClass =
    tone === 'dark'
      ? 'bg-[#102836] text-[#F7F4EC] border-[#EDD9B5]/35 hover:border-[#EDD9B5] hover:bg-[#153547]'
      : 'bg-[#EDD9B5] text-[#081822] border-[#EDD9B5] hover:bg-[#F7F4EC] hover:text-[#081822]';

  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={`inline-flex items-center gap-3 rounded-[16px] border px-4 py-2.5 transition-colors whitespace-nowrap shrink-0 ${baseClass} ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <svg width="24" height="20" viewBox="0 0 24 20" fill="none" aria-hidden="true">
        <rect x="2" y="3" width="20" height="5" rx="2" fill="currentColor" />
        <rect x="2" y="7" width="20" height="5" rx="2" fill="#0C212C" stroke="currentColor" strokeWidth="1.4" />
        <rect x="2" y="11" width="20" height="6" rx="2" fill="currentColor" />
      </svg>
      <span className="flex flex-col items-start leading-none text-left">
        <span className="text-[10px] font-medium tracking-tight opacity-80">Add to</span>
        <span className="text-sm font-bold tracking-tight">Google Wallet</span>
      </span>
    </Comp>
  );
};
