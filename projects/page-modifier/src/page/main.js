import {createPageUI} from '@opendesk/ui';
import {createPageModifierRuntime} from './runtime.js';

export default async function main({assets} = {}) {
  if (window.top !== window || !['http:', 'https:'].includes(window.location.protocol))
    return {state: 'skipped'};
  // This hidden managed host carries the cleanup registration. Keeping it
  // outside body lets the document runtime survive a body replacement.
  const ui = createPageUI({id: 'app.page-modifier', assets, baseStyles: false,
    mount: {selector: 'html', position: 'append', mode: 'inline'}});
  ui.host.hidden = true;
  ui.host.style.setProperty('display', 'none', 'important');
  try { return await createPageModifierRuntime({ui}).ready; }
  catch (error) { ui.destroy(); throw error; }
}
