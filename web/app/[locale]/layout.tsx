import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Martian_Mono } from "next/font/google";
import { getLocale } from "@/lib/locale";
import { locales } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { House } from "@/components/house/House";
import { PaperFoot } from "@/components/layout/PaperFoot";
import { ConsentManager } from "@/components/consent/ConsentManager";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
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
  themeColor: "#0F1F1C",
};

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const messages = getMessages(locale);
  return (
    <html lang={locale} className={`${martian.variable} ${plex.variable}`}>
      <body>
        <I18nProvider locale={locale} messages={messages}>
          <House catalogue={await getDemoCatalogue()} footer={<PaperFoot m={messages} />}>
            {children}
          </House>
          <ConsentManager />
        </I18nProvider>
      </body>
    </html>
  );
}
