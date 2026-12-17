import { test } from "node:test";
import assert from "node:assert/strict";
import { merge } from "./refresh.mjs";
const now = Date.parse("2026-12-17");
const a = {
  title: "Missing person after Sequim landslide",
  url: "https://example.org/sequim-landslide",
  seendate: "20261215T043000Z",
};
const empty = { events: [] };
test("ingest, merge secondary sources and replay without refreshing timestamps", () => {
  const feed = {
    articles: [a, a, { ...a, url: "https://example.net/sequim-landslide" }],
  };
  const result = merge(empty, feed, now);
  assert.equal(result.event_count, 1);
  assert.equal(result.events[0].sources.length, 2);
  assert.equal(result.events[0].country_code, "US");
  assert.equal(merge(result, feed, now + 60000), result);
});
test("reject empty, invalid, stale and political reports without changing stored data", () => {
  for (const item of [
    null,
    { articles: [] },
    ...[
      { url: "javascript:alert(1)" },
      { seendate: "20260101T000000Z" },
      { title: "Sequim election landslide" },
    ].map((x) => ({ articles: [{ ...a, ...x }] })),
  ]) {
    assert.throws(() => merge(empty, item, now));
  }
  assert.deepEqual(empty, { events: [] });
});
