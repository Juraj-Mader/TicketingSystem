import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Martian_Mono } from "next/font/google";
import { getLocale } from "@/lib/locale";
import { locales } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ConsentManager } from "@/components/consent/ConsentManager";
import { FallingTickets } from "@/components/motion/FallingTickets";
import { site } from "@/content/site";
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
  metadataBase: new URL(site.url),
  title: { default: "Perfora", template: "%s · Perfora" },
  applicationName: "Perfora",
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#1E3A2B",
};

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const messages = getMessages(locale);
  return (
    <html lang={locale} className={`${martian.variable} ${plex.variable}`}>
      <body className="flex min-h-svh flex-col">
        <I18nProvider locale={locale} messages={messages}>
          <FallingTickets />
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer locale={locale} m={messages} />
          <ConsentManager />
        </I18nProvider>
      </body>
    </html>
  );
}
