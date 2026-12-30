import type { Metadata } from "next";
import { hover } from "@/components/ui/hover";
import { pageMetadata } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { getLegalContent } from "@/content/legal";
import { LegalPage } from "@/components/legal/LegalPage";
import { StorageTable } from "@/components/consent/ConsentManager";
import { CookieSettingsButton } from "@/components/layout/CookieSettingsButton";
import type { StorageCategory } from "@/content/storage";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const doc = getLegalContent(locale).cookies;
  return pageMetadata(locale, "/cookies", { title: doc.title, description: doc.lead });
}

const categories: StorageCategory[] = ["necessary", "analytics", "media"];

export default async function CookiesPage() {
  const locale = await getLocale();
  const legal = getLegalContent(locale);
  const m = getMessages(locale);
  return (
    <LegalPage locale={locale} legal={legal} doc={legal.cookies} kicker={m.footer.legal}>
      <CookieSettingsButton
        label={legal.cookies.openSettings}
        className={`mt-6 inline-flex h-12 items-center rounded-[10px] border-[1.5px] border-forest px-5 text-[0.95rem] font-medium text-forest ${hover.solid}`}
      />
      <section aria-labelledby="storage-title" className="mt-14">
        <h2 id="storage-title" className="!text-[1.3rem]">
          {legal.cookies.tableTitle}
        </h2>
        {categories.map((category) => (
          <div key={category} className="mt-8">
            <h3 className="!text-[1.05rem]">{m.consent.categories[category].title}</h3>
            <p className="mt-1 text-sm text-muted">{m.consent.categories[category].text}</p>
            <StorageTable category={category} />
          </div>
        ))}
      </section>
    </LegalPage>
  );
}
