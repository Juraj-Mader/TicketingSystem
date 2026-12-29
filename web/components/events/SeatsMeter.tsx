import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

// Tickets left as a bar. Under 5 % (or under 50) it turns to the stamp colour and says "Last tickets".
export function SeatsMeter({
  left,
  total,
  locale,
  m,
  tone = "light",
  className = "",
}: {
  left: number;
  total: number;
  locale: Locale;
  m: Messages;
  tone?: "light" | "dark";
  className?: string;
}) {
  const share = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const low = left > 0 && (share < 0.05 || left < 50);
  const sold = left <= 0;
  const track = tone === "light" ? "bg-line/70" : "bg-forest-800";
  const fill = sold ? "bg-muted" : low ? "bg-stamp" : tone === "light" ? "bg-forest" : "bg-sage";
  const text = tone === "light" ? "text-muted" : "text-sage/80";
  const strong = tone === "light" ? "text-ink" : "text-surface";

  return (
    <div className={className}>
      <div className={`flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 label-mono !text-[0.68rem] ${text}`}>
        <span className="whitespace-nowrap">{sold ? m.event.soldOut : low ? m.event.lastTickets : m.event.seatsLeft}</span>
        <span className={`${strong} whitespace-nowrap font-semibold`}>
          {formatNumber(Math.max(left, 0), locale)}
          <span className={`font-normal ${text}`}>
            {" "}/ {formatNumber(total, locale)}
          </span>
        </span>
      </div>
      <div
        className={`mt-1.5 h-1.5 overflow-hidden rounded-full ${track}`}
        role="meter"
        aria-label={m.event.seatsLeft}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.max(left, 0)}
      >
        <div className={`h-full rounded-full transition-[width] duration-700 ease-[var(--ease-print)] ${fill}`} style={{ width: `${Math.max(share * 100, sold ? 0 : 1.5)}%` }} />
      </div>
    </div>
  );
}
