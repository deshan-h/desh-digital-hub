/**
 * Consistent dark SaaS surface card container matching the Obsidian/Slate theme.
 */
export default function Card({
  children,
  noPadding = false,
  hoverable = false,
  className = '',
  onClick,
  ...props
}) {
  const Component = onClick ? 'button' : 'div';
  const paddingCls = noPadding ? '' : 'p-5';
  const hoverCls = hoverable
    ? 'hover:border-[#2A354D] hover:bg-[#182133] transition-colors duration-150'
    : '';
  const interactiveCls = onClick ? 'text-left cursor-pointer' : '';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`bg-[#141B2A] border border-[#1F2A3F] rounded-xl ${paddingCls} ${hoverCls} ${interactiveCls} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
