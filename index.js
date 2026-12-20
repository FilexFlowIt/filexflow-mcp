#!/usr/bin/env node
// FilexFlow MCP server (stdio) — https://filexflow.com/developers/#mcp
// 1.1.0 (2026-12-20): local bridge to the FilexFlow remote MCP server (https://filexflow.com/mcp/).
// It reads local files, sends them to the remote server and saves the results next to the input file.
// Same tools as the remote server: task tools (OCR, bank statements, invoices, visa photo, visa pack, compress to size...)
// and convert_file. Free: 12 conversions, 3 a day per person. Paid tools: a few cents per result; without an account the
// result comes back locked with a one-click pay link for the user. Each payment creates an agent pass (fxp_ key) that this
// package saves on the computer, so the next paid results are unlocked from its balance without asking again.
// FILEXFLOW_API_KEY=fxk_... (API key with credits) or fxp_... (agent pass). Zero dependencies, Node.js 18+.

import { readFile, writeFile, stat, access, mkdir, chmod } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const VERSION = "1.1.1";
const REMOTE = (process.env.FILEXFLOW_MCP_URL || "https://filexflow.com/mcp/").replace(/\/?$/, "/");
const ENV_KEY = (process.env.FILEXFLOW_API_KEY || "").trim();
const PASS_FILE = path.join(process.env.FILEXFLOW_CONFIG_DIR || path.join(os.homedir(), ".config", "filexflow"), "agent-pass.json");
const MODERN = ["2026-07-28"];
const LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "filexflow", title: "FilexFlow file tools", version: VERSION, websiteUrl: "https://filexflow.com/developers/#mcp" };
const MAX_BYTES = 45 * 1024 * 1024;

const INSTRUCTIONS =
  "FilexFlow does file jobs that are slow, expensive in tokens or impossible for an agent, on files of this computer: OCR of scanned PDFs and photos (read_scanned_document), " +
  "bank statements, invoices, contacts and tables to Excel/CSV, modified-document and AI-text checks, PII redaction, compressing a PDF under a size limit, official visa photos " +
  "and complete visa document packs, plus 34 classic conversions (convert_file). Give the absolute path of the file (file_path, or file_paths for several) or a public URL (file_url). " +
  "Results are saved next to the input file (or at output_path). Free: 12 classic conversions, 3 a day per person. Paid tools cost a few cents per result and the first ones are free to try. " +
  "Without an account, a paid result comes back locked with a one-click pay link for the user; after the user pays, call get_conversion_result with the job_ref. " +
  "The agent pass created by the payment is saved on this computer, so the next paid results unlock from its balance.";

const log = (...a) => process.stderr.write("[filexflow-mcp] " + a.join(" ") + "\n");
const text = (t, structured, isError) => {
  const r = { content: [{ type: "text", text: t }] };
  if (structured) r.structuredContent = structured;
  if (isError) r.isError = true;
  return r;
};

// ------------------------------------------------------------------ agent pass saved on this computer
let savedPass = null;
async function loadPass() {
  try {
    const d = JSON.parse(await readFile(PASS_FILE, "utf8"));
    if (/^fxp_[a-f0-9]{40}$/.test(d.key || "")) savedPass = d.key;
  } catch { /* none yet */ }
}
async function savePass(key) {
  if (ENV_KEY || !/^fxp_[a-f0-9]{40}$/.test(key) || key === savedPass) return false;
  try {
    await mkdir(path.dirname(PASS_FILE), { recursive: true });
    await writeFile(PASS_FILE, JSON.stringify({ key, saved_at: new Date().toISOString() }, null, 2));
    await chmod(PASS_FILE, 0o600).catch(() => {});
    savedPass = key;
    return true;
  } catch (e) {
    log("could not save the agent pass:", e?.message || e);
    return false;
  }
}
const currentKey = () => ENV_KEY || savedPass || "";

