import { CookieSettingsButton } from "./CookieSettingsButton";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { site } from "@/content/site";
import type { Messages } from "@/lib/messages";

// The small print at the end of every page
export function PaperFoot({ m }: { m: Messages }) {
  const link = "underline decoration-1 underline-offset-4 hover:decoration-2";
  return (
    <footer className="house-foot">
      <p className="w-full">{m.demo.strip}</p>
      <LanguageSwitcher />
      <CookieSettingsButton label={m.footer.cookieSettings} className={`cursor-pointer ${link}`} />
      <a href={site.social.github} target="_blank" rel="noopener noreferrer" className={link}>
        {m.footer.sourceCode}
      </a>
    </footer>
  );
}
