// Hold to confirm, for anything that can't be undone (withdrawing, deleting,
// cancelling, resetting). A tap does nothing; holding fills the button from the
// reading edge, letting go early drains it back, and a full hold confirms.
// Submitting an ordinary request stays a tap.

import { useEffect, useRef, useState } from "react";
import { Icon, IC } from "./Icon.jsx";

export function HoldButton({ label, onConfirm, icon, ms = 1100, variant = "ghost", round = false, ariaLabel, className = "", disabled }) {
  const [phase, setPhase] = useState("idle"); // idle | holding | done
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = (e) => {
    if (disabled || phase === "done") return;
    if (e && e.button != null && e.button !== 0) return;
    if (navigator.vibrate) navigator.vibrate(8);
    setPhase("holding");
    timer.current = setTimeout(() => {
      setPhase("done");
      if (navigator.vibrate) navigator.vibrate([12, 40, 18]);
      setTimeout(() => { onConfirm(); }, 260);
    }, ms);
  };
  const stop = () => {
    if (phase !== "holding") return;
    clearTimeout(timer.current);
    setPhase("idle");
  };
  const onKey = (e, down) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (down && !e.repeat) start();
    if (!down) stop();
  };

  const inner = (
    <>
      {phase === "done" ? <Icon d={IC.check} size={round ? 14 : 15} /> : icon && <Icon d={IC[icon]} size={round ? 14 : 15} />}
      {!round && <span>{label}</span>}
    </>
  );

  return (
    <button
      type="button"
      className={"rq-hold " + (round ? "rq-hold--round " : `rq-btn ${variant === "solid" ? "rq-primary" : "rq-ghost"} rq-hold--${variant} `) + "is-" + phase + " " + className}
      style={{ "--hold-ms": ms + "ms" }}
      disabled={disabled}
      aria-label={ariaLabel || label}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => onKey(e, true)}
      onKeyUp={(e) => onKey(e, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="rq-hold__in">{inner}</span>
      {/* The same content in the fill colours, uncovered as the fill advances,
          so the label changes colour exactly where the fill has reached. */}
      <span className="rq-hold__fill" aria-hidden="true"><span className="rq-hold__in">{inner}</span></span>
    </button>
  );
}
