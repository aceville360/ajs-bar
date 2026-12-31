/*
 * Dependency-free local preview server + quote endpoint.
 *   npm start          → http://127.0.0.1:4173
 *   PORT=8080 npm start
 *
 * On-site quote requests POST to /api/quote and append to leads/quotes.jsonl.
 * For a public deployment on static hosting, point JA_CONFIG.quoteEndpoint at
 * your form function, or leave it as-is to use the WhatsApp handoff fallback.
 */
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { appendFile, mkdir, readFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "127.0.0.1";
const LEADS_DIR = path.join(ROOT, "leads");
const LEADS_FILE = path.join(LEADS_DIR, "quotes.jsonl");
const MAX_BODY_BYTES = 32 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon"
};

const EVENT_TYPES = new Set([
  "Weddings & Kwanjula",
  "Corporate Event or Launch",
  "Private Party or Birthday",
  "Brand Activation",
  "Other Celebration"
]);
const BAR_STYLES = new Set([
  "The Signature Bar",
  "The Garden Bar",
  "The Bartender's Station",
  "The Full Takeover",
  "Not sure yet — guide me"
]);

function securityHeaders(contentType) {
  return {
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  };
}

function sendJSON(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    ...securityHeaders("application/json; charset=utf-8"),
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store"
  });
  res.end(payload);
}

function publicFileFor(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;
  if (decoded === "/" || decoded === "/index.html") return path.join(ROOT, "index.html");
  const relative = decoded.replace(/^\/+/, "");
  if (!relative.startsWith("assets/")) return null;
  const absolute = path.resolve(ROOT, relative);
  const assetsRoot = path.resolve(ROOT, "assets") + path.sep;
  return absolute.startsWith(assetsRoot) ? absolute : null;
}

async function readJsonBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Payload too large");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    const error = new Error("Invalid JSON");
    error.status = 400;
    throw error;
  }
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validateQuote(raw) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const data = {
    fullName: clean(raw.fullName, 120),
    phone: clean(raw.phone, 40),
    email: clean(raw.email, 160),
    eventDate: clean(raw.eventDate, 10),
    eventType: clean(raw.eventType, 80),
    location: clean(raw.location, 180),
    barStyle: clean(raw.barStyle, 80),
    notes: clean(raw.notes, 800),
    guestCount: Number(raw.guestCount)
  };
  const errors = [];
  if (raw.website) errors.push("website");
  if (data.fullName.length < 2) errors.push("fullName");
  const phoneDigits = data.phone.replace(/\D/g, "");
  if (!/^[+\d][\d\s().-]{5,}$/.test(data.phone) || phoneDigits.length < 7 || phoneDigits.length > 15) errors.push("phone");
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.push("email");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.eventDate)) errors.push("eventDate");
  if (data.eventDate) {
    const [year, month, day] = data.eventDate.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day ||
      data.eventDate < today
    ) errors.push("eventDate");
  }
  if (!EVENT_TYPES.has(data.eventType)) errors.push("eventType");
  if (!Number.isInteger(data.guestCount) || data.guestCount < 1 || data.guestCount > 5000) errors.push("guestCount");
  if (data.location.length < 2) errors.push("location");
  if (!BAR_STYLES.has(data.barStyle)) errors.push("barStyle");
  if (data.notes.length > 800) errors.push("notes");
  return { data, errors: [...new Set(errors)] };
}

async function handleQuote(req, res) {
  try {
    const raw = await readJsonBody(req);
    const { data, errors } = validateQuote(raw);
    if (errors.length) {
      sendJSON(res, 422, { ok: false, error: "Please check the highlighted fields.", fields: errors });
      return;
    }
    const record = {
      id: `quote_${Date.now().toString(36)}_${randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
      status: "new",
      source: "website",
      ...data
    };
    await mkdir(LEADS_DIR, { recursive: true });
    await appendFile(LEADS_FILE, `${JSON.stringify(record)}\n`, { encoding: "utf8", mode: 0o600 });
    sendJSON(res, 201, { ok: true, id: record.id });
  } catch (error) {
    const status = error.status || 500;
    if (status >= 500) console.error("Quote request could not be saved:", error);
    sendJSON(res, status, { ok: false, error: status === 413 ? "Request is too large." : "Could not process the request." });
  }
}

async function handleStatic(req, res, pathname) {
  const filePath = publicFileFor(pathname);
  if (!filePath) {
    res.writeHead(404, { ...securityHeaders("text/plain; charset=utf-8") });
    res.end("Not found");
    return;
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("Not a file");
    const contents = await readFile(filePath);
    const contentType = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      ...securityHeaders(contentType),
      "Content-Length": contents.length,
      "Cache-Control": "no-cache"
    });
    if (req.method === "HEAD") res.end();
    else res.end(contents);
  } catch {
    res.writeHead(404, { ...securityHeaders("text/plain; charset=utf-8") });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  } catch {
    res.writeHead(400, { ...securityHeaders("text/plain; charset=utf-8") });
    res.end("Bad request");
    return;
  }

  if (url.pathname === "/api/health" && req.method === "GET") {
    sendJSON(res, 200, { ok: true, service: "julius-atukunda-preview" });
    return;
  }
  if (url.pathname === "/api/quote") {
    if (req.method !== "POST") {
      res.writeHead(405, { ...securityHeaders("application/json; charset=utf-8"), Allow: "POST" });
      res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
      return;
    }
    await handleQuote(req, res);
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { ...securityHeaders("text/plain; charset=utf-8"), Allow: "GET, HEAD, POST" });
    res.end("Method not allowed");
    return;
  }
  await handleStatic(req, res, url.pathname);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Try: PORT=4174 npm start`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Julius Atukunda preview → http://${HOST}:${PORT}`);
  console.log(`Quote inbox → ${path.relative(ROOT, LEADS_FILE)}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
