"use client";

import { useState } from "react";

const PARAMS = [
  {
    name: "hazard",
    desc: "Hazard type. v0.1 only ships landslide.",
    ex: "landslide",
  },
  {
    name: "country",
    desc: "Country name substring or code, case-insensitive.",
    ex: "Nepal",
  },
  { name: "since", desc: "Earliest event date.", ex: "2026-01-01" },
  { name: "until", desc: "Latest event date.", ex: "2026-10-09" },
  { name: "confidence", desc: "Extraction confidence tier.", ex: "high" },
  { name: "limit", desc: "Page size, 1 to 100. Default 20.", ex: "20" },
  { name: "offset", desc: "Page offset. Default 0.", ex: "0" },
];

import type { DatasetMeta } from "@/lib/events";

export default function ApiDocs({ meta }: { meta: DatasetMeta }) {
  const [copied, setCopied] = useState("");
  const curl =
    'curl "https://hazards.nshipyard.com/api/v1/events?hazard=landslide&limit=1"';
  const example = JSON.stringify(
    {
      sample: true,
      total: meta.events.length,
      limit: 1,
      offset: 0,
      events: meta.events.slice(0, 1),
    },
    null,
    2,
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(curl);
      setCopied("Copied");
    } catch {
      setCopied("Select command to copy");
    }
    setTimeout(() => setCopied(""), 2500);
  }
  return (
    <section
      id="api"
      className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16 md:py-24"
    >
      <p className="text-sm font-semibold uppercase tracking-widest text-[#2563eb]">
        API
      </p>
      <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight md:text-4xl">
        Query the dataset yourself.
      </h2>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-neutral-600">
        One endpoint, no key. Every response is marked{" "}
        <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[13px]">
          sample: true
        </code>{" "}
        and every event carries its extraction method and confidence.
        Machine-readable contract at{" "}
        <a
          href="/api/openapi.json"
          className="font-medium text-[#2563eb] underline decoration-[#2563eb]/30 underline-offset-2 hover:decoration-[#2563eb]"
        >
          /api/openapi.json
        </a>{" "}
        (OpenAPI 3.1).
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="min-w-0 overflow-hidden rounded-[10px] border border-[#ececec]">
          <div className="border-b border-[#ececec] bg-neutral-50 px-5 py-3">
            <code className="font-mono text-sm font-semibold">
              GET /api/v1/events
            </code>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {PARAMS.map((p) => (
                  <tr
                    key={p.name}
                    className="border-b border-[#f3f3f3] last:border-0"
                  >
                    <td className="px-5 py-3 font-mono text-[13px] font-medium text-neutral-900">
                      {p.name}
                    </td>
                    <td className="px-5 py-3 text-neutral-600">{p.desc}</td>
                    <td className="hidden px-5 py-3 font-mono text-[13px] text-neutral-400 sm:table-cell">
                      {p.ex}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="min-w-0">
          <div className="rounded-[10px] border border-[#ececec] bg-neutral-950 p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-xs text-neutral-400">
                Example request
              </p>
              <button
                type="button"
                onClick={copy}
                className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs text-white transition-colors hover:bg-white/20"
              >
                {copied || "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[13px] leading-relaxed text-neutral-200">
              {curl}
            </pre>
          </div>
          <div className="mt-4 rounded-[10px] border border-[#ececec] bg-neutral-50 p-5">
            <p className="mb-3 font-mono text-xs text-neutral-400">
              Example response (trimmed)
            </p>
            <pre className="max-h-72 overflow-auto font-mono text-[12px] leading-relaxed text-neutral-700">
              {example}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
