const SIZES = {
  sm: { box: "h-8 w-8 rounded-lg", icon: 15 },
  md: { box: "h-10 w-10 rounded-xl", icon: 18 },
  lg: { box: "h-12 w-12 rounded-2xl", icon: 22 },
};

export default function IconBadge({
  icon: Icon,
  color,
  size = "md",
  className = "",
  style,
  children,
}) {
  const s = SIZES[size] || SIZES.md;
  const computedStyle = color
    ? {
        backgroundColor: `${color}1f`,
        color,
        ...style,
      }
    : style;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 ${s.box} ${className}`}
      style={computedStyle}
      aria-hidden="true"
    >
      {Icon ? <Icon size={s.icon} /> : children}
    </span>
  );
}
