// A dashed tear line between two half-circle notches. Used at most once per section.
export function Perforation({ className = "", tone = "paper" }: { className?: string; tone?: "paper" | "surface" | "sage" }) {
  const notch = { paper: "var(--color-paper)", surface: "var(--color-surface)", sage: "var(--color-sage)" }[tone];
  return (
    <div
      aria-hidden
      className={`h-6 ${className}`}
      style={{
        background: `radial-gradient(circle at 0 50%, ${notch} 11px, transparent 11.5px) left / 24px 24px no-repeat, radial-gradient(circle at 100% 50%, ${notch} 11px, transparent 11.5px) right / 24px 24px no-repeat, linear-gradient(90deg, var(--color-line) 55%, transparent 0) center / 12px 2px repeat-x`,
      }}
    />
  );
}
