// Turns an uploaded file into short passages that each know where they came from.
import { inflateRawSync } from "node:zlib";
import mammoth from "mammoth";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { HttpError } from "../../utils/http.js";

export const MAX_PAGES = 100;
export const MAX_CHARS = 120_000;
const CHUNK_CHARS = 1500;
const MAX_UNZIPPED = 50 * 1024 * 1024;

const refuse = (message) => {
  throw new HttpError(400, message);
};

// A DOCX is a zip. One that unpacks to something huge would exhaust the server's memory.
// The sizes written in a zip can lie, so each entry is unpacked, stopping at the ceiling.
export const unzippedSize = (buffer) => {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0 || end + 22 > buffer.length) return Infinity;
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    if (at + 46 > buffer.length || buffer.readUInt32LE(at) !== 0x02014b50) return Infinity;
    const method = buffer.readUInt16LE(at + 10);
    const packed = buffer.readUInt32LE(at + 20);
    const local = buffer.readUInt32LE(at + 42);
    if (local + 30 > buffer.length) return Infinity;
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    if (start + packed > buffer.length) return Infinity;

    if (method === 0) total += packed;
    else if (method !== 8) return Infinity;
    else {
      try {
        // One byte over what is left is enough to know it doesn't fit.
        total += inflateRawSync(buffer.subarray(start, start + packed), { maxOutputLength: MAX_UNZIPPED - total + 1 }).length;
      } catch {
        return Infinity;
      }
    }
    if (total > MAX_UNZIPPED) return Infinity;
    at += 46 + buffer.readUInt16LE(at + 28) + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
  }
  return total;
};

const fromPdf = async (buffer) => {
  const pages = [];
  const render = async (page) => {
    const content = await page.getTextContent();
    let line;
    let text = "";
    for (const item of content.items) {
      const y = item.transform[5];
      text += (line === undefined || y === line ? "" : "\n") + item.str;
      line = y;
    }
    pages.push(text);
    return text;
  };
  // A plain copy: the bundled PDF reader rejects some valid files given as a Node Buffer.
  const { numpages } = await pdf(new Uint8Array(buffer), { pagerender: render, max: MAX_PAGES });
  if (numpages > MAX_PAGES) refuse(`Documents can have up to ${MAX_PAGES} pages.`);
  return { pages: numpages, sections: pages.map((text, index) => ({ ref: `Page ${index + 1}`, text })) };
};

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const plain = (html) =>
  html
    .replace(/<\/(p|li|h[1-6]|tr)>|<br\s*\/?>/g, "\n")
    .replace(/<\/t[dh]>/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]);

const fromDocx = async (buffer) => {
  if (unzippedSize(buffer) > MAX_UNZIPPED) refuse("This document is too large to read.");
  // Pictures are dropped: only words are kept.
  const { value } = await mammoth.convertToHtml({ buffer }, { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) });
  const sections = value
    .split(/(?=<h[1-3]>)/)
    .map((part, index) => {
      const heading = plain(part.match(/^<h[1-3]>(.*?)<\/h[1-3]>/)?.[1] || "").trim();
      return { ref: heading ? `Section: ${heading.slice(0, 80)}` : `Part ${index + 1}`, text: plain(part) };
    });
  return { pages: null, sections };
};

const fromText = async (buffer) => {
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    refuse("Save this file as UTF-8 text and upload it again.");
  }
  return { pages: null, sections: [{ ref: "", text }] };
};

const readers = { pdf: fromPdf, docx: fromDocx, txt: fromText };

// Cuts at a paragraph, line or sentence end where there is one.
const split = (text) => {
  const parts = [];
  let rest = text;
  while (rest.length > CHUNK_CHARS) {
    const window = rest.slice(0, CHUNK_CHARS);
    const cut = [window.lastIndexOf("\n\n"), window.lastIndexOf("\n"), window.lastIndexOf(". ") + 1, window.lastIndexOf(" ")].find(
      (at) => at > CHUNK_CHARS / 2
    );
    parts.push(rest.slice(0, cut || CHUNK_CHARS).trim());
    rest = rest.slice(cut || CHUNK_CHARS).trim();
  }
  return [...parts, rest];
};

export const extract = async (kind, buffer) => {
  let result;
  try {
    result = await readers[kind](buffer);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error("Could not read a document:", error.message);
    refuse("Couldn't read this file. It may be damaged or password-protected.");
  }

  const chunks = [];
  let chars = 0;
  for (const { ref, text } of result.sections) {
    // Postgres can't store the null character.
    const clean = text.replaceAll("\u0000", "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (!clean) continue;
    chars += clean.length;
    if (chars > MAX_CHARS) refuse("This document is too long. Upload up to about 40 pages of text at a time.");
    for (const part of split(clean)) chunks.push({ ref: ref || `Part ${chunks.length + 1}`, text: part });
  }
  if (!chunks.length) refuse("No text found in this file. Scanned images aren't supported.");
  return { pages: result.pages, chars, chunks };
};
