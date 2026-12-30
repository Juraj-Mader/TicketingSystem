import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./securityHeaders";

describe("security headers", () => {
  it("allows only the third parties the site uses", () => {
    const csp = contentSecurityPolicy({ isDev: false });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-src https://challenges.cloudflare.com https://www.openstreetmap.org");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("va.vercel-scripts.com");
  });

  it("blocks scripts written into HTML attributes", () => {
    expect(contentSecurityPolicy({ isDev: false })).toContain("script-src-attr 'none'");
  });

  it("lets the browser reach the live backend when one is configured", () => {
    expect(contentSecurityPolicy({ isDev: false, apiBaseUrl: "https://api.example.com/v1" })).toContain("connect-src 'self' https://challenges.cloudflare.com https://api.example.com");
  });

  it("relaxes only what development needs", () => {
    const csp = contentSecurityPolicy({ isDev: true });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("sends HSTS only in production", () => {
    const keys = (isDev: boolean) => securityHeaders({ isDev }).map((h) => h.key);
    expect(keys(false)).toContain("Strict-Transport-Security");
    expect(keys(true)).not.toContain("Strict-Transport-Security");
    expect(keys(false)).toEqual(expect.arrayContaining(["X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Cross-Origin-Opener-Policy"]));
  });
});
