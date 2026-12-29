import { ImageResponse } from "next/og";
import { hasLocale, locales, type Locale } from "@/lib/i18n";
import { getHomeContent } from "@/content/home";

export const alt = "Perfora";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

const forest = "#1E3A2B";
const paper = "#F3EFE6";
const sage = "#DCE6D7";
const stamp = "#C4583A";

// The share image: a ticket with the brand and the home page's promise in each language
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = hasLocale(raw) ? raw : "en";
  const c = getHomeContent(locale);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: paper }}>
        <div
          style={{
            display: "flex",
            width: 1040,
            height: 470,
            borderRadius: 36,
            background: forest,
            color: paper,
            transform: "rotate(-3deg)",
            boxShadow: "0 40px 80px rgba(20,35,25,0.35)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, letterSpacing: 6 }}>
              <div style={{ width: 22, height: 22, borderRadius: 11, background: stamp }} />
              PERFORA
            </div>
            <div style={{ display: "flex", fontSize: 64, lineHeight: 1.08, fontWeight: 700, maxWidth: 680 }}>{c.hero.title}</div>
            <div style={{ display: "flex", fontSize: 26, color: sage }}>Bratislava · Praha · Brno · Košice</div>
          </div>
          <div style={{ display: "flex", width: 2, margin: "36px 0", borderLeft: `4px dashed ${sage}` }} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 250, gap: 24 }}>
            <div style={{ display: "flex", padding: "10px 18px", border: `5px solid ${stamp}`, color: stamp, borderRadius: 10, fontSize: 24, transform: "rotate(-14deg)", letterSpacing: 3 }}>
              ADMIT ONE
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {[6, 2, 4, 2, 8, 3, 2, 6, 4, 2, 5].map((w, i) => (
                <div key={i} style={{ width: w, height: 90, background: sage }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
