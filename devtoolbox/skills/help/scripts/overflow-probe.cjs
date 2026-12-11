// In-page probe: reports anything that spills out of the box it is drawn in.
// Paste it whole as the expression of the look-at-ui skill's shot.mjs `js`
// field, cdp-probe.mjs `eval`, or any way of running
// JavaScript in the page, on a
// page of the Help harness (or any harness page), once per language.
//
// Containers default to Help's live drawings (.help-live); set
// window.__overflowRoots = '<selector>' first to probe something else.
// For every container it lists, up to 12 per container, each descendant whose
// box crosses the container's edge by more than 1px, and each element whose
// own content is wider or taller than its box while it clips (text cut off).
// Rows scrolled out of a scrolling list are skipped: they have rectangles but
// nobody sees them.
//
// Why: a long language widens a max-content panel past its drawing and the
// side is cut off (the player menu measured 467px in Japanese against 420),
// and no test can see it. Run it in every language after any figure or text
// change: the Help harness takes ?lang=<code>.
(() => {
  const rootsSelector = window.__overflowRoots || '.help-live';
  const pathOf = (el) => {
    const parts = [];
    for (
      let node = el;
      node && node.nodeType === 1 && parts.length < 4;
      node = node.parentElement
    ) {
      const cls = [...node.classList].slice(0, 2).join('.');
      parts.unshift(`${node.tagName.toLowerCase()}${cls ? `.${cls}` : ''}`);
    }
    return parts.join(' > ');
  };
  const clippedByScroller = (el, root) => {
    for (
      let node = el.parentElement;
      node && node !== root;
      node = node.parentElement
    ) {
      const style = getComputedStyle(node);
      if (/(auto|scroll|hidden)/.test(style.overflowY + style.overflowX)) {
        const a = node.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        if (
          b.bottom < a.top ||
          b.top > a.bottom ||
          b.right < a.left ||
          b.left > a.right
        )
          return true;
      }
    }
    return false;
  };
  const report = [];
  for (const root of document.querySelectorAll(rootsSelector)) {
    const box = root.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const found = [];
    for (const el of root.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || clippedByScroller(el, root))
        continue;
      const over = Math.max(
        box.left - r.left,
        r.right - box.right,
        box.top - r.top,
        r.bottom - box.bottom,
      );
      if (over > 1)
        found.push({
          el: pathOf(el),
          outBy: Math.round(over),
          text: (el.textContent || '').trim().slice(0, 40),
        });
      const style = getComputedStyle(el);
      const clips =
        /(hidden|clip)/.test(style.overflowX + style.overflowY) ||
        style.textOverflow === 'ellipsis';
      if (
        clips &&
        (el.scrollWidth > el.clientWidth + 1 ||
          el.scrollHeight > el.clientHeight + 1)
      ) {
        found.push({
          el: pathOf(el),
          cut: `${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`,
          text: (el.textContent || '').trim().slice(0, 40),
        });
      }
      if (found.length >= 12) break;
    }
    if (found.length)
      report.push({
        container: pathOf(root),
        width: Math.round(box.width),
        found,
      });
  }
  return {
    lang: document.documentElement.lang || '',
    containers: document.querySelectorAll(rootsSelector).length,
    problems: report,
  };
})();
