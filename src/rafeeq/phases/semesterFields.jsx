import { Icon, IC } from "../ui/Icon.jsx";
import { Select } from "../ui/Combo.jsx";
import { Field, Pill } from "../ui/atoms.jsx";
import { DateField } from "../ui/DateField.jsx";
import { num, digitsOnly, count } from "../lib/num.js";
import { SEM_SYSTEMS, TERM_ORDINALS, periodOptions, periodUnit, periodLabel, semConfirmValidate, academicYearOf } from "../data/semester.js";
import { hijriLabel } from "../lib/hijri.js";
import { isoToDmy } from "../lib/dates.js";
import { STAGE_LABELS } from "../data/academic.js";
import { putAttachment, fileName } from "../storage/attachments.js";

export function SemesterFields({ t, lang, data, setData, errors }) {
  const sys = data.semSystem || "semester";
  /* Always four: a year can carry two summer sessions alongside fall and spring. */
  const terms = TERM_ORDINALS;
  const curTerm = data.semTerm && terms.some(x => x.k === data.semTerm) ? data.semTerm : terms[0].k;
  return (
    <>
      <div className="rq-row2">
        <Field label={t("sem.system")}>
          <Select lang={lang} value={sys} options={SEM_SYSTEMS.map(s => ({ v: s.k, label: s[lang] }))}
            onChange={x => setData({ ...data, semSystem: x, semTerm: "1" })} />
        </Field>
        <Field label={t("sem.term")}>
          <Select lang={lang} value={curTerm} options={terms.map(x => ({ v: x.k, label: x[lang] }))}
            onChange={x => setData({ ...data, semTerm: x })} />
        </Field>
      </div>
      <div className="rq-row2">
        <Field label={t("sem.start")} required error={errors.includes("semStart")} hint={t("err.required")}>
          <DateField value={data.semStart || ""} lang={lang} invalid={errors.includes("semStart")}
            onChange={v => setData({ ...data, semStart: v })} />
        </Field>
        <Field label={t("sem.end")} required error={errors.includes("semEnd")} hint={t("err.dateorder")}>
          <DateField value={data.semEnd || ""} lang={lang} min={data.semStart || undefined} invalid={errors.includes("semEnd")}
            onChange={v => setData({ ...data, semEnd: v })} />
        </Field>
      </div>
    </>
  );
}

