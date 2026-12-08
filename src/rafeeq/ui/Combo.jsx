import React, { useState, useRef, useEffect, useMemo } from "react";
import { Icon } from "./Icon.jsx";
import { AIRPORTS, cityLabel, aptLabel, aptByCode, VISA_GROUPS, CITY_AR } from "../data/airports.js";
import { COUNTRIES, cLabel, COUNTRY_AR } from "../data/countries.js";
import { MAJORS } from "../data/domain.js";
import { MAJOR_FIELDS } from "../data/majors.js";

/* Every dropdown in Rafeeq is searchable: a drop-in for <select>.
   options: [{ v, label, sub?, group? }]; onChange gets the chosen value. */
export function Select({ value, onChange, options, placeholder, disabled, invalid, lang, ariaLabel }) {
  const ar = lang === "ar";
  const opts = useMemo(() => (options || []).map((o) => ({ v: String(o.v), label: o.label, sub: o.sub, group: o.group,
    hay: (String(o.label) + " " + (o.sub || "") + " " + (o.group || "") + " " + o.v).toLowerCase() })), [options]);
  return (
    <Combo options={opts} value={value == null ? "" : String(value)} onPick={(v) => onChange(v)} ariaLabel={ariaLabel}
      placeholder={placeholder || (ar ? "اختر أو ابحث…" : "Choose or search…")} disabled={disabled} invalid={invalid}
      emptyText={ar ? "لا نتائج" : "No matches"} />
  );
}

