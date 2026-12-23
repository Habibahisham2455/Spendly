const PADDING = {
  none: "",
  sm: "p-3 sm:p-4",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-6",
};

export default function Card({
  children,
  padding = "md",
  className = "",
  ...rest
}) {
  return (
    <div
      className={`fintech-card rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${PADDING[padding] || PADDING.md} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
