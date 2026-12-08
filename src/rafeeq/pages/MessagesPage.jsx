// المحادثات — asking a question is a conversation with a person, not a form
// that hands back a ticket number.
//
// What Safeer does: pick a category, pick a sub-category, write a description,
// submit, receive I-1176, wait, and open a *new* inquiry to follow up.
// What this does instead:
//   1. Say what it's about → the portal first shows what it already knows
//      (where your request is, when you're paid). Most questions end there.
//   2. Still need a person? Write it. It goes to whoever handles that topic —
//      routing is our job, not a dropdown the student has to get right.
//   3. The reply lands in the same thread, and you answer back in it. One
//      thread per subject; no reference numbers to keep.

import { useState, useEffect, useRef } from "react";
import { Icon, IC } from "../ui/Icon.jsx";
import { Back, PageHead, Empty, useTx, useGo, ago, DualTime } from "../ui/portal.jsx";
import { instantAnswers, topicOf, threadUnread, requestView } from "../lib/portal.js";
import { useRafeeq } from "../RafeeqContext.jsx";

const textOf = (m, lang) => (typeof m.text === "string" ? m.text : m.text[lang]);

export default function MessagesPage({ parts = [] }) {
  const isNew = parts[0] === "new";
  const threadId = !isNew && parts[0] ? parts[0] : null;
  return threadId ? <Thread id={threadId} /> : <Hub presetTopic={isNew ? parts[1] : null} presetAbout={isNew ? parts[2] : null} />;
}

