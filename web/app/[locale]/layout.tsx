import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Martian_Mono } from "next/font/google";
import { getLocale } from "@/lib/locale";
import { locales } from "@/lib/i18n";
import "../globals.css";

const martian = Martian_Mono({
  subsets: ["latin", "latin-ext"],
  weight: "variable",
  axes: ["wdth"],
  display: "swap",
  variable: "--font-martian",
});

const plex = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-plex",
});

export const metadata: Metadata = {
  title: "Perfora",
};

export const viewport: Viewport = {
  themeColor: "#1E3A2B",
};

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${martian.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
