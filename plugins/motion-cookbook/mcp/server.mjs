#!/usr/bin/env node
// Read-only MCP server for Motion Cookbook, the bilingual motion library. No API key, no dependencies, stdio transport.
// Five tools: search_entries, get_entry, search_directory, search_prompts and get_prompt. All read the library's public JSON.
//   MOTION_COOKBOOK_URL=https://example.org node server.mjs
// MOTION_COOKBOOK_URL may also be a local folder (the built site/), for testing.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";

const BASE = (process.env.MOTION_COOKBOOK_URL || "").replace(/\/$/, "");
const VERSION = "0.3.0";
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

const dirCache = {};
async function searchDirectory({ kind = "skills", query = "", agent, engine, license_group, limit = 15 } = {}) {
  if (!["skills", "prompts"].includes(kind)) throw new Error("kind must be skills or prompts");
  if (!dirCache[kind] || Date.now() - dirCache[kind].at > 10 * 60 * 1000) dirCache[kind] = { at: Date.now(), data: await getJson(`/api/${kind}.json`) };
  const words = norm(query).split(/\s+/).filter(Boolean);
  const scored = [];
  for (const it of dirCache[kind].data.items) {
    if (agent && !it.agents.includes(agent)) continue;
    if (engine && !it.engines.includes(engine)) continue;
    if (license_group && it.license_group !== license_group) continue;
    const name = norm(`${it.name} ${it.id} ${it.repo || ""}`);
    const rest = norm(`${it.summary.vi} ${it.summary.en} ${it.author} ${it.engines.join(" ")} ${it.focus.join(" ")} ${it.agents.join(" ")}`);
    let score = 0;
    for (const w of words) score += name.includes(w) ? 3 : rest.includes(w) ? 1 : 0;
    if (words.length && score === 0) continue;
    scored.push({ score, it });
  }
  scored.sort((a, b) => b.score - a.score);
  return {
    total: scored.length,
    note: dirCache[kind].data.note,
    items: scored.slice(0, Math.max(1, Math.min(50, limit))).map(({ it }) => ({
      name: it.name, url: it.url, repo: it.repo, author: it.author, official: it.official, kind: it.kind, agents: it.agents, engines: it.engines, focus: it.focus,
      install: it.install ?? null, install_by: it.install_by ?? null, license: it.license, price: it.price, stars: it.stars ?? null, size: it.size ?? null, last_update: it.last_update ?? null, summary: it.summary,
    })),
  };
}

let plCache = null;
async function searchPrompts({ query = "", engine, focus, source, vietnamese, limit = 15 } = {}) {
  if (!plCache || Date.now() - plCache.at > 10 * 60 * 1000) plCache = { at: Date.now(), data: await getJson("/api/prompt-library.json") };
  const words = norm(query).split(/\s+/).filter(Boolean);
  const scored = [];
  for (const it of plCache.data.items) {
    if (engine && !it.engines.includes(engine)) continue;
    if (focus && !it.focus.includes(focus)) continue;
    if (source && it.source !== source) continue;
    if (vietnamese && !it.has_vi) continue;
    const name = norm(`${it.title.en} ${it.title.vi || ""} ${it.id}`);
    const rest = norm(`${it.summary.en} ${it.summary.vi || ""} ${(it.tags || []).join(" ")} ${it.engines.join(" ")} ${it.focus.join(" ")}`);
    let score = 0;
    for (const w of words) score += name.includes(w) ? 3 : rest.includes(w) ? 1 : 0;
    if (words.length && score === 0) continue;
    scored.push({ score, it });
  }
  scored.sort((a, b) => b.score - a.score);
  return {
    total: scored.length,
    note: plCache.data.note,
    sources: plCache.data.sources.map((x) => ({ id: x.id, name: x.name, license: x.license, url: x.url })),
    items: scored.slice(0, Math.max(1, Math.min(50, limit))).map(({ it }) => ({ id: it.id, title: it.title, summary: it.summary, source: it.source, license: it.license, made_with_model: it.model ?? null, has_vi: it.has_vi, engines: it.engines, focus: it.focus, url: it.url, preview_video: it.preview?.video || null })),
  };
}

async function getPrompt({ id }) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(id))) throw new Error("id must be a prompt id from search_prompts");
  return getJson(`/api/prompt-library/${id}.json`);
}

async function getEntry({ id }) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(id))) throw new Error("id must be an entry id such as kinetic-title");
  return getJson(`/api/entries/${id}.json`);
}

const TOOLS = [
  {
    name: "search_prompts",
    description: "Search Motion Cookbook's prompt library: over 1,350 openly licensed (CC0, MIT, Apache-2.0, CC BY) motion prompts imported from other collections (AI CSS Animations, motion-prompt, mg-styles-15, Lucian UI prompts…), many with full Vietnamese translations. Returns ids, titles and summaries in Vietnamese and English; call get_prompt for the text. Matching ignores Vietnamese diacritics.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free text, e.g. 'kinetic type', 'glass button', 'biểu đồ'. Empty lists everything." },
        engine: { type: "string", description: "html-css, gsap, three, canvas, svg, remotion, hyperframes, motion-dev, lottie, manim, other" },
        focus: { type: "string", description: "launch-video, explainer, kinetic-type, charts, captions, ui-demo, ui-animation, 3d, logo, social-vertical, showreel, background, transition, general" },
        source: { type: "string", description: "A source id from the result's sources list" },
        vietnamese: { type: "boolean", description: "Only prompts with a full Vietnamese translation" },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 15 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_prompt",
    description: "Get one prompt from the prompt library by id: the original text, the Vietnamese translation if any, code that comes with it, its source link, licence and the credit line to keep when you reuse it.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "search_directory",
    description: "Search Motion Cookbook's directory of third-party motion resources: kind 'skills' (skills, plugins and MCP servers for Claude, Codex, Gemini, Cursor: Remotion, HyperFrames, GSAP, Lottie, Manim, After Effects…) or 'prompts' (prompt galleries and collections for AI-made motion graphics). Returns links, install commands, licences and stars; content belongs to its authors. Matching ignores Vietnamese diacritics.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["skills", "prompts"], default: "skills" },
        query: { type: "string", description: "Free text, e.g. 'launch video', 'remotion', 'captions'. Empty lists everything, strongest first." },
        agent: { type: "string", description: "e.g. claude-code, codex, gemini-cli, cursor, any-mcp-client" },
        engine: { type: "string", description: "e.g. remotion, hyperframes, gsap, three, lottie, manim, after-effects" },
        license_group: { type: "string", enum: ["permissive", "copyleft", "none", "other"] },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 15 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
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
        instructions: "Read-only access to Motion Cookbook, a library of tested HyperFrames, Remotion and fframes motion templates. search_entries finds templates; get_entry returns how to install and customise one. search_prompts and get_prompt reach the prompt library (openly licensed motion prompts, many in Vietnamese): keep the credit line get_prompt returns. search_directory lists third-party skills and prompt collections by link. Install with the CLI the entry names (hyperframes, remotion, or cargo for fframes crates); nothing here writes anything.",
      });
    case "ping": return reply(id, {});
    case "tools/list": return reply(id, { tools: TOOLS });
    case "tools/call": {
      const fn = { search_entries: searchEntries, get_entry: getEntry, search_directory: searchDirectory, search_prompts: searchPrompts, get_prompt: getPrompt }[params?.name];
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
