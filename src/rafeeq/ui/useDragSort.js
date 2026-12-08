import { useRef, useState } from "react";

/* Drag-to-reorder for a vertical list, with mouse or touch. Grab an item's
   handle and the list reorders live under the pointer; letting go commits
   the new order. Uses pointer events, so it works on phones too (the HTML5
   drag-and-drop API doesn't fire on touch screens).

   const { order, dragging, listRef, grab } = useDragSort(ids, setIds);
   <ol ref={listRef}>{order.map((id) => <li data-id={id}>
     <span onPointerDown={grab(id)} /> ...</li>)}</ol>                      */
export function useDragSort(ids, commit) {
  const [drag, setDrag] = useState(null);
  const listRef = useRef(null);

  const grab = (id) => (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    /* No text selection or page scrolling while an item is held. */
    const prevSel = document.body.style.userSelect;
    document.body.style.userSelect = "none";
    if (e.currentTarget && e.currentTarget.setPointerCapture && e.pointerId != null) {
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
    }
    let order = [...ids];
    setDrag({ id, order });
    const move = (ev) => {
      const list = listRef.current;
      if (!list) return;
      /* The new slot = how many of the other items sit above the pointer. */
      let at = 0;
      [...list.children].forEach((li) => {
        if (li.dataset.id === id) return;
        const r = li.getBoundingClientRect();
        if (ev.clientY > r.top + r.height / 2) at += 1;
      });
      const next = order.filter((x) => x !== id);
      next.splice(at, 0, id);
      if (next.join("|") !== order.join("|")) { order = next; setDrag({ id, order }); }
    };
    const drop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      document.body.style.userSelect = prevSel;
      setDrag(null);
      if (order.join("|") !== ids.join("|")) commit(order);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  };

  return { order: drag ? drag.order : ids, dragging: drag ? drag.id : null, listRef, grab };
}
