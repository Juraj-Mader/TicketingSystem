import { getLocale } from "@/lib/locale";

// Replaced by the full home page in Task 4
export default async function HomePage() {
  const locale = await getLocale();
  return (
    <main className="site-container py-24">
      <p className="label-mono text-stamp-ink">Perfora · {locale}</p>
      <h1>Your seat, counted exactly once.</h1>
    </main>
  );
}
