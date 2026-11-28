// Compile a sequence of character atoms and capture boundaries. Native RegExp
// only tests individual code points; no user expression runs on the full text.
const ATOM_LIMIT = 32;
const CAPTURE_LIMIT = 12;
const unsupported = () => { throw new Error('R1 支持字符、字符类、捕获组、首尾锚点和单字符量词；不支持分支、断言、反向引用或整组量词。'); };

export function compileRegex(source, caseSensitive) {
  const flags = caseSensitive ? 'u' : 'iu';
  try { new RegExp(source, flags); } catch { throw new Error('正则表达式语法有误。'); }
  const tape = [];
  const captures = [];
  const groups = [];
  let minWidth = 0;
  for (let i = 0; i < source.length;) {
    const start = i;
    const char = source[i++];
    if (char === '(') {
      if (source[i] === '?') {
        if (source.slice(i, i + 2) !== '?:') unsupported();
        i += 2;
        groups.push(null);
      } else {
        if (captures.length === CAPTURE_LIMIT) throw new Error('最多支持 12 个捕获组。');
        const group = {start: tape.length, end: null};
        captures.push(group);
        groups.push(group);
      }
      continue;
    }
    if (char === ')') {
      const group = groups.pop();
      if (group) group.end = tape.length;
      continue;
    }
    if (char === '^' || char === '$') {
      tape.push({anchor: char});
      continue;
    }
    if ('|*+?{}'.includes(char)) unsupported();
    if (char === '[') {
      while (source[i] !== ']') i += source[i] === '\\' ? 2 : 1;
      i++;
    } else if (char === '\\') {
      const escape = source[i++];
      if ('123456789bBk'.includes(escape)) unsupported();
      if ('pP'.includes(escape) || (escape === 'u' && source[i] === '{')) {
        i = source.indexOf('}', i) + 1;
      } else if (escape === 'u') {
        i += 4;
        // Adjacent escaped surrogate halves are one atom in Unicode mode.
        const high = Number.parseInt(source.slice(i - 4, i), 16);
        if (high >= 0xd800 && high <= 0xdbff && /^\\u[dD][c-fC-F][0-9a-fA-F]{2}/.test(source.slice(i))) i += 6;
      } else if (escape === 'x') i += 2;
      else if (escape === 'c') i++;
    } else if (source.codePointAt(start) > 0xffff) i++;
    const atom = new RegExp('^(?:' + source.slice(start, i) + ')$', flags);
    let min = 1;
    let max = 1;
    let lazy = false;
    const quantifier = source[i];
    if (quantifier && '*+?{'.includes(quantifier)) {
      i++;
      if (quantifier === '{') {
        const end = source.indexOf('}', i);
        const [a, b] = source.slice(i, end).split(',');
        min = Number(a);
        max = b === undefined ? min : b === '' ? Infinity : Number(b);
        if (min > 2048 || (Number.isFinite(max) && max > 2048)) throw new Error('量词上限为 2048。');
        i = end + 1;
      } else {
        min = quantifier === '+' ? 1 : 0;
        max = quantifier === '?' ? 1 : Infinity;
      }
      if (source[i] === '?') { lazy = true; i++; }
    }
    minWidth += min;
    tape.push({atom, min, max, lazy});
  }
  if (!minWidth) throw new Error('规则不能匹配空文字。');
  if (tape.length > ATOM_LIMIT) throw new Error('正则最多支持 32 个字符或锚点。');
  return text => matchSequence(tape, captures, text);
}

// Dynamic programming, O(atoms × code points) time and space. For each atom,
// find the nearest viable suffix position in its repetition interval. A greedy
// atom selects the greatest viable position, a lazy atom the least. This also
// preserves JavaScript's leftmost match order without searching recursively.
function* matchSequence(tape, captures, text) {
  const chars = Array.from(text);
  const length = chars.length;
  const offsets = [0];
  for (const char of chars) offsets.push(offsets.at(-1) + char.length);
  const positions = Array.from({length: tape.length + 1}, () => new Int32Array(length + 1));
  const nearest = new Int32Array(length + 1);
  for (let k = tape.length - 1; k >= 0; k--) {
    const {atom, min, max, lazy, anchor} = tape[k];
    const next = positions[k + 1], here = positions[k];
    if (anchor) {
      here.fill(-1);
      const edge = anchor === '^' ? 0 : length;
      if (next[edge] >= 0) here[edge] = edge;
      yield; // A complete table row is a bounded unit for the page scheduler.
      continue;
    }
    let found = -1;
    if (min !== 1 || max !== 1) {
      for (let j = 0; j <= length; j++) {
        const p = lazy ? length - j : j;
        if (next[p] >= 0) found = p;
        nearest[p] = found;
      }
    }
    let run = 0;
    for (let j = length; j >= 0; j--) {
      run = j < length && atom.test(chars[j]) ? run + 1 : 0;
      const lo = j + min, hi = j + Math.min(run, max);
      if (lo > hi) here[j] = -1;
      else if (min === 1 && max === 1) here[j] = next[lo] >= 0 ? lo : -1;
      else {
        const p = nearest[lazy ? lo : hi];
        here[j] = p >= lo && p <= hi ? p : -1;
      }
    }
    yield;
  }
  const edges = new Int32Array(tape.length + 1);
  for (let j = 0; j < length;) {
    if (positions[0][j] < 0) { j++; continue; }
    edges[0] = j;
    for (let k = 0; k < tape.length; k++) edges[k + 1] = positions[k][edges[k]];
    const end = edges[tape.length];
    yield {start: offsets[j], end: offsets[end], groups: captures.map(({start, end}) =>
      text.slice(offsets[edges[start]], offsets[edges[end]]) )};
    j = end;
  }
}
