const ELEMENT = 1;
const TEXT = 3;
const FRAGMENT = 11;
const SHOW_ALL = 0xffffffff;
const TURN_STEPS = 160;
const TURN_MS = 6;
const MAX_PENDING = 512;
const MAX_AUDIT = 8192;

const editorClasses = ['ProseMirror', 'CodeMirror', 'cm-editor', 'monaco-editor', 'ql-editor', 'ck-editor__editable'];
const controlRoles = ['button', 'checkbox', 'combobox', 'link', 'listbox', 'menuitem', 'menuitemcheckbox',
  'menuitemradio', 'option', 'radio', 'searchbox', 'slider', 'spinbutton', 'switch', 'tab', 'textbox', 'treeitem',
  'grid', 'gridcell', 'menu', 'menubar', 'radiogroup', 'scrollbar', 'tablist', 'toolbar', 'tree', 'treegrid'];
const markers = ['data-opendesk-ui-owner', 'data-opendesk-toc-root', 'data-opendesk-page-modifier-ignore',
  'data-lexical-editor', 'data-slate-editor'];
const controlHandlers = ['onclick', 'ondblclick', 'onauxclick', 'onkeydown', 'onkeypress', 'onkeyup',
  'onpointerdown', 'onpointerup', 'onmousedown', 'onmouseup', 'ontouchstart', 'ontouchend'];
const excluded = [
  'script, style, noscript, template, input, textarea, select, option, optgroup, datalist, button, label',
  'a[href], summary, iframe, canvas, svg, video, audio, object, embed',
  '[contenteditable]:not([contenteditable="false" i])',
  ...controlRoles.map(role => `[role~="${role}" i]`),
  ...editorClasses.map(name => `[class~="${name}"]`),
  ...[...controlHandlers, ...markers].map(name => `[${name}]`),
].join(',');
const attributes = ['contenteditable', 'role', 'class', 'href', ...controlHandlers, ...markers];

function isExcludedAttribute(name, value) {
  if (value === null) return false;
  if (name === 'contenteditable') return value.toLowerCase() !== 'false';
  if (name === 'class') return value.split(/[ \t\n\f\r]+/).some(token => editorClasses.includes(token));
  if (name === 'role') return value.toLowerCase().split(/[ \t\n\f\r]+/).some(token => controlRoles.includes(token));
  return true;
}

