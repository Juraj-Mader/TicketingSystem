import { FaFacebookF, FaGithub, FaInstagram, FaSpotify, FaTiktok, FaYoutube } from "react-icons/fa6";
import { site } from "@/content/site";
import type { Messages } from "@/lib/messages";

const networks = [
  { key: "instagram", Icon: FaInstagram },
  { key: "facebook", Icon: FaFacebookF },
  { key: "tiktok", Icon: FaTiktok },
  { key: "youtube", Icon: FaYoutube },
  { key: "spotify", Icon: FaSpotify },
  { key: "github", Icon: FaGithub },
] as const;

export function SocialIcons({ m, tone = "dark", className = "" }: { m: Messages; tone?: "dark" | "light"; className?: string }) {
  const color =
    tone === "dark"
      ? "text-muted hover:text-forest hover:bg-sage"
      : "text-sage/80 hover:text-surface hover:bg-forest-800";
  return (
    <ul aria-label={m.social.label} className={`flex items-center gap-0.5 ${className}`}>
      {networks.map(({ key, Icon }) => (
        <li key={key}>
          <a
            href={site.social[key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={m.social[key]}
            className={`grid size-9 place-items-center rounded-lg transition-colors duration-200 ${color}`}
          >
            <Icon aria-hidden className="size-[17px]" />
          </a>
        </li>
      ))}
    </ul>
  );
}
