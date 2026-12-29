import type { ReactNode } from "react";

export function SectionHeading({
  kicker,
  title,
  lead,
  tone = "dark",
  className = "",
  id,
  action,
}: {
  kicker: string;
  title: string;
  lead?: string;
  tone?: "dark" | "light";
  className?: string;
  id?: string;
  action?: ReactNode;
}) {
  const kickerColor = tone === "dark" ? "text-stamp-ink" : "text-sage";
  const titleColor = tone === "dark" ? "" : "!text-surface";
  const leadColor = tone === "dark" ? "text-muted" : "text-sage/85";
  return (
    <div className={`flex flex-col gap-6 md:flex-row md:items-end md:justify-between ${className}`}>
      <div className="max-w-2xl">
        <p className={`label-mono ${kickerColor}`}>{kicker}</p>
        <h2 id={id} className={`mt-3 ${titleColor}`}>
          {title}
        </h2>
        {lead && <p className={`measure mt-4 ${leadColor}`}>{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
