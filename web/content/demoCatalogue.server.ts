import "server-only";
import { cacheLife } from "next/cache";
import { demoCatalogue } from "./catalogue";
import { rollForward } from "@/lib/upcoming";

// The catalogue the pages render, with dates that have passed moved on a year (lib/upcoming.ts). Cached for
// a day, so prerendered pages pick up the next roll without a new deploy; the browser's demo API rolls
// the same way the moment it reads the events.
export async function getDemoCatalogue() {
  "use cache";
  cacheLife("days");
  return rollForward(demoCatalogue, Date.now());
}
