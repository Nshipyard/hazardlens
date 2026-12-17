import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const countries = new Map(
  require("world-countries").map((c) => [c.cca2, c.name.common]),
);
// Require a unique named town in both the headline and article path.
const towns = new Map();
for (const c of require("cities.json")) {
  if (c.name.length < 5) continue;
  towns.set(c.name, towns.has(c.name) ? null : c);
}
export const endpoint =
  "https://api.gdeltproject.org/api/v2/doc/doc?query=landslide&mode=artlist&format=json&maxrecords=100&sort=datedesc";
function extract({ title, url, seendate }, now) {
  if (!title || !URL.canParse(url) || !/^https?:\/\//i.test(url)) return;
  const link = new URL(url);
  if (
    link.username ||
    link.password ||
    !/\b(?:landslides?|mudslides?)\b/i.test(title) ||
    /elect|vote|victory|polls?|ballot|triumph|mandate|\bwins?\b|politic|forecast|warning|risk of|could/i.test(
      title,
    )
  )
    return;
  const path = link.pathname.toLowerCase().split(/[^\p{L}]+/u);
  const candidates = [...new Set(title.match(/\p{Lu}\p{L}{4,}/gu))].filter(
    (t) => towns.get(t) && path.includes(t.toLowerCase()),
  );
  if (candidates.length !== 1 || !/^\d{8}T\d{6}Z$/.test(seendate)) return;
  const date = seendate.slice(0, 8).replace(/(....)(..)(..)/, "$1-$2-$3");
  const time = Date.parse(date);
  if (
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== date ||
    time > now ||
    now - time > 7 * 86400000
  )
    return;
  const c = towns.get(candidates[0]);
  const country = countries.get(c.country);
  if (!country) return;
  link.hash = "";
  link.search = "";
  const id =
    "hl-" +
    createHash("sha256")
      .update([date, c.country, c.lat, c.lng].join("|"))
      .digest("hex")
      .slice(0, 12);
  return {
    id,
    title,
    date,
    hazard_type: "landslide",
    country,
    country_code: c.country,
    admin1: c.admin1 || null,
    place_name: c.name,
    geo_level: "city",
    lat: Number(c.lat),
    lon: Number(c.lng),
    confidence: "low",
    confidence_note:
      "Approximate town center from GeoNames. Date is first seen by GDELT. Location and incident unverified.",
    reported_killed: null,
    reported_injured: null,
    severity_note: null,
    sources: [{ url: link.href, publisher: link.hostname }],
    match_tier: "headline-town",
    extraction_method: "doc-headline-town-v2",
  };
}
export function merge(previous, feed, now = Date.now()) {
  if (!Array.isArray(feed?.articles)) throw Error("Invalid GDELT response");
  const events = structuredClone(previous.events);
  const urls = new Set(events.flatMap((e) => e.sources.map((s) => s.url)));
  let added = 0,
    matched = 0;
  for (const article of feed.articles) {
    const e = extract(article, now);
    if (!e) continue;
    matched++;
    if (urls.has(e.sources[0].url)) continue;
    urls.add(e.sources[0].url);
    const same = events.find((row) => row.id === e.id);
    if (same) same.sources.push(...e.sources);
    else events.push(e);
    added++;
  }
  if (!matched)
    throw Error("No recent place matches. Retaining previous snapshot.");
  if (!added) return previous;
  events.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.reported_killed || 0) - (a.reported_killed || 0) ||
      a.id.localeCompare(b.id),
  );
  events.splice(500);
  return {
    ...previous,
    events,
    generated_at: new Date(now).toISOString(),
    event_count: events.length,
    countries: [...new Set(events.map((e) => e.country))].sort(),
    date_range: { from: events.at(-1).date, to: events[0].date },
    source:
      "GDELT DOC API. Legacy Nominatim sample plus GeoNames town matches.",
    extractor: "See extraction_method on each record.",
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const file = "data/events-sample.json";
  const previous = JSON.parse(readFileSync(file));
  const response = await fetch(endpoint, {
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw Error("GDELT HTTP " + response.status);
  const next = merge(previous, await response.json());
  if (next !== previous) {
    writeFileSync(file + ".tmp", JSON.stringify(next, null, 2));
    renameSync(file + ".tmp", file);
  }
  console.log(next.event_count, next.date_range);
}
