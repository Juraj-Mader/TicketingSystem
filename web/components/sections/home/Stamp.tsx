// A rubber-stamp status for the ticket stub (sizes in em, so it scales with the ticket)
export function Stamp({ text, tone }: { text: string; tone: "pending" | "confirmed" | "rejected" }) {
  const color = { pending: "text-stamp-ink", confirmed: "text-forest", rejected: "text-muted" }[tone];
  return (
    <span className={`relative my-auto grid w-full place-items-center ${color}`}>
      <span className={`rotate-[-16deg] whitespace-nowrap rounded-[0.25em] border-[0.12em] border-current px-[0.3em] py-[0.15em] font-mono text-[0.42em] font-bold tracking-[0.12em] ${tone === "pending" ? "animate-pulse" : ""}`}>
        {text}
      </span>
    </span>
  );
}
