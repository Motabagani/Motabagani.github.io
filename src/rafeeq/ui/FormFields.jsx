// One renderer for every field the service catalogue can describe. A service
// is data (data/catalog.js); this turns a field definition into a control.

import { todayIso, errText } from "../lib/requestForm.js";
import { gradeOptions, gradeTypeOf } from "../data/grades.js";
import { bankFields } from "../data/bank.js";
import { excelTier, EXCEL_TIERS } from "../data/catalog.js";
import { transferSteps } from "../lib/transferSteps.js";
import { useMemo, useEffect, useState } from "react";
import { Icon, IC } from "./Icon.jsx";
import { Pill } from "./atoms.jsx";
import { DateField } from "./DateField.jsx";
import {Combo, AirportPicker, optCountries, optMajors, Select, MajorPicker} from "./Combo.jsx";
import { UNIS } from "../data/domain.js";
import { optionsOf, optionLocked, unisFor } from "../data/catalog.js";
import { hijriLabel, spanLabel } from "../lib/hijri.js";
import { putAttachment, fileName } from "../storage/attachments.js";
import { DocSlot } from "./DocSlot.jsx";
import { digitsOnly, num, count } from "../lib/num.js";
import { isoToDmy } from "../lib/dates.js";
import { SemesterSetup, SafeerCourses } from "../phases/semesterFields.jsx";
import { semConfirmValidate, periodLabel, fgOpensOn, clashWith, insideRange } from "../data/semester.js";

export const optUnis = (lang) => UNIS.map((u) => ({
  v: u.en, label: lang === "ar" ? u.ar : u.en, sub: lang === "ar" ? u.en : u.ar,
  hay: (u.en + " " + u.ar).toLowerCase(),
}));

export { errText };

const FULL = ["cards", "area", "list", "companions", "info", "sec", "reqlink", "excel", "major"];

