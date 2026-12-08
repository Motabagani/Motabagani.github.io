/* One way to give a document, everywhere a file is asked for: attach a new
   file, or choose one already on your file. The chooser groups past files by
   the category they were first uploaded as (Visa copy, Master's certificate,
   a request's transcript...), so a reused file is recognisable; documents
   Rafeeq issued are offered too where a slot accepts them. */
import { Select } from "./Combo.jsx";
import { Icon, IC } from "./Icon.jsx";
import { Pill } from "./atoms.jsx";
import { putAttachment, fileName, fileKey } from "../storage/attachments.js";
import { docTitle } from "../data/documents.js";

const trash = '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>';

/* Normalise what a slot holds: an attachment {name,key,...}, an issued
   document {src:"issued",ref}, or the older start-study shapes. */
export const slotFile = (v) => {
  if (!v) return null;
  if (v.src === "issued") return v;
  if (v.src === "upload" && v.file) return { ...v.file, from: v.from };
  if (v.key || v.name) return v;
  return null;
};

/* What a held value is, in words: where it came from and what it is. */
export function describe(v, lang, uploads, issued) {
  const ar = lang === "ar";
  const f = slotFile(v);
  if (!f) return { title: "", sub: "" };
  if (f.src === "issued") {
    const d = (issued || []).find((x) => x.ref === f.ref);
    return { title: d ? docTitle(d, lang) : f.ref, sub: (ar ? "صادر من رفيق، " : "Issued by Rafeeq, ") + f.ref };
  }
  const known = (uploads || []).find((u) => u.key && u.key === f.key);
  if (f.from || (known && known.cat && (f.reused || f.auto))) {
    return { title: f.name, sub: (ar ? "من مستنداتك: " : "From your documents: ") + (f.from || known.cat) };
  }
  return { title: f.name, sub: ar ? "ملف مرفوع" : "Uploaded file" };
}

/* The chooser: issued documents first, then past uploads grouped by category. */
export function DocChooser({ lang, uploads = [], issued = [], allowIssued = false, exclude, onPick, compact }) {
  const ar = lang === "ar";
  const groups = {};
  uploads.forEach((u) => {
    if (exclude && u.key && u.key === exclude) return;
    const g = u.cat || (ar ? "مستندات أخرى" : "Other documents");
    (groups[g] = groups[g] || []).push(u);
  });
  const hasIssued = allowIssued && issued.length > 0;
  if (!hasIssued && !Object.keys(groups).length) return null;
  const pick = (raw) => {
    if (raw.startsWith("i:")) {
      const d = issued.find((x) => x.ref === raw.slice(2));
      if (d) onPick({ src: "issued", ref: d.ref, kind: d.kind });
    } else {
      const u = uploads.find((x) => "p:" + x.key === raw);
      if (u) onPick({ ...(u.att || { name: u.name, key: u.key }), from: u.cat, reused: true });
    }
  };
  return (
    <div className={"rq-docpick" + (compact ? " sm" : "")}>
      <Select lang={lang} value="" onChange={pick} ariaLabel={ar ? "اختر من مستنداتك" : "Choose from your documents"}
        placeholder={ar ? "اختر من مستنداتك…" : "Choose from your documents…"}
        options={[
          ...(hasIssued ? issued.map((d) => ({ v: "i:" + d.ref, label: `${docTitle(d, lang)} (${d.ref})`, group: ar ? "صادرة من رفيق" : "Issued by Rafeeq" })) : []),
          ...Object.entries(groups).flatMap(([g, list]) => list.map((u) => ({ v: "p:" + u.key, label: u.name + (u.sub ? ` (${u.sub})` : ""), group: g }))),
        ]} />
    </div>
  );
}

