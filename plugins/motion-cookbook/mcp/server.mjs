#!/usr/bin/env node
// Read-only MCP server for Motion Cookbook, the bilingual motion library. No API key, no dependencies, stdio transport.
// Two tools: search_entries and get_entry. Both read the library's public JSON.
//   MOTION_COOKBOOK_URL=https://example.org node server.mjs
// MOTION_COOKBOOK_URL may also be a local folder (the built site/), for testing.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";

const BASE = (process.env.MOTION_COOKBOOK_URL || "").replace(/\/$/, "");
const VERSION = "0.1.0";
const isLocal = BASE && !/^https?:\/\//.test(BASE);

async function getJson(path) {
  if (!BASE) throw new Error("MOTION_COOKBOOK_URL is not set");
  if (isLocal) return JSON.parse(await readFile(join(BASE, path), "utf8"));
  const res = await fetch(`${BASE}${path}`, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

let catalog = null, catalogAt = 0;
async function getCatalog() {
  if (!catalog || Date.now() - catalogAt > 10 * 60 * 1000) { catalog = await getJson("/api/catalog.json"); catalogAt = Date.now(); }
  return catalog;
}

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

async function searchEntries({ query = "", video_type, engine, aspect, max_duration_s, language, limit = 10 } = {}) {
  const c = await getCatalog();
  const words = norm(query).split(/\s+/).filter(Boolean);
  const scored = [];
  for (const it of c.items) {
    if (video_type && !it.video_type.includes(video_type)) continue;
    if (engine && it.engine !== engine) continue;
    if (aspect && it.format.aspect !== aspect) continue;
    if (max_duration_s && it.format.duration_s > max_duration_s) continue;
    if (language && !it.languages.includes(language)) continue;
    const title = norm(`${it.title.vi} ${it.title.en} ${it.id}`);
    const rest = norm(`${it.summary.vi} ${it.summary.en} ${it.tags.join(" ")} ${it.video_type.join(" ")}`);
    let score = 0;
    for (const w of words) score += title.includes(w) ? 3 : rest.includes(w) ? 1 : 0;
    if (words.length && score === 0) continue;
    scored.push({ score, it });
  }
  scored.sort((a, b) => b.score - a.score || a.it.id.localeCompare(b.it.id));
  return {
    total: scored.length,
    items: scored.slice(0, Math.max(1, Math.min(50, limit))).map(({ it }) => ({
      id: it.id, title: it.title, summary: it.summary, video_type: it.video_type, engine: `${it.engine} ${it.engine_version}`, same_brief: it.same_brief ?? [],
      format: `${it.format.width}x${it.format.height}, ${it.format.duration_s}s`, license: it.license, page: it.url, poster: it.poster,
    })),
    next: "Call get_entry with an id for install steps, variables, beats and the remix prompt.",
  };
}

async function getEntry({ id }) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(id))) throw new Error("id must be an entry id such as kinetic-title");
  return getJson(`/api/entries/${id}.json`);
}

const TOOLS = [
  {
    name: "search_entries",
    description: "Search Motion Cookbook (HyperFrames, Remotion and fframes templates for product videos, demos in Vietnamese and English). Returns ids, titles, summaries, engine, formats and same_brief (the same scene on another engine). Matching ignores Vietnamese diacritics.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free text, e.g. 'pricing card', 'đếm số', 'logo'. Empty lists everything." },
        video_type: { type: "string", enum: ["title", "logo", "feature", "stat", "chart", "price", "steps", "testimonial", "lower-third", "captions", "end-card", "transition", "app-ui", "background"] },
        engine: { type: "string", enum: ["hyperframes", "remotion", "fframes"], description: "Only entries for this engine. Remotion entries install as Remotion Elements; fframes entries are standalone Rust crates." },
        aspect: { type: "string", enum: ["16:9", "9:16", "1:1", "4:5"] },
        max_duration_s: { type: "number" },
        language: { type: "string", enum: ["vi", "en"] },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_entry",
    description: "Get one library entry in full: install steps (hyperframes add and mount snippet, remotion elements use, or cargo run for fframes crates; zip), file URLs, variables, timed beats, the remix prompt in vi and en, licences and the latest verification.",
    inputSchema: { type: "object", properties: { id: { type: "string", description: "Entry id from search_entries" } }, required: ["id"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
];

const send = (msg) => process.stdout.write(JSON.stringify(msg) + "\n");
const reply = (id, result) => send({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });

async function handle(msg) {
  const { id, method, params } = msg;
  if (id === undefined) return; // notifications
  switch (method) {
    case "initialize":
      return reply(id, {
        protocolVersion: params?.protocolVersion || "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "motion-cookbook", version: VERSION },
        instructions: "Read-only access to Motion Cookbook, a library of tested HyperFrames, Remotion and fframes motion templates. search_entries finds templates; get_entry returns how to install and customise one. Install with the CLI the entry names (hyperframes, remotion, or cargo for fframes crates); nothing here writes anything.",
      });
    case "ping": return reply(id, {});
    case "tools/list": return reply(id, { tools: TOOLS });
    case "tools/call": {
      const fn = { search_entries: searchEntries, get_entry: getEntry }[params?.name];
      if (!fn) return fail(id, -32602, `unknown tool ${params?.name}`);
      try {
        const out = await fn(params.arguments ?? {});
        return reply(id, { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], structuredContent: out });
      } catch (e) {
        return reply(id, { content: [{ type: "text", text: String(e.message ?? e) }], isError: true });
      }
    }
    default: return fail(id, -32601, `method not found: ${method}`);
  }
}

createInterface({ input: process.stdin }).on("line", (line) => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }); }
  handle(msg).catch((e) => msg.id !== undefined && fail(msg.id, -32603, String(e.message ?? e)));
});
