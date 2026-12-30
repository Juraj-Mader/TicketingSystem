import { Suspense } from "react";
import { notFound } from "next/navigation";

// Only ever a 404, so there is no shell to prefetch: exempt it from instant-navigation checks
export const instant = false;

// One address known while building. The house around the page reads the address, so Next.js needs an example.
export function generateStaticParams() {
  return [{ rest: ["not-found"] }];
}

// Any path under a language that no page matches: show the site's own 404 inside the layout
export default function UnknownPage({ params }: PageProps<"/[locale]/[...rest]">) {
  return (
    <Suspense>
      <Unknown params={params} />
    </Suspense>
  );
}

// Waits for the address first: thrown while the address is still unknown, the 404 fails the build
async function Unknown({ params }: { params: Promise<unknown> }): Promise<never> {
  await params;
  notFound();
}
