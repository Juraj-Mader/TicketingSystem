"use client";

import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/components/providers/I18nProvider";
import { saveConsent, useConsent } from "@/lib/useConsent";
import { venueGeo } from "@/content/geo";
import { fill } from "@/lib/format";
import type { Venue } from "@/lib/api/types";

// An OpenStreetMap embed, loaded only with consent for external media. Until then: a placeholder
// whose button grants that category.
export function VenueMap({ venue }: { venue: Venue }) {
  const { m } = useI18n();
  const t = m.consent.map;
  const { ready, consent } = useConsent();
  const geo = venueGeo[venue.id];
  if (!geo) return null;
  const [lat, lng] = geo;
  const bbox = [lng - 0.012, lat - 0.006, lng + 0.012, lat + 0.006].map((n) => n.toFixed(4)).join(",");
  const openUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;

  if (ready && consent.media) {
    return (
      <div>
        <iframe
          title={fill(t.frameTitle, { venue: venue.name })}
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-popups"
          referrerPolicy="no-referrer"
          className="aspect-[16/9] w-full rounded-[16px] border border-line bg-sage/30"
        />
        <a href={openUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium text-forest hover:underline">
          {t.open}
        </a>
      </div>
    );
  }

  return (
    <div className="dot-matrix relative grid aspect-[16/9] w-full place-items-center overflow-clip rounded-[16px] border border-dashed border-line bg-paper p-5 text-center">
      <div className="max-w-sm">
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-sage text-forest">
          <MapPin aria-hidden className="size-5" />
        </span>
        <p className="mt-3 font-display font-bold text-forest">{t.title}</p>
        <p className="mt-1.5 text-sm text-muted">{t.text}</p>
        <Button size="sm" variant="secondary" className="mt-4" onClick={() => saveConsent({ ...consent, media: true })}>
          {t.button}
        </Button>
      </div>
    </div>
  );
}
