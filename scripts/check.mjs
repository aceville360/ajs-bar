/*
 * Static integrity checks — no browser or dependency required.
 * Run with: npm run check
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => readFileSync(path.join(ROOT, relative), "utf8");
const exists = (relative) => existsSync(path.join(ROOT, relative));
const issues = [];
const warnings = [];
const checks = [];

function check(condition, message) {
  if (condition) checks.push(message);
  else issues.push(message);
}

const html = read("index.html");
const css = read("assets/styles.css");
const app = read("assets/app.js");

/* Config and menu parse correctly */
const sandbox = { window: {} };
vm.runInNewContext(read("assets/content.js"), sandbox, { filename: "assets/content.js" });
const config = sandbox.window.JA_CONFIG;
check(Boolean(config), "content.js defines window.JA_CONFIG");
const menu = JSON.parse(read("assets/data/menu.json"));
check(Array.isArray(menu.items) && menu.items.length > 0, "menu.json has items");
check(Array.isArray(menu.categories) && menu.categories.length > 0, "menu.json has categories");
for (const item of menu.items || []) {
  check(Boolean(item.id && item.name && item.category && Array.isArray(item.ingredients) && item.ingredients.length), `menu item is complete: ${item.id || "?"}`);
  check((menu.categories || []).some((category) => category.id === item.category), `menu category exists: ${item.category}`);
}

/* Supplied asset coverage */
const expectedSlots = Array.from({ length: 12 }, (_, index) => `PHOTO_${String(index + 1).padStart(2, "0")}`);
check(config && config.photoSlots && expectedSlots.every((slot) => config.photoSlots[slot]?.src), "content.js defines PHOTO_01–PHOTO_12");
for (const slot of expectedSlots) {
  check(html.includes(`data-photo-slot="${slot}"`), `index.html uses ${slot}`);
  check(Boolean(config.photoSlots?.[slot]) && exists(config.photoSlots[slot].src), `${slot} file exists`);
}
for (const trustImage of ["trust-bars.jpg", "trust-glassware.jpg", "trust-menu.jpg", "trust-mixologists.jpg"]) {
  check(html.includes(`assets/images/${trustImage}`) && exists(`assets/images/${trustImage}`), `trust strip image exists: ${trustImage}`);
}
check(Boolean(config.logo?.mark) && exists(config.logo.mark), "official AJ's Bar mark exists");
check(Boolean(config.logo?.full) && exists(config.logo.full), "official AJ's Bar full logo exists");
check(html.includes("data-logo-mark") && html.includes("data-logo-full"), "logo assets are wired into the page");
check(Boolean(menu.menuName) && menu.menuName.includes("AJ's Bar"), "menu is labelled as the AJ's Bar house menu");
for (const item of menu.items || []) {
  check(Boolean(item.image) && exists(item.image), `menu image exists: ${item.id || "?"}`);
  check(Boolean(item.alt && item.alt.length > 8), `menu image has alt text: ${item.id || "?"}`);
}
check(config.whatsappNumber === "256779858462", "WhatsApp number matches +256779858462");

/* Required navigation, flow and section IDs */
const navLabels = ["Home", "Services", "Bars &amp; Setup", "Cocktails", "About", "Request a quote"];
for (const label of navLabels) check(html.includes(label), `navigation contains “${label.replace("&amp;", "&")}”`);
const sectionIds = ["home", "standard", "services", "bars", "cocktails", "about", "process", "quote"];
for (const id of sectionIds) check(new RegExp(`<section[^>]+id="${id}"`).test(html), `section #${id} exists`);
const positions = sectionIds.map((id) => html.indexOf(`id="${id}"`));
check(positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1])), "sections follow the requested order");

/* Core conversion and content requirements */
const requiredCopy = [
  "Bespoke mobile bar",
  "craft mixology",
  "in Kampala",
  "full turnkey",
  "Custom mobile bars",
  "Glassware &amp; ice",
  "Signature menus",
  "Trained mixologists",
  "Weddings &amp; Kwanjula",
  "Corporate Events &amp; Launches",
  "Private Parties &amp; Birthdays",
  "Custom Brand Activations",
  "Tell us about your event",
  "We design your custom bar &amp; menu",
  "We arrive, set up &amp; pour",
  "Request a quote",
  "WhatsApp Quick Quote",
  "Send via WhatsApp"
];
for (const copy of requiredCopy) check(html.includes(copy), `required copy present: “${copy.replaceAll("&amp;", "&")}”`);

