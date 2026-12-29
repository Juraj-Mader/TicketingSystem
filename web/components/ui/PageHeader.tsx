import type { ReactNode } from "react";

// The top of an inner page: clears the fixed header, dot-matrix texture, kicker, title, lead
export function PageHeader({ kicker, title, lead, children, className = "" }: { kicker: string; title: string; lead?: string; children?: ReactNode; className?: string }) {
  return (
    <header className={`relative isolate overflow-clip pb-10 pt-[calc(var(--header-offset)+3rem)] lg:pb-14 lg:pt-[calc(var(--header-offset)+4.5rem)] ${className}`}>
      <div aria-hidden className="dot-matrix absolute inset-0 -z-10 opacity-50 [mask-image:linear-gradient(to_bottom,#000,transparent)]" />
      <div className="site-container">
        <p className="label-mono text-stamp-ink">{kicker}</p>
        <h1 className="mt-3 max-w-[22ch]">{title}</h1>
        {lead && <p className="measure mt-5 text-[1.05rem] text-muted">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
