// Issued documents. The PDF itself is made by the website's own generator
// (../src/rafeeq/lib/pdf.js) and signed by motabagani.com through the website's
// own client (../src/rafeeq/lib/docsign.js), so a document from the app and one
// from the website are the same file, with the same QR code to the same verify
// page. Rendered once at issue and kept in the app's documents folder; opening
// it later shows those exact bytes in iOS Quick Look.
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import type { IconName } from '@/components/Icon';
import type { Bi } from '@/content/award';

export type DocKind = 'award' | 'fgAdmission' | 'fgAcademic' | 'embassyLetter' | 'policeLetter' | 'letter';

export type IssuedDoc = {
  kind: DocKind;
  ref: string;
  date: string; // YYYY-MM-DD
  term?: string;
  title?: Bi;
  // true until motabagani.com has signed it. A pending document has no PDF:
  // nothing is issued that can't be verified. The student retries from Files.
  pending?: boolean;
  file: string; // file name inside the documents folder ('' while pending)
};

type DocType = { code: string; issuer: 'moe' | 'sacm'; icon: IconName; title: Bi; sub: Bi };
type PdfUser = { name: { en: string }; national_id?: string; degree: { en: string }; university: { en: string } };
type DocInput = { kind: DocKind; ref: string; date: string; term?: string; title?: Bi };

/* eslint-disable @typescript-eslint/no-require-imports */
const shared = {
  types: require('../../../src/rafeeq/data/documents.js') as { DOC_TYPES: Record<DocKind, DocType>; ISSUERS: Record<'moe' | 'sacm', Bi & { short: string }> },
  pdf: require('../../../src/rafeeq/lib/pdf.js') as {
    renderDocumentPdf(doc: DocInput, user: PdfUser, opts?: { verifyUrl?: string | null }): { output(type: 'arraybuffer'): ArrayBuffer };
    pdfFilename(doc: DocInput): string;
  },
  sign: require('../../../src/rafeeq/lib/docsign.js') as {
    SITE: string;
    docClaims(doc: DocInput, user: PdfUser): Record<string, string>;
    requestSignature(claims: Record<string, string>, opts?: { base?: string; timeoutMs?: number }): Promise<string | null>;
    verifyUrlFor(token: string, base?: string): string;
  },
};
/* eslint-enable @typescript-eslint/no-require-imports */

export const DOC_TYPES = shared.types.DOC_TYPES;
export const ISSUERS = shared.types.ISSUERS;

// Where the app asks for signatures. The production site; while testing against
// a local `wrangler dev`, point this at http://localhost:8787.
export const SIGN_BASE = shared.sign.SITE;

// The web build (the phone version on motabagani.com) has no file system: the
// signed PDF bytes are kept in localStorage and opened in a new browser tab.
const WEB = Platform.OS === 'web';
const webKey = (name: string) => `rafeeq.doc.${name}`;
const toB64 = (bytes: Uint8Array) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

const folder = () => {
  const d = new Directory(Paths.document, 'rafeeq-docs');
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
};
export const docFile = (doc: IssuedDoc) => new File(folder(), doc.file);

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
export const todayIso = () => {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};

// The website's reference format: CODE-YYMM-NNNNN.
export function makeDocRef(kind: DocKind) {
  const n = new Date();
  return `${DOC_TYPES[kind].code}-${String(n.getFullYear()).slice(2)}${pad(n.getMonth() + 1)}-${Math.floor(10000 + Math.random() * 90000)}`;
}

export const docTitle = (doc: { kind: DocKind; title?: Bi }, lang: 'ar' | 'en') => (doc.title || DOC_TYPES[doc.kind].title)[lang];

// Sign, then render and file. Resolves to null when the signing service can't
// be reached: the document stays pending and no PDF is made.
export async function produceDocument(input: DocInput, user: PdfUser): Promise<IssuedDoc | null> {
  const token = await shared.sign.requestSignature(shared.sign.docClaims(input, user), { base: SIGN_BASE });
  if (!token) return null;
  const pdf = shared.pdf.renderDocumentPdf(input, user, { verifyUrl: shared.sign.verifyUrlFor(token, SIGN_BASE) });
  const bytes = new Uint8Array(pdf.output('arraybuffer'));
  const name = shared.pdf.pdfFilename(input);
  if (WEB) {
    try { localStorage.setItem(webKey(name), toB64(bytes)); } catch { return null; }
    return { ...input, pending: false, file: name };
  }
  const f = new File(folder(), name);
  if (f.exists) f.delete();
  f.create();
  f.write(bytes);
  return { ...input, pending: false, file: name };
}

export function deleteAllDocuments() {
  if (WEB) {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith('rafeeq.doc.')).forEach((k) => localStorage.removeItem(k));
    } catch {
      // nothing to clean up
    }
    return;
  }
  try {
    const d = new Directory(Paths.document, 'rafeeq-docs');
    if (d.exists) d.delete();
  } catch {
    // nothing to clean up
  }
}

// Quick Look: the system viewer, with its own share and print.
export async function openDocument(doc: IssuedDoc, lang: 'ar' | 'en') {
  if (doc.pending || !doc.file) return false;
  if (WEB) {
    const b64 = localStorage.getItem(webKey(doc.file));
    if (!b64) return false;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    window.open(url, '_blank', 'noopener');
    return true;
  }
  const f = docFile(doc);
  if (!f.exists) return false;
  await File.preview(f, { title: docTitle(doc, lang), mimeType: 'application/pdf' });
  return true;
}