export function FormField({ f, values, setValue, err, lang, ctx }) {
  const ar = lang === "ar";
  const v = values[f.k];
  const set = (x) => setValue(f.k, x);
  const countries = useMemo(() => optCountries(lang), [lang]);
  const majors = useMemo(() => optMajors(lang), [lang]);
  const unis = useMemo(() => optUnis(lang), [lang]);
  const span = f.span === 2 || FULL.includes(f.type);
  const cls = "rp-f" + (span ? " full" : "") + (err ? " err" : "");

  if (f.type === "sec") return <h3 className="rp-sec full">{f.label[lang]}</h3>;

  if (f.type === "info") {
    const rows = f.rows ? f.rows(ctx.user, lang) : [];
    return (
      <div className="rq-rec rp-f full" style={{ marginBlockEnd: 0 }}>
        {rows.map(([k, val]) => <div key={k}><div className="k">{k}</div><div className="v">{val}</div></div>)}
      </div>
    );
  }

  if (f.type === "bank") return <BankFieldSet values={values} setValue={setValue} err={err} lang={lang} />;
  if (f.type === "excel") return <ExcelPick f={f} values={values} setValue={setValue} err={err} lang={lang} reports={ctx.reportRows || []} reqs={ctx.reqs || []} />;
  if (f.type === "regterm") return <TermPick f={f} values={values} setValue={setValue} err={err} lang={lang} terms={ctx.openTerms || []} />;
  if (f.type === "grades") return <GradesField f={f} values={values} setValue={setValue} err={err} lang={lang} ctx={ctx} />;
  if (f.type === "note") return <div className="rq-callout rp-f full" style={{ marginBlock: 0 }}>{f.text ? f.text(ctx, lang) : ""}</div>;
  if (f.type === "semesters") {
    /* Nothing here touches the record: an edited or newly registered semester
       is held in this request (semEdits / newTerms) and applied only when the
       academic advisor approves it. */
    const edits = values.semEdits || {}, added = values.newTerms || [];
    const clean = (rows) => (rows || []).filter((c) => c && String(c.name || "").trim())
      .map((c) => ({ name: String(c.name).trim(), code: String(c.code || "").trim(), credits: String(c.credits || "").trim(), ...(c.kind ? { kind: c.kind } : {}), ...(c.core ? { core: c.core } : {}) }));
    const onSave = (key, rows, dates) => {
      if (key.startsWith("new:")) {
        const k = key.slice(4);
        setValue("newTerms", added.map((t) => (t.key === k ? { ...t, courses: clean(rows), from: dates.from, to: dates.to } : t)));
      } else setValue("semEdits", { ...edits, [key]: { courses: clean(rows), from: dates.from, to: dates.to } });
    };
    const onUndo = (key) => {
      if (key.startsWith("new:")) setValue("newTerms", added.filter((t) => t.key !== key.slice(4)));
      else { const next = { ...edits }; delete next[key]; setValue("semEdits", next); }
    };
    const onRegister = (t) => setValue("newTerms", [...added, { ...t, key: "n" + Date.now().toString(36) }]);
    return <SemestersField f={f} lang={lang} stages={ctx.stages || []} semesters={ctx.semesters || []} edits={edits} added={added}
      onSave={onSave} onUndo={onUndo} onRegister={onRegister} system={(ctx.currentPlan && ctx.currentPlan.system) || "semester"}
      stageRange={values.from || values.to ? { from: values.from || "", to: values.to || "" } : null} />;
  }
  if (f.type === "stage") return <StageField f={f} value={values[f.k]} set={set} lang={lang} stages={ctx.stages || []} progress={ctx.transferProgress} />;

  if (f.type === "calc") {
    const s = spanLabel(values[f.a], values[f.b], lang);
    return (
      <div className="rp-f">
        <span className="rp-lb">{f.label[lang]}</span>
        <div className={"rp-calc" + (s ? " on" : "")}>{s || (ar ? "تُحسب تلقائيًا" : "Worked out for you")}</div>
      </div>
    );
  }

  const label = (
    <span className="rp-lb" id={"lb-" + f.k}>
      {f.label[lang]}{!f.opt && <span className="req" aria-hidden="true"> *</span>}
      {f.opt && <span className="opt">{ar ? "اختياري" : "optional"}</span>}
    </span>
  );
  const foot = (
    <>
      {f.help && !err && <span className="rp-help">{f.help[lang]}</span>}
      {err && <span className="rp-err" role="alert">{errText(err, lang)}</span>}
    </>
  );
  const wrap = (control) => <div className={cls} data-field={f.k}>{label}{control}{foot}</div>;
  const ph = f.ph ? f.ph[lang] : undefined;

  switch (f.type) {
    case "cards": {
      const opts = optionsOf(f, values);
      return wrap(
        <div className={"rp-cards n" + Math.min(opts.length, 5)} role="radiogroup" aria-labelledby={"lb-" + f.k}>
          {opts.map((o) => {
            const why = optionLocked(o, ctx.gates, ctx.svc);
            const locked = !!why;
            const busy = !locked && ctx.busyTypes && ctx.busyTypes.includes(o.v);
            return (
              <button type="button" key={o.v} role="radio" aria-checked={v === o.v} disabled={locked}
                className={"rp-card" + (v === o.v ? " on" : "") + (locked ? " locked" : "")}
                onClick={() => set(o.v)}>
                <span className="nm">{o[lang]}</span>
                {locked
                  ? <span className="ds lk"><Icon d={IC.lock} size={11} />{why[lang]}</span>
                  : busy ? <span className="ds busy"><Icon d={IC.clock} size={11} />{ar ? "لديك طلب قيد الإجراء" : "You have one in progress"}</span>
                  : o.d && <span className="ds">{o.d[lang]}</span>}
                <span className="tick"><Icon d={IC.check} size={12} /></span>
              </button>
            );
          })}
        </div>
      );
    }
    case "radio":
      return wrap(
        <div className="rp-seg" role="radiogroup" aria-labelledby={"lb-" + f.k}>
          {optionsOf(f, values).map((o) => (
            <button type="button" key={o.v} role="radio" aria-checked={v === o.v}
              className={v === o.v ? "on" : ""} onClick={() => set(o.v)}>{o[lang]}</button>
          ))}
        </div>
      );
    case "select": {
      const opts = optionsOf(f, values);
      return wrap(
        <div className="rq-ib">
          <Select lang={lang} value={v || ""} invalid={!!err} ariaLabel={f.label[lang]}
            options={opts.map((o) => ({ v: o.v, label: o[lang] + (optionLocked(o, ctx.gates, ctx.svc) ? (ar ? " (بعد المباشرة)" : " (after you commence)") : "") }))}
            onChange={(x) => { const o = opts.find((y) => String(y.v) === x); if (o && !optionLocked(o, ctx.gates, ctx.svc)) set(o.v); }} />
        </div>
      );
    }
    case "area":
      return wrap(<textarea className="rp-area" rows={f.rows || 3} value={v || ""} placeholder={ph}
        aria-labelledby={"lb-" + f.k} onChange={(e) => set(e.target.value)} />);
    case "num": case "money":
      return wrap(
        <div className="rq-ib">
          <input value={v ?? ""} inputMode="decimal" dir="ltr" style={{ textAlign: "start" }} placeholder={ph}
            aria-labelledby={"lb-" + f.k}
            onChange={(e) => set(e.target.value.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d.]/g, ""))} />
        </div>
      );
    case "date": {
      const today = new Date();
      const iso = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
      return wrap(
        <>
          <DateField value={v || ""} lang={lang} invalid={!!err}
            min={f.future ? iso : (f.after && values[f.after]) || undefined} max={f.past ? iso : undefined}
            onChange={set} />
          {v && <span className="rp-hijri">{hijriLabel(v, lang)}</span>}
        </>
      );
    }
    case "country":
      return wrap(<Combo options={countries} value={v || ""} onPick={(x) => set(x)} invalid={!!err}
        placeholder={ar ? "ابحث عن دولة" : "Search for a country"} emptyText={ar ? "لا نتائج" : "No matches"} />);
    case "uni":
      return wrap(<UniCombo f={f} v={v} set={set} values={values} user={ctx && ctx.user} lang={lang} err={err} all={unis} />);
    case "major":
      return wrap(<MajorPicker value={v || ""} onPick={(x) => set(x)} lang={lang} invalid={!!err} />);
    case "airport":
      return wrap(<AirportPicker value={v || ""} lang={lang} invalid={!!err} onPick={(a) => set(a.i)}
        placeholder={ar ? "مدينة أو رمز المطار" : "City or airport code"} emptyText={ar ? "لا نتائج" : "No matches"} />);
    case "companions": {
      const people = [...(f.self ? [{ id: "self", name: ar ? "أنا" : "Me" }] : []), ...(ctx.dependents || [])];
      const sel = v || [];
      const toggle = (id) => set(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
      return wrap(people.length ? (
        <div className="rp-chips">
          {people.map((p) => {
            const id = String(p.id);
            const on = sel.includes(id);
            return (
              <button type="button" key={id} className={"rp-chip" + (on ? " on" : "")} aria-pressed={on} onClick={() => toggle(id)}>
                <Icon d={on ? IC.check : IC.user} size={13} />{p.name || (ar ? "مرافق" : "Companion")}
              </button>
            );
          })}
        </div>
      ) : <div className="rp-none">{ar ? "لا يوجد مرافقون مسجّلون في ملفك. أضِفهم من خدمة «المرافقون»." : "No companions on your file yet. Add them through the Companions service."}</div>);
    }
    case "reqlink": {
      const pool = (ctx.reqs || []).filter((r) => r.status === "approved" && (!f.svcs || f.svcs.includes(r.svc)));
      return wrap(pool.length ? (
        <div className="rq-ib">
          <Select lang={lang} value={v || ""} invalid={!!err} ariaLabel={f.label[lang]} placeholder={ar ? "اختر الطلب أو ابحث برقمه…" : "Choose the request, or search its number…"}
            options={pool.map((r) => ({ v: r.id, label: `${r.ref}: ${ctx.titleOf(r)}` }))} onChange={set} />
        </div>
      ) : <div className="rp-none">{ar ? "لا يوجد طلب معتمد مرتبط حتى الآن." : "You have no approved request to link yet."}</div>);
    }
    case "list": {
      const rows = v && v.length ? v : [{}];
      const upd = (i, k, x) => set(rows.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
      const tpl = (f.cols || []).map((c) => (c.w || 1) + "fr").join(" ");
      return wrap(
        <div className="rp-list">
          <div className="rp-list-h" style={{ gridTemplateColumns: tpl + " 34px" }}>
            {f.cols.map((c) => <span key={c.k}>{c.label[lang]}</span>)}<span />
          </div>
          {rows.map((r, i) => (
            <div className="rp-list-r" key={i} style={{ gridTemplateColumns: tpl + " 34px" }}>
              {f.cols.map((c) => (c.type === "select" ? (
                <Select key={c.k} lang={lang} value={r[c.k] || ""} ariaLabel={c.label[lang]}
                  options={(c.opts || []).map((o) => ({ v: o.v, label: o[lang] }))} onChange={(x) => upd(i, c.k, x)} />
              ) : (
                <input key={c.k} value={r[c.k] || ""} aria-label={c.label[lang]} placeholder={c.ph ? c.ph[lang] : c.label[lang]}
                  dir={c.ltr || c.type === "num" ? "ltr" : undefined} inputMode={c.type === "num" ? "numeric" : undefined}
                  onChange={(e) => upd(i, c.k, c.type === "num" ? digitsOnly(e.target.value, 3) : e.target.value)} />
              )))}
              <button type="button" className="rq-iconbtn danger" aria-label={ar ? "حذف الصف" : "Remove row"}
                disabled={rows.length === 1} onClick={() => set(rows.filter((_, j) => j !== i))}>
                <Icon d={IC.trash} size={14} />
              </button>
            </div>
          ))}
          <button type="button" className="rp-add" onClick={() => set([...rows, {}])}>
            <Icon d={IC.plus} size={14} />{ar ? "إضافة صف" : "Add a row"}
          </button>
        </div>
      );
    }
    default:
      return wrap(
        <div className="rq-ib">
          <input value={v || ""} placeholder={ph} dir={f.ltr ? "ltr" : undefined} style={f.ltr ? { textAlign: "start" } : undefined}
            aria-labelledby={"lb-" + f.k} onChange={(e) => set(e.target.value)} />
        </div>
      );
  }
}

