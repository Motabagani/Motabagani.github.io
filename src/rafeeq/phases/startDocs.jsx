/* Start-of-study (مباشرة) documents.

   Safeer asks for these on the مباشرة request and sends it back whenever one
   is missing. Here they are all listed upfront, in Safeer's order, and the
   ones Rafeeq already holds are filled in for you: the scholarship decision it
   issued, the degree certificate from your file, the visa copy from the visa
   step. Any item can instead be picked from your documents or attached new. */
import { Icon, IC } from "../ui/Icon.jsx";
import { Pill } from "../ui/atoms.jsx";
import { putAttachment, fileName, fileKey } from "../storage/attachments.js";
import { priorLevels } from "../data/academic.js";
import { DocSlot, ExtraDocs } from "../ui/DocSlot.jsx";
import { guideFor } from "../data/visaGuides.js";

const B = (ar, en) => ({ ar, en });

/* The enrolment document each country issues before you travel. */
const ENROL = {
  US: B("نموذج I-20 موقّعًا", "Form I-20, signed"),
  UK: B("خطاب CAS", "CAS statement"),
  CA: B("تصريح الدراسة", "Study permit"),
  CN: B("خطاب القبول ونموذج JW202", "Admission notice and JW202 form"),
  CH: B("موافقة الكانتون على تصريح الدخول", "Cantonal entry-permit approval"),
  SG: B("خطاب الموافقة المبدئية (IPA)", "In-Principle Approval (IPA) letter"),
  JP: B("شهادة الأهلية (CoE)", "Certificate of Eligibility (CoE)"),
  FR: B("شهادة Campus France", "Campus France certificate"),
};

/* The list, in Safeer's order. `from` says where Rafeeq can already find it. */
export function startDocList(user, visas) {
  const g = guideFor(user && user.country);
  const cls = ((visas || {}).self || {}).cls || (((visas || {}).self || {}).mode === "none" ? "none" : "visa");
  return [
    { id: "qual", req: true, from: "qual",
      name: B("وثيقة التخرج الرسمية للمؤهل الذي يسبق الدرجة المطلوبة", "Official graduation certificate of the qualification before this degree") },
    { id: "decision", req: true, from: "award", name: B("صورة من قرار الابتعاث", "Copy of the scholarship decision") },
    { id: "admission", req: true, from: "admission", name: B("القبول الأكاديمي", "Academic admission (offer letter)") },
    { id: "nid", req: true, name: B("الهوية الوطنية", "National ID card") },
    { id: "enrol", req: true, name: (g && ENROL[g.code]) || B("إثبات التسجيل في الجامعة", "Confirmation of enrolment") },
    cls === "none"
      ? { id: "visa", req: true, from: "passport2", name: B("صورة جواز بلد الدراسة", "Copy of the study country's passport") }
      : { id: "visa", req: true, from: "visa", name: B("صورة التأشيرة", "Copy of the visa") },
    { id: "passport", req: true, name: B("صورة من جواز السفر", "Copy of your passport") },
    { id: "entry", req: true,
      name: g && g.code === "US" ? B("صورة من ختم الدخول أو سجل I-94", "Entry stamp or I-94 record") : B("صورة من ختم الدخول", "Copy of the entry stamp") },
    { id: "extra", req: false, many: true,
      name: B("مسوغات إضافية", "Additional supporting documents"),
      hint: B("مثل إثبات التسجيل في المواد والجدول الدراسي.", "Such as your course registration and timetable.") },
  ];
}

/* What Rafeeq already holds for an item, if anything. */
function suggestion(it, ctx) {
  const prov = (v) => (v ? (typeof v === "object" ? { ...v, auto: true } : { name: fileName(v), key: fileKey(v), auto: true }) : null);
  if (it.from === "qual") {
    const lv = priorLevels(ctx.user).slice(-1)[0];
    return prov(((ctx.p1 || {}).qualDocs || {})[lv]);
  }
  if (it.from === "award") {
    const d = (ctx.docs || []).find((x) => x.kind === "award");
    return d ? { src: "issued", ref: d.ref, kind: d.kind } : null;
  }
  if (it.from === "admission") return prov(((ctx.p3 || {}).docs || {}).adm || ((ctx.pa || {}).docs || {}).adm);
  if (it.from === "visa") return prov(((ctx.visas || {}).self || {}).file);
  if (it.from === "passport2") return prov(((ctx.visas || {}).self || {}).file2);
  return null;
}
/* The value in force: what the student chose, or else what Rafeeq found. */
export const docValue = (d, it, ctx) => {
  const v = ((d.startDocs || {})[it.id]);
  if (v === null) return null;            // cleared on purpose
  return v || suggestion(it, ctx);
};

export const START_DOCS_STEP = {
  titleKey: "p3.docs.title", subKey: "p3.docs.sub",
  validate: (d, ctx) => startDocList(ctx.user, ctx.visas)
    .filter((it) => it.req && !docValue(d, it, ctx)).map((it) => "sd-" + it.id),
  errToast: "err.docrequired",
  render: ({ lang, user, data, setData, errors, ctx }) => {
    const ar = lang === "ar";
    const L = (x) => (x ? x[lang] || x.en : "");
    const c = { ...ctx, user };
    const list = startDocList(user, ctx.visas);
    const all = data.startDocs || {};
    const set = (id, v) => setData({ ...data, startDocs: { ...all, [id]: v } });

    const uploads = ctx.userDocuments || [];
    const issued = (ctx.docs || []).filter((d) => !d.pending); // not signed yet: not issued
    const view = (f) => { const d = issued.find((x) => x.ref === f.ref); if (d && ctx.openDocumentFile) ctx.openDocumentFile(d, "view"); };
    const ready = list.filter((it) => it.req && docValue(data, it, c)).length;
    const need = list.filter((it) => it.req).length;

    return (
      <>
        <p className="rq-callout" style={{ marginBlockEnd: 14 }}>{ar
          ? `هذه كل المستندات التي تطلبها المباشرة. ما لدى رفيق منها معبّأ لك مسبقًا. جاهز ${ready} من ${need}.`
          : `These are all the documents starting your studies asks for. The ones Rafeeq already holds are filled in for you. ${ready} of ${need} ready.`}</p>
        <div className="rq-list">
          {list.map((it) => {
            const err = errors.includes("sd-" + it.id);
            if (it.many) {
              /* As many optional documents as needed (the shared control). */
              return (
                <ExtraDocs key={it.id} lang={lang} items={all.extra} onChange={(v) => set("extra", v)}
                  uploads={uploads} issued={issued} allowIssued title={L(it.name)} hint={L(it.hint)} />
              );
            }
            const v = docValue(data, it, c);
            return (
              <DocSlot key={it.id} lang={lang} label={L(it.name)} required error={err}
                value={v} auto={!!(v && !all[it.id])} onChange={(nv) => set(it.id, nv)}
                uploads={uploads} issued={issued} allowIssued onView={view} />
            );
          })}
        </div>
      </>
    );
  },
};
