/**
 * Inventory: every `<Button>` (shadcn) and lowercase `<button>` in .tsx files.
 * Writes BUTTON_MODULE_PERMISSIONS.md (full list + deduplicated summary).
 *
 *   node scripts/scan-buttons.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
  typeof import.meta.dirname === "string"
    ? import.meta.dirname
    : path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, name.name);
    if (name.isDirectory()) {
      if (
        name.name === "node_modules" ||
        name.name === "dist" ||
        name.name === ".turbo" ||
        name.name === "coverage"
      ) {
        continue;
      }
      walk(p, out);
    } else if (name.name.endsWith(".tsx")) out.push(p);
  }
  return out;
}

function moduleLabel(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  if (rel.startsWith("apps/property-management/")) return "Property Management";
  if (rel.startsWith("apps/booking-reservation/")) return "Booking & Reservation";
  if (rel.startsWith("apps/tenant-management/")) return "Tenant & Customer";
  if (rel.startsWith("apps/maintenance-service/")) return "Maintenance & Service";
  if (rel.startsWith("apps/communication-notification/"))
    return "Communication & Notification";
  if (rel.startsWith("apps/analytics-reporting/")) return "Analytics & Reporting";
  if (rel.startsWith("apps/admin-host/")) return "Admin Host";
  if (rel.startsWith("apps/customer-app/")) return "Customer Portal";
  if (rel.startsWith("packages/document-manager/")) return "Document Management";
  if (rel.startsWith("packages/auth-ui/")) return "Authentication (Auth UI)";
  if (rel.startsWith("packages/lease-pdf/")) return "Tenant & Customer (Lease PDF)";
  if (rel.startsWith("packages/ui/")) return "Shared UI (@repo/ui)";
  if (rel.startsWith("packages/")) return "Shared Package";
  return "Other";
}

function stripCommentsForScan(src) {
  return src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ");
}

function findOpenTagEnd(src, start, tagName) {
  if (src.slice(start, start + tagName.length) !== tagName) return -1;
  let i = start + tagName.length;
  let inQuote = null;
  let escape = false;
  let brace = 0;

  while (i < src.length) {
    const c = src[i];

    if (inQuote) {
      if (escape) {
        escape = false;
        i++;
        continue;
      }
      if (c === "\\") {
        escape = true;
        i++;
        continue;
      }
      if (c === inQuote) inQuote = null;
      i++;
      continue;
    }

    if (c === '"' || c === "'" || c === "`") {
      inQuote = c;
      i++;
      continue;
    }

    if (c === "{") {
      brace++;
      i++;
      continue;
    }
    if (c === "}") {
      brace = Math.max(0, brace - 1);
      i++;
      continue;
    }

    if (brace === 0) {
      if (c === "/" && src[i + 1] === ">") return i + 2;
      if (c === ">") return i + 1;
    }
    i++;
  }
  return -1;
}

/** `name="..."` or `name={'...'}` / `name={"..."}` */
function extractQuotedAttr(openTag, name) {
  const re = new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i");
  const m1 = openTag.match(re);
  if (m1) return m1[1].trim();
  const m2 = openTag.match(
    new RegExp(`${name}\\s*=\\{\\s*["']([^"']+)["']\\s*\\}`, "i"),
  );
  if (m2) return m2[1].trim();
  return null;
}

function removeBalancedBraces(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    if (s[i] === "{") {
      let d = 1;
      i++;
      while (i < s.length && d > 0) {
        if (s[i] === "{") d++;
        else if (s[i] === "}") d--;
        i++;
      }
      out += " ";
      continue;
    }
    out += s[i];
    i++;
  }
  return out;
}

function stripHtmlTags(s) {
  return s.replace(/<[^>]+>/g, " ");
}

function collapseWs(s) {
  return s.replace(/\s+/g, " ").trim();
}

function sanitizeLabel(t) {
  if (t == null || t === "") return t;
  let s = String(t).replace(/\(\s*\)/g, " ");
  s = collapseWs(s);
  return s;
}

