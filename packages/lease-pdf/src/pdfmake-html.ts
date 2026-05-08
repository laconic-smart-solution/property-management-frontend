/// <reference types="vite/client" />
import type {
  Content,
  Margins,
  TDocumentDefinitions,
  TFontDictionary,
} from "pdfmake/interfaces";
import htmlToPdfmake from "html-to-pdfmake";
import importedPdfMake from "pdfmake/build/pdfmake";
/** Roboto glyphs bundled with pdfMake (billing / legacy). */
import vfsFonts from "pdfmake/build/vfs_fonts";

import dejavuSansBoldObliqueUrl from "../fonts/DejaVuSans-BoldOblique.ttf?url";
import dejavuSansBoldUrl from "../fonts/DejaVuSans-Bold.ttf?url";
import dejavuSansObliqueUrl from "../fonts/DejaVuSans-Oblique.ttf?url";
import dejavuSansUrl from "../fonts/DejaVuSans.ttf?url";
import dejavuSerifBoldItalicUrl from "../fonts/DejaVuSerif-BoldItalic.ttf?url";
import dejavuSerifBoldUrl from "../fonts/DejaVuSerif-Bold.ttf?url";
import dejavuSerifItalicUrl from "../fonts/DejaVuSerif-Italic.ttf?url";
import dejavuSerifUrl from "../fonts/DejaVuSerif.ttf?url";

type BrowserPdfMake = {
  vfs?: Record<string, string>;
  fonts?: TFontDictionary;
  createPdf(doc: TDocumentDefinitions): {
    getBlob(cb: (blob: Blob) => void): void;
    download(filename?: string): void;
  };
};

const pdfMakeBrowser = importedPdfMake as unknown as BrowserPdfMake;

/** Committed alongside this module (Deja Vu — Bitstream Vera license). */
const DEJAVU_ASSET_NAMES = [
  "DejaVuSans.ttf",
  "DejaVuSans-Bold.ttf",
  "DejaVuSans-Oblique.ttf",
  "DejaVuSans-BoldOblique.ttf",
  "DejaVuSerif.ttf",
  "DejaVuSerif-Bold.ttf",
  "DejaVuSerif-Italic.ttf",
  "DejaVuSerif-BoldItalic.ttf",
] as const;

/** Resolved by Vite to real asset URLs (avoids broken `import.meta.url` fetches in workspace prebundle). */
const DEJAVU_FETCH_URL: Record<(typeof DEJAVU_ASSET_NAMES)[number], string> = {
  "DejaVuSans.ttf": dejavuSansUrl,
  "DejaVuSans-Bold.ttf": dejavuSansBoldUrl,
  "DejaVuSans-Oblique.ttf": dejavuSansObliqueUrl,
  "DejaVuSans-BoldOblique.ttf": dejavuSansBoldObliqueUrl,
  "DejaVuSerif.ttf": dejavuSerifUrl,
  "DejaVuSerif-Bold.ttf": dejavuSerifBoldUrl,
  "DejaVuSerif-Italic.ttf": dejavuSerifItalicUrl,
  "DejaVuSerif-BoldItalic.ttf": dejavuSerifBoldItalicUrl,
};

const ROBOTO_FACE: NonNullable<TFontDictionary[string]> = {
  normal: "Roboto-Regular.ttf",
  bold: "Roboto-Medium.ttf",
  italics: "Roboto-Italic.ttf",
  bolditalics: "Roboto-MediumItalic.ttf",
};

const DEJAVU_SANS: NonNullable<TFontDictionary[string]> = {
  normal: "DejaVuSans.ttf",
  bold: "DejaVuSans-Bold.ttf",
  italics: "DejaVuSans-Oblique.ttf",
  bolditalics: "DejaVuSans-BoldOblique.ttf",
};

const DEJAVU_SERIF: NonNullable<TFontDictionary[string]> = {
  normal: "DejaVuSerif.ttf",
  bold: "DejaVuSerif-Bold.ttf",
  italics: "DejaVuSerif-Italic.ttf",
  bolditalics: "DejaVuSerif-BoldItalic.ttf",
};

function attachRobotoVfs(): void {
  if (!pdfMakeBrowser.vfs || Object.keys(pdfMakeBrowser.vfs).length === 0) {
    pdfMakeBrowser.vfs = vfsFonts as unknown as Record<string, string>;
  }
}

attachRobotoVfs();

let fontHydratePromise: Promise<void> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

/**
 * Loads DejaVu Sans/Serif into vfs + registers pdfMake font stacks (closes gap vs Arial/Times in the UI).
 */
function ensureDejaVuFontsLoaded(): Promise<void> {
  if (fontHydratePromise) return fontHydratePromise;

  fontHydratePromise = (async () => {
    try {
      const vfs: Record<string, string> = { ...(pdfMakeBrowser.vfs ?? {}) };

      await Promise.all(
        DEJAVU_ASSET_NAMES.map(async (filename) => {
          if (vfs[filename]) return;
          const assetUrl = DEJAVU_FETCH_URL[filename];
          const res = await fetch(assetUrl);
          if (!res.ok) {
            throw new Error(
              `[lease-pdf] Font fetch failed "${filename}" (${res.status}) url=${assetUrl}`,
            );
          }
          const buf = await res.arrayBuffer();
          vfs[filename] = arrayBufferToBase64(buf);
        }),
      );

      pdfMakeBrowser.vfs = vfs;
      pdfMakeBrowser.fonts = {
        Roboto: ROBOTO_FACE,
        DejaVuSans: DEJAVU_SANS,
        DejaVuSerif: DEJAVU_SERIF,
      };
    } catch (e) {
      fontHydratePromise = null;
      throw e;
    }
  })();

  return fontHydratePromise;
}