/* Form fields */
for (const id of ["fullName", "phone", "email", "eventDate", "eventType", "guestCount", "location", "barStyle", "notes"]) {
  check(new RegExp(`(?:name|id)="${id}"`).test(html), `form field exists: ${id}`);
}
check(html.includes('id="quoteForm"') && config.quoteEndpoint === "api/quote", "quote form exists and its endpoint is configured in content.js");
check(html.includes('data-whatsapp-quick'), "WhatsApp quick-quote link is present");

/* Setup tabs and panels */
for (let index = 0; index < 4; index++) {
  check(html.includes(`id="setup-tab-${index}"`), `setup tab ${index} exists`);
  check(html.includes(`id="setup-panel-${index}"`), `setup panel ${index} exists`);
  check(html.includes(`aria-controls="setup-panel-${index}"`), `setup tab ${index} is wired to its panel`);
}

/* Pricing rule — guard against obviously public price figures */
const pricingPattern = /(?:[$£€]\s?\d|\b(?:UGX|USD|GBP|EUR)\s?\d|\b\d[\d,.]*\s*(?:UGX|USD|per\s+(?:person|guest|head))\b)/i;
check(!pricingPattern.test(html), "no public price figures or currencies are shown");
check(html.includes("No public price lists"), "quote-only pricing message is present");

/* Internal anchors, local assets, fonts and scripts */
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
check(duplicateIds.length === 0, `no duplicate HTML ids${duplicateIds.length ? `: ${duplicateIds.join(", ")}` : ""}`);
const hashLinks = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]).filter(Boolean);
const missingTargets = [...new Set(hashLinks.filter((id) => !ids.includes(id)))];
check(missingTargets.length === 0, `all internal anchor targets exist${missingTargets.length ? `: ${missingTargets.join(", ")}` : ""}`);

const assetRefs = [...html.matchAll(/(?:src|href)="(assets\/[^"?#]+)"/g)].map((match) => match[1]);
const missingAssets = [...new Set(assetRefs.filter((ref) => !exists(ref)))];
check(missingAssets.length === 0, `all referenced asset files exist${missingAssets.length ? `: ${missingAssets.join(", ")}` : ""}`);
const fontRefs = [...read("assets/fonts.css").matchAll(/url\('fonts\/([^']+)'\)/g)].map((match) => `assets/fonts/${match[1]}`);
check(fontRefs.length >= 6 && fontRefs.every(exists), "all self-hosted fonts exist");
check(!/<script[^>]+src="https?:/i.test(html), "no external runtime scripts");
check(!/fonts\.googleapis|fonts\.gstatic|cdn\.tailwind|unpkg\.com|cdn\.jsdelivr/i.test(html), "no external CDN or font dependencies");

/* Static file security boundary in the preview server */
const server = read("server.mjs");
check(server.includes("publicFileFor") && server.includes('startsWith("assets/")'), "preview server limits static files to page + assets");
check(server.includes("/api/quote") && server.includes("quotes.jsonl"), "preview server includes the quote inbox");

/* Required deliverable docs and CSV consistency */
for (const file of ["README.md", "social/social-media-blueprint.md", "social/review-queue-template.csv", "leads/.gitkeep"]) {
  check(exists(file), `deliverable exists: ${file}`);
}
const blueprint = read("social/social-media-blueprint.md");
for (const role of ["Content Strategist", "Copy & Hashtag Agent", "Approval & Publisher", "No auto-approval"]) {
  check(blueprint.includes(role), `blueprint covers: ${role}`);
}
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (char !== "\r") field += char;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((cells) => cells.some((cell) => cell.trim()));
}
const csv = parseCSV(read("social/review-queue-template.csv"));
check(csv.length === 4, "review queue has a header + three sample rows");
check(new Set(csv.map((row) => row.length)).size === 1, "review queue CSV columns align");
check(csv[0].includes("approval_status") && csv[0].includes("published_at") && csv[0].includes("asset_status"), "review queue includes approval, asset and publishing columns");
check(csv.slice(1).every((row) => row[csv[0].indexOf("approval_status")] === "Needs review"), "sample rows require human review");

/* Intentional go-live reminders, not failures */
if (!config.socials?.instagram || !config.socials?.tiktok) warnings.push("Instagram and/or TikTok URL is still a placeholder in assets/content.js.");

console.log(`\nAJ's Bar site check — ${checks.length} passed, ${issues.length} failed, ${warnings.length} go-live reminder(s)\n`);
if (issues.length) {
  console.log("FAIL");
  issues.forEach((issue) => console.log(`  ✗ ${issue}`));
}
if (warnings.length) {
  console.log("GO-LIVE REMINDERS");
  warnings.forEach((warning) => console.log(`  ! ${warning}`));
}
if (!issues.length) console.log("PASS — structure, content model, local assets, menu data and docs are consistent.");
console.log("");
process.exitCode = issues.length ? 1 : 0;
