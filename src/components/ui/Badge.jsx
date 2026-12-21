const TONE_MAP = {
  blue: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
  emerald: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  rose: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  purple: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  slate: 'bg-slate-700/35 text-slate-300 border-slate-600/40'
};

const DOT_COLOR_MAP = {
  blue: 'bg-[#3B82F6]',
  emerald: 'bg-[#22C55E]',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  purple: 'bg-indigo-400',
  slate: 'bg-slate-400'
};

/**
 * Reusable pill badge with tone mapping and optional leading status indicator dot.
 */
export default function Badge({
  children,
  tone = 'slate',
  dot = false,
  className = ''
}) {
  const toneCls = TONE_MAP[tone] || TONE_MAP.slate;
  const dotCls = DOT_COLOR_MAP[tone] || DOT_COLOR_MAP.slate;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${toneCls} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}`} />}
      <span>{children}</span>
    </span>
  );
}
