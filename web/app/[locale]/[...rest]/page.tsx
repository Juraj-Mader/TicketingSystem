import { notFound } from "next/navigation";

// Only ever a 404, so there is no shell to prefetch: exempt it from instant-navigation checks
export const instant = false;

// Any path under a language that no page matches: show the site's own 404 inside the layout
export default function UnknownPage() {
  notFound();
}