export function createDomModifier({doc, win = doc.defaultView, textLimit, outputLimit = textLimit}) {
  let owned = new WeakMap();
  const modified = new Set(); // WeakRefs only; a detached tree is never kept alive by the ownership index.
  const roots = new Set();
  let pending = new WeakSet();
  let cursor = null, sweep = null, job = null;
  let auditHead = null, auditTail = null, auditSize = 0;
  let scanRequested = false, sweepRequested = false, preferSweep = true;
  let timer = null, configured = null, transform = null, revision = 0, observing = false, stopped = false;
  let overloaded = false;
  let disposal = null, finishDisposal;

  const textObserver = new win.MutationObserver(records => {
    captureText(records);
    schedule();
  });
  const structureObserver = new win.MutationObserver(records => {
    captureStructure(records);
    schedule();
  });

  function capturePending() {
    captureText(textObserver.takeRecords());
    captureStructure(structureObserver.takeRecords());
  }

  function disconnect() {
    textObserver.disconnect();
    structureObserver.disconnect();
    observing = false;
  }

  function forget(node, record) {
    owned.delete(node);
    modified.delete(record.ref);
  }

  function eligible(node) {
    return doc.designMode?.toLowerCase() !== 'on' && doc.body?.contains(node) &&
      node.parentElement && !node.parentElement.closest(excluded);
  }

  function visit(node) {
    let record = owned.get(node);
    if (node.ownerDocument !== doc) {
      if (record) forget(node, record);
      return;
    }
    if (node.length > (record ? outputLimit : textLimit)) {
      if (record) forget(node, record);
      return;
    }
    const current = node.data;
    if (record && record.last !== current) {
      forget(node, record);
      record = undefined; // The live text now belongs to the website.
    }
    if (!transform || !eligible(node)) {
      if (record) {
        forget(node, record);
        node.data = record.original;
      }
      return;
    }
    if (record?.revision === revision) return;
    const original = record ? record.original : current;
    if (original.length > textLimit) return;
    job = {ref: record?.ref ?? new WeakRef(node), record, original, current, steps: transform(original)};
  }

  function stepJob() {
    const {ref, record, original, current, steps} = job;
    const {done, value} = steps.next();
    if (!done) return;
    job = null;
    const node = ref.deref();
    if (!node || owned.get(node) !== record || node.length !== current.length || node.data !== current || !eligible(node)) {
      // Reconcile a move out of bounds even if its old scan root disappeared.
      if (node) visit(node);
      return;
    }
    const next = value.length <= outputLimit ? value : original;
    if (next === original) {
      if (record) forget(node, record);
    } else if (record) {
      record.last = next;
      record.revision = revision;
    } else {
      owned.set(node, {original, last: next, revision, ref});
      modified.add(ref);
    }
    if (next !== current) node.data = next;
  }

  function clearRoots() {
    roots.clear();
    pending = new WeakSet();
  }

  function deferAudit(records, index) {
    if (index >= records.length) return;
    auditSize += records.length - index;
    if (auditSize > MAX_AUDIT) {
      // The uninspected records could transfer ownership of any node. Never
      // restore from an unverifiable baseline or resume writing in this document.
      overloaded = true;
      configured = transform = cursor = sweep = job = null;
      scanRequested = sweepRequested = false;
      auditHead = auditTail = null;
      auditSize = 0;
      owned = new WeakMap();
      modified.clear();
      clearRoots();
      disconnect();
      return;
    }
    const batch = {records, index, next: null};
    if (auditTail) auditTail.next = batch;
    else auditHead = batch;
    auditTail = batch;
  }

  function recoverScanOverflow() {
    clearRoots();
    scanRequested = Boolean(transform);
    sweepRequested = modified.size > 0;
  }

  function enqueue(node) {
    if (node.nodeType !== TEXT && node.nodeType !== ELEMENT && node.nodeType !== FRAGMENT) return true;
    if (pending.has(node)) return true;
    if (roots.size >= MAX_PENDING) return false;
    pending.add(node);
    roots.add(new WeakRef(node));
    return true;
  }

  function auditOwnership(record) {
    const node = record.target;
    const entry = owned.get(node);
    // Own writes are drained below. A different old value can reveal a
    // site write even when the site changed the text back before delivery.
    // An identical assignment with no differing value is indistinguishable.
    if (entry && node.length === entry.last.length && record.oldValue !== entry.last && node.data === entry.last)
      forget(node, entry);
  }

  function stepAudit() {
    const batch = auditHead;
    const index = batch.index++;
    auditSize--;
    const record = batch.records[index];
    batch.records[index] = null;
    if (batch.index === batch.records.length) {
      auditHead = batch.next;
      if (!auditHead) auditTail = null;
    }
    auditOwnership(record);
  }

  function captureText(records) {
    if (!records.length || overloaded) return;
    dropDetachedCursor();
    if (auditHead) return deferAudit(records, 0);
    for (let index = 0; index < records.length; index++) {
      if (index === MAX_PENDING) {
        recoverScanOverflow();
        return deferAudit(records, index);
      }
      const record = records[index];
      records[index] = null;
      auditOwnership(record);
      if (transform && !enqueue(record.target)) {
        recoverScanOverflow();
        return deferAudit(records, index + 1);
      }
    }
  }

  function captureStructure(records) {
    if (!records.length || !transform) return;
    dropDetachedCursor();
    // Structural overflow needs another bounded scan and sweep, but does not
    // make the independent character-data ownership journal untrustworthy.
    let remaining = MAX_PENDING;
    for (const record of records) {
      if (--remaining < 0) return recoverScanOverflow();
      const node = record.target;
      if (record.type === 'attributes') {
        const name = record.attributeName;
        if (name === 'href' && node.localName !== 'a') continue;
        if (isExcludedAttribute(name, record.oldValue) !== isExcludedAttribute(name, node.getAttribute(name)) &&
            !enqueue(node)) return recoverScanOverflow();
      } else {
        for (const nodes of [record.removedNodes, record.addedNodes]) {
          for (const changed of nodes) {
            if (--remaining < 0 || !enqueue(changed)) return recoverScanOverflow();
          }
        }
      }
    }
  }

  function startSweep() {
    sweepRequested = false;
    // Take an iterator, not an unbounded synchronous copy. New entries added
    // during this sweep do not need revisiting for the same rules.
    sweep = {refs: modified.values(), left: modified.size};
  }

  function stepSweep() {
    if (!sweep && sweepRequested) startSweep();
    if (sweep) {
      const ref = sweep.left-- > 0 && sweep.refs.next().value;
      if (ref) {
        const node = ref.deref();
        if (node) visit(node);
        else modified.delete(ref);
        return true;
      }
      sweep = null;
    }
    return false;
  }

  function stepScan() {
    if (!cursor && scanRequested) {
      scanRequested = false;
      if (doc.body) cursor = doc.createNodeIterator(doc.body, SHOW_ALL);
    }
    if (cursor) {
      const node = cursor.nextNode();
      if (node) {
        if (node.nodeType === TEXT) visit(node);
        return true;
      }
      cursor = null;
    }
    const ref = roots.values().next().value;
    if (!ref) return false;
    roots.delete(ref);
    const node = ref.deref();
    if (node) {
      pending.delete(node);
      if (node.nodeType === TEXT) visit(node);
      else cursor = doc.createNodeIterator(node, SHOW_ALL);
    }
    return true;
  }

  function schedule() {
    if (timer !== null || (!auditHead && !job && !cursor && !sweep && !scanRequested && !sweepRequested && !roots.size)) return;
    timer = win.setTimeout(() => {
      timer = null;
      runTurn();
    }, 0);
  }

  function dropDetachedCursor() {
    // Native iterators hold their root strongly. Leave detached traversal to
    // the weak ownership sweep when it cannot finish in this slice.
    if (cursor && (!cursor.root.isConnected || cursor.root.ownerDocument !== doc)) {
      cursor = null;
      sweepRequested = modified.size > 0;
    }
  }

  function runTurn() {
    capturePending();
    const deadline = win.performance.now() + TURN_MS;
    for (let steps = 0; steps < TURN_STEPS; steps++) {
      // Establish ownership before either the sweep or the scan can write.
      if (auditHead) stepAudit();
      else if (job) stepJob();
      else {
        // New overflow sweeps cannot starve the currently running DOM scan.
        const worked = preferSweep ? stepSweep() || stepScan() : stepScan() || stepSweep();
        preferSweep = !preferSweep;
        if (!worked) break;
      }
      if (win.performance.now() >= deadline) break;
    }
    dropDetachedCursor();
    if (auditHead) return schedule();
    // This synchronous slice only writes characterData through native DOM
    // setters and runs the pure rule transform. Its records are our own;
    // website/script writes before the slice were captured above.
    textObserver.takeRecords();
    if (!transform && !sweep && !sweepRequested) {
      disconnect();
      if (stopped) finishDisposal();
    }
    schedule();
  }

  function reconcile() {
    const next = doc.designMode?.toLowerCase() === 'on' ? null : configured;
    if (stopped || overloaded || next === transform) return;
    capturePending();
    if (overloaded) return;
    transform = next;
    revision++;
    job = null;
    cursor = null;
    clearRoots();
    scanRequested = Boolean(transform);
    startSweep();
    if (transform && !observing) {
      textObserver.observe(doc, {subtree: true, characterData: true, characterDataOldValue: true});
      structureObserver.observe(doc, {subtree: true, childList: true,
        attributeFilter: attributes, attributeOldValue: true});
      observing = true;
    }
    schedule();
  }

  function setTransform(next) {
    if (stopped || overloaded) return;
    configured = next;
    reconcile();
  }

  function dispose() {
    if (disposal) return disposal;
    disposal = new Promise(resolve => { finishDisposal = resolve; });
    stopped = true;
    if (timer !== null) win.clearTimeout(timer);
    timer = null;
    capturePending();
    transform = null;
    job = null;
    cursor = null;
    clearRoots();
    scanRequested = false;
    startSweep();
    runTurn();
    return disposal;
  }

  return Object.freeze({setTransform, reconcile, dispose, overloaded: () => overloaded});
}
