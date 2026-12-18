#!/usr/bin/env node
// FilexFlow MCP server (stdio) — https://filexflow.com/developers/#mcp
// Converts local files with the FilexFlow API (https://filexflow.com/api/v1).
// No key: 12 free conversions (3 a day per person). FILEXFLOW_API_KEY=fxk_...: every conversion, paid with credits.
// Zero dependencies, Node.js 18+. Speaks MCP 2026-07-28 and the earlier 2025-11-25 / 2025-06-18 / 2025-03-26 / 2024-11-05.

import { readFile, writeFile, stat, access } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const VERSION = "1.0.0";
const API = (process.env.FILEXFLOW_API_BASE || "https://filexflow.com/api/v1").replace(/\/+$/, "");
const KEY = (process.env.FILEXFLOW_API_KEY || "").trim();
const MODERN = ["2026-07-28"];
const LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "filexflow", title: "FilexFlow file converter", version: VERSION, websiteUrl: "https://filexflow.com/developers/#mcp" };
const KEYS_URL = "https://filexflow.com/developers/#api-keys";
const MAX_BYTES = 50 * 1024 * 1024;

// Catalog of conversions (same as GET /api/v1/conversions).
const CATALOG = {"pdf_to_word":{"free":true,"mode":"async","in":["pdf"],"free_in":null,"out":"docx","files":[1,1],"name":"PDF to Word"},"word_to_pdf":{"free":true,"mode":"async","in":["doc","docx"],"free_in":["doc","docx","odt","rtf"],"out":"pdf","files":[1,1],"name":"Word to PDF"},"excel_to_pdf":{"free":true,"mode":"async","in":["xls","xlsx"],"free_in":["xls","xlsx","ods"],"out":"pdf","files":[1,1],"name":"Excel to PDF"},"ppt_to_pdf":{"free":true,"mode":"async","in":["ppt","pptx"],"free_in":["ppt","pptx","odp"],"out":"pdf","files":[1,1],"name":"PowerPoint to PDF"},"jpg_to_pdf":{"free":true,"mode":"async","in":["jpg","jpeg"],"free_in":null,"out":"pdf","files":[1,1],"name":"JPG to PDF"},"png_to_pdf":{"free":true,"mode":"async","in":["png"],"free_in":null,"out":"pdf","files":[1,1],"name":"PNG to PDF"},"jpg_to_png":{"free":true,"mode":"async","in":["jpg","jpeg"],"free_in":null,"out":"png","files":[1,1],"name":"JPG to PNG"},"png_to_jpg":{"free":true,"mode":"async","in":["png"],"free_in":null,"out":"jpg","files":[1,1],"name":"PNG to JPG"},"compress_pdf":{"free":true,"mode":"async","in":["pdf"],"free_in":null,"out":"pdf","files":[1,1],"name":"Compress PDF"},"split_pdf":{"free":true,"mode":"async","in":["pdf"],"free_in":null,"out":"zip","files":[1,1],"name":"Split PDF (one PDF per page, ZIP)"},"pdf_to_images":{"free":true,"mode":"async","in":["pdf"],"free_in":null,"out":"zip","files":[1,1],"name":"PDF to images (ZIP)","options":{"format":"png|jpg","dpi":"72|96|150|200|300|600"}},"image_to_excel":{"free":true,"mode":"async","in":["jpg","jpeg","png","webp"],"free_in":null,"out":"xlsx","files":[1,20],"name":"Image tables to Excel"},"merge_pdfs":{"free":false,"mode":"async","in":["pdf"],"free_in":null,"out":"pdf","files":[2,20],"name":"Merge PDFs"},"pdf_to_excel_document":{"free":false,"mode":"async","in":["pdf"],"free_in":null,"out":"xlsx","files":[1,1],"name":"PDF (forms, documents) to Excel"},"image_to_excel_document":{"free":false,"mode":"async","in":["jpg","jpeg","png","webp"],"free_in":null,"out":"xlsx","files":[1,20],"name":"Document photos to Excel"},"image_to_excel_contacts":{"free":false,"mode":"async","in":["jpg","jpeg","png","webp"],"free_in":null,"out":"xlsx","files":[1,20],"name":"Names, phones and emails to Excel"},"bank_statement_to_excel":{"free":false,"mode":"async","in":["pdf","jpg","jpeg","png","webp","tif","tiff"],"free_in":null,"out":"xlsx","files":[1,12],"name":"Bank statement to Excel","options":{"dateOrder":"dmy|mdy"}},"invoice_to_excel":{"free":false,"mode":"async","in":["pdf","jpg","jpeg","png","webp","tif","tiff","xml"],"free_in":null,"out":"xlsx","files":[1,20],"name":"Invoices and receipts to Excel"},"pdf_to_csv":{"free":false,"mode":"async","in":["pdf","jpg","jpeg","png"],"free_in":null,"out":"csv","files":[1,1],"name":"PDF tables to CSV","options":{"delimiter":",|;"}},"heic_to_pdf":{"free":false,"mode":"async","in":["heic","heif"],"free_in":null,"out":"pdf","files":[1,20],"name":"HEIC (iPhone) to PDF"},"heic_to_jpg":{"free":false,"mode":"async","in":["heic","heif"],"free_in":null,"out":"jpg / zip","files":[1,20],"name":"HEIC (iPhone) to JPG"},"redact_pdf":{"free":false,"mode":"async","in":["pdf"],"free_in":null,"out":"pdf","files":[1,1],"name":"Redact personal data in PDF","options":{"redactCategories":"emails,phones,ids,accounts","redactTerms":"text; extra terms"}},"unlock_pdf":{"free":false,"mode":"async","in":["pdf"],"free_in":null,"out":"pdf","files":[1,1],"name":"Unlock PDF (password you know)","options":{"password":"the PDF password you know"}},"pdf_to_pdfa":{"free":false,"mode":"async","in":["pdf"],"free_in":null,"out":"pdf","files":[1,1],"name":"PDF to PDF/A","options":{"ocr":"0|1"}},"detect_ai":{"free":false,"mode":"async","in":["pdf","docx","png","jpg","jpeg","webp","tif","tiff","txt"],"free_in":null,"out":"pdf","files":[1,1],"name":"AI-generated text detector (PDF report)","options":{"locale":"en|es|pt"}},"detect_modified":{"free":false,"mode":"async","in":["pdf","png","jpg","jpeg","tif","tiff"],"free_in":null,"out":"pdf","files":[1,1],"name":"Modified document detector (PDF report)","options":{"locale":"en|es|pt"}},"pdf_to_excel":{"free":false,"mode":"sync","in":["pdf"],"free_in":null,"out":"xlsx","files":[1,1],"name":"PDF to Excel (OCR)"},"pdf_to_ppt":{"free":false,"mode":"sync","in":["pdf"],"free_in":null,"out":"pptx","files":[1,1],"name":"PDF to PowerPoint"},"pdf_to_text":{"free":false,"mode":"sync","in":["pdf"],"free_in":null,"out":"txt","files":[1,1],"name":"PDF to text (OCR)"},"image_to_text":{"free":false,"mode":"sync","in":["jpg","jpeg","png","webp","tif","tiff"],"free_in":null,"out":"txt","files":[1,1],"name":"Image to text (OCR)"},"pdf_to_word_ocr":{"free":false,"mode":"sync","in":["pdf"],"free_in":null,"out":"docx","files":[1,1],"name":"Scanned PDF to Word (OCR)"},"image_to_word_ocr":{"free":false,"mode":"sync","in":["jpg","jpeg","png","webp","tif","tiff"],"free_in":null,"out":"docx","files":[1,1],"name":"Image to Word (OCR)"},"pdf_to_searchable_pdf":{"free":false,"mode":"sync","in":["pdf"],"free_in":null,"out":"pdf","files":[1,1],"name":"Searchable PDF (OCR)"},"image_to_searchable_pdf":{"free":false,"mode":"sync","in":["jpg","jpeg","png","webp","tif","tiff"],"free_in":null,"out":"pdf","files":[1,1],"name":"Image to searchable PDF (OCR)"}};
const FREE = Object.keys(CATALOG).filter((k) => CATALOG[k].free);