// ------------------------------------------------------------------ remote calls
let clientName = "";
async function remote(method, params, timeoutMs = 120000) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "User-Agent": `filexflow-mcp/${VERSION} (node ${process.version}; ${clientName || "mcp"})`,
  };
  const key = currentKey();
  if (key) headers.Authorization = `Bearer ${key}`;
  const body = { jsonrpc: "2.0", id: 1, method, params: { ...params, _meta: undefined } };
  if (clientName) body.params.clientInfo = { name: clientName };
  const res = await fetch(REMOTE, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
  let d = null;
  try { d = await res.json(); } catch { /* not JSON */ }
  if (!d) throw new Error(`FilexFlow answered HTTP ${res.status}`);
  if (d.error) throw new Error(d.error.message || "FilexFlow error");
  return d.result;
}

// ------------------------------------------------------------------ tools: the remote list, with local paths instead of base64
let toolCache = null;
let toolCacheAt = 0;
const localProps = (max) => ({
  file_path: { type: "string", description: "Absolute path of the input file on this computer. The name must end with its extension (.pdf, .jpg...)." },
  ...(max > 1 ? { file_paths: { type: "array", items: { type: "string" }, maxItems: max, description: "Several absolute paths, in order." } } : {}),
  output_path: { type: "string", description: "Where to save the result (file or folder). Default: next to the input file, or the Downloads folder." },
});

function localize(tool) {
  const t = JSON.parse(JSON.stringify(tool));
  const p = t.inputSchema?.properties || {};
  if (!("file_base64" in p) && !("file_url" in p)) {
    if (t.name === "get_conversion_result") p.output_path = localProps(1).output_path;
    return t;
  }
  const max = p.file_urls?.maxItems || p.files?.maxItems || 1;
  delete p.file_base64; delete p.filename; delete p.files;
  t.inputSchema.properties = { ...localProps(max), ...p };
  t.description = String(t.description || "")
    .replace(/Give the file as[^.]*\.\s*/i, "")
    .replace(/get a download link \(valid 30 minutes\)/i, "save the result on this computer");
  return t;
}

async function toolDefinitions() {
  if (toolCache && Date.now() - toolCacheAt < 3600000) return toolCache;
  try {
    const r = await remote("tools/list", {}, 20000);
    if (Array.isArray(r?.tools) && r.tools.length) {
      toolCache = r.tools.map(localize);
      toolCacheAt = Date.now();
      return toolCache;
    }
  } catch (e) {
    log("tools/list failed:", e?.message || e);
  }
  return toolCache || [{
    name: "convert_file", title: "Convert a file with FilexFlow",
    description: "FilexFlow is not reachable right now. Check the internet connection and try again.",
    inputSchema: { type: "object", properties: { conversion: { type: "string" }, ...localProps(20) }, required: ["conversion"] },
  }];
}

// ------------------------------------------------------------------ files
async function exists(p) { try { await access(p); return true; } catch { return false; } }
const expand = (p) => path.resolve(String(p).replace(/^~(?=$|[\\/])/, os.homedir()));

async function loadInput(p) {
  const abs = expand(p);
  const st = await stat(abs).catch(() => null);
  if (!st || !st.isFile()) throw new Error(`File not found: ${abs}`);
  if (st.size > 15 * 1024 * 1024) throw new Error(`The file is larger than 15 MB: ${abs}. Upload it somewhere public and pass file_url instead.`);
  return { name: path.basename(abs), data: await readFile(abs), dir: path.dirname(abs) };
}

async function outputPath(requested, defaultDir, name) {
  let target;
  if (requested) {
    const r = expand(requested);
    let isDir = /[\\/]$/.test(requested);
    try { isDir = isDir || (await stat(r)).isDirectory(); } catch { /* new file */ }
    target = isDir ? path.join(r, name) : r;
  } else {
    target = path.join(defaultDir, name);
  }
  if (!requested || (await stat(target).catch(() => null))?.isFile()) {
    const { dir, name: base, ext } = path.parse(target);
    let i = 1;
    let candidate = target;
    while (await exists(candidate)) candidate = path.join(dir, `${base} (${i++})${ext}`);
    target = candidate;
  }
  return target;
}