/* One attachment slot: what is needed, attach / replace / remove. */
/* A request's attachment slot: the same control as every other file slot
   (attach new, or choose one of your documents by the category it was first
   uploaded as). */
export function FileSlot({ f, value, onChange, err, lang, uploads }) {
  const ar = lang === "ar";
  return (
    <div data-field={"file:" + f.k}>
      <DocSlot lang={lang} label={f.label[lang]} required={!f.opt} optional={!!f.opt} error={!!err}
        value={value || null} onChange={onChange} uploads={uploads || []}
        hint={(f.hint ? f.hint[lang] + (ar ? ". " : ". ") : "") + (f.opt ? (ar ? "اختياري، PDF أو صورة" : "Optional, PDF or image") : (ar ? "مطلوب، PDF أو صورة" : "Required, PDF or image"))} />
    </div>
  );
}

/* The study stage is not chosen: it is the university the student is at now.
   It fills itself (and refreshes an old draft after a transfer), and earlier
   stages are listed underneath with how they ended. */
const STAGE_TAG = {
  current: ["الحالية", "Current"], incomplete: ["غير مكتملة", "Incomplete"], complete: ["مكتملة", "Complete"], pending: ["قادمة", "Upcoming"],
};
function StageField({ f, value, set, lang, stages, progress }) {
  const ar = lang === "ar";
  const cur = stages.find((s) => s.status === "current");
  const want = cur ? { ar: cur.uni.ar, en: cur.uni.en, deg: cur.degree ? cur.degree.en : "" } : null;
  useEffect(() => {
    if (want && (!value || value.en !== want.en || (value.deg || "") !== want.deg)) set(want);
  }, [want && want.en + want.deg]); // eslint-disable-line react-hooks/exhaustive-deps
  const sub = (s) => [s.degree && s.degree[lang], s.major && s.major[lang]].filter(Boolean).join(ar ? "، " : ", ");
  const past = stages.filter((s) => s.status !== "current");
  return (
    <div className="rp-f full">
      <span className="rp-lb">{f.label[lang]}</span>
      <div className="rp-stage">
        {cur ? (
          <div className="rp-stage-row cur">
            <div><b>{cur.uni[lang]}</b>{sub(cur) && <span>{sub(cur)}</span>}</div>
            <em>{STAGE_TAG.current[ar ? 0 : 1]}</em>
          </div>
        ) : <div className="rp-none">{ar ? "لا توجد مرحلة حالية." : "No current stage."}</div>}
        {past.map((s, i) => (
          <div key={i} className={"rp-stage-row " + s.status}>
            <div><b>{s.uni[lang]}</b>{sub(s) && <span>{sub(s)}</span>}
              {s.status === "pending" && progress && progress.pending && (
                <ul className="rp-tr-steps">
                  {transferSteps(progress, lang).map((st) => (
                    <li key={st.k} className={st.ok ? "ok" : st.opt ? "opt" : ""}><Icon d={st.ok ? IC.check : st.opt ? IC.plus : IC.clock} size={13} />{st.text}{st.opt && !st.ok && <em className="rq-opt-tag">{ar ? "اختياري" : "Optional"}</em>}</li>
                  ))}
                </ul>
              )}
            </div>
            <em>{(STAGE_TAG[s.status] || ["", ""])[ar ? 0 : 1]}</em>
          </div>
        ))}
      </div>
      <span className="rp-help">{ar ? "مرحلتك هي جامعتك الحالية، وتتغيّر تلقائيًا عند اعتماد طلب انتقال." : "Your stage is the university you are at now. It changes on its own when a transfer is approved."}</span>
    </div>
  );
}

