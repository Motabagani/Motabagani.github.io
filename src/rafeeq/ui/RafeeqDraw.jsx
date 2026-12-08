/* The mark revealed by a single stroke travelling along its own spine — the
   artwork is never redrawn, only uncovered. Used as the app's loading state so
   waiting shows the brand rather than a generic spinner. */
import { BRAND } from "../styles/index.js";
import { GESTURE } from "./drawPath.js";

let uid = 0;

export function RafeeqDraw({ theme = "dark", size = 120, loop = false, className = "" }) {
  /* A unique mask id per instance — two of these on one page would otherwise
     share a mask and only the first would render. */
  const id = `rq-nib-${++uid}`;
  const src = (theme === "light" && BRAND.markLight) || BRAND.mark;

  return (
    <svg className={`rq-draw${loop ? " loop" : ""} ${className}`} viewBox="0 0 776 457"
      style={{ width: size }} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rafeeq">
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse">
          <path className="rq-draw__nib" d={GESTURE} pathLength="1" fill="none" stroke="#fff"
            strokeWidth="100" strokeLinecap="round" strokeLinejoin="round" />
          {/* the nib covers ~99.5% of the mark; this closes the last slivers */}
          <rect className="rq-draw__flood" x="0" y="0" width="776" height="457" fill="#fff" />
        </mask>
      </defs>
      {src
        ? <image href={src} x="0" y="0" width="776" height="457" mask={`url(#${id})`} />
        : <rect x="0" y="0" width="776" height="457" fill="var(--accent)" mask={`url(#${id})`} />}
    </svg>
  );
}

/* Full-panel loading state: the mark drawing itself, with an optional line. */
export function Loading({ label, theme, size = 108 }) {
  return (
    <div className="rq-loading" role="status" aria-live="polite">
      <RafeeqDraw theme={theme} size={size} loop />
      {label && <p>{label}</p>}
    </div>
  );
}