const pageMargins: Margins = [48, 52, 48, 52];

/** Align loosely with Tailwind-rich-text spacing; preserve inline TipTap colours via html-to-pdfmake. */
const defaultHtmlToPdfStyles: Record<string, Record<string, unknown>> = {
  p: { margin: [0, 0, 0, 5] as Margins },
  h1: { fontSize: 16, bold: true, margin: [0, 6, 0, 4] as Margins },
  h2: { fontSize: 15, bold: true, margin: [0, 5, 0, 4] as Margins },
  h3: { fontSize: 14, bold: true, margin: [0, 4, 0, 3] as Margins },
  ul: { marginBottom: 5, marginLeft: 10 },
  ol: { marginBottom: 5, marginLeft: 10 },
  li: { marginBottom: 3 },
  b: { bold: true },
  strong: { bold: true },
  i: { italics: true },
  em: { italics: true },
  mark: {
    fillColor: "#fef08a",
  },
  a: { color: "#2563eb", decoration: "underline" },
  blockquote: {
    italics: true,
    color: "#374151",
    margin: [0, 4, 0, 8] as Margins,
  },
};

/** Map stacks from TipTap/CSS to pdfMake font keys we actually ship. */
function mapCssFontStackToPdfFamily(raw: string | undefined): string {
  const t = (raw ?? "").replace(/["']/g, "").trim().toLowerCase();
  if (!t || t === "inherit") {
    return "DejaVuSans";
  }
  if (t.includes("times new roman")) {
    return "DejaVuSerif";
  }
  if (/\btimes\b/.test(t) && !t.includes("sans")) {
    return "DejaVuSerif";
  }
  const hasSansSerif = t.includes("sans-serif");
  const hasSerifToken = /\bserif\b/.test(t);
  if (hasSerifToken && !hasSansSerif) {
    return "DejaVuSerif";
  }
  if (
    t.includes("georgia") ||
    t.includes("garamond") ||
    t.includes("cambria") ||
    t.includes("book antiqua")
  ) {
    return "DejaVuSerif";
  }
  return "DejaVuSans";
}

function normalizePdfFonts(node: unknown): void {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) {
    for (const x of node) normalizePdfFonts(x);
    return;
  }
  if (typeof node !== "object") return;

  const o = node as Record<string, unknown>;
  if (typeof o.font === "string" && o.font.length > 0) {
    const mapped =
      o.font === "Roboto" || o.font === "Helvetica" || o.font === "Calibri"
        ? "DejaVuSans"
        : mapCssFontStackToPdfFamily(o.font);
    o.font = mapped;
  }
  for (const k of Object.keys(o)) {
    normalizePdfFonts(o[k]);
  }
}

function buildDocDefinition(converted: Content): TDocumentDefinitions {
  const doc: TDocumentDefinitions = {
    pageSize: "A4",
    pageMargins,
    content: converted,
    defaultStyle: {
      fontSize: 11,
      font: "DejaVuSans",
      lineHeight: 1.45,
      color: "#111827",
    },
  };
  normalizePdfFonts(doc.content);
  return doc;
}

/** Vector PDF (real text): selectable; DejaVu approximates Arial / Times stacks from TipTap. */
export async function renderHtmlFragmentToSelectablePdfBlob(
  htmlFragment: string,
): Promise<Blob> {
  if (typeof window === "undefined") {
    throw new Error("Selectable PDF generation requires a browser environment.");
  }

  await ensureDejaVuFontsLoaded();

  const normalized = htmlFragment.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "").trim();

  const converted = htmlToPdfmake(normalized, {
    defaultStyles: defaultHtmlToPdfStyles,
    removeExtraBlanks: true,
    tableAutoSize: true,
  });

  const docDefinition = buildDocDefinition(converted);

  return await new Promise((resolve, reject) => {
    try {
      pdfMakeBrowser.createPdf(docDefinition).getBlob((blob: Blob) => resolve(blob));
    } catch (e) {
      reject(e);
    }
  });
}

export async function downloadSelectableHtmlPdf(
  htmlFragment: string,
  filename: string,
): Promise<void> {
  if (typeof window === "undefined") {
    throw new Error("Selectable PDF download requires a browser environment.");
  }

  await ensureDejaVuFontsLoaded();

  const normalized = htmlFragment.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "").trim();

  const converted = htmlToPdfmake(normalized, {
    defaultStyles: defaultHtmlToPdfStyles,
    removeExtraBlanks: true,
    tableAutoSize: true,
  });

  const docDefinition = buildDocDefinition(converted);

  pdfMakeBrowser.createPdf(docDefinition).download(filename);
}