/* A full document slot: name, state, and the two ways to fill it. */
export function DocSlot({
  lang, label, required, optional, hint, error, value, onChange,
  uploads, issued, allowIssued = false, auto = false, onView, accept = ".pdf,image/*",
}) {
  const ar = lang === "ar";
  const f = slotFile(value);
  const info = describe(value, lang, uploads, issued);
  const attach = async (e) => {
    const file = e.target.files[0];
    if (file) onChange(await putAttachment(file));
    e.target.value = "";
  };
  return (
    <div className={"rq-item rq-sd rq-docslot" + (error ? " err" : "")} style={{ display: "block" }}>
      <div className="rq-sd-top">
        <Icon d={f ? IC.check : IC.doc} size={17} />
        <div className="ib2">
          <div className="t">{label}
            {required && <span className="req" style={{ color: "var(--red)" }}> *</span>}
            {optional && <span className="rq-sd-opt"> {ar ? "اختياري" : "optional"}</span>}
          </div>
          {f ? (
            <div className="d"><span className="rq-docslot-name" dir="auto">{info.title}</span><span className="rq-docslot-from">{info.sub}</span></div>
          ) : (
            <div className={"d" + (error ? " rq-fe" : "")}>{error ? (ar ? "مطلوب قبل المتابعة" : "Required before you continue") : (hint || (ar ? "لم يُرفق بعد" : "Not attached yet"))}</div>
          )}
        </div>
        {f && <Pill tone="green">{auto ? (ar ? "معبّأ لك" : "Filled in for you") : (ar ? "مرفق" : "Attached")}</Pill>}
      </div>
      <div className="rq-sd-acts">
        {f && f.src === "issued" && onView && (
          <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => onView(f)}><Icon d={IC.doc} size={14} />{ar ? "عرض" : "View"}</button>
        )}
        {!f && (
          <label className="rq-btn rq-ghost rp-sm">
            <Icon d={IC.paperclip} size={14} />{ar ? "إرفاق ملف" : "Attach a file"}
            <input type="file" accept={accept} style={{ display: "none" }} onChange={attach} />
          </label>
        )}
        <DocChooser lang={lang} uploads={uploads} issued={issued} allowIssued={allowIssued}
          exclude={f && fileKey(f)} onPick={onChange} />
        {f && (
          <button type="button" className="rq-iconbtn danger" aria-label={ar ? "إزالة" : "Remove"} onClick={() => onChange(null)}>
            <Icon d={trash} size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export { fileName };

/* As many additional documents as needed, each with its own name and file
   (attached, or picked from your documents). Used by every attachment
   section: service requests, the onboarding steps, start-of-study documents.
   Each item is { title, file } — or, picked from issued documents, an
   issued reference { title, src: "issued", ref }. */
export function ExtraDocs({ lang, items, onChange, uploads = [], issued = [], allowIssued = false, title, hint }) {
  const ar = lang === "ar";
  const list = Array.isArray(items) ? items : [];
  const setItem = (i, patch) => onChange(list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div className="rq-item rq-sd rq-extradocs" style={{ display: "block" }}>
      <div className="rq-sd-top">
        <Icon d={IC.doc} size={17} />
        <div className="ib2">
          <div className="t">{title || (ar ? "مستندات إضافية" : "Additional documents")} <span className="rq-sd-opt">{ar ? "اختياري" : "optional"}</span></div>
          <div className="d">{hint || (ar ? "أضف أي مستند يدعم طلبك، وبالعدد الذي تحتاجه." : "Add anything that supports this, as many as you need.")}</div>
        </div>
      </div>
      {list.map((x, i) => {
        const held = slotFile(x && (x.file ? { ...x.file, from: x.from, reused: x.reused } : x.src === "issued" ? x : null));
        const info = describe(held, lang, uploads, issued);
        return (
          <div key={i} className="rq-sd-extra">
            <input className="rq-sd-title" value={(x && x.title) || ""} onChange={(e) => setItem(i, { title: e.target.value })}
              placeholder={ar ? "اسم المستند" : "Document name"} aria-label={ar ? "اسم المستند" : "Document name"} />
            <div className="rq-sd-extra-file">
              {held ? (
                <span className="rq-sd-name"><b dir="auto">{info.title}</b> <span className="rq-docslot-from">{info.sub}</span></span>
              ) : (
                <>
                  <label className="rq-btn rq-ghost rp-sm">
                    <Icon d={IC.paperclip} size={14} />{ar ? "إرفاق ملف" : "Attach a file"}
                    <input type="file" accept=".pdf,image/*" style={{ display: "none" }}
                      onChange={async (e) => { const f = e.target.files[0]; if (f) setItem(i, { file: await putAttachment(f), src: undefined, ref: undefined }); e.target.value = ""; }} />
                  </label>
                  <DocChooser lang={lang} uploads={uploads} issued={issued} allowIssued={allowIssued} compact
                    onPick={(nv) => setItem(i, nv.src === "issued" ? { src: "issued", ref: nv.ref, kind: nv.kind } : { file: nv, from: nv.from, reused: true })} />
                </>
              )}
              <button type="button" className="rq-iconbtn danger" aria-label={ar ? "إزالة المستند" : "Remove document"}
                onClick={() => onChange(list.filter((_, j) => j !== i))}><Icon d={trash} size={14} /></button>
            </div>
          </div>
        );
      })}
      <div className="rq-sd-acts">
        <button type="button" className="rq-btn rq-ghost" style={{ padding: "8px 14px", fontSize: 13.5 }}
          onClick={() => onChange([...list, { title: "" }])}>
          <Icon d={IC.plus} size={15} />{list.length ? (ar ? "إضافة مستند آخر" : "Add another document") : (ar ? "إضافة مستند" : "Add a document")}
        </button>
      </div>
    </div>
  );
}
/* The filled-in ones only, for saving and listing. */
export const extraDocsFilled = (items) => (Array.isArray(items) ? items : []).filter((x) => x && (x.file || x.src === "issued"));