function looksLikeUtilityClassString(s) {
  if (!s) return true;
  const t = s.trim();
  if (t.length > 100) return true;
  if (/^(absolute|relative|fixed|sticky|flex|grid|inline|block)\s/i.test(t)) return true;
  if (/\b(shrink|grow|opacity|inset|rounded|translate|shadow|line-clamp)-/.test(t)) return true;
  if (/^(mr|ml|mt|mb|ms|me|gap|p|m|px|py|pt|pb|pl|pr|size|h|w|min|max)-[\w[\]./%+-]+$/i.test(t))
    return true;
  if (/text-\[|bg-\[|border-\[|w-\[|h-\[/.test(t)) return true;
  if ((t.match(/-/g) || []).length >= 4 && !/[.!?]/.test(t)) return true;
  if (/\b(sm:|md:|lg:|xl:|2xl:)/.test(t)) return true;
  if (
    /\b[a-z]{2,}-[\w[\].%+]+(?:\s+[a-z]{2,}-[\w[\].%+]+){1,}/i.test(t) &&
    !/\b(the|and|for|you|not|are|our|per|day|use|pay|tax)\b/i.test(t)
  ) {
    return true;
  }
  return false;
}

function isJunkLabel(t) {
  if (!t || t.length < 2) return true;
  const u = t.trim();
  if (looksLikeUtilityClassString(t)) return true;
  if (/^[`'")\].:;|>{}%]+$/.test(u)) return true;
  if (/null\}|undefined\}|\)\s*:\s*null/.test(u)) return true;
  if (/^\W+$/.test(u)) return true;
  if (/^[·•…]{1,4}$/.test(u)) return true;
  if (/^\d+\+?$/.test(u)) return true;
  if (/^(you|here|ok|no|yes|n\/a)$/i.test(u)) return true;
  if (u.length < 50 && /[`$]/.test(u) && /[{}]/.test(u)) return true;
  if (/className=|loading=|src=|alt=/.test(u)) return true;
  return false;
}

/**
 * String literals inside JSX (including inside `{ternary}` children).
 * Tags are stripped first so `className="..."` is removed; remaining quotes
 * are mostly UI copy. Skip literals that belong to `className` / `cn(`.
 */
function pickStringLiteralLabel(inner) {
  const flat = stripHtmlTags(inner);
  const strings = [];
  const re = /["']([^"'\\]{0,200})["']/g;
  let m;
  while ((m = re.exec(flat)) !== null) {
    const t = m[1].trim();
    const start = m.index;
    if (t.length < 2) continue;
    if (/^#[0-9a-fA-F]{3,8}$/.test(t)) continue;
    if (/^[\d.]+$/.test(t)) continue;
    if (/^\d+\+?$/.test(t)) continue;
    if (/^[\w.-]*\/[\w.-]*$/.test(t) && t.length < 30) continue;
    if (looksLikeUtilityClassString(t)) continue;
    if (/^(flex|grid|block|inline)$/i.test(t)) continue;
    const ctx = flat.slice(Math.max(0, start - 90), start);
    if (/className\s*=\s*\{?\s*$/i.test(ctx)) continue;
    if (/cn\s*\(\s*$/i.test(ctx)) continue;
    if (/variant\s*=\s*["']\s*$/i.test(ctx)) continue;
    strings.push(t);
  }
  if (strings.length === 0) return null;
  strings.sort((a, b) => {
    const score = (x) => (x.includes(" ") ? 500 : 0) + Math.min(x.length, 200);
    return score(b) - score(a);
  });
  return strings[0];
}

function literalTextFromInner(inner) {
  const noBraces = removeBalancedBraces(inner);
  const t = collapseWs(stripHtmlTags(noBraces));
  return t;
}

/** Static `to="/path"` on a child Link (best-effort). */
function extractNavigatePath(inner) {
  const m = inner.match(/\bto=["']([^"']+)["']/);
  return m ? m[1].trim() : null;
}

function suggestPermission(openTag, inner) {
  const aria = extractQuotedAttr(openTag, "aria-label");
  if (aria) return sanitizeLabel(aria);
  const title = extractQuotedAttr(openTag, "title");
  if (title) return sanitizeLabel(title);

  if (/asChild/.test(openTag)) {
    const t = literalTextFromInner(inner);
    if (t && !isJunkLabel(t)) return sanitizeLabel(`Navigate: ${t}`);
    const lit = pickStringLiteralLabel(inner);
    if (lit && !isJunkLabel(lit)) return sanitizeLabel(`Navigate: ${lit}`);
    const pathHint = extractNavigatePath(inner);
    if (pathHint) return sanitizeLabel(`Navigate → ${pathHint}`);
    return "Navigate (link as child)";
  }

  let t = literalTextFromInner(inner);
  if (!t || isJunkLabel(t)) {
    const lit = pickStringLiteralLabel(inner);
    if (lit && !isJunkLabel(lit)) t = lit;
  }
  if (t && !isJunkLabel(t)) return sanitizeLabel(t);

  if (/type\s*=\s*["']submit["']/i.test(openTag)) return "Submit form";

  return "Unlabeled button (see source file)";
}

function splitButtons(src, tagName) {
  const results = [];
  let searchFrom = 0;
  while (true) {
    const start = src.indexOf(tagName, searchFrom);
    if (start === -1) break;
    const afterOpen = findOpenTagEnd(src, start, tagName);
    if (afterOpen === -1) {
      searchFrom = start + tagName.length;
      continue;
    }

    const openTag = src.slice(start, afterOpen);
    const closeTag = tagName === "<Button" ? "</Button>" : "</button>";

    if (openTag.trim().endsWith("/>")) {
      results.push({ openTag: openTag.trim(), inner: "" });
      searchFrom = afterOpen;
      continue;
    }

    const close = src.indexOf(closeTag, afterOpen);
    if (close === -1) {
      results.push({ openTag: openTag.trim(), inner: "" });
      searchFrom = afterOpen;
      continue;
    }
    const inner = src.slice(afterOpen, close);
    results.push({ openTag: openTag.trim(), inner });
    searchFrom = close + closeTag.length;
  }
  return results;
}

const files = walk(ROOT);
const rows = [];

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");
  const src = stripCommentsForScan(raw);
  const mod = moduleLabel(file);

  if (src.includes("<Button")) {
    for (const ch of splitButtons(src, "<Button")) {
      rows.push({ mod, perm: suggestPermission(ch.openTag, ch.inner) });
    }
  }
  if (src.includes("<button")) {
    for (const ch of splitButtons(src, "<button")) {
      rows.push({ mod, perm: suggestPermission(ch.openTag, ch.inner) });
    }
  }
}

rows.sort((a, b) => {
  const c = a.mod.localeCompare(b.mod);
  if (c !== 0) return c;
  return a.perm.localeCompare(b.perm);
});

const esc = (s) =>
  String(s)
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const distinctMap = new Map();
for (const r of rows) {
  const k = `${r.mod}\u0001${r.perm}`;
  distinctMap.set(k, (distinctMap.get(k) || 0) + 1);
}
const distinctRows = [...distinctMap.entries()]
  .map(([k, n]) => {
    const sep = k.indexOf("\u0001");
    return { mod: k.slice(0, sep), perm: k.slice(sep + 1), n };
  })
  .sort((a, b) => {
    const c = a.mod.localeCompare(b.mod);
    if (c !== 0) return c;
    const d = a.perm.localeCompare(b.perm);
    if (d !== 0) return d;
    return b.n - a.n;
  });

const today = new Date().toISOString().slice(0, 10);

let md = `# Admin & apps: buttons by module and suggested permission

Auto-generated (${today}) via \`node scripts/scan-buttons.mjs\`.

## How to read this

| Column | Meaning |
| --- | --- |
| **Module name** | Product area (aligned with \`MODULE_NAV_ITEMS\` in \`apps/admin-host/src/modules/module-registry.tsx\` where applicable). |
| **Permission name** | Suggested capability label from \`aria-label\`, \`title\`, visible text, string literals (after stripping JSX \`{...}\` blocks), or a short fallback. |

Admin **routes** are module-gated (\`ModuleId\` in \`apps/admin-host/src/modules/module-ids.ts\`). Row menus often use \`DropdownMenuItem\` instead of \`<Button>\` — not listed here.

## Full inventory (${rows.length} controls)

| Module name | Permission name |
| --- | --- |
`;

for (const r of rows) {
  md += `| ${esc(r.mod)} | ${esc(r.perm)} |\n`;
}

md += `
## Distinct capabilities (${distinctRows.length} unique labels)

Same two columns as above, with **Occurrences** so repeated controls (pagination, calendar days, icon triggers) are easier to scan.

| Module name | Permission name | Occurrences |
| --- | --- | ---: |
`;

for (const r of distinctRows) {
  md += `| ${esc(r.mod)} | ${esc(r.perm)} | ${r.n} |\n`;
}

md += `
---
Regenerate: \`node scripts/scan-buttons.mjs\` (from \`property-management-frontend\`).
`;

const outPath = path.join(ROOT, "BUTTON_MODULE_PERMISSIONS.md");
fs.writeFileSync(outPath, md, "utf8");
console.log(
  `Wrote ${rows.length} rows (${distinctRows.length} distinct) to ${path.relative(ROOT, outPath)}`,
);
