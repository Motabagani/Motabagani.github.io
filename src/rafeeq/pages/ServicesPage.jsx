// The services catalogue — every request a nominated or enrolled student can
// make, grouped by what they are trying to do rather than by ministry
// department. It sits beside the guided journey: letters, companions, tickets
// and help open on acceptance; study-related services wait for مباشرة.

import { useState, useMemo } from "react";
import { Icon, IC } from "../ui/Icon.jsx";
import { Back, PageHead, Empty, useTx, useGo } from "../ui/portal.jsx";
import { SERVICES, GROUPS } from "../data/catalog.js";
import { num, count } from "../lib/num.js";
import { useRafeeq } from "../RafeeqContext.jsx";

export default function ServicesPage() {
  const { lang, gates, svcLock, favs, toggleFav, drafts, requests, svcReqs, scholarship } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const [q, setQ] = useState("");

  const query = q.trim().toLowerCase();
  const match = (s) => !query || (s.name.ar + " " + s.name.en + " " + s.desc.ar + " " + s.desc.en).toLowerCase().includes(query);
  const shown = useMemo(() => SERVICES.filter(match), [query]); // eslint-disable-line
  const openCount = SERVICES.filter((s) => !svcLock(s)).length;
  /* In the order the student pinned and arranged them on the home page. */
  const favList = favs.map((id) => SERVICES.find((s) => s.id === id)).filter((s) => s && match(s));

  const Card = ({ s }) => {
    const lock = svcLock(s);
    const fav = favs.includes(s.id);
    const draft = drafts.find((d) => d.svc === s.id);
    const busy = svcReqs.filter((r) => r.svc === s.id && r.status === "review").length;
    return (
      <div className={"rp-svc" + (lock ? " locked" : "")}>
        <button type="button" className="main" disabled={!!lock} onClick={() => go(s.route || "services/" + s.id)}>
          <span className="ic"><Icon d={IC[s.icon] || IC.doc} size={18} /></span>
          <span className="tx">
            <span className="nm">{s.name[lang]}{s.view && <em>{tx("عرض", "View")}</em>}</span>
            <span className="ds">{lock ? <><Icon d={IC.lock} size={11} />{lock}</> : s.desc[lang]}</span>
            {draft && !lock && <span className="dr"><Icon d={IC.edit} size={11} />{tx("لديك مسودة", "You have a draft")}</span>}
            {busy > 0 && !lock && <span className="busy"><Icon d={IC.clock} size={11} />{tx(`${num(busy, lang)} قيد الإجراء`, `${busy} in progress`)}</span>}
          </span>
        </button>
        <button type="button" className={"star" + (fav ? " on" : "")} aria-pressed={fav}
          aria-label={fav ? tx("إزالة من المفضلة", "Remove from favourites") : tx("إضافة للمفضلة", "Add to favourites")}
          onClick={() => toggleFav(s.id)}>
          <Icon d={IC.star} size={15} />
        </button>
      </div>
    );
  };

  return (
    <div className="rq-rise rp-page">
      <Back />
      <PageHead title={tx("الخدمات", "Services")}
        sub={tx("تحتاج مستندًا أو إجراءً خارج رحلة الالتحاق؟ كل الطلبات هنا، مرتّبة بحسب ما تريد إنجازه.", "Need a document or something outside the guided journey? Every request is here, arranged by what you want to get done.")}>
        <button type="button" className="rq-btn rq-ghost" onClick={() => go("requests")}>
          <Icon d={IC.clock} size={15} />{tx("طلباتي", "My requests")}{requests.length > 0 && <span className="rp-count">{num(requests.length, lang)}</span>}
        </button>
      </PageHead>

      <div className="rp-search">
        <Icon d={IC.search} size={17} />
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search"
          aria-label={tx("ابحث في الخدمات", "Search services")}
          placeholder={tx("ابحث: خطاب، تذكرة، تعويض، مرافق…", "Search: letter, ticket, compensation, companion…")} />
        {q && <button type="button" className="rq-iconbtn" aria-label={tx("مسح", "Clear")} onClick={() => setQ("")}><Icon d={IC.x} size={14} /></button>}
      </div>

      {(gates.ended || gates.closed) && (
        <div className="rp-state">
          <Icon d={IC.flag} size={18} />
          <div>
            <b>{gates.closed ? tx("أُغلق ملف بعثتك", "Your scholarship file is closed") : tx("انتهت بعثتك", "Your scholarship has ended")}</b>
            <span>{gates.closed
              ? tx("لم يعد بإمكانك تقديم طلبات. المحادثات ما زالت متاحة.", "You can no longer file requests. Conversations remain open.")
              : tx("بقيت متاحة: تذكرة العودة، التعويضات والفروقات، الخطابات، وكشف الحساب" + (scholarship.endReason !== "grad" ? "، وطلب إعادة عضوية البعثة." : "."),
                   "Still open: your return ticket, compensation and back pay, letters, and your statement" + (scholarship.endReason !== "grad" ? ", and restoring your membership." : "."))}</span>
          </div>
        </div>
      )}

      {!gates.studying && !gates.closed && (
        <div className="rq-svc-lock">
          <Icon d={IC.info} size={18} />
          <div>
            <div className="t">{tx(`متاح لك الآن: ${count(openCount, "service", "ar")}`, `Open to you now: ${count(openCount, "service", "en")}`)}</div>
            <div className="d">{gates.accepted
              ? tx("الخطابات والمرافقون والتذاكر والضمان المالي والمساعدة متاحة. خدمات الدراسة والمالية تُفتح بعد مباشرتك.", "Letters, companions, tickets, the financial guarantee and help are open. Study and money services open once you commence.")
              : tx("أكمل قبولك (الخطوة ١) لتفتح الخطابات والمرافقين والتذاكر والمساعدة، وبقيتها بعد مباشرة دراستك.", "Finish your acceptance (step 1) to open letters, companions, tickets and help. The rest open once you start studying.")}</div>
          </div>
        </div>
      )}

      {favList.length > 0 && (
        <section className="rp-group">
          <h2 className="rp-glabel"><Icon d={IC.star} size={16} />{tx("المفضلة", "Favourites")}</h2>
          <div className="rp-svcs">{favList.map((s) => <Card key={"f" + s.id} s={s} />)}</div>
        </section>
      )}

      {!shown.length && <Empty icon="search" title={tx("لا خدمة بهذا الاسم", "No service matches that")} body={tx("جرّب كلمة أخرى، أو افتح استفسارًا.", "Try another word, or open an inquiry.")} />}

      {GROUPS.map((g) => {
        const items = shown.filter((s) => s.group === g.key);
        if (!items.length) return null;
        return (
          <section key={g.key} className="rp-group">
            <h2 className="rp-glabel"><Icon d={IC[g.icon] || IC.doc} size={16} />{g.name[lang]}</h2>
            <div className="rp-svcs">{items.map((s) => <Card key={s.id} s={s} />)}</div>
          </section>
        );
      })}
    </div>
  );
}
