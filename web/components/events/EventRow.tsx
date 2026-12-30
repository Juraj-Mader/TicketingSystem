import Link from "next/link";
import type { ReactNode } from "react";

// One line in a list of shows: the date, the name, and a second line below it
export function EventRow({ href, date, title, children }: { href: string; date: string; title: string; children: ReactNode }) {
  return (
    <li className="border-t-2 border-dashed border-tear">
      <Link href={href} prefetch className="grid grid-cols-[4.75rem_minmax(0,1fr)] px-1 py-2.5 leading-snug transition-colors hover:bg-[#e2d4a8]">
        <span className="font-mono text-[0.78rem] font-bold leading-[1.75] text-stamp-deep">{date}</span>
        <span>
          <span className="block font-semibold">{title}</span>
          <span className="text-[0.92rem] text-muted">{children}</span>
        </span>
      </Link>
    </li>
  );
}
