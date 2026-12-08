import { jsPDF } from "jspdf";
import qrcode from "qrcode-generator";
import { DOC_TYPES, ISSUERS } from "../data/documents.js";
import { PDF_MARK } from "./pdfMark.js";

/* ============================================================================
   PDF GENERATION

   A document is rendered once, at the moment it is issued, and the resulting
   Blob is stored in the database next to its record. Viewing it later reads
   the stored bytes rather than re-rendering — so what the student downloads is
   byte-identical to what was issued, which is the point of an issued document.

   The letters are English-bodied (they address universities and embassies), so
   the standard PDF fonts cover them. Arabic body text would need an embedded
   font plus letter-shaping, which is why the Arabic appears only as the title
   line drawn from a transliteration, not as running text.

   This file is shared: the native app (rafeeq-app/) renders its documents with
   this same code, so a PDF from the app and one from the website are the same
   layout, wording and verification block.

   `verifyUrl`, when given, is a motabagani.com link carrying the document's
   signed claims (lib/docsign.js). It is printed as a QR code so anyone holding
   the paper can check it was issued by Rafeeq and not edited. Without it (the
   signing service was unreachable) the document says plainly that it cannot be
   verified, rather than leaving the space blank.
   ========================================================================== */

const MARGIN = 56;
const LINE = 17;

export function renderDocumentPdf(doc, user, { verifyUrl } = {}) {
  // Nothing is issued that can't be verified: no signature, no document.
  if (!verifyUrl) throw new Error("renderDocumentPdf: a signed verifyUrl is required");
  const d = DOC_TYPES[doc.kind];
  const iss = ISSUERS[d.issuer];
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  // The verify link also goes in the file's metadata, so the verify page can
  // check an uploaded PDF without having to read its QR code (lib/scanCode.js).
  pdf.setProperties({ title: (doc.title && doc.title.en) || d.title.en, subject: "Rafeeq document", creator: "Rafeeq", keywords: `rafeeq-verify ${verifyUrl}` });
  const W = pdf.internal.pageSize.getWidth();
  let y = MARGIN;

  const text = (s, opts = {}) => {
    const { size = 11, style = "normal", gap = LINE, color = [30, 30, 30], align = "left" } = opts;
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    const maxW = W - MARGIN * 2;
    const lines = pdf.splitTextToSize(String(s), maxW);
    lines.forEach((ln) => {
      pdf.text(ln, align === "right" ? W - MARGIN : MARGIN, y, { align });
      y += gap;
    });
  };

  const rule = (pad = 10) => {
    y += pad;
    pdf.setDrawColor(210, 206, 196);
    pdf.line(MARGIN, y, W - MARGIN, y);
    y += pad + 4;
  };

  /* ---- letterhead ---- */
  pdf.setFillColor(14, 122, 88);
  pdf.rect(0, 0, W, 6, "F");
  y = MARGIN + 6;
  /* The Rafeeq mark on the opposite side of the letterhead. */
  const markH = 34, markW = markH * PDF_MARK.w / PDF_MARK.h;
  pdf.addImage(PDF_MARK.data, "JPEG", W - MARGIN - markW, MARGIN - 8, markW, markH);
  text(iss.en.toUpperCase(), { size: 9, style: "bold", color: [14, 122, 88], gap: 14 });
  text("Kingdom of Saudi Arabia", { size: 9, color: [120, 120, 120], gap: 22 });

  text((doc.title && doc.title.en) || d.title.en, { size: 18, style: "bold", color: [20, 40, 32], gap: 24 });
  rule();

  /* ---- reference block ---- */
  const issued = doc.date || "";
  text(`Reference:  ${doc.ref}`, { size: 10, style: "bold", gap: 15 });
  text(`Issued:     ${issued}`, { size: 10, gap: 15 });
  if (doc.term) text(`Term:       ${doc.term}`, { size: 10, gap: 15 });
  rule();

  /* ---- body ---- */
  /* jsPDF's standard fonts are Latin-only, so an Arabic addressee would print
     as garbage — fall back to the generic salutation rather than do that. */
  const latin = (s) => !!s && /^[\x20-\x7E\u00A0-\u024F\u2010-\u2027]+$/.test(s);
  text(doc.kind === "letter" && latin(doc.to) ? `To: ${doc.to}` : "To whom it may concern,", { size: 11, gap: 22 });

  const name = (user && user.name && user.name.en) || "";
  const nid = (user && user.national_id) || "";
  const degree = (user && user.degree && user.degree.en) || "";
  const uni = (user && user.university && user.university.en) || "";

  text(
    `This is to certify that ${name}${nid ? ` (national ID ${nid})` : ""} is a recipient of the ` +
    `Custodian of the Two Holy Mosques Scholarship Program, sponsored by the Ministry ` +
    `of Education of Saudi Arabia, to pursue ${degree} at ${uni}.`,
    { size: 11, gap: 16 }
  );
  y += 8;

  if (doc.kind === "fgAdmission") {
    text(
      "The sponsor will cover full tuition and fees, a monthly living stipend, and health " +
      "insurance for the duration of the program. This letter may be relied upon for the " +
      "issuance of an admission offer and Form I-20, and for the student visa application.",
      { size: 11, gap: 16 }
    );
  } else if (doc.kind === "fgAcademic") {
    text(
      `The sponsor confirms payment of tuition and mandatory fees for the approved course ` +
      `load of the ${doc.term || "registered"} term. Charges outside the approved schedule ` +
      `are not covered by this guarantee.`,
      { size: 11, gap: 16 }
    );
  } else if (doc.kind === "embassyLetter") {
    text(
      "This letter is addressed to the embassy of the country of study in support of the " +
      "above-named scholarship recipient's student-visa application. The sponsoring ministry " +
      "requests that the mission extend the necessary facilitation for the issuance of the visa.",
      { size: 11, gap: 16 }
    );
  } else if (doc.kind === "policeLetter") {
    text(
      "This letter supports the above-named scholarship recipient's request for a criminal-records " +
      "(police clearance) certificate, where such a certificate is required as part of the student-visa " +
      "application for the country of study.",
      { size: 11, gap: 16 }
    );
  } else if (doc.kind === "letter") {
    text(
      "This letter is issued at the student's request by the Saudi Arabian Cultural Mission, which " +
      "supervises the above-named scholarship recipient, to confirm their status as a sponsored student " +
      "in good standing." + (latin(doc.purpose) ? ` Purpose stated by the student: ${doc.purpose}` : ""),
      { size: 11, gap: 16 }
    );
  } else {
    text(
      "The award covers the full duration of the stated program, subject to continued " +
      "academic good standing and to the regulations of the scholarship programme.",
      { size: 11, gap: 16 }
    );
  }

  y += 26;
  text(iss.en, { size: 11, style: "bold", gap: 15 });
  text("Authorised electronically. No signature required.", { size: 9, color: [130, 130, 130], gap: 14 });

  /* ---- verification block ---- */
  const H = pdf.internal.pageSize.getHeight();
  drawVerification(pdf, { W, H, ref: doc.ref, verifyUrl });

  /* ---- footer ---- */
  pdf.setDrawColor(220, 216, 206);
  pdf.line(MARGIN, H - 66, W - MARGIN, H - 66);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(140, 140, 140);
  pdf.text(
    "Demo document generated by Rafeeq, an independent design concept. " +
    "Not affiliated with the Ministry of Education or any cultural mission. No real data is stored.",
    MARGIN, H - 48, { maxWidth: W - MARGIN * 2 }
  );
  pdf.text(doc.ref, W - MARGIN, H - 26, { align: "right" });

  return pdf;
}