const INSTRUCTIONS =
  "FilexFlow converts, compresses and extracts data from PDF, Word, Excel, PowerPoint and image files on this computer. " +
  "Call convert_file with the conversion id and the absolute path of the file (file_path, or file_paths for several files). " +
  "The result is saved next to the input file (or at output_path) and its path is returned; text results are also returned inline. " +
  (KEY
    ? "An API key is configured: every conversion works and uses the account credits. "
    : `No API key: only these conversions work, 3 a day per person: ${FREE.join(", ")}. Others need FILEXFLOW_API_KEY (${KEYS_URL}). `) +
  "Use list_conversions to see ids, accepted file types and options.";

const log = (...a) => process.stderr.write("[filexflow-mcp] " + a.join(" ") + "\n");

// ------------------------------------------------------------------ tools
function toolDefinitions() {
  return [
    {
      name: "convert_file",
      title: "Convert a file with FilexFlow",
      description:
        "Convert, compress or extract data from a local PDF, Word, Excel, PowerPoint or image file and save the result on this computer. " +
        `Free without an API key: ${FREE.join(", ")} (3 a day per person, 15 MB, 25 pages). ` +
        "With FILEXFLOW_API_KEY, every conversion (OCR, bank statements/invoices/contacts to Excel, merge, redact, unlock, PDF/A, AI-text and modified-document detectors) paid with credits. " +
        "Text results (pdf_to_text, image_to_text, pdf_to_csv) are also returned inline. If the job is not ready within wait_seconds, call get_conversion_result with job_id.",
      inputSchema: {
        type: "object",
        properties: {
          conversion: { type: "string", enum: Object.keys(CATALOG), description: "Conversion id, e.g. pdf_to_word, compress_pdf, pdf_to_text. See list_conversions." },
          file_path: { type: "string", description: "Absolute path of the input file. The name must end with its extension (.pdf, .docx, .jpg...)." },
          file_paths: { type: "array", items: { type: "string" }, maxItems: 20, description: "Several absolute paths, in order (merge_pdfs, image_to_excel, heic_to_pdf, invoices...)." },
          file_url: { type: "string", description: "Instead of a local file: a public http(s) URL of the input file." },
          output_path: { type: "string", description: "Where to save the result (file or folder). Default: next to the input file, or the Downloads folder for URLs." },
          options: {
            type: "object",
            additionalProperties: { type: ["string", "number", "boolean"] },
            description:
              "Extra options: pdf_to_images {format: png|jpg, dpi: 72-600}; bank_statement_to_excel {dateOrder: dmy|mdy}; pdf_to_csv {delimiter: \",\"|\";\"}; redact_pdf {redactCategories: \"emails,phones,ids,accounts\", redactTerms: \"term1;term2\"}; unlock_pdf {password}; pdf_to_pdfa {ocr: 0|1}; detect_ai / detect_modified {locale: en|es|pt}.",
          },
          wait_seconds: { type: "integer", minimum: 0, maximum: 600, default: 55, description: "How long to wait for the result before returning the job_id." },
        },
        required: ["conversion"],
        additionalProperties: false,
      },
      annotations: { title: "Convert a file", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    {
      name: "get_conversion_result",
      title: "Check a FilexFlow conversion",
      description: "Check a conversion started by convert_file that was still running and save the result when it is ready.",
      inputSchema: {
        type: "object",
        properties: {
          job_id: { type: "string", description: "The job_id returned by convert_file." },
          output_path: { type: "string", description: "Where to save the result (file or folder). Default: the Downloads folder." },
          conversion: { type: "string", description: "Optional: the conversion id, to name the file and return text results inline." },
          wait_seconds: { type: "integer", minimum: 0, maximum: 600, default: 55 },
        },
        required: ["job_id"],
        additionalProperties: false,
      },
      annotations: { title: "Check a conversion", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    {
      name: "list_conversions",
      title: "List FilexFlow conversions",
      description: "List every conversion id with its accepted input extensions, output format, number of files, options and whether it is free without an API key.",
      inputSchema: {
        type: "object",
        properties: {
          language: { type: "string", enum: ["en", "es", "pt"], default: "en" },
          only_free: { type: "boolean", default: false },
        },
        additionalProperties: false,
      },
      annotations: { title: "List conversions", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "get_account",
      title: "FilexFlow usage and credits",
      description: "Without an API key: free conversions used and left today. With an API key: the account credit balance.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { title: "Usage and credits", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
  ];
}

const text = (t, structured, isError) => {
  const r = { content: [{ type: "text", text: t }] };
  if (structured) r.structuredContent = structured;
  if (isError) r.isError = true;
  return r;
};

function authHeaders() {
  const h = { "User-Agent": `filexflow-mcp/${VERSION} (node ${process.version}; ${clientName || "mcp"})` };
  if (KEY) h.Authorization = `Bearer ${KEY}`;
  return h;
}

async function api(method, p, body) {
  const res = await fetch(API + p, { method, headers: authHeaders(), body, signal: AbortSignal.timeout(300000) });
  return res;
}

async function apiJson(method, p, body) {
  const res = await api(method, p, body);
  let d = null;
  try { d = await res.json(); } catch { /* not JSON */ }
  return [res.status, d];
}

function apiError(status, d) {
  if (!d || typeof d !== "object") return text(`FilexFlow did not answer as expected (HTTP ${status}). Try again in a minute.`, { error: "bad_gateway", http: status }, true);
  const err = String(d.error || "error");
  let msg = [d.message, d.hint].filter(Boolean).map((s) => String(s).replace(/\.$/, "") + ".").join(" ") || err;
  if (/limit_reached|api_key_required/.test(err)) msg += ` Get an API key: ${KEYS_URL} and set FILEXFLOW_API_KEY.`;
  if (err === "invalid_api_key") msg += " Check FILEXFLOW_API_KEY.";
  if (err === "not_enough_credits") msg += " Buy credits: https://filexflow.com/pricing.html";
  const s = { error: err, http: status };
  for (const k of ["hint", "accepted_extensions", "min_files", "max_files"]) if (d[k] !== undefined) s[k] = d[k];
  return text("FilexFlow: " + msg, s, true);
}

function filenameFrom(res, fallback) {
  const cd = res.headers.get("content-disposition") || "";
  let m = cd.match(/filename\*=UTF-8''([^;]+)/i);
  if (m) return path.basename(decodeURIComponent(m[1].replace(/"/g, "")));
  m = cd.match(/filename="?([^";]+)"?/i);
  return m ? path.basename(m[1]) : fallback;
}

async function exists(p) { try { await access(p); return true; } catch { return false; } }

async function outputPath(requested, defaultDir, name) {
  let target;
  if (requested) {
    const r = path.resolve(requested.replace(/^~(?=$|[\\/])/, os.homedir()));
    let isDir = /[\\/]$/.test(requested);
    try { isDir = isDir || (await stat(r)).isDirectory(); } catch { /* new file */ }
    target = isDir ? path.join(r, name) : r;
  } else {
    target = path.join(defaultDir, name);
  }
  if (!requested || (await stat(target).catch(() => null))?.isFile()) {
    // never overwrite: add " (1)", " (2)"...
    const { dir, name: base, ext } = path.parse(target);
    let i = 1;
    let candidate = target;
    while (await exists(candidate)) candidate = path.join(dir, `${base} (${i++})${ext}`);
    target = candidate;
  }
  return target;
}

function downloadsDir() {
  const d = path.join(os.homedir(), "Downloads");
  return d;
}

async function saveResult(res, conv, requested, defaultDir, baseName, extra = {}) {
  const buf = Buffer.from(await res.arrayBuffer());
  const out = (CATALOG[conv]?.out || "bin").split(" ")[0].replace(/[^a-z]/g, "") || "bin";
  const name = filenameFrom(res, `${baseName || "filexflow-result"}.${out}`);
  const resExt = path.extname(name) || "." + out;
  const finalName = baseName && !requested
    ? (extra.input_ext && extra.input_ext.toLowerCase() === resExt.toLowerCase() ? `${baseName}-filexflow${resExt}` : `${baseName}${resExt}`)
    : name;
  delete extra.input_ext;
  const dir = (await exists(defaultDir)) ? defaultDir : os.tmpdir();
  const target = await outputPath(requested, dir, finalName);
  await writeFile(target, buf);
  let msg = `Done. Saved to: ${target} (${(buf.length / 1024).toFixed(1)} KB)`;
  if (extra.credits_charged) msg += `\nCredits charged: ${extra.credits_charged}`;
  if (extra.billing === "free") msg += `\nFree conversion. OCR, data extraction and 22 more conversions with an API key: ${KEYS_URL}`;
  if (["txt", "csv"].includes(CATALOG[conv]?.out)) {
    const t = buf.toString("utf8");
    msg += `\n\nContent${t.length > 60000 ? " (first 60000 characters)" : ""}:\n${t.slice(0, 60000)}`;
  }
  return text(msg, { status: "success", ready: true, conversion: conv, saved_to: target, bytes: buf.length, ...extra });
}

async function waitJob(jobId, conv, wait, requested, defaultDir, baseName, billing, inputExt = "") {
  const deadline = Date.now() + wait * 1000;
  let d;
  for (;;) {
    const [status, body] = await apiJson("GET", `/jobs/${encodeURIComponent(jobId)}`);
    d = body;
    if (!d || d.success !== true) return apiError(status, d);
    if (d.ready) {
      const res = await api("GET", `/jobs/${encodeURIComponent(jobId)}/download`);
      if (!res.ok) {
        let e = null;
        try { e = await res.json(); } catch { /* binary */ }
        return apiError(res.status, e);
      }
      return saveResult(res, conv, requested, defaultDir, baseName, { job_id: jobId, billing, input_ext: inputExt, ...(d.credits_charged ? { credits_charged: d.credits_charged } : {}) });
    }
    if (d.terminal) {
      return text(`FilexFlow could not convert this file: ${d.message || "the conversion failed"}${d.error_code ? ` (${d.error_code})` : ""}. Credits reserved for a failed conversion are released automatically.`, { status: d.status || "failed", error: d.error_code || "conversion_failed" }, true);
    }
    if (Date.now() + 3000 > deadline) break;
    await new Promise((r) => setTimeout(r, 3000));
  }
  return text(`Still converting (status: ${d.status || "running"}, stage: ${d.stage || "-"}). Call get_conversion_result with job_id "${jobId}"${conv ? ` and conversion "${conv}"` : ""} in a few seconds.`, { status: d.status || "running", ready: false, job_id: jobId, conversion: conv });
}

async function loadInput(p) {
  const abs = path.resolve(String(p).replace(/^~(?=$|[\\/])/, os.homedir()));
  const st = await stat(abs).catch(() => null);
  if (!st || !st.isFile()) throw new Error(`File not found: ${abs}`);
  if (st.size > MAX_BYTES) throw new Error(`The file is larger than 50 MB: ${abs}`);
  return { name: path.basename(abs), data: await readFile(abs), dir: path.dirname(abs) };
}

async function loadUrl(u) {
  if (!/^https?:\/\//i.test(u)) throw new Error(`Only http(s) URLs: ${u}`);
  const res = await fetch(u, { signal: AbortSignal.timeout(60000), redirect: "follow" });
  if (!res.ok) throw new Error(`Downloading ${u} answered HTTP ${res.status}`);
  const len = Number(res.headers.get("content-length") || 0);
  if (len > MAX_BYTES) throw new Error("The file is larger than 50 MB.");
  const data = Buffer.from(await res.arrayBuffer());
  if (data.length > MAX_BYTES) throw new Error("The file is larger than 50 MB.");
  let name = filenameFrom(res, decodeURIComponent(new URL(res.url || u).pathname.split("/").pop() || "file"));
  if (!/\.[A-Za-z0-9]{2,5}$/.test(name)) {
    const map = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx", "text/plain": "txt" };
    name += "." + (map[(res.headers.get("content-type") || "").split(";")[0].trim()] || "bin");
  }
  return { name, data, dir: null };
}

async function convertFile(a) {
  const conv = String(a.conversion || "");
  const c = CATALOG[conv];
  if (!c) return text(`Unknown conversion '${conv}'. Call list_conversions to see the ids.`, { error: "unknown_conversion" }, true);
  if (!KEY && !c.free) {
    return text(`'${conv}' needs a FilexFlow API key with credits. Create a free account and a key at ${KEYS_URL}, then set FILEXFLOW_API_KEY in this MCP server's configuration. Free conversions without a key: ${FREE.join(", ")}`, { error: "api_key_required", get_api_key: KEYS_URL }, true);
  }
  const inputs = [];
  try {
    const paths = [...(a.file_path ? [a.file_path] : []), ...(Array.isArray(a.file_paths) ? a.file_paths : [])];
    for (const p of paths) inputs.push(await loadInput(p));
    if (a.file_url) inputs.push(await loadUrl(String(a.file_url)));
  } catch (e) {
    return text(String(e.message || e), { error: "invalid_input" }, true);
  }
  if (!inputs.length) return text("Give the file as file_path (absolute path), file_paths (several) or file_url.", { error: "invalid_input" }, true);
  const [min, max] = c.files;
  if (inputs.length < min || inputs.length > max) return text(`This conversion takes ${min} to ${max} file(s); you gave ${inputs.length}.`, { error: "invalid_file_count" }, true);

  const form = new FormData();
  form.append("conversion", conv);
  for (const [k, v] of Object.entries(a.options || {})) {
    if (/^[A-Za-z][A-Za-z0-9_]{0,40}$/.test(k) && k !== "conversion" && v !== null && typeof v !== "object") form.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
  }
  for (const f of inputs) form.append(max > 1 ? "files[]" : "file", new Blob([f.data]), f.name);

  const res = await api("POST", "/convert", form);
  const defaultDir = inputs[0].dir || downloadsDir();
  const baseName = path.parse(inputs[0].name).name;
  const ctype = res.headers.get("content-type") || "";
  if (res.status === 200 && !ctype.includes("json")) {
    return saveResult(res, conv, a.output_path, defaultDir, baseName, { billing: "credits", input_ext: path.extname(inputs[0].name) });
  }
  let d = null;
  try { d = await res.json(); } catch { /* */ }
  if (!d || d.success !== true || !d.job_id) return apiError(res.status, d);
  const wait = Math.max(0, Math.min(600, Number.isInteger(a.wait_seconds) ? a.wait_seconds : 55));
  return waitJob(String(d.job_id), conv, wait, a.output_path, defaultDir, baseName, d.billing || (KEY ? "credits" : "free"), path.extname(inputs[0].name));
}

async function listConversions(a) {
  const lang = ["en", "es", "pt"].includes(a.language) ? a.language : "en";
  let rows = null;
  try {
    const [, d] = await apiJson("GET", `/conversions?lang=${lang}`);
    if (d && Array.isArray(d.conversions)) rows = d.conversions;
  } catch { /* offline: use the built-in list */ }
  if (!rows) {
    rows = Object.entries(CATALOG).map(([id, c]) => ({ id, name: c.name, free_without_key: c.free, input_extensions: !KEY && c.free_in ? c.free_in : c.in, output: c.out, min_files: c.files[0], max_files: c.files[1], options: c.options || {} }));
  }
  if (a.only_free) rows = rows.filter((r) => r.free_without_key);
  const lines = rows.map((r) => {
    const opts = r.options && Object.keys(r.options).length ? " · options: " + Object.entries(r.options).map(([k, v]) => `${k}=${v}`).join(", ") : "";
    const files = r.max_files > 1 ? ` · ${r.min_files}-${r.max_files} files` : "";
    return `- ${r.id} — ${r.name} (${(r.input_extensions || []).join(", ")} → ${r.output})${files}${opts}${r.free_without_key ? " [FREE]" : " [API key + credits]"}`;
  });
  const head = KEY ? "API key configured: every conversion works, paid with the account credits.\n" : `No API key: only [FREE] conversions work (3 a day per person, 15 MB, 25 pages). Others need FILEXFLOW_API_KEY: ${KEYS_URL}\n`;
  return text(head + lines.join("\n"), { authenticated: !!KEY, conversions: rows });
}

async function getAccount() {
  const [status, d] = await apiJson("GET", "/account");
  if (!d || d.success !== true) return apiError(status, d);
  if (d.authenticated) {
    return text(`FilexFlow account ${d.user?.email || ""}: ${d.credits} credits. Buy more: ${d.buy_credits_url || "https://filexflow.com/pricing.html"}`, { authenticated: true, credits: d.credits });
  }
  const u = d.free_usage || {};
  return text(`Free use without an API key: ${u.used_today} of ${u.limit_per_day} today, ${u.used_total} of ${u.limit_total} in total, ${u.remaining_today} left today. More with an API key: ${KEYS_URL}`, { authenticated: false, free_usage: u });
}

async function callTool(name, a) {
  switch (name) {
    case "convert_file": return convertFile(a);
    case "get_conversion_result": {
      const conv = CATALOG[a.conversion] ? a.conversion : "";
      const wait = Math.max(0, Math.min(600, Number.isInteger(a.wait_seconds) ? a.wait_seconds : 55));
      return waitJob(String(a.job_id || ""), conv, wait, a.output_path, downloadsDir(), conv ? conv.replace(/_/g, "-") : "filexflow-result", "");
    }
    case "list_conversions": return listConversions(a);
    case "get_account": return getAccount();
  }
  return null;
}

// ------------------------------------------------------------------ JSON-RPC over stdio
let clientName = "";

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
      return ok(id, { tools: toolDefinitions(), ...(modern ? { ttlMs: 3600000, cacheScope: "private" } : {}) }, modern);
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
log(`FilexFlow MCP ${VERSION} ready (${KEY ? "API key configured" : "free mode, no API key"}) → ${API}`);
