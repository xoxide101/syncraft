// Drag controllers split out of app.js: the phone-size mini map tile reorder
// and the tile builder block reorder. Each install function attaches its own
// pointer listeners and keeps its drag state private.

export function installPhonePreviewDrag({ ui, placeWidget, saveDash, render, suppressClick }) {
  let phoneDrag = null;

  document.addEventListener('pointerdown', (e) => {
    if (ui.view !== 'minimap') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const tile = e.target && e.target.closest ? e.target.closest('.mini-phone-body .mini-tile') : null;
    if (!tile) return;
    if (e.cancelable) e.preventDefault();
    phoneDrag = { tile, pointerId: e.pointerId, over: null };
    tile.classList.add('mini-tile-dragging');
    try { tile.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });

  document.addEventListener('pointermove', (e) => {
    const d = phoneDrag;
    if (!d || e.pointerId !== d.pointerId) return;
    if (e.cancelable) e.preventDefault();
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const target = el && el.closest ? el.closest('.mini-phone-body .mini-tile') : null;
    if (d.over && d.over !== target) d.over.classList.remove('mini-tile-over');
    d.over = target && target !== d.tile ? target : null;
    if (d.over) d.over.classList.add('mini-tile-over');
  });

  function finishPhoneDrag(e, cancel) {
    const d = phoneDrag;
    if (!d || e.pointerId !== d.pointerId) return;
    phoneDrag = null;
    d.tile.classList.remove('mini-tile-dragging');
    if (d.over) d.over.classList.remove('mini-tile-over');
    if (cancel || !d.over) return;
    const from = d.tile.dataset.widgetId || '';
    const to = d.over.dataset.widgetId || '';
    const page = Number(d.tile.dataset.screen);
    if (!from || !to || from === to || !Number.isFinite(page)) return;
    if (suppressClick) suppressClick(350);
    ui.dashLayout = placeWidget(ui.dashLayout, from, page, to);
    ui.miniPhone = page;
    saveDash();
    render();
  }

  document.addEventListener('pointerup', (e) => finishPhoneDrag(e, false));
  document.addEventListener('pointercancel', (e) => finishPhoneDrag(e, true));
  document.addEventListener('lostpointercapture', (e) => finishPhoneDrag(e, true));
}

export function installBuilderBlockDrag({ ui, recordBuilderUndo, normalizeBuilderTile, defaultBuilderTile, renderTileBuilder }) {
  let builderBlockDrag = null;

  function finishBuilderBlockDrag(e, cancelled) {
    const d = builderBlockDrag;
    if (!d || (e && e.pointerId !== d.pointerId)) return;
    builderBlockDrag = null;
    d.block.classList.remove('builder-block-dragging');
    try {
      if (d.grip.hasPointerCapture && d.grip.hasPointerCapture(d.pointerId)) d.grip.releasePointerCapture(d.pointerId);
    } catch (err) { /* ignore */ }
    if (!d.moved && !cancelled) return;
    if (!cancelled) {
      recordBuilderUndo(ui, 'Reorder blocks');
      const ids = Array.from(d.list.querySelectorAll('.builder-block')).map((el) => el.dataset.builderBlockId).filter(Boolean);
      const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
      const byId = new Map(draft.blocks.map((b) => [b.id, b]));
      const ordered = ids.map((id) => byId.get(id)).filter(Boolean);
      if (ordered.length === draft.blocks.length) draft.blocks = ordered;
      ui.builderDraft = normalizeBuilderTile(draft);
    }
    renderTileBuilder();
  }

  document.addEventListener('pointerdown', (e) => {
    const grip = e.target && e.target.closest ? e.target.closest('[data-builder-drag]') : null;
    if (!grip) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const block = grip.closest('.builder-block');
    const list = block && block.closest('.builder-blocks');
    if (!block || !list) return;
    if (e.cancelable) e.preventDefault();
    builderBlockDrag = { grip, block, list, pointerId: e.pointerId, moved: false };
    block.classList.add('builder-block-dragging');
    try { grip.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });

  document.addEventListener('pointermove', (e) => {
    const d = builderBlockDrag;
    if (!d || e.pointerId !== d.pointerId) return;
    if (e.cancelable) e.preventDefault();
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const target = el && el.closest ? el.closest('.builder-block') : null;
    if (!target || target === d.block || !d.list.contains(target)) return;
    const rect = target.getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    d.list.insertBefore(d.block, before ? target : target.nextSibling);
    d.moved = true;
  });

  document.addEventListener('pointerup', (e) => finishBuilderBlockDrag(e, false));
  document.addEventListener('pointercancel', (e) => finishBuilderBlockDrag(e, true));
  document.addEventListener('lostpointercapture', (e) => finishBuilderBlockDrag(e, true));
}