/* Every semester on file, grouped under the university (stage) it belongs to,
   newest stage first. Read-only: reports add to it, the plan builds on it. */
function SemestersField({ f, lang, stages, semesters: onFile, edits = {}, added = [], onSave, onUndo, onRegister, system, stageRange }) {
  const [adding, setAdding] = useState(false);
  const ar = lang === "ar";
  /* What's on file, with this request's changes laid over it (marked). */
  const ixOf = (st) => {
    if (!st) return 0;
    const at = stages.map((s, i) => [s, i]).filter(([s]) => s.uni.en === st.en);
    if (!at.length) return -1;
    const exact = st.deg && at.find(([s]) => s.degree && s.degree.en === st.deg);
    return (exact || at[at.length - 1])[1];
  };
  const semesters = [
    ...onFile.map((s) => (s.editKey && edits[s.editKey]
      ? { ...s, list: edits[s.editKey].courses, from: edits[s.editKey].from || s.from, to: edits[s.editKey].to || s.to, pending: "changed" } : s)),
    ...added.map((t) => ({ key: "new:" + t.key, editKey: "new:" + t.key, term: t.term, from: t.from, to: t.to, si: ixOf(t.stage),
      kind: "registered", status: "registered", list: t.courses || [], pending: "new", fg: t.fg })),
  ];
  const n = (x) => (x === undefined || x === null || x === "" ? "" : num(String(x), lang));
  const groups = stages.map((st, i) => ({ st, rows: semesters.filter((s) => s.si === i) })).reverse();
  const orphan = semesters.filter((s) => s.si < 0);
  if (orphan.length) groups.push({ st: null, rows: orphan });
  const facts = (s) => s.kind === "registered"
    ? [ar ? "مسجّل، بانتظار التقرير" : "Registered, awaiting its report",
       s.fg === "yes" ? (ar ? "مع طلب ضمان مالي" : "with an FG request") : "",
       (s.list || []).length ? count(s.list.length, "course", lang) : "",
       s.from ? `${isoToDmy(s.from)}${s.to ? (ar ? " إلى " : " to ") + isoToDmy(s.to) : ""}` : ""]
    : [s.gpa ? (ar ? `المعدل الفصلي ${n(s.gpa)}${s.scale ? " من " + n(s.scale) : ""}` : `Term GPA ${n(s.gpa)}${s.scale ? " / " + s.scale : ""}`) : "",
       s.cgpa ? (ar ? `التراكمي ${n(s.cgpa)}${s.scale ? " من " + n(s.scale) : ""}` : `Cumulative ${n(s.cgpa)}${s.scale ? " / " + s.scale : ""}`) : "",
       s.hdone ? (ar ? `${n(s.hdone)} من ${count(s.hreg || s.hdone, "hour", lang, { obl: true })}` : `${s.hdone} of ${count(s.hreg || s.hdone, "hour", lang)}`) : ""];
  const total = semesters.length;
  return (
    <div className="rp-f full">
      <span className="rp-lb">{f.label[lang]}{total ? <span className="opt">{count(total, "term", lang)}</span> : null}</span>
      {total ? (
        <div className="rp-sems">
          {groups.filter((g) => g.rows.length).map((g, i) => (
            <div key={i} className="rp-sems-g">
              <div className="rp-sems-h">
                <b>{g.st ? g.st.uni[lang] : (ar ? "غير محدد" : "Unassigned")}{g.st && g.st.degree && <span>{g.st.degree[lang]}</span>}</b>
                {g.st && <em className={g.st.status}>{(STAGE_TAG[g.st.status] || ["", ""])[ar ? 0 : 1]}</em>}
              </div>
              {g.rows.map((s) => <SemesterRow key={s.key} s={s} lang={lang} facts={facts(s)} onSave={onSave} onUndo={onUndo}
                others={semesters.filter((o) => o.key !== s.key)} limit={g.st && g.st.status === "current" ? stageRange : null} />)}
            </div>
          ))}
        </div>
      ) : (
        <div className="rp-none">{ar ? "لا توجد فصول مسجّلة بعد." : "No semesters on file yet."}</div>
      )}
      {(Object.keys(edits).length > 0 || added.length > 0) && (
        <p className="rq-callout" style={{ marginBlockStart: 10 }}>{ar
          ? "تعديلات الفصول تُرسل مع هذا الطلب إلى مشرفك الدراسي، ولا تظهر في سجلك قبل اعتماده."
          : "Semester changes are sent with this request to your academic advisor, and only reach your record once they approve it."}</p>
      )}
      {onRegister && (adding
        ? <RegisterTerm lang={lang} stages={stages} system={system} others={semesters} stageRange={stageRange} onCancel={() => setAdding(false)}
            onSave={(t) => { onRegister(t); setAdding(false); }} />
        : <div className="rp-sems-act" style={{ marginBlockStart: 10 }}>
            <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => setAdding(true)}>
              <Icon d={IC.plus} size={14} />{ar ? "تسجيل فصل دراسي" : "Register a semester"}
            </button>
          </div>)}
    </div>
  );
}