/* Web: a Blob for IndexedDB. The app asks the same jsPDF object for base64. */
export function buildDocumentPdf(doc, user, opts) {
  return renderDocumentPdf(doc, user, opts).output("blob");
}

/* A QR code drawn as vector squares (sharp at any zoom, no image codec), with
   the instructions beside it. Sits above the footer rule. */
function drawVerification(pdf, { W, H, ref, verifyUrl }) {
  const size = 78;
  const top = H - 66 - 14 - size;
  const left = MARGIN;
  const textX = left + size + 16;
  const maxW = W - MARGIN - textX;
  pdf.setTextColor(30, 30, 30);
  const qr = qrcode(0, "M");
  qr.addData(verifyUrl, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const cell = size / n;
  pdf.setFillColor(20, 40, 32);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) pdf.rect(left + c * cell, top + r * cell, cell + 0.15, cell + 0.15, "F");
    }
  }
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text("Verify this document", textX, top + 14);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(90, 90, 90);
  pdf.text(
    "Scan the code to check, on motabagani.com, that this document was issued by Rafeeq " +
    "and has not been altered. The check runs in your browser; nothing is uploaded.",
    textX, top + 28, { maxWidth: maxW }
  );
  pdf.setTextColor(14, 122, 88);
  pdf.text(`motabagani.com/rafeeq/verify, reference ${ref}`, textX, top + 58);
}

/* A stable, human-meaningful filename — this is what the browser saves as. */
export const pdfFilename = (doc) => `${doc.ref}-${DOC_TYPES[doc.kind].code}.pdf`;
