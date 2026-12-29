"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import {
  Braces,
  ChevronDown,
  Drama,
  Guitar,
  Menu,
  Network,
  ShieldCheck,
  Tent,
  Ticket,
  Trophy,
  Workflow,
  X,
  CalendarDays,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SocialIcons } from "@/components/ui/SocialIcons";
import { useBookingCount } from "@/lib/useBookingCount";
import type { Messages } from "@/lib/messages";
import type { Locale } from "@/lib/i18n";

type IconType = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
interface MenuItem {
  href: string;
  title: string;
  blurb: string;
  Icon: IconType;
}

function eventsMenu(locale: Locale, m: Messages): MenuItem[] {
  return [
    { href: `/${locale}/events?category=CONCERT`, ...m.categories.CONCERT, Icon: Guitar },
    { href: `/${locale}/events?category=SPORT`, ...m.categories.SPORT, Icon: Trophy },
    { href: `/${locale}/events?category=THEATRE`, ...m.categories.THEATRE, Icon: Drama },
    { href: `/${locale}/events?category=FESTIVAL`, ...m.categories.FESTIVAL, Icon: Tent },
    { href: `/${locale}/events`, title: m.nav.allEvents, blurb: m.nav.allEventsBlurb, Icon: CalendarDays },
  ];
}

function hoodMenu(locale: Locale, m: Messages): MenuItem[] {
  const base = `/${locale}/under-the-hood`;
  return [
    { href: `${base}#architecture`, ...m.hood.architecture, Icon: Network },
    { href: `${base}#booking-flow`, ...m.hood.flow, Icon: Workflow },
    { href: `${base}#security`, ...m.hood.security, Icon: ShieldCheck },
    { href: `${base}#api`, ...m.hood.api, Icon: Braces },
  ];
}

const STRIP_KEY = "perfora_demo_strip_hidden";

