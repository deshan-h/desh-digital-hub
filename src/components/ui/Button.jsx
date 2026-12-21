import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--desh-btn-primary,#3B82F6)] hover:bg-[var(--desh-btn-primary-hover,#2563EB)] text-white border border-transparent',
  secondary:
    'bg-[#1A2234] hover:bg-[#232D44] text-[#F8FAFC] border border-[#2A354D]',
  outline:
    'bg-transparent hover:bg-[#1A2234] text-[#CBD5E1] hover:text-[#F8FAFC] border border-[#2A354D]',
  danger:
    'bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30',
  ghost:
    'bg-transparent hover:bg-[#1A2234] text-[#94A3B8] hover:text-[#F8FAFC] border border-transparent'
};

const SIZE_CLASSES = {
  sm: 'px-2.5 py-1 text-[11px] gap-1.5',
  md: 'px-3.5 py-2 text-xs gap-1.5',
  lg: 'px-4 py-2.5 text-sm gap-2'
};

/**
 * Reusable flat SaaS button supporting variants, sizes, leading icons, and loading state.
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon = null,
  isLoading = false,
  disabled = false,
  rounded = 'lg',
  type = 'button',
  className = '',
  ...props
}) {
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const radiusCls = rounded === 'full' ? 'rounded-full' : 'rounded-lg';

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-semibold transition-colors duration-150 cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/40 disabled:opacity-50 disabled:pointer-events-none ${radiusCls} ${variantCls} ${sizeCls} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : (
        Icon && <Icon className="w-3.5 h-3.5 shrink-0" />
      )}
      {children}
    </button>
  );
}