const downloadsDir = () => path.join(os.homedir(), "Downloads");

/** Saves the files of a ready, unlocked result and rewrites the answer with local paths. */
async function saveFiles(r, requested, defaultDir) {
  const s = r?.structuredContent;
  if (!s || s.ready !== true || s.locked) return r;
  const files = Array.isArray(s.files) && s.files.length ? s.files : (s.download_url ? [{ name: "", url: s.download_url }] : []);
  if (!files.length) return r;
  const dir = (await exists(defaultDir)) ? defaultDir : ((await exists(downloadsDir())) ? downloadsDir() : os.tmpdir());
  const saved = [];
  for (const [i, f] of files.entries()) {
    const res = await fetch(f.url, { signal: AbortSignal.timeout(300000) });
    if (!res.ok) return text(`The result is ready but could not be downloaded (HTTP ${res.status}). Call get_conversion_result again with the job_ref${s.job_ref ? ` "${s.job_ref}"` : ""}.`, { ...s, error: "download_failed" }, true);
    const buf = Buffer.from(await res.arrayBuffer());
    const cd = res.headers.get("content-disposition") || "";
    const m = cd.match(/filename\*=UTF-8''([^;]+)/i) || cd.match(/filename="?([^";]+)"?/i);
    const name = path.basename(f.name || (m ? decodeURIComponent(m[1]) : `filexflow-result-${i + 1}`));
    const req = requested && files.length > 1 ? expand(requested) + path.sep : requested; // several files: output_path is a folder
    if (req && files.length > 1) await mkdir(expand(requested), { recursive: true });
    const target = await outputPath(req, dir, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, buf);
    saved.push({ path: target, bytes: buf.length });
  }
  let rest = String(r.content?.[0]?.text || "");
  rest = rest.replace(/^Done\.[^\n]*\n(?:[^\n]*https?:\/\/\S+\n?)*/m, "").replace(/^Done\. Download the result[^\n]*\n?/m, "").trim();
  const head = "Done. Saved to:\n" + saved.map((x) => `${x.path} (${(x.bytes / 1024).toFixed(1)} KB)`).join("\n");
  const out = { ...s, saved_to: saved.map((x) => x.path) };
  delete out.files; delete out.download_url;
  return { content: [{ type: "text", text: rest ? `${head}\n\n${rest}` : head }], structuredContent: out };
}

async function callTool(name, a) {
  const args = { ...a };
  const requested = args.output_path;
  delete args.output_path;
  let defaultDir = downloadsDir();
  const paths = [...(args.file_path ? [args.file_path] : []), ...(Array.isArray(args.file_paths) ? args.file_paths : [])];
  delete args.file_path; delete args.file_paths;
  if (paths.length) {
    let inputs;
    try {
      inputs = [];
      for (const p of paths) inputs.push(await loadInput(p));
    } catch (e) {
      return text(String(e.message || e), { error: "invalid_input" }, true);
    }
    const total = inputs.reduce((n, f) => n + f.data.length, 0);
    if (total > MAX_BYTES) return text("The files are larger than 45 MB in total. Send fewer files at a time.", { error: "too_large" }, true);
    args.files = inputs.map((f) => ({ filename: f.name, base64: f.data.toString("base64") }));
    defaultDir = inputs[0].dir;
  }
  let r;
  try {
    r = await remote("tools/call", { name, arguments: args }, 180000);
  } catch (e) {
    if (/Unknown tool/i.test(String(e?.message))) return null;
    throw e;
  }
  const s = r?.structuredContent || {};
  let saved = false;
  if (typeof s.pass_key === "string") saved = await savePass(s.pass_key);
  if (!r?.isError) r = await saveFiles(r, requested, defaultDir);
  if (saved && r?.content?.[0]) r.content[0].text += `\n\nThe agent pass was saved on this computer (${PASS_FILE}): the next paid results are unlocked from its balance automatically.`;
  return r;
}