export function Combo({ options, value, onPick, placeholder, disabled, invalid, allowFree, emptyText, maxRows = 60, ariaLabel }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const boxRef = useRef(null);
  const inRef = useRef(null);

  const sel = options.find(o => o.v === value);
  const query = q.trim().toLowerCase();
  const res = (query ? options.filter(o => o.hay.includes(query)) : options).slice(0, maxRows);

  useEffect(() => { setHi(0); }, [q, open]);
  useEffect(() => {
    if (!open || !boxRef.current) return;
    const el = boxRef.current.querySelector('[data-hi="1"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }, [hi, open]);

  const choose = (o) => { onPick(o.v, o); setQ(""); setOpen(false); };
  /* Caret toggles the list. preventDefault stops the browser moving focus,
     which matters both ways: closing must not blur (the blur timer would race)
     and opening must not fire onFocus a second time (that would re-open what we
     just closed). Focus is only pushed when opening from a cold state. */
  const toggle = (e) => {
    e.preventDefault();
    if (disabled) return;
    if (open) { setOpen(false); return; }
    setQ("");
    setOpen(true);
    if (inRef.current && document.activeElement !== inRef.current) inRef.current.focus();
  };
  const onKey = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) { setOpen(true); return; }
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setHi(h => Math.min(h + 1, res.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (res[hi]) choose(res[hi]);
      else if (allowFree && q.trim()) { onPick(q.trim(), null); setOpen(false); }
    } else if (e.key === "Escape") { setOpen(false); }
  };

  let lastGroup = null;
  return (
    <div className="rq-combo">
      <input ref={inRef} value={open ? q : (sel ? sel.label : (allowFree ? (value || "") : ""))}
        disabled={disabled} className={invalid ? "err" : ""} placeholder={placeholder}
        autoComplete="off" role="combobox" aria-expanded={open} aria-label={ariaLabel}
        onFocus={() => { setQ(""); setOpen(true); }}
        onClick={() => { if (!open) setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={e => { setQ(e.target.value); setOpen(true); if (allowFree) onPick(e.target.value, null); }}
        onKeyDown={onKey} />
      <button type="button" className={"rq-combo-caret" + (open ? " open" : "")} tabIndex={-1}
        aria-label="toggle" disabled={disabled} onMouseDown={toggle}>
        <Icon d='<path d="M6 9l6 6 6-6"/>' size={15} />
      </button>
      {open && (
        <div className="rq-combo-list" ref={boxRef}>
          {res.length ? res.map((o, n) => {
            const head = o.group && o.group !== lastGroup ? (lastGroup = o.group) : null;
            return (
              <React.Fragment key={o.v + "|" + n}>
                {head && <div className="rq-combo-grp">{head}</div>}
                <div className={"rq-combo-opt" + (n === hi ? " hi" : "")} data-hi={n === hi ? "1" : "0"}
                  onMouseEnter={() => setHi(n)} onMouseDown={() => choose(o)}>
                  {o.tag && <b className="tag" dir="ltr">{o.tag}</b>}
                  <span className="lbl">{o.label}</span>
                  {o.sub && <span className="sub">{o.sub}</span>}
                </div>
              </React.Fragment>
            );
          }) : <div className="rq-combo-opt none">{emptyText}</div>}
        </div>
      )}
    </div>
  );
}

/* Option builders — each folds both languages into `hay`. */
export const optAirports = (lang) => AIRPORTS.map(a => ({
  v: a.i, label: cityLabel(a, lang) + " (" + a.i + ")", sub: a.n, tag: a.i,
  hay: (a.i + " " + a.c + " " + a.n + " " + a.k + " " + (CITY_AR[a.c] || "") + " " + (COUNTRY_AR[a.k] || "")).toLowerCase(),
}));
export const optCountries = (lang) => COUNTRIES.map(c => ({
  v: c, label: cLabel(c, lang), sub: lang === "ar" ? c : (COUNTRY_AR[c] || ""),
  hay: (c + " " + (COUNTRY_AR[c] || "")).toLowerCase(),
}));
/* Which visa family a country issues. Countries with their own student visa
   have a group of their own; Schengen states share the type-D family; the Gulf
   and the Middle East share residence visas; everything else is generic. */
const SCHENGEN = new Set(["Austria","Belgium","Bulgaria","Croatia","Cyprus","Czechia","Denmark","Estonia","Finland","France","Germany","Greece","Hungary","Iceland","Italy","Latvia","Liechtenstein","Lithuania","Luxembourg","Malta","Monaco","Netherlands","Norway","Poland","Portugal","Romania","Slovakia","Slovenia","Spain","Sweden","Switzerland"]);
const MIDEAST = new Set(["Saudi Arabia","United Arab Emirates","Qatar","Kuwait","Bahrain","Oman","Jordan","Egypt","Lebanon","Iraq","Syria","Yemen","Palestine","Morocco","Tunisia","Algeria","Libya","Turkey"]);
export const visaGroupOf = (country) => {
  if (!country) return null;
  const own = VISA_GROUPS.find(g => g.grp === country);
  if (own) return own;
  const name = SCHENGEN.has(country) ? "Schengen / Europe" : MIDEAST.has(country) ? "Gulf & Middle East" : "Other region";
  return VISA_GROUPS.find(g => g.grp === name);
};
/* The visa types the chosen issuing country actually grants; none until a
   country is picked. Values stay "group|index" so saved answers still read. */
export const optVisaTypes = (lang, country) => {
  const g = visaGroupOf(country);
  if (!g) return [];
  return g.items.map((en, k) => ({
    v: g.grp + "|" + k, label: lang === "ar" ? g.arItems[k] : en,
    hay: (en + " " + g.arItems[k]).toLowerCase(),
  }));
};
/* Permits and residences are different documents from visas, so each
   classification has its own list, chosen by the issuing country's family. */
const L2 = (en, ar) => ({ en, ar });
const PERMIT_TYPES = {
  "United States": [L2("OPT work authorization (EAD)", "تصريح عمل OPT (EAD)"), L2("STEM OPT extension", "تمديد STEM OPT"), L2("CPT authorization", "تصريح تدريب CPT"), L2("Change of status approval (I-797)", "موافقة تغيير الوضع (I-797)")],
  "United Kingdom": [L2("Entry clearance vignette", "ملصق إذن الدخول"), L2("Short-term study permission", "إذن دراسة قصير")],
  "Canada": [L2("Study permit", "تصريح دراسة"), L2("Co-op work permit", "تصريح عمل تعاوني (Co-op)"), L2("Spouse open work permit", "تصريح عمل مفتوح للزوج/الزوجة"), L2("Post-graduation work permit", "تصريح عمل بعد التخرج")],
  "Australia": [L2("Student visa grant notice", "إشعار منح تأشيرة الطالب")],
  "New Zealand": [L2("Student visa approval letter", "خطاب موافقة تأشيرة الطالب")],
  "Schengen / Europe": [L2("Entry permit for study", "تصريح دخول للدراسة"), L2("Work permission for students", "إذن عمل للطلاب")],
  "Ireland": [L2("Study permission (Stamp 2)", "إذن دراسة (Stamp 2)")],
  "Japan": [L2("Permission for part-time work", "إذن العمل الجزئي"), L2("Re-entry permit", "تصريح إعادة الدخول")],
  "South Korea": [L2("Part-time work permit", "تصريح عمل جزئي"), L2("Re-entry permit", "تصريح إعادة الدخول")],
  "China": [L2("Off-campus internship permit", "تصريح تدريب خارج الجامعة")],
  "Gulf & Middle East": [L2("Entry permit for study", "تصريح دخول للدراسة")],
  "Other region": [L2("Study permit", "تصريح دراسة"), L2("Entry permit", "تصريح دخول"), L2("Work permit", "تصريح عمل")],
  _sg: [L2("Student's Pass", "تصريح الطالب"), L2("Dependant's Pass", "تصريح المرافق"), L2("Long-Term Visit Pass", "تصريح زيارة طويلة")],
};
const RESIDENCE_TYPES = {
  "United States": [L2("Permanent resident card", "بطاقة الإقامة الدائمة")],
  "United Kingdom": [L2("eVisa status: Student", "حالة eVisa: طالب"), L2("Biometric residence permit (BRP)", "تصريح الإقامة البيومتري (BRP)"), L2("eVisa status: Dependant", "حالة eVisa: مرافق")],
  "Canada": [L2("Permanent resident card", "بطاقة الإقامة الدائمة")],
  "Australia": [L2("Permanent residence", "إقامة دائمة")],
  "New Zealand": [L2("Resident visa", "تأشيرة إقامة")],
  "Schengen / Europe": [L2("Student residence permit", "تصريح إقامة طالب"), L2("Validated long-stay visa (VLS-TS)", "تأشيرة إقامة طويلة مفعّلة (VLS-TS)"), L2("Family residence permit", "تصريح إقامة عائلي")],
  "Ireland": [L2("Irish Residence Permit (IRP)", "تصريح الإقامة الأيرلندي (IRP)")],
  "Japan": [L2("Residence card: College Student", "بطاقة الإقامة: طالب"), L2("Residence card: Dependent", "بطاقة الإقامة: مرافق")],
  "South Korea": [L2("Residence card (ARC): Student", "بطاقة الإقامة (ARC): طالب"), L2("Residence card (ARC): Dependent", "بطاقة الإقامة (ARC): مرافق")],
  "China": [L2("Residence permit for study", "تصريح إقامة للدراسة"), L2("Residence permit for family", "تصريح إقامة عائلي")],
  "Gulf & Middle East": [L2("Residence (iqama): student", "إقامة: طالب"), L2("Residence (iqama): family", "إقامة: عائلية")],
  "Other region": [L2("Residence permit: study", "تصريح إقامة: دراسة"), L2("Residence permit: family", "تصريح إقامة: عائلي"), L2("Permanent residence", "إقامة دائمة")],
  _sg: [L2("Student's Pass card", "بطاقة تصريح الطالب"), L2("Permanent residence", "إقامة دائمة")],
};
/* The type list for a classification ("visa" | "permit" | "residence"). Visa
   values keep their old "group|index" form; the others are prefixed. */
export const optDocTypes = (lang, country, cls = "visa") => {
  if (cls === "visa" || !cls) return optVisaTypes(lang, country);
  const g = visaGroupOf(country);
  if (!g) return [];
  const table = cls === "permit" ? PERMIT_TYPES : RESIDENCE_TYPES;
  const list = country === "Singapore" ? table._sg : (table[g.grp] || table["Other region"]);
  const tag = (cls === "permit" ? "P:" : "R:") + (country === "Singapore" ? "SG" : g.grp);
  return list.map((x, k) => ({ v: tag + "|" + k, label: lang === "ar" ? x.ar : x.en, hay: (x.en + " " + x.ar).toLowerCase() }));
};
/* Major selection goes field first, then the majors in that field (from
   data/majors.js). A major already on file opens on its own field. */
export function MajorPicker({ value, onPick, lang, invalid }) {
  const ar = lang === "ar";
  const cur = MAJORS.find((m) => m.en === value);
  const [field, setField] = useState(cur ? cur.field : "");
  useEffect(() => { if (cur && cur.field !== field) setField(cur.field); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const fields = useMemo(() => MAJOR_FIELDS.map((f) => ({ v: f.k, label: f[lang] })), [lang]);
  const majors = useMemo(() => MAJORS.filter((m) => m.field === field).map((m) => ({
    v: m.en, label: ar ? m.ar : m.en, sub: ar ? m.en : m.ar, hay: (m.en + " " + m.ar).toLowerCase(),
  })), [field, ar]);
  return (
    <div className="rq-majorpick">
      <Select lang={lang} value={field} options={fields} invalid={invalid && !field} ariaLabel={ar ? "المجال" : "Field"}
        placeholder={ar ? "اختر المجال أولًا…" : "Choose the field first…"}
        onChange={(k) => { setField(k); if (cur && cur.field !== k) onPick(""); }} />
      <Combo options={majors} value={value || ""} onPick={(x) => onPick(x)} invalid={invalid} disabled={!field} ariaLabel={ar ? "التخصص" : "Major"}
        placeholder={field ? (ar ? "اختر التخصص أو ابحث عنه…" : "Choose or search the major…") : (ar ? "اختر المجال أولًا" : "Choose the field first")}
        emptyText={ar ? "لا نتائج في هذا المجال" : "No matches in this field"} />
    </div>
  );
}

export const optMajors = (lang) => MAJORS.map(m => ({
  v: m.en, label: lang === "ar" ? m.ar : m.en, sub: lang === "ar" ? m.en : m.ar,
  hay: (m.en + " " + m.ar).toLowerCase(),
}));

/* Airport field — thin wrapper over Combo. */
export function AirportPicker({ value, onPick, placeholder, disabled, invalid, lang, emptyText }) {
  const opts = useMemo(() => optAirports(lang), [lang]);
  return <Combo options={opts} value={value} placeholder={placeholder} disabled={disabled}
    invalid={invalid} emptyText={emptyText}
    onPick={(v) => { const a = aptByCode(v); if (a) onPick(a); }} />;
}
