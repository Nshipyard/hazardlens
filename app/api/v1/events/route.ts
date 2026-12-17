import { NextRequest } from "next/server";
import { filterEvents, loadDataset } from "@/lib/events";

/**
 * GET /api/v1/events?hazard=landslide&country=Nepal&since=2026-01-01&until=2026-12-31&confidence=high&limit=20&offset=0
 *
 * Queryable access to the hazardlens sample dataset. Every response carries
 * sample:true; this endpoint serves the bundled sample, not a live pipeline.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const bad = (error: string) => Response.json({ error }, { status: 400 });
  const limit = Number(q.get("limit") ?? 20);
  const offset = Number(q.get("offset") ?? 0);
  for (const key of q.keys()) {
    if (q.getAll(key).length > 1) return bad("Duplicate parameter " + key);
  }
  if (
    !/^\d+$/.test(q.get("limit") ?? "20") ||
    limit < 1 ||
    limit > 100 ||
    !/^\d+$/.test(q.get("offset") ?? "0") ||
    !Number.isSafeInteger(offset)
  )
    return bad(
      "Use an integer limit from 1 to 100 and a nonnegative integer offset",
    );
  const since = q.get("since");
  const until = q.get("until");
  for (const date of [since, until]) {
    if (date === null) continue;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      return bad("Use a valid YYYY-MM-DD date");
  }
  if (since && until && since > until)
    return bad("since must precede or equal until");
  if (!["high", "medium", "low"].includes(q.get("confidence") ?? "low"))
    return bad("Invalid confidence");
  if (q.has("hazard") && q.get("hazard") !== "landslide")
    return bad("Only landslide is supported");

  const ds = loadDataset();
  const { events, total } = filterEvents({
    hazard: q.get("hazard") ?? undefined,
    country: q.get("country") ?? undefined,
    since: since ?? undefined,
    until: until ?? undefined,
    confidence: q.get("confidence") ?? undefined,
    limit,
    offset,
  });

  return Response.json({
    sample: true,
    sample_note:
      "This endpoint serves a versioned sample dataset extracted from GDELT DOC API. It is not a live feed and is not a census of landslide events. See /api/openapi.json and the method section on the site.",
    generated_at: ds.generated_at,
    stale: Date.now() - Date.parse(ds.generated_at) > 48 * 3600000,
    total,
    limit,
    offset,
    events,
  });
}
