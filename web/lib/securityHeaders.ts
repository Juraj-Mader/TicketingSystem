// Response headers for every page. Pages are generated ahead of time, so scripts can't carry a
// per-request nonce: inline scripts are allowed ('unsafe-inline'), as Next's guide describes for
// static sites, and everything else is limited to this site and the few services it uses.
type Options = { isDev: boolean; apiBaseUrl?: string };

const TURNSTILE = "https://challenges.cloudflare.com";
const OSM = "https://www.openstreetmap.org";
const VERCEL_SCRIPTS = "https://va.vercel-scripts.com"; // Vercel Analytics' debug script in development

function origin(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function contentSecurityPolicy({ isDev, apiBaseUrl }: Options): string {
  const api = origin(apiBaseUrl);
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${TURNSTILE}${isDev ? ` ${VERCEL_SCRIPTS} 'unsafe-eval'` : ""}`,
    // No onclick="..." and the like: the usual way to run a script through injected HTML
    "script-src-attr 'none'",
    "worker-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self' ${TURNSTILE}${api ? ` ${api}` : ""}${isDev ? " ws: http://localhost:8090" : ""}`,
    `frame-src ${TURNSTILE} ${OSM}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}

export function securityHeaders(options: Options): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=(), display-capture=(), browsing-topics=()" },
    // Pages that open this one, or are opened by it, can't reach into it
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
    ...(options.isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
  ];
}