/* ---- the hub: ask something, or pick up a conversation -------------------- */
function Hub({ presetTopic, presetAbout }) {
  const { lang, threads, topics, svcReqs, statement, scholarship, gates, sendMessage } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const [topic, setTopic] = useState(presetTopic || (presetAbout ? "req" : null));
  const [about, setAbout] = useState(presetAbout || null);
  const [text, setText] = useState("");
  const box = useRef(null);

  const answers = topic ? instantAnswers(topic, { reqs: svcReqs, statement, scholarship, lang, about, studying: gates.studying }) : [];
  const aboutReq = about ? svcReqs.find((r) => r.id === about) : null;
  /* One open thread per subject — a follow-up continues it. */
  const existing = topic ? threads.find((x) => x.status === "open" && x.topic === topic && (x.about || null) === (about || null)) : null;
  const sorted = [...threads].sort((a, b) => (b.touched || 0) - (a.touched || 0));
  const who = topic ? topicOf(topic).who[lang] : "";

  const send = () => {
    if (!text.trim() || !topic) return;
    const id = sendMessage({ topic, about, text });
    setText("");
    if (id) go("messages/" + id);
  };
  const pick = (k) => { setTopic(k); if (k !== "req") setAbout(null); setTimeout(() => box.current && box.current.focus(), 60); };

  return (
    <div className="rq-rise rp-page">
      <Back />
      <PageHead title={tx("المحادثات", "Conversations")}
        sub={tx("اسأل مباشرة، بلا نماذج ولا أرقام تذاكر. الرد يصلك في المحادثة نفسها، وتكمل فيها متى شئت.", "Just ask. No forms, no ticket numbers. The reply arrives in the same conversation, and you can carry on in it whenever you like.")} />

      <section className="rq-card rp-ask">
        <h2 className="rp-h2">{tx("عن ماذا سؤالك؟", "What is it about?")}</h2>
        <div className="rp-topics" role="radiogroup" aria-label={tx("الموضوع", "Topic")}>
          {topics.map((tp) => (
            <button type="button" key={tp.k} role="radio" aria-checked={topic === tp.k} className={topic === tp.k ? "on" : ""} onClick={() => pick(tp.k)}>
              <Icon d={IC[tp.icon]} size={15} />{tp.name[lang]}
            </button>
          ))}
        </div>

        {topic === "req" && svcReqs.length > 0 && (
          <div className="rp-aboutpick">
            <span>{tx("أي طلب؟", "Which request?")}</span>
            <div className="rp-chips">
              {svcReqs.slice(-6).reverse().map((r) => (
                <button type="button" key={r.id} className={"rp-chip" + (about === r.id ? " on" : "")} aria-pressed={about === r.id}
                  onClick={() => setAbout(about === r.id ? null : r.id)}>
                  <span className="mono" dir="ltr">{r.ref}</span>{requestView(r, lang).title}
                </button>
              ))}
            </div>
          </div>
        )}

        {topic && answers.length > 0 && (
          <div className="rp-answers">
            <div className="k"><Icon d={IC.check} size={13} />{tx("ما نعرفه الآن من ملفك", "What your record says right now")}</div>
            {answers.map((a, i) => (
              <div className="rp-answer" key={i}>
                <span className="ic"><Icon d={IC[a.icon] || IC.info} size={15} /></span>
                <div className="tx"><div className="t">{a.title}</div>{a.body && <div className="d">{a.body}</div>}</div>
                {a.cta && <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go(a.path)}>{a.cta}<Icon d={IC.next} dir size={13} /></button>}
              </div>
            ))}
          </div>
        )}

        {topic && (
          <div className="rp-compose">
            <label htmlFor="msg-new">
              {answers.length ? tx("لم يُجب هذا عن سؤالك؟ اكتبه", "Didn't answer it? Write your question") : tx("اكتب سؤالك", "Write your question")}
              <small>{tx(`يصل إلى ${who}`, `Goes to ${who}`)}{aboutReq ? `, ${aboutReq.ref}` : ""}</small>
            </label>
            <textarea id="msg-new" ref={box} className="rp-area" rows={3} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={tx("اكتب كما تتحدث، لا حاجة لتصنيف أو عنوان.", "Write the way you'd say it. No category or subject line needed.")}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} />
            <div className="row">
              {existing && <span className="hint"><Icon d={IC.chat} size={13} />{tx("لديك محادثة مفتوحة عن هذا، سيُضاف سؤالك إليها.", "You already have an open conversation about this, so your message joins it.")}</span>}
              <button type="button" className="rq-btn rq-primary" disabled={!text.trim()} onClick={send}>
                <Icon d={IC.send} dir size={15} />{tx("إرسال", "Send")}
              </button>
            </div>
          </div>
        )}
      </section>

      <h2 className="rp-label">{tx("محادثاتك", "Your conversations")}</h2>
      {!sorted.length ? (
        <Empty icon="chat" title={tx("لا محادثات بعد", "No conversations yet")}
          body={tx("اختر موضوعًا في الأعلى. كثير من الأسئلة يُجاب من ملفك قبل أن تحتاج لأحد.", "Pick a topic above. Many questions are answered from your record before you need anyone.")} />
      ) : (
        <div className="rp-rows">
          {sorted.map((th) => {
            const last = th.msgs[th.msgs.length - 1];
            const r = th.about ? svcReqs.find((x) => x.id === th.about) : null;
            const unread = threadUnread(th);
            return (
              <button type="button" className={"rp-row rp-throw" + (unread ? " unread" : "")} key={th.id} onClick={() => go("messages/" + th.id)}>
                <span className={"ic " + (th.status === "resolved" ? "s-approved" : "s-review")}><Icon d={IC[topicOf(th.topic).icon]} size={16} /></span>
                <span className="tx">
                  <span className="t">{topicOf(th.topic).name[lang]}{r && <em>: {requestView(r, lang).title}</em>}</span>
                  <span className="d pre">{last.from === "me" ? tx("أنت: ", "You: ") : ""}{textOf(last, lang)}</span>
                </span>
                <span className="when">{ago(last.at, lang)}</span>
                {unread ? <span className="rp-badge hot">{tx("رد جديد", "New reply")}</span>
                  : th.status === "resolved" ? <span className="rp-badge">{tx("تم", "Resolved")}</span> : null}
                <Icon d={IC.next} dir size={15} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---- one conversation ----------------------------------------------------- */
function Thread({ id }) {
  const { lang, threads, svcReqs, sendMessage, replyThread, seeThread, resolveThread } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const th = threads.find((x) => x.id === id);
  const [text, setText] = useState("");
  const end = useRef(null);
  const count = th ? th.msgs.length : 0;

  useEffect(() => { if (th) seeThread(id); }, [id, count]); // eslint-disable-line
  useEffect(() => { if (end.current && end.current.scrollIntoView) end.current.scrollIntoView({ block: "nearest" }); }, [count]);

  if (!th) {
    return (
      <div className="rq-rise">
        <Back to="messages" />
        <Empty icon="chat" title={tx("لم نجد هذه المحادثة", "We couldn't find that conversation")} />
      </div>
    );
  }
  const tp = topicOf(th.topic);
  const r = th.about ? svcReqs.find((x) => x.id === th.about) : null;
  const last = th.msgs[th.msgs.length - 1];
  const waiting = last.from === "me";
  const send = () => { if (!text.trim()) return; sendMessage({ threadId: id, text }); setText(""); };

  return (
    <div className="rq-rise rp-page">
      <Back to="messages" />
      <header className="rp-thhead">
        <span className="ic"><Icon d={IC[tp.icon]} size={18} /></span>
        <div className="tx">
          <h1>{tp.name[lang]}</h1>
          <div className="meta">{tx("مع ", "With ")}{tp.who[lang]}</div>
        </div>
        {r && (
          <button type="button" className="rp-aboutchip" onClick={() => go("requests/" + r.id)}>
            <Icon d={IC.doc} size={13} /><span className="mono" dir="ltr">{r.ref}</span>{requestView(r, lang).title}
          </button>
        )}
      </header>

      <section className="rq-card rp-chat">
        <ol className="rp-bubbles">
          {th.msgs.map((m, i) => (
            <li key={i} className={"from-" + m.from}>
              <div className="b">{textOf(m, lang)}</div>
              <time>{m.from === "sup" ? tp.who[lang] + ", " : ""}{ago(m.at, lang)}<DualTime at={m.at} /></time>
            </li>
          ))}
          {waiting && th.status === "open" && (
            <li className="sys">{tx(`وصلت رسالتك إلى ${tp.who.ar}. الرد يظهر هنا وفي صندوق الوارد.`, `Your message reached ${tp.who.en}. The reply will appear here and in your inbox.`)}</li>
          )}
          {th.status === "resolved" && <li className="sys ok"><Icon d={IC.check} size={13} />{tx("علّمتَ هذه المحادثة كمنتهية. اكتب لتعيد فتحها.", "You marked this as resolved. Write again to reopen it.")}</li>}
          <li ref={end} aria-hidden="true" />
        </ol>

        <form className="rp-reply-box" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor="msg-reply" className="sr">{tx("اكتب ردًا", "Write a reply")}</label>
          <textarea id="msg-reply" className="rp-area" rows={2} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={tx("اكتب ردًا…", "Write a reply…")}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} />
          <div className="row">
            {th.status === "open" && !waiting && (
              <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => resolveThread(id)}>
                <Icon d={IC.check} size={14} />{tx("تم، شكرًا", "That's solved, thanks")}
              </button>
            )}
            <span className="sp" />
            <button type="submit" className="rq-btn rq-primary" disabled={!text.trim()}><Icon d={IC.send} dir size={15} />{tx("إرسال", "Send")}</button>
          </div>
        </form>
      </section>

      {waiting && th.status === "open" && (
        <div className="rp-demo">
          <div>
            <b>{tx("عرض تجريبي", "Demo control")}</b>
            <span>{tx("لا يوجد موظف حقيقي هنا، حاكِ الرد لترى كيف يعود إليك.", "There is no real officer here. Simulate the reply to see how it comes back to you.")}</span>
          </div>
          <button type="button" className="rq-btn rq-ghost" onClick={() => replyThread(id)}>
            <Icon d={IC.chat} size={15} />{tx("محاكاة الرد", "Simulate the reply")}
          </button>
        </div>
      )}
    </div>
  );
}