/* One semester: its facts, and its courses with credits. Opening it lists the
   courses; a semester on file can be corrected in place. One under review is
   read-only until it is decided. */
/* What's wrong with a semester's dates, if anything: missing, backwards,
   clashing with another semester, or outside the stage. */
function semDateProblem(range, others, limit, lang) {
  const ar = lang === "ar";
  if (!range.from || !range.to) return ar ? "أدخل تاريخَي البداية والنهاية." : "Enter both dates.";
  if (range.to <= range.from) return ar ? "تاريخ النهاية يجب أن يكون بعد البداية." : "The end date must be after the start.";
  const c = clashWith(range, others);
  if (c) {
    const when = `${isoToDmy(c.from)}${ar ? " إلى " : " to "}${isoToDmy(c.to)}`;
    return ar ? `تتداخل هذه التواريخ مع «${c.term || "فصل آخر"}» (${when}). لا يجتمع فصلان في يوم واحد.`
      : `These dates overlap ${c.term || "another semester"} (${when}). Two semesters can't share a day.`;
  }
  if (limit && !insideRange(range, limit)) {
    const when = `${limit.from ? isoToDmy(limit.from) : "…"}${ar ? " إلى " : " to "}${limit.to ? isoToDmy(limit.to) : "…"}`;
    return ar ? `الفصل خارج تواريخ مرحلتك (${when}).` : `This semester falls outside your stage dates (${when}).`;
  }
  return "";
}

