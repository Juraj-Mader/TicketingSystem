import { Button } from "@/components/ui/Button";
import { getLegalContent } from "@/content/legal";
import { getLocale } from "@/lib/locale";

// Shown beside the stage with its curtain closed (lib/house.ts sends unknown addresses there)
export default async function NotFound() {
  const locale = await getLocale();
  const t = getLegalContent(locale).notFound;
  return (
    <>
      <h1>{t.title}</h1>
      <p className="mt-3">{t.text}</p>
      <div className="mt-5 grid gap-3">
        <Button href={`/${locale}/events`}>{t.events}</Button>
        <Button href={`/${locale}`} variant="secondary">
          {t.home}
        </Button>
      </div>
    </>
  );
}