export function CourseList({ t, lang, data, setData, errors, title }) {
  const courses = data.courses || [];
  const credits = courses.reduce((s, c) => s + (parseInt(c.credits, 10) || 0), 0);
  const allDone = courses.length > 0 && courses.every(c => c.done);

  const updC = (i, patch) => setData({ ...data, courses: courses.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const addC = () => setData({ ...data, courses: [...courses, { id: Date.now(), name: "", code: "", credits: "" }] });
  /* Editing any course invalidates an approval that was granted on the old list. */
  const delC = (i) => setData({ ...data, courses: courses.filter((_, j) => j !== i), fgRequested: false, fgRef: undefined });
  const touch = (i, patch) => setData({ ...data, courses: courses.map((x, j) => (j === i ? { ...x, ...patch } : x)), fgRequested: false, fgRef: undefined });

  return (
    <>
      <div className="rq-field">
        <label>{title || t("sem.courses")}{errors.includes("courses") && <span className="req">: {t("err.required")}</span>}</label>
      </div>

      {!courses.length && <p className="rq-empty">{t("sem.course.empty")}</p>}

      <div className="rq-list">
        {courses.map((c, i) => c.done ? (
          /* collapsed: one line per finished course */
          <div className="rq-course done" key={c.id}>
            <Icon d={IC.check} size={16} />
            <div className="ib2">
              <div className="t">{c.name}</div>
              <div className="d">{[c.code, c.credits && count(c.credits, "credit", lang)].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</div>
            </div>
            <button type="button" className="rq-iconbtn" onClick={() => touch(i, { done: false })}
              aria-label={t("sem.course.reopen")} title={t("sem.course.reopen")}>
              <Icon d='<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>' size={15} />
            </button>
            <button type="button" className="rq-iconbtn danger" onClick={() => delC(i)}
              aria-label={t("sem.course.remove")} title={t("sem.course.remove")}>
              <Icon d='<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>' size={15} />
            </button>
          </div>
        ) : (
          /* open: still being filled in */
          <div className="rq-course" key={c.id}>
            <div className="rq-course-hd">
              <span className="n">{t("sem.course.n", { n: num(i + 1, lang) })}</span>
              <button type="button" className="rq-iconbtn danger" onClick={() => delC(i)}
                aria-label={t("sem.course.remove")} title={t("sem.course.remove")}>
                <Icon d='<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>' size={15} />
              </button>
            </div>
            <div className="rq-row2">
              <Field label={t("sem.course.name")}>
                <input value={c.name || ""} onChange={e => touch(i, { name: e.target.value })} placeholder={t("sem.course.name.ph")} />
              </Field>
              <Field label={t("sem.course.code")}>
                <input value={c.code || ""} onChange={e => touch(i, { code: e.target.value })} placeholder="CS-101" dir="ltr" style={{ textAlign: "start" }} />
              </Field>
            </div>
            <div className="rq-row2">
              <Field label={t("sem.course.credits")}>
                <input value={c.credits || ""} onChange={e => touch(i, { credits: digitsOnly(e.target.value, 2) })}
                  inputMode="numeric" maxLength={2} placeholder="3" dir="ltr" style={{ textAlign: "start" }} />
              </Field>
              <div className="rq-course-done">
                <button type="button" className="rq-btn rq-primary" disabled={!(c.name || "").trim()}
                  onClick={() => touch(i, { done: true })}>
                  <Icon d={IC.check} size={15} />{t("sem.course.done")}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rq-course-act">
        <button type="button" className="rq-btn rq-ghost" onClick={addC}>
          <Icon d={IC.plus} size={15} />{t("sem.course.add")}
        </button>
        {!!courses.length && <span className="rq-course-sum">{`${count(courses.length, "course", lang)}${lang === "ar" ? "، " : ", "}${count(credits, "credit", lang)}`}</span>}
      </div>
      {!!courses.length && !allDone && <p className="rq-stub-note">{t("sem.course.finish")}</p>}
    </>
  );
}

const REG_DOCS = [
  { id: "reg", key: "p3.s3.doc.reg" }, { id: "adm", key: "p3.s3.doc.adm" }, { id: "plan", key: "p3.s3.doc.plan" },
];
export function RegDocs({ t, data, setData }) {
  const docs = data.docs || {};
  return (
    <>
      <div className="rq-field" style={{ marginBlockStart: 16 }}><label>{t("p3.s3.docs")}</label></div>
      <div className="rq-list">
        {REG_DOCS.map(dd => (
          <div className="rq-item" key={dd.id}>
            <Icon d={IC.doc} size={17} />
            <div className="ib2"><div className="t">{t(dd.key)}</div>
              {docs[dd.id] && <div className="d mono" dir="ltr">{fileName(docs[dd.id])}</div>}</div>
            {docs[dd.id]
              ? (<div className="rq-file-acts">
                  <Pill tone="green">{t("p3.s3.doc.attached")}</Pill>
                  <button type="button" className="rq-iconbtn danger" title={t("doc.remove")}
                    aria-label={t("doc.remove")}
                    onClick={() => { const nx = { ...docs }; delete nx[dd.id]; setData({ ...data, docs: nx }); }}>
                    <Icon d='<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>' size={14} />
                  </button>
                </div>)
              : <label className="rq-btn rq-ghost" style={{ padding: "8px 14px", fontSize: 13.5 }}>
                  <Icon d={IC.paperclip} size={15} />{t("p3.s3.doc.attach")}
                  <input type="file" style={{ display: "none" }}
                    onChange={async e => { const f = e.target.files[0]; if (f) setData({ ...data, docs: { ...docs, [dd.id]: await putAttachment(f) } }); }} />
                </label>}
          </div>
        ))}
      </div>
    </>
  );
}

/* بيانات المرحلة الأكاديمية, as on Safeer's مباشرة step 3 (بيانات الخطة
   الدراسية): study system, the approved count (years in an annual system,
   semesters otherwise), programme system, total hours, the stage's start and
   end dates (Gregorian, with the Hijri shown), and notes. */
export const stageComplete = (st) => !!(st && st.system && Number(st.count) > 0 && st.program && Number(st.hours) > 0
  && st.from && st.to && st.to > st.from);
export const stageValidate = (d) => {
  const st = d.stage || {}, e = [];
  if (!st.system) e.push("stSystem");
  if (!(Number(st.count) > 0)) e.push("stCount");
  if (!st.program) e.push("stProgram");
  if (!(Number(st.hours) > 0)) e.push("stHours");
  if (!st.from) e.push("stFrom");
  if (!st.to || (st.from && st.to <= st.from)) e.push("stTo");
  return e;
};
export function StageInfo({ lang, data, setData, errors }) {
  const ar = lang === "ar";
  const st = data.stage || {};
  const set = (k, v) => setData({ ...data, stage: { ...st, [k]: v } });
  const opts = (group) => Object.entries(STAGE_LABELS[group]).map(([k, o]) => ({ v: k, label: o[lang] }));
  const years = st.system === "annual";
  const req = ar ? "مطلوب" : "Required";
  return (
    <div className="rq-stage-info">
      <div className="rq-stage-h">{ar ? "بيانات المرحلة الأكاديمية" : "Academic stage data"}</div>
      <div className="rq-row2">
        <Field label={ar ? "نظام الدراسة" : "Study system"} required error={errors.includes("stSystem")} hint={req}>
          <Select lang={lang} value={st.system || ""} options={opts("system")} onChange={(x) => set("system", x)} />
        </Field>
        <Field label={years ? (ar ? "عدد السنوات المعتمدة" : "Approved years") : (ar ? "عدد الفصول المعتمدة" : "Approved semesters")}
          required error={errors.includes("stCount")} hint={req}>
          <input value={st.count || ""} inputMode="numeric" dir="ltr" style={{ textAlign: "start" }} placeholder={ar ? (years ? "مثال: ٤" : "مثال: ٨") : (years ? "e.g. 4" : "e.g. 8")}
            onChange={(e) => set("count", digitsOnly(e.target.value, 2))} />
        </Field>
      </div>
      <div className="rq-row2">
        <Field label={ar ? "نظام البرنامج الدراسي" : "Programme system"} required error={errors.includes("stProgram")} hint={req}>
          <Select lang={lang} value={st.program || ""} options={opts("program")} onChange={(x) => set("program", x)} />
        </Field>
        <Field label={ar ? "إجمالي عدد الساعات للمرحلة" : "Total hours for the stage"} required error={errors.includes("stHours")} hint={req}>
          <input value={st.hours || ""} inputMode="numeric" dir="ltr" style={{ textAlign: "start" }} placeholder={ar ? "مثال: ١٥٠" : "e.g. 150"}
            onChange={(e) => set("hours", digitsOnly(e.target.value, 3))} />
        </Field>
      </div>
      <div className="rq-row2">
        <Field label={ar ? "تاريخ بداية المرحلة" : "Stage start date"} required error={errors.includes("stFrom")} hint={req}>
          <DateField value={st.from || ""} lang={lang} invalid={errors.includes("stFrom")} onChange={(v) => set("from", v)} />
          {st.from && <span className="rp-hijri">{hijriLabel(st.from, lang)}</span>}
        </Field>
        <Field label={ar ? "تاريخ نهاية المرحلة" : "Stage end date"} required error={errors.includes("stTo")}
          hint={st.from && st.to && st.to <= st.from ? (ar ? "يجب أن يكون بعد البداية" : "Must be after the start") : req}>
          <DateField value={st.to || ""} lang={lang} min={st.from || undefined} invalid={errors.includes("stTo")} onChange={(v) => set("to", v)} />
          {st.to && <span className="rp-hijri">{hijriLabel(st.to, lang)}</span>}
        </Field>
      </div>
      <Field label={ar ? "ملاحظات" : "Notes"}>
        <textarea rows={2} value={st.notes || ""} onChange={(e) => set("notes", e.target.value)} placeholder={ar ? "اختياري" : "Optional"} />
      </Field>
    </div>
  );
}

/* تسجيل المواد: which period of the stage (year or semester), whether it is
   the graduation period, and its dates. Confirmed before courses are added. */
export function SemesterSetup({ lang, data, setData, errors }) {
  const ar = lang === "ar";
  const st = data.stage || {};
  const opts = periodOptions(st.system, st.count);
  const unitYear = periodUnit(st.system) === "year";
  const confirmed = !!data.semConfirmed;
  const set = (patch) => setData({ ...data, ...patch, semConfirmed: false });
  const req = ar ? "مطلوب" : "Required";
  if (confirmed) {
    return (
      <div className="rq-sem-ok">
        <Icon d={IC.check} size={17} />
        <div className="ib2">
          <div className="t">{periodLabel(data, lang)}</div>
          <div className="d">{isoToDmy(data.semStart)}{ar ? " إلى " : " to "}{isoToDmy(data.semEnd)}{data.semGrad === "yes" ? (ar ? "، سنة التخرج" : ", graduation period") : ""}</div>
        </div>
        <button type="button" className="rq-btn rq-ghost" style={{ padding: "7px 13px", fontSize: 13 }}
          onClick={() => setData({ ...data, semConfirmed: false })}>
          <Icon d={IC.edit} size={14} />{ar ? "تعديل" : "Edit"}
        </button>
      </div>
    );
  }
  return (
    <>
      <div className="rq-row2">
        <div>
          <Field label={unitYear ? (ar ? "السنة" : "Year") : (ar ? "الفصل" : "Semester")} required error={errors.includes("semTerm")} hint={req}>
            <Select lang={lang} value={data.semTerm || ""} options={opts.map((x) => ({ v: x.k, label: x[lang] }))} onChange={(x) => set({ semTerm: x })} />
          </Field>
          {/* The academic year isn't picked: it follows the dates. */}
          <span className="rp-hijri rq-acyear">{data.semStart
            ? (ar ? `العام الدراسي ${academicYearOf(data.semStart, lang)}، من التواريخ أدناه` : `Academic year ${academicYearOf(data.semStart, lang)}, from the dates below`)
            : (ar ? "يُحدَّد العام الدراسي من التواريخ أدناه" : "The academic year is worked out from the dates below")}</span>
        </div>
        <Field label={ar ? "سنة التخرج" : "Graduation period"} required error={errors.includes("semGrad")} hint={req}>
          <div className="rq-radios">
            {[["yes", ar ? "نعم" : "Yes"], ["no", ar ? "لا" : "No"]].map(([k, l]) => (
              <label key={k} className={"rq-radio" + (data.semGrad === k ? " on" : "")}>
                <input type="radio" name="semGrad" checked={data.semGrad === k} onChange={() => set({ semGrad: k })} /><span>{l}</span>
              </label>
            ))}
          </div>
        </Field>
      </div>
      <div className="rq-row2">
        <Field label={ar ? "تاريخ بداية الدراسة" : "Study start date"} required error={errors.includes("semStart")} hint={req}>
          <DateField value={data.semStart || ""} lang={lang} invalid={errors.includes("semStart")} onChange={(v) => set({ semStart: v })} />
          {data.semStart && <span className="rp-hijri">{hijriLabel(data.semStart, lang)}</span>}
        </Field>
        <Field label={ar ? "تاريخ نهاية الدراسة" : "Study end date"} required error={errors.includes("semEnd")}
          hint={data.semStart && data.semEnd && data.semEnd <= data.semStart ? (ar ? "يجب أن يكون بعد البداية" : "Must be after the start") : req}>
          <DateField value={data.semEnd || ""} lang={lang} min={data.semStart || undefined} invalid={errors.includes("semEnd")} onChange={(v) => set({ semEnd: v })} />
          {data.semEnd && <span className="rp-hijri">{hijriLabel(data.semEnd, lang)}</span>}
        </Field>
      </div>
      <button type="button" className="rq-btn rq-primary" disabled={!!semConfirmValidate({ ...data, semConfirmed: true }).length}
        onClick={() => setData({ ...data, semConfirmed: true, semSystem: st.system || "semester" })}>
        <Icon d={IC.check} size={15} />{unitYear ? (ar ? "تأكيد بيانات السنة" : "Confirm year") : (ar ? "تأكيد بيانات الفصل" : "Confirm semester")}
      </button>
      {errors.includes("semConfirm") && <span className="rq-fe" style={{ display: "block", marginBlockStart: 8 }}>{ar ? "أكّد البيانات قبل إضافة المواد." : "Confirm these details before adding courses."}</span>}
    </>
  );
}

/* المواد, with Safeer's fields: name, type (study or research), code, hours,
   and core or elective. */
export function SafeerCourses({ lang, data, setData, errors }) {
  const ar = lang === "ar";
  const courses = data.courses || [];
  const upd = (i, patch) => setData({ ...data, courses: courses.map((x, j) => (j === i ? { ...x, ...patch } : x)), fgRequested: false, fgRef: undefined });
  const add = () => setData({ ...data, courses: [...courses, { id: Date.now(), name: "", code: "", credits: "", kind: "study", core: "core", done: true }] });
  const del = (i) => setData({ ...data, courses: courses.filter((_, j) => j !== i), fgRequested: false, fgRef: undefined });
  const total = courses.reduce((s, c) => s + (parseInt(c.credits, 10) || 0), 0);
  const err = errors.includes("courses");
  const trash = '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>';
  return (
    <div className="rq-sfc">
      <div className="rq-stage-h">{ar ? "المواد" : "Courses"}
        {courses.length > 0 && <span className="rq-sd-opt"> {`${count(courses.length, "course", lang)}${ar ? "، " : ", "}${count(total, "hour", lang)}`}</span>}</div>
      {courses.map((c, i) => (
        <div key={c.id || i} className={"rq-sfc-row" + (err && (!c.name || !c.code || !c.credits) ? " err" : "")}>
          <div className="rq-row2">
            <Field label={ar ? "اسم المادة" : "Course name"} required>
              <input value={c.name || ""} onChange={(e) => upd(i, { name: e.target.value })} />
            </Field>
            <Field label={ar ? "نوع المادة" : "Course type"} required>
              <Select lang={lang} value={c.kind || "study"} onChange={(x) => upd(i, { kind: x })}
                options={[{ v: "study", label: ar ? "دراسية" : "Study" }, { v: "research", label: ar ? "بحثية" : "Research" }]} />
            </Field>
          </div>
          <div className="rq-row2">
            <Field label={ar ? "رمز المادة" : "Course code"} required>
              <input value={c.code || ""} dir="ltr" style={{ textAlign: "start" }} onChange={(e) => upd(i, { code: e.target.value })} />
            </Field>
            <Field label={ar ? "عدد الساعات" : "Hours"} required>
              <input value={c.credits || ""} inputMode="numeric" dir="ltr" style={{ textAlign: "start" }} onChange={(e) => upd(i, { credits: digitsOnly(e.target.value, 2) })} />
            </Field>
          </div>
          <div className="rq-sfc-foot">
            <Field label={ar ? "أساسية/اختيارية" : "Core or elective"}>
              <Select lang={lang} value={c.core || "core"} onChange={(x) => upd(i, { core: x })}
                options={[{ v: "core", label: ar ? "أساسية" : "Core" }, { v: "elective", label: ar ? "اختيارية" : "Elective" }]} />
            </Field>
            <button type="button" className="rq-btn rq-ghost" style={{ padding: "7px 12px", fontSize: 13 }} onClick={() => del(i)}>
              <Icon d={trash} size={14} />{ar ? "إزالة" : "Remove"}
            </button>
          </div>
        </div>
      ))}
      {err && <span className="rq-fe" style={{ display: "block", marginBlockEnd: 8 }}>{ar ? "أضف مادة واحدة على الأقل وأكمل حقولها." : "Add at least one course and complete its fields."}</span>}
      <button type="button" className="rq-btn rq-ghost" onClick={add}><Icon d={IC.plus} size={15} />{ar ? "إضافة مواد" : "Add courses"}</button>
    </div>
  );
}