function SemesterRow({ s, lang, facts, onSave, onUndo, others = [], limit = null }) {
  const ar = lang === "ar";
  const n = (x) => (x === undefined || x === null || x === "" ? "" : num(String(x), lang));
  const [rows, setRows] = useState(null);
  const [dates, setDates] = useState({ from: "", to: "" });
  const [dateErr, setDateErr] = useState("");
  const list = s.list || [];
  const credits = (l) => l.reduce((t, c) => t + (parseInt(c.credits, 10) || 0), 0);
  /* Only a registered term that has not been reported on can be edited; a
     reported term's courses are what was graded. */
  const canEdit = s.status === "registered" && !!s.editKey && !!onSave;
  const startEdit = () => { setRows(list.length ? list.map((c) => ({ ...c })) : [{ name: "", code: "", credits: "" }]); setDates({ from: s.from || "", to: s.to || "" }); setDateErr(""); };
  const upd = (i, k, v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const save = () => {
    const bad = semDateProblem(dates, others, limit, lang);
    if (bad) { setDateErr(bad); return; }
    onSave(s.editKey || s.key, rows, dates); setRows(null);
  };
  return (
    <div className="rp-sems-row">
      <div className="t">{s.term || (ar ? "فصل" : "Term")}</div>
      <div className="f">{facts.filter(Boolean).join(ar ? "، " : ", ")}</div>
      {s.pending ? <span className="tag pend">{s.pending === "new" ? (ar ? "جديد، لم يُطبَّق بعد" : "New, not applied yet") : (ar ? "معدَّل، لم يُطبَّق بعد" : "Changed, not applied yet")}</span>
        : s.status === "review" ? <span className="tag">{ar ? "قيد المراجعة" : "Under review"}</span>
        : s.ref ? <span className="ref" dir="ltr">{s.ref}</span> : <span />}
      <div className="c">
        {!rows && (
          <div className="rp-sems-act">
            <span className="rp-sems-sum">
              {list.length ? `${count(list.length, "course", lang)}${ar ? "، " : ", "}${count(credits(list), "credit", lang)}`
                : (ar ? "لا مواد مسجّلة" : "No courses recorded")}
            </span>
            {canEdit && <button type="button" className="rq-btn rq-ghost rp-sm" onClick={startEdit}>{ar ? "تعديل الفصل" : "Edit semester"}</button>}
            {s.pending && onUndo && <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => onUndo(s.editKey)}>{s.pending === "new" ? (ar ? "إزالة" : "Remove") : (ar ? "تراجع عن التعديل" : "Undo the change")}</button>}
          </div>
        )}
        {!rows && list.length > 0 && (
          <table className="rp-courses">
            <thead><tr><th>{ar ? "المادة" : "Course"}</th><th>{ar ? "الرمز" : "Code"}</th><th>{ar ? "الساعات" : "Credits"}</th>{list.some((c) => c.grade) && <th>{ar ? "الدرجة" : "Grade"}</th>}</tr></thead>
            <tbody>{list.map((c, i) => (
              <tr key={i}><td>{c.name}</td><td><bdi dir="ltr">{c.code}</bdi></td><td>{n(c.credits)}</td>{list.some((x) => x.grade) && <td><bdi dir="ltr">{c.grade}</bdi></td>}</tr>
            ))}</tbody>
          </table>
        )}
        {rows && (
          <div className="rp-courses-ed">
            <div className="rp-sem-dates">
              {[["from", ar ? "بداية الفصل" : "Semester starts"], ["to", ar ? "نهاية الفصل" : "Semester ends"]].map(([k, lb]) => (
                <label key={k} className="rp-sem-date">
                  <span>{lb}</span>
                  <DateField value={dates[k]} lang={lang} invalid={dateErr && (!dates[k] || (k === "to" && dates.to <= dates.from))}
                    min={k === "to" ? dates.from || undefined : undefined}
                    onChange={(v) => { setDates((d) => ({ ...d, [k]: v })); setDateErr(""); }} />
                  {dates[k] && <span className="rp-hijri">{hijriLabel(dates[k], lang)}</span>}
                </label>
              ))}
              {dateErr && <span className="rq-fe" role="alert">{dateErr}</span>}
            </div>
            {rows.map((c, i) => (
              <div key={i} className="rp-course-ed">
                <input value={c.name} onChange={(e) => upd(i, "name", e.target.value)} placeholder={ar ? "اسم المادة" : "Course name"} aria-label={ar ? "اسم المادة" : "Course name"} />
                <input value={c.code} onChange={(e) => upd(i, "code", e.target.value)} placeholder={ar ? "الرمز" : "Code"} dir="ltr" aria-label={ar ? "الرمز" : "Code"} />
                <input value={c.credits} onChange={(e) => upd(i, "credits", digitsOnly(e.target.value, 2))} placeholder={ar ? "الساعات" : "Credits"} inputMode="numeric" dir="ltr" aria-label={ar ? "الساعات" : "Credits"} />
                <button type="button" className="rp-iconx" onClick={() => setRows((r) => r.filter((_, j) => j !== i))} aria-label={ar ? "حذف المادة" : "Remove course"}><Icon d={IC.x} size={14} /></button>
              </div>
            ))}
            <div className="rp-sems-act">
              <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => setRows((r) => [...r, { name: "", code: "", credits: "" }])}>{ar ? "إضافة مادة" : "Add a course"}</button>
              <span className="sum">{ar ? `المجموع: ${count(credits(rows), "credit", lang)}` : `Total ${count(credits(rows), "credit", lang)}`}</span>
              <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => setRows(null)}>{ar ? "إلغاء" : "Cancel"}</button>
              <button type="button" className="rq-btn rq-primary rp-sm" onClick={save}>{ar ? "حفظ" : "Save"}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* The bank details a transfer into the chosen country needs (data/bank.js).
   Rendered as ordinary grid fields; `err` is a map of field key → code. */
function BankFieldSet({ values, setValue, err, lang }) {
  const ar = lang === "ar";
  const errs = err && typeof err === "object" ? err : {};
  return bankFields(values.country).map((f) => {
    const e = errs[f.k];
    const ph = f.ph ? (typeof f.ph === "string" ? f.ph : f.ph[lang]) : undefined;
    return (
      <div key={f.k} className={"rp-f" + (e ? " err" : "")} data-field={"bank_" + f.k}>
        <span className="rp-lb" id={"lb-bank-" + f.k}>{f.label[lang]}<span className="req"> *</span></span>
        {f.kind === "select" ? (
          <div className="rq-ib">
            <Select lang={lang} value={values[f.k] || ""} invalid={!!e} ariaLabel={f.label[lang]}
              options={(f.opts || []).map((o) => ({ v: o.v, label: o[lang] }))} onChange={(x) => setValue(f.k, x)} />
          </div>
        ) : (
          <div className="rq-ib">
            <input value={values[f.k] || ""} placeholder={ph} dir={f.ltr ? "ltr" : undefined} style={f.ltr ? { textAlign: "start" } : undefined}
              inputMode={f.numeric ? "numeric" : undefined} aria-labelledby={"lb-bank-" + f.k}
              onChange={(ev) => setValue(f.k, f.numeric ? digitsOnly(ev.target.value, 34) : ev.target.value)} />
          </div>
        )}
        {e && <span className="rp-err" role="alert">{errText(e, lang)}</span>}
      </div>
    );
  });
}

/* مكافأة التفوق: pick the semester that earned it. Only approved reports
   whose semester GPA qualifies, and that no open or approved claim uses. */
function ExcelPick({ f, values, setValue, err, lang, reports, reqs }) {
  const ar = lang === "ar";
  const n = (x) => num(String(x), lang);
  const used = new Set(reqs.filter((r) => r.svc === "compensation" && ["review", "approved"].includes(r.status) && r.values && r.values.xterm)
    .map((r) => r.values.xterm));
  const pool = reports.map((r) => ({ r, tier: r.excel || excelTier(r.gpa, r.scale) }))
    .filter((x) => x.tier && !x.r.excelClaimed && (!used.has(x.r.ref) || values.xterm === x.r.ref));
  const label = (x) => `${x.r.term}${ar ? "، معدل " : ", GPA "}${n(x.r.gpa)} ${ar ? "من" : "/"} ${n(x.r.scale || 4)}`;
  const pick = (x) => { setValue("xterm", x.r.ref); setValue("xtier", x.tier); setValue("xlabel", label(x)); };
  return (
    <div className={"rp-f full" + (err ? " err" : "")} data-field={f.k}>
      <span className="rp-lb" id={"lb-" + f.k}>{f.label[lang]}</span>
      {pool.length ? (
        <div className="rp-regterm" role="radiogroup" aria-labelledby={"lb-" + f.k}>
          {pool.map((x) => {
            const on = values.xterm === x.r.ref;
            const t = EXCEL_TIERS[x.tier];
            return (
              <button type="button" key={x.r.ref} role="radio" aria-checked={on} className={"rp-term" + (on ? " on" : "")} onClick={() => pick(x)}>
                <b>{label(x)}</b>
                <span>{(x.tier === "top" ? (ar ? "المكافأة الأعلى: " : "Top reward: ") : (ar ? "المكافأة: " : "Reward: ")) + t[lang]}{ar ? `، ${n(t.sar.toLocaleString("en"))} ريال` : `, SAR ${t.sar.toLocaleString("en")}`}</span>
              </button>
            );
          })}
        </div>
      ) : <div className="rp-none">{ar ? "لا يوجد فصل يستحق المكافأة حتى الآن. تستحقها حين يُعتمد تقرير بمعدل فصلي ٣٫٠٠ من ٤ أو أعلى (أو ما يعادله)." : "No semester qualifies yet. A semester earns it once its report is approved with a GPA of 3.00 out of 4 or higher (or the equivalent)."}</div>}
      {f.help && <span className="rp-help">{f.help[lang]}</span>}
      {err && <span className="rp-err">{ar ? "اختر الفصل." : "Choose the semester."}</span>}
    </div>
  );
}

/* An academic report is on a term you are registered in. Picking the term
   brings its registered courses into the grades table below. */
function TermPick({ f, values, setValue, err, lang, terms }) {
  const ar = lang === "ar";
  const n = (x) => num(String(x), lang);
  const pick = (t) => {
    setValue("term", t.key);
    setValue("termName", t.term);
    setValue("grades", t.courses.map((c) => ({ name: c.name, code: c.code, credits: c.credits, grade: "" })));
  };
  return (
    <div className={"rp-f full" + (err ? " err" : "")} data-field={f.k}>
      <span className="rp-lb">{f.label[lang]}<span className="req" aria-hidden="true"> *</span></span>
      {terms.length ? (
        <div className="rp-terms" role="radiogroup">
          {terms.map((t) => {
            const on = values.term === t.key;
            const cr = t.courses.reduce((s, c) => s + (parseInt(c.credits, 10) || 0), 0);
            return (
              <button type="button" key={t.key} role="radio" aria-checked={on} className={"rp-term" + (on ? " on" : "")} onClick={() => pick(t)}>
                <b>{t.term}</b>
                <span>{ar ? `مسجّل فيه ${count(t.courses.length, "course", lang)}، ${count(cr, "credit", lang)}` : `${count(t.courses.length, "course", lang)} registered, ${count(cr, "credit", lang)}`}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rp-none">{ar
          ? "لا يوجد فصل مسجّل بانتظار تقرير."
          : "No registered term is waiting for a report."}</div>
      )}
      {err && <span className="rp-err">{ar ? "اختر الفصل" : "Choose the term"}</span>}
    </div>
  );
}

/* The registered courses, with a box for the grade in each. Correcting a
   report shows that report's courses with the grades on file. */
function GradesField({ f, values, setValue, err, lang, ctx }) {
  const ar = lang === "ar";
  const n = (x) => (x === undefined || x === null || x === "" ? "" : num(String(x), lang));
  const editing = values.type === "edit";
  const target = editing ? (ctx.reqs || []).find((r) => r.id === values.target) : null;
  const row = target ? (ctx.reportRows || []).find((r) => r.ref === target.ref) : null;
  const source = editing ? ((row && row.courses) || (target && target.values.grades) || []) : null;
  /* Correcting a report: load its courses and grades once the report is chosen. */
  useEffect(() => {
    if (!editing || !source) return;
    const sig = (l) => (l || []).map((c) => c.name).join("|");
    if (sig(values.grades) !== sig(source)) setValue("grades", source.map((c) => ({ name: c.name, code: c.code || "", credits: c.credits || "", grade: c.grade || "" })));
  }, [editing, values.target]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Correcting an older report: it had no grade type, so work it out. */
  useEffect(() => {
    if (editing && source && !values.gtype) setValue("gtype", gradeTypeOf({ grades: source }));
  }, [editing, values.target]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = values.grades || [];
  const set = (i, g) => setValue("grades", rows.map((c, j) => (j === i ? { ...c, grade: g } : c)));
  const gtype = values.gtype, gmax = values.gmax;
  const gopts = useMemo(() => gradeOptions(gtype, gmax, lang), [gtype, gmax, lang]);
  const ready = gtype === "letter" || (gtype === "numeric" && !!gmax);
  const credits = rows.reduce((s, c) => s + (parseInt(c.credits, 10) || 0), 0);
  if (!rows.length) {
    return (
      <div className={"rp-f full" + (err ? " err" : "")} data-field={f.k}>
        <span className="rp-lb">{f.label[lang]}</span>
        <div className="rp-none">{editing
          ? (ar ? "اختر التقرير المراد تعديله لتظهر مواده." : "Choose the report to correct and its courses appear here.")
          : (ar ? "اختر الفصل لتظهر مواده المسجّلة." : "Choose the term and its registered courses appear here.")}</div>
      </div>
    );
  }
  return (
    <div className={"rp-f full" + (err ? " err" : "")} data-field={f.k}>
      <span className="rp-lb">{f.label[lang]}<span className="opt">{`${count(rows.length, "course", lang)}${ar ? "، " : ", "}${count(credits, "credit", lang)}`}</span></span>
      <table className="rp-courses rp-grades">
        <thead><tr><th>{ar ? "المادة" : "Course"}</th><th>{ar ? "الرمز" : "Code"}</th><th>{ar ? "الساعات" : "Credits"}</th><th>{ar ? "الدرجة" : "Grade"}</th></tr></thead>
        <tbody>{rows.map((c, i) => (
          <tr key={i}>
            <td>{c.name}</td><td><bdi dir="ltr">{c.code}</bdi></td><td>{n(c.credits)}</td>
            <td className="rp-grade-cell">{ready ? (
              <Select lang={lang} value={c.grade || ""} options={gopts} invalid={!!err && !String(c.grade || "").trim()}
                onChange={(g) => set(i, g)} ariaLabel={(ar ? "الدرجة في " : "Grade in ") + c.name}
                placeholder={ar ? "اختر الدرجة…" : "Choose the grade…"} />
            ) : <span className="rp-none-sm">{ar ? "اختر نوع الدرجات أولًا" : "Choose the grade type first"}</span>}</td>
          </tr>
        ))}</tbody>
      </table>
      {err && <span className="rp-err">{ar ? "أدخل درجتك في كل مادة" : "Enter your grade in every course"}</span>}
      <span className="rp-help">{ar ? "المواد من تسجيلك لهذا الفصل. لتعديلها، افتح «الخطة الدراسية»." : "These are the courses you registered for this term. To change them, open Study plan."}</span>
    </div>
  );
}

/* Register a semester: which university (the current one, or the one a
   transfer is waiting on), the period and its dates, confirmed first, then
   its courses. The same pieces as start-study. */
function RegisterTerm({ lang, stages, system, onSave, onCancel, others = [], stageRange = null }) {
  const ar = lang === "ar";
  const targets = stages.filter((s) => s.status === "current" || s.status === "pending");
  const [si, setSi] = useState(() => { const p = targets.findIndex((s) => s.status === "pending"); return p >= 0 ? p : 0; });
  const [d, setD] = useState({ stage: { system: system || "semester", count: 10 }, courses: [] });
  const target = targets[si];
  /* Does this semester need a tuition guarantee (FG)? Asked here; the
     reviewer decides it with the request (see the studyplan outcome). */
  const [fg, setFg] = useState("");
  /* The new semester's dates against every other semester (on file, changed
     or added in this request) and, at the current university, the stage. */
  const range = { from: d.semStart || "", to: d.semEnd || "" };
  const dateBad = range.from && range.to
    ? semDateProblem(range, others, target && target.status === "current" ? stageRange : null, lang) : "";
  const ready = !dateBad && !semConfirmValidate(d).length && (d.courses || []).length > 0 && d.courses.every((c) => c.name && c.code && c.credits) && !!fg;
  const save = () => onSave({
    fg,
    stage: { ar: target.uni.ar, en: target.uni.en, deg: target.degree ? target.degree.en : "" },
    term: periodLabel(d, lang), from: d.semStart, to: d.semEnd,
    courses: d.courses.map((c) => ({ name: c.name, code: c.code, credits: c.credits, kind: c.kind, core: c.core })),
  });
  return (
    <div className="rp-regterm">
      <div className="rq-stage-h">{ar ? "تسجيل فصل دراسي" : "Register a semester"}</div>
      {targets.length > 1 && (
        <div className="rq-radios" style={{ marginBlockEnd: 12 }}>
          {targets.map((s, i) => (
            <label key={i} className={"rq-radio" + (si === i ? " on" : "")}>
              <input type="radio" name="rt-stage" checked={si === i} onChange={() => setSi(i)} />
              <span>{s.uni[lang]} ({(STAGE_TAG[s.status] || ["", ""])[ar ? 0 : 1]})</span>
            </label>
          ))}
        </div>
      )}
      <SemesterSetup lang={lang} data={d} setData={setD} errors={[]} />
      {dateBad && <p className="rq-callout warn" role="alert" style={{ marginBlock: "10px 0" }}>{dateBad}</p>}
      {d.semConfirmed && <div className="rq-sem-courses"><SafeerCourses lang={lang} data={d} setData={setD} errors={[]} /></div>}
      {d.semConfirmed && (
        <div className="rq-fgask">
          <div className="t">{ar ? "هل تحتاج ضمانًا ماليًا (FG) لرسوم هذا الفصل؟" : "Do you need a financial guarantee (FG) for this semester's tuition?"}</div>
          <div className="rq-radios">
            {[["yes", ar ? "نعم" : "Yes"], ["no", ar ? "لا" : "No"]].map(([k, l]) => (
              <label key={k} className={"rq-radio" + (fg === k ? " on" : "")}>
                <input type="radio" name="rt-fg" checked={fg === k} onChange={() => setFg(k)} /><span>{l}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      <div className="rp-sems-act" style={{ marginBlockStart: 12 }}>
        <button type="button" className="rq-btn rq-ghost rp-sm" onClick={onCancel}>{ar ? "إلغاء" : "Cancel"}</button>
        <button type="button" className="rq-btn rq-primary rp-sm" disabled={!ready} onClick={save}>
          <Icon d={IC.check} size={14} />{ar ? "حفظ الفصل" : "Save the semester"}
        </button>
      </div>
    </div>
  );
}

/* A university picker that lists only the universities the field allows
   (unisFor): for a change of university, those in the study country; for a
   change of country, those in the new one. Picking another country clears a
   listed university from the old one. */
function UniCombo({ f, v, set, values, user, lang, err, all }) {
  const ar = lang === "ar";
  const allowed = unisFor(f, values, user);
  const names = new Set(allowed.map((u) => u.en));
  const list = f.inCountry ? all.filter((o) => names.has(o.v)) : all;
  const scope = f.inCountry ? f.inCountry(values || {}, user || {}) : null;
  useEffect(() => {
    if (f.inCountry && v && UNIS.some((u) => u.en === v) && !names.has(v)) set("");
  }, [scope]); // eslint-disable-line react-hooks/exhaustive-deps
  const empty = scope === "" ? (ar ? "اختر الدولة الجديدة أولًا" : "Choose the new country first") : (ar ? "اكتب الاسم كما هو" : "Type the name as it is");
  return <Combo options={list} value={v || ""} onPick={(x) => set(x)} allowFree invalid={!!err}
    placeholder={ar ? "اكتب اسم المؤسسة" : "Type the institution"} emptyText={empty} />;
}
