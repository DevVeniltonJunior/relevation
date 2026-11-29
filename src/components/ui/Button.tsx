import type { ButtonHTMLAttributes } from 'react';

type Variant = 'gold' | 'cream' | 'ghost';
type Size = 'md' | 'lg' | 'icon';

const VARIANTS: Record<Variant, string> = {
  gold: 'bg-[linear-gradient(180deg,#ffe2a0_0%,#ffd580_45%,#e7b35d_100%)] text-ink shadow-[0_10px_24px_-10px_rgba(231,179,93,0.9),inset_0_-3px_0_rgba(185,129,44,0.35),inset_0_2px_0_rgba(255,255,255,0.6)] hover:brightness-105',
  cream:
    'bg-cream text-ink shadow-[0_8px_20px_-12px_rgba(20,16,50,0.8),inset_0_-2px_0_rgba(231,179,93,0.25)] hover:bg-white',
  ghost:
    'bg-celestial-900/75 text-cream ring-1 ring-lavender-300/40 backdrop-blur-sm hover:bg-celestial-800/80',
};

const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-5 py-2.5 text-base',
  lg: 'min-h-14 px-8 py-3.5 text-lg',
  icon: 'h-11 w-11 p-0',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({
  variant = 'gold',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-extrabold tracking-wide transition-[transform,filter,background-color] duration-150 ease-out select-none active:scale-[0.96] disabled:opacity-50 disabled:active:scale-100 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
}
