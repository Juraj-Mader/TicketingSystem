import type { MetadataRoute } from "next";
import { site } from "@/content/site";

// Crawlers that collect pages to train AI models. They are asked to stay away; well-known ones follow this.
// Search engines and assistants that look a page up for a person are welcome.
const aiTraining = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot", "Bytespider", "Meta-ExternalAgent", "Amazonbot", "cohere-training-data-crawler", "Diffbot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/*/my-tickets"] },
      { userAgent: aiTraining, disallow: "/" },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