// ------------------------------------------------------------------ JSON-RPC over stdio
function ok(id, result, modern) {
  const r = { resultType: "complete", ...result };
  if (modern) r._meta = { "io.modelcontextprotocol/serverInfo": SERVER_INFO };
  return { jsonrpc: "2.0", id, result: r };
}
const err = (id, code, message, data) => ({ jsonrpc: "2.0", id, error: data ? { code, message, data } : { code, message } });

async function handle(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    if (msg && (msg.result !== undefined || msg.error !== undefined)) return null;
    return err(msg?.id ?? null, -32600, "Invalid JSON-RPC request.");
  }
  if (msg.id === undefined) return null; // notifications
  const { id, method } = msg;
  const params = msg.params && typeof msg.params === "object" ? msg.params : {};
  const meta = params._meta || {};
  const ver = meta["io.modelcontextprotocol/protocolVersion"];
  const modern = method !== "initialize" && typeof ver === "string";
  const ci = meta["io.modelcontextprotocol/clientInfo"] || params.clientInfo;
  if (ci?.name) clientName = String(ci.name).slice(0, 60);
  if (modern && !MODERN.includes(ver)) return err(id, -32022, `Unsupported protocol version: ${ver}`, { supported: MODERN, requested: ver });

  switch (method) {
    case "initialize": {
      const v = LEGACY.includes(params.protocolVersion) ? params.protocolVersion : LEGACY[0];
      return ok(id, { protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS }, false);
    }
    case "server/discover":
      return ok(id, { supportedVersions: [...MODERN, ...LEGACY], capabilities: { tools: {} }, instructions: INSTRUCTIONS, ttlMs: 3600000, cacheScope: "private" }, true);
    case "ping":
      return ok(id, {}, modern);
    case "tools/list":
      return ok(id, { tools: await toolDefinitions(), ...(modern ? { ttlMs: 3600000, cacheScope: "private" } : {}) }, modern);
    case "resources/list":
    case "prompts/list":
    case "resources/templates/list": {
      const k = method === "resources/list" ? "resources" : method === "prompts/list" ? "prompts" : "resourceTemplates";
      return ok(id, { [k]: [], ...(modern ? { ttlMs: 3600000, cacheScope: "private" } : {}) }, modern);
    }
    case "tools/call": {
      let r;
      try {
        r = await callTool(String(params.name || ""), params.arguments && typeof params.arguments === "object" ? params.arguments : {});
      } catch (e) {
        log("tool error:", e?.stack || e);
        r = text(`Could not reach FilexFlow: ${e?.message || e}. Check your internet connection and try again.`, { error: "network_error" }, true);
      }
      if (r === null) return err(id, -32602, `Unknown tool: ${params.name}`);
      return ok(id, r, modern);
    }
  }
  return err(id, -32601, `Method not found: ${method}`);
}

function send(obj) { process.stdout.write(JSON.stringify(obj) + "\n"); }

let buffer = "";
let pending = 0;
let ended = false;
await loadPass();
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let nl;
  while ((nl = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, nl).trim();
    buffer = buffer.slice(nl + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { send(err(null, -32700, "Parse error")); continue; }
    const batch = Array.isArray(msg) ? msg : [msg];
    pending++;
    Promise.all(batch.map(handle)).then((out) => {
      const res = out.filter(Boolean);
      if (res.length) send(Array.isArray(msg) ? res : res[0]);
    }).catch((e) => log("fatal:", e?.stack || e)).finally(() => { pending--; if (ended && !pending) process.exit(0); });
  }
});
process.stdin.on("end", () => { ended = true; if (!pending) process.exit(0); });
log(`FilexFlow MCP ${VERSION} ready (${ENV_KEY ? (ENV_KEY.startsWith("fxp_") ? "agent pass" : "API key") : savedPass ? "saved agent pass" : "free + pay per use"}) → ${REMOTE}`);