// ---------- Desktop dropdown ----------
function Dropdown({
  id,
  label,
  items,
  open,
  onOpenChange,
  pill,
  onHover,
}: {
  id: string;
  label: string;
  items: MenuItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pill: boolean;
  onHover: () => void;
}) {
  const reduce = useReducedMotion();
  const closeTimer = useRef<number | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => onOpenChange(false), 140);
  };

  return (
    <li
      className="relative"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          cancelClose();
          onOpenChange(true);
        }
        onHover();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") scheduleClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          onOpenChange(false);
          trigger.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onOpenChange(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        id={id}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onOpenChange(!open)}
        className="relative flex h-10 items-center gap-1 rounded-[10px] px-3.5 text-[0.93rem] font-medium text-ink transition-colors hover:text-forest"
      >
        {pill && (
          <motion.span
            layoutId="nav-pill"
            className="absolute inset-0 -z-10 rounded-[10px] bg-sage"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}
        {label}
        <ChevronDown
          aria-hidden
          className={`size-4 transition-transform duration-300 ease-[var(--ease-print)] ${open ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 480, damping: 32 }}
            className="absolute left-1/2 top-full z-10 w-[22rem] -translate-x-1/2 origin-top pt-3"
          >
            <ul className="overflow-hidden rounded-[16px] border border-line bg-surface p-2 shadow-[0_24px_48px_-16px_rgba(20,35,25,.28)]">
              {items.map((item, i) => (
                <motion.li
                  key={item.href}
                  initial={reduce ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: reduce ? 0 : 0.03 * i, duration: 0.2 }}
                >
                  <Link
                    href={item.href}
                    onClick={() => onOpenChange(false)}
                    className="group/item flex items-start gap-3 rounded-[12px] p-3 transition-colors hover:bg-sage/60 focus-visible:bg-sage/60"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-line bg-paper text-forest transition-colors group-hover/item:border-forest group-hover/item:bg-forest group-hover/item:text-surface">
                      <item.Icon aria-hidden className="size-[18px]" />
                    </span>
                    <span>
                      <span className="block text-[0.95rem] font-semibold text-forest">{item.title}</span>
                      <span className="block text-sm text-muted">{item.blurb}</span>
                    </span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

// ---------- Mobile accordion inside the drawer ----------
function DrawerGroup({ label, items, onNavigate }: { label: string; items: MenuItem[]; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="border-b border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-4 text-left font-display text-lg font-bold text-forest"
      >
        {label}
        <ChevronDown aria-hidden className={`size-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={id} className={`grid transition-[grid-template-rows] duration-300 ease-[var(--ease-print)] ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <ul className="overflow-hidden" inert={!open}>
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={onNavigate} className="flex items-center gap-3 rounded-[10px] px-1 py-2.5 text-ink hover:text-forest">
                <item.Icon aria-hidden className="size-[18px] shrink-0 text-forest" />
                <span className="font-medium">{item.title}</span>
              </Link>
            </li>
          ))}
          <li aria-hidden className="h-3" />
        </ul>
      </div>
    </li>
  );
}

// ---------- Header ----------
export function Header() {
  const { locale, m } = useI18n();
  const pathname = usePathname() ?? `/${locale}`;
  const reduce = useReducedMotion();
  const ticketCount = useBookingCount();

  // The drawer is open for the page it was opened on; navigating closes it
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname;
  const [dropdown, setDropdown] = useState<"events" | "hood" | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [stripHidden, setStripHidden] = useState(true);

  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  // The demo strip shows until dismissed for this browser session
  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(STRIP_KEY) === "1";
    } catch {
      // storage blocked: show it
    }
    // Reading sessionStorage is only possible after mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStripHidden(dismissed);
  }, []);

  // Pages pad their first section by the header's real height (the strip can wrap on narrow screens)
  const barsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bars = barsRef.current;
    if (!bars) return;
    const update = () => document.documentElement.style.setProperty("--header-offset", `${Math.round(bars.offsetHeight)}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bars);
    return () => observer.disconnect();
  }, []);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    setSolid(y > 16);
    setHidden(y > previous && y > 180);
  });

  const closeMenu = useCallback(() => {
    setMenuFor(null);
    burgerRef.current?.focus();
  }, []);

  // While the drawer is open: no page scroll behind it
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  // Focus trap for the drawer (the burger button and the drawer's links), Escape closes
  const onHeaderKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!menuOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu();
      return;
    }
    if (e.key !== "Tab") return;
    const drawer = headerRef.current?.querySelector<HTMLElement>("[data-drawer]");
    if (!drawer || !burgerRef.current) return;
    const focusables = [
      burgerRef.current,
      ...drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
    ].filter((el) => el.offsetParent !== null || el === burgerRef.current);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const section = pathname.split("/")[2] ?? "";
  const activeKey = section === "events" ? "events" : section === "under-the-hood" ? "hood" : null;
  const pillKey = hovered ?? activeKey;
  const showBar = solid || menuOpen;

  const plainLinks = [
    { key: "venues", href: `/${locale}#venues`, label: m.nav.venues },
    { key: "help", href: `/${locale}#help`, label: m.nav.help },
  ];

  return (
    <motion.header
      ref={headerRef}
      onKeyDown={onHeaderKeyDown}
      className="fixed inset-x-0 top-0 z-50"
      animate={{ y: hidden && !menuOpen && !dropdown ? "-100%" : "0%" }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 40 }}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-[60] focus:rounded-[10px] focus:bg-forest focus:px-4 focus:py-2 focus:text-surface"
      >
        {m.nav.skipToContent}
      </a>

      <div ref={barsRef}>
      {!stripHidden && (
        <div className="site-gutter flex min-h-9 items-center justify-center gap-2.5 bg-forest py-1 text-[0.8rem] leading-snug text-sage">
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-stamp" />
          <p className="text-center">{m.demo.strip}</p>
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.setItem(STRIP_KEY, "1");
              } catch {
                // fine: hidden for this page view
              }
              setStripHidden(true);
            }}
            aria-label={m.demo.dismiss}
            className="grid size-7 shrink-0 place-items-center rounded-md text-sage/80 transition-colors hover:bg-forest-800 hover:text-surface"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}

      <div
        className={`border-b transition-[background-color,border-color,backdrop-filter] duration-300 ${
          showBar ? "border-line bg-surface/88 backdrop-blur-md" : "border-transparent bg-transparent"
        }`}
      >
        <div className="site-gutter flex h-16 items-center gap-3">
          <Logo locale={locale} onClick={() => setMenuFor(null)} />

          <LayoutGroup id="main-nav">
            <nav aria-label={m.nav.label} className="ml-4 hidden lg:block" onPointerLeave={() => setHovered(null)}>
              <ul className="flex items-center gap-0.5">
                <Dropdown
                  id="nav-events"
                  label={m.nav.events}
                  items={eventsMenu(locale, m)}
                  open={dropdown === "events"}
                  onOpenChange={(open) => setDropdown((d) => (open ? "events" : d === "events" ? null : d))}
                  pill={pillKey === "events"}
                  onHover={() => setHovered("events")}
                />
                <li onPointerEnter={() => setHovered("venues")}>
                  <Link href={plainLinks[0].href} className="relative flex h-10 items-center rounded-[10px] px-3.5 text-[0.93rem] font-medium text-ink hover:text-forest">
                    {pillKey === "venues" && (
                      <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-[10px] bg-sage" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                    )}
                    {plainLinks[0].label}
                  </Link>
                </li>
                <Dropdown
                  id="nav-hood"
                  label={m.nav.underTheHood}
                  items={hoodMenu(locale, m)}
                  open={dropdown === "hood"}
                  onOpenChange={(open) => setDropdown((d) => (open ? "hood" : d === "hood" ? null : d))}
                  pill={pillKey === "hood"}
                  onHover={() => setHovered("hood")}
                />
                <li onPointerEnter={() => setHovered("help")}>
                  <Link href={plainLinks[1].href} className="relative flex h-10 items-center rounded-[10px] px-3.5 text-[0.93rem] font-medium text-ink hover:text-forest">
                    {pillKey === "help" && (
                      <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-[10px] bg-sage" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                    )}
                    {plainLinks[1].label}
                  </Link>
                </li>
              </ul>
            </nav>
          </LayoutGroup>

          <div className="ml-auto flex items-center gap-2">
            <SocialIcons m={m} className="hidden 2xl:flex" />
            <LanguageSwitcher className="hidden sm:block" />
            <Link
              href={`/${locale}/my-tickets`}
              className="group relative hidden h-10 items-center gap-2 whitespace-nowrap rounded-[10px] bg-forest px-4 text-sm font-medium text-surface transition-[background-color,transform] duration-300 hover:bg-forest-900 active:scale-[0.98] min-[420px]:inline-flex"
            >
              <Ticket aria-hidden className="size-4 transition-transform duration-300 group-hover:-rotate-12" />
              {m.nav.myTickets}
              {ticketCount > 0 && (
                <span className="grid min-w-5 place-items-center rounded-full bg-stamp px-1.5 font-mono text-[0.7rem] font-semibold leading-5 text-surface">
                  <span className="sr-only">: </span>
                  {ticketCount}
                </span>
              )}
            </Link>
            <button
              ref={burgerRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-drawer"
              aria-label={menuOpen ? m.nav.closeMenu : m.nav.openMenu}
              onClick={() => setMenuFor(menuOpen ? null : pathname)}
              className="relative grid size-10 place-items-center rounded-[10px] border border-line bg-surface text-forest lg:hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={menuOpen ? "x" : "menu"}
                  initial={reduce ? { opacity: 0 } : { rotate: -90, opacity: 0 }}
                  animate={reduce ? { opacity: 1 } : { rotate: 0, opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  {menuOpen ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* Mobile drawer: feeds down out of the header like a ticket out of a printer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={closeMenu}
              className="fixed inset-0 top-[var(--header-offset)] -z-10 bg-ink/30 backdrop-blur-[2px] lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              id="mobile-drawer"
              data-drawer
              role="dialog"
              aria-modal="true"
              aria-label={m.nav.label}
              className="origin-top overflow-y-auto border-b border-line bg-surface shadow-[0_30px_60px_-20px_rgba(20,35,25,.35)] lg:hidden"
              style={{ maxHeight: "calc(100svh - var(--header-offset))" }}
              initial={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)", rotateX: -8 }}
              animate={reduce ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)", rotateX: 0 }}
              exit={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)", rotateX: -4 }}
              transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 210, damping: 30 }}
            >
              <div className="site-gutter pb-8 pt-2">
                <ul>
                  <DrawerGroup label={m.nav.events} items={eventsMenu(locale, m)} onNavigate={() => setMenuFor(null)} />
                  <li className="border-b border-line">
                    <Link href={`/${locale}#venues`} onClick={() => setMenuFor(null)} className="block py-4 font-display text-lg font-bold text-forest">
                      {m.nav.venues}
                    </Link>
                  </li>
                  <DrawerGroup label={m.nav.underTheHood} items={hoodMenu(locale, m)} onNavigate={() => setMenuFor(null)} />
                  <li className="border-b border-line">
                    <Link href={`/${locale}#help`} onClick={() => setMenuFor(null)} className="block py-4 font-display text-lg font-bold text-forest">
                      {m.nav.help}
                    </Link>
                  </li>
                </ul>
                <Link
                  href={`/${locale}/my-tickets`}
                  onClick={() => setMenuFor(null)}
                  className="mt-6 flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-forest font-medium text-surface active:scale-[0.98]"
                >
                  <Ticket aria-hidden className="size-4" />
                  {m.nav.myTickets}
                  {ticketCount > 0 && (
                    <span className="grid min-w-5 place-items-center rounded-full bg-stamp px-1.5 font-mono text-[0.7rem] leading-5">{ticketCount}</span>
                  )}
                </Link>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <LanguageSwitcher />
                  <SocialIcons m={m} className="-mx-2 flex-wrap" />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
