import { useState, useEffect, useRef, useCallback } from "react";
import { makeRepo } from "./repo.js";

/* ============================================================================
   usePersistentState — hydrates the application from storage on mount and
   writes changes back, debounced. The rest of the app treats the returned
   state exactly like useState; persistence is invisible.

   Because the repository is async, this hook is the single place that knows
   storage is asynchronous. Swapping IndexedDB for a server changes nothing
   here — makeRepo returns the same promises either way.
   ========================================================================== */
const EMPTY = {
  statuses: { p1: "in_progress", dec: "locked", ltr: "locked", pa: "locked", p2: "locked", pt: "locked", p3: "locked" },
  refs: {},
  screen: "home",
  data: { p1: {}, ltr: {}, fin: {}, dec: {}, pt: {}, p3: {}, pa: {}, p2: {} },
  docs: [],
  /* The portal beside the journey: service requests, unsent drafts, starred
     services, which inbox items were opened, and the date each phase cleared. */
  svc: { reqs: [], drafts: [], favs: [], read: {}, stamps: {}, rec: {}, threads: [] },
};

export function usePersistentState(uid) {
  const repo = useRef(null);
  if (!repo.current || repo.current._uid !== uid) {
    repo.current = Object.assign(makeRepo(uid), { _uid: uid });
  }

  const [state, setState] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  /* Whose file is actually loaded. `ready` alone stays true for a moment after
     the student changes, before the new file has been read. */
  const [loadedUid, setLoadedUid] = useState(null);
  const saveTimer = useRef(null);
  const lastSaved = useRef("");

  /* hydrate */
  useEffect(() => {
    let alive = true;
    setReady(false);
    setLoadedUid(null);
    (async () => {
      try {
        const loaded = await repo.current.load();
        // Deep-merge the per-phase maps so a session saved before a phase
        // existed still gets that phase's defaults (status + empty data) —
        // otherwise new stages would be missing and crash on open.
        const merged = loaded ? {
          ...EMPTY, ...loaded,
          statuses: { ...EMPTY.statuses, ...(loaded.statuses || {}) },
          data: { ...EMPTY.data, ...(loaded.data || {}) },
          svc: { ...EMPTY.svc, ...(loaded.svc || {}) },
        } : EMPTY;
        if (alive) setState(merged);
      } catch {
        if (alive) setState(EMPTY);
      } finally {
        if (alive) { setReady(true); setLoadedUid(uid); }
      }
    })();
    return () => { alive = false; };
  }, [uid]);

  /* persist, debounced — meta + each phase + each doc as separate records */
  useEffect(() => {
    if (!ready) return;
    const snap = JSON.stringify(state);
    if (snap === lastSaved.current) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      lastSaved.current = snap;
      const r = repo.current;
      await r.saveMeta({ statuses: state.statuses, refs: state.refs, screen: state.screen, svc: state.svc });
      await Promise.all(Object.entries(state.data).map(([pid, d]) => r.savePhase(pid, d)));
      await Promise.all((state.docs || []).map(doc => r.issueDocument(doc)));
    }, 350);
    return () => clearTimeout(saveTimer.current);
  }, [state, ready]);

  const reset = useCallback(async () => {
    await repo.current.clear();
    lastSaved.current = "";
    setState(EMPTY);
  }, []);

  return { state, setState, ready, loadedUid, reset, repo: repo.current };
}
