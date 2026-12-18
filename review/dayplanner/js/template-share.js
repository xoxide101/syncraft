// Share and import actions for planner templates, split out of actions.js.
// Returns true when the click or change was handled here.

import {
  plannerTemplate, saveUserTemplate, USER_TEMPLATE_LIMIT,
  templateShareLink, templateShareFile, importSharedTemplate,
} from './planner-templates.js?v=20261217zk';

export function handleTemplateShare(app, el) {
  const act = el && el.dataset ? el.dataset.act : '';
  const { ui } = app;
  if (act === 'planner-template-share') {
    const tpl = plannerTemplate(el.dataset.template);
    if (!tpl) return true;
    const link = templateShareLink(tpl, window.location.href);
    const fallback = () => {
      // Clipboard can be blocked on plain HTTP. Show the link so it can be copied, or export a file.
      if (typeof window.prompt === 'function') window.prompt('Copy this share link:', link);
      else app.toast('Could not copy the share link. Use Export file instead.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(() => app.toast('Share link copied'), fallback);
    } else {
      fallback();
    }
    return true;
  }
  if (act === 'planner-template-export') {
    const tpl = plannerTemplate(el.dataset.template);
    if (!tpl) return true;
    try {
      const blob = new Blob([JSON.stringify(templateShareFile(tpl), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dayplanner-template-${tpl.id.replace(/^user-/, '').slice(0, 24) || 'layout'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      app.toast('Template file saved');
    } catch (err) {
      app.toast('Could not save the template file');
    }
    return true;
  }
  if (act === 'planner-template-import-shared') {
    const shared = ui.sharedTemplate;
    if (!shared || !shared.ok) return true;
    const res = saveUserTemplate({ title: shared.template.title, desc: shared.template.desc, layout: shared.template.layout });
    if (!res.ok) {
      app.toast(res.reason === 'limit' ? `You can save up to ${USER_TEMPLATE_LIMIT} templates` : 'Add a name for your template');
      return true;
    }
    ui.sharedTemplate = null;
    app.toast(`Imported “${res.template.title}”`);
    app.render();
    return true;
  }
  if (act === 'planner-template-import-paste') {
    const wrap = el.closest('.tpl-import-form');
    const input = wrap && wrap.querySelector('[data-tpl-share-input]');
    const res = importSharedTemplate(input ? input.value : '');
    if (!res.ok) {
      app.toast(res.reason === 'limit' ? `You can save up to ${USER_TEMPLATE_LIMIT} templates` : 'That link or code is not valid');
      return true;
    }
    app.toast(`Imported “${res.template.title}”`);
    app.render();
    return true;
  }
  return false;
}

export async function handleTemplateShareChange(app, target) {
  if (!target || target.id !== 'planner-template-import-file') return false;
  const file = target.files && target.files[0];
  target.value = '';
  if (!file) return true;
  try {
    const res = importSharedTemplate(await file.text());
    if (!res.ok) {
      app.toast(res.reason === 'limit' ? `You can save up to ${USER_TEMPLATE_LIMIT} templates` : 'That template file is not valid');
      return true;
    }
    app.toast(`Imported “${res.template.title}”`);
    app.render();
  } catch (err) {
    app.toast('That template file is not valid');
  }
  return true;
}
