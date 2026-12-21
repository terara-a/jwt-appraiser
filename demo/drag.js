// Keep pointer capture on the paper, including when it covers the destination.
export function draggable(item, targets, enabled, drop) {
  let dragged = false;
  item.addEventListener('click', event => {
    if (dragged && event.detail) event.stopImmediatePropagation();
  }, true);
  item.onpointerdown = start => {
    if (!start.isPrimary || start.button !== 0) return;
    dragged = false;
    if (!enabled()) return;
    item.setPointerCapture(start.pointerId);
    const destination = event => targets.find(target => {
      const box = target.getBoundingClientRect();
      return event.clientX >= box.left && event.clientX <= box.right &&
        event.clientY >= box.top && event.clientY <= box.bottom;
    });
    item.onpointermove = move => {
      if (move.pointerId !== start.pointerId) return;
      const x = move.clientX-start.clientX, y = move.clientY-start.clientY;
      if (!dragged && Math.hypot(x,y)<6) return;
      dragged = true;
      item.classList.add('dragging');
      item.style.translate = x+'px '+y+'px';
      const over = destination(move);
      for (const target of targets) target.classList.toggle('ready',target===over);
    };
    item.onpointerup = end => {
      if (end.pointerId !== start.pointerId || !dragged || !enabled()) return;
      const target = destination(end);
      if (target) {
        item.classList.remove('dragging');
        item.style.translate = '';
        drop(target);
      }
    };
    item.onlostpointercapture = event => {
      if (event.pointerId !== start.pointerId) return;
      item.classList.remove('dragging');
      for (const target of targets) target.classList.remove('ready');
      item.style.translate = '';
      item.onpointermove = item.onpointerup = null;
    };
  };
}
