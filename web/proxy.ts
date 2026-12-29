import { NextResponse, type NextRequest } from "next/server";
import Negotiator from "negotiator";
import { match } from "@formatjs/intl-localematcher";
import { defaultLocale, hasLocale, locales } from "./lib/i18n";

// Sends paths without a language ("/", "/events") to the visitor's language:
// a previously chosen one (NEXT_LOCALE cookie), else the browser's Accept-Language, else English
function preferredLocale(request: NextRequest): string {
  const chosen = request.cookies.get("NEXT_LOCALE")?.value;
  if (chosen && hasLocale(chosen)) {
    return chosen;
  }
  const languages = new Negotiator({
    headers: { "accept-language": request.headers.get("accept-language") ?? "" },
  }).languages();
  try {
    return match(languages, [...locales], defaultLocale);
  } catch {
    return defaultLocale;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];
  if (first && hasLocale(first)) {
    return;
  }
  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Not for Next.js internals, API routes or files with an extension (icons, robots.txt, sitemap.xml, ...)
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
