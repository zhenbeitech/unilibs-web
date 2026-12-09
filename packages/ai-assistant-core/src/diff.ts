export interface DiffToken { text: string; type: 'same' | 'ins' | 'del'; }

const NL = '__NL__';

function tokenize(s: string): Array<string> {
  return s.replace(/\n/g, ` ${NL} `).trim().split(/\s+/).filter(Boolean);
}

/** 词级 diff：词数差超过较小一方词数的 80% 或仅空白变化时整段 ins；否则双指针 + 前瞻 5 词对齐。 */
export function diffWords(original: string, revised: string): Array<DiffToken> {
  if (!original) return [{ text: revised, type: 'ins' }];
  if (!revised) return [{ text: original, type: 'del' }];
  const a = tokenize(original);
  const b = tokenize(revised);
  const majorChange = Math.abs(a.length - b.length) > Math.min(a.length, b.length) * 0.8;
  if (majorChange || (a.join(' ') === b.join(' ') && original.trim() !== revised.trim())) {
    return [{ text: revised, type: 'ins' }];
  }
  const out: Array<DiffToken> = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    const wa = a[i] as string | undefined;
    const wb = b[j] as string | undefined;
    if (wa !== undefined && wb !== undefined && wa === wb) {
      out.push({ text: wa, type: 'same' }); i++; j++;
      continue;
    }
    let matched = false;
    for (let k = j + 1; k < Math.min(j + 5, b.length) + 1 && !matched; k++) {
      if (wa !== undefined && k < b.length && wa === b[k]) {
        while (j < k) { out.push({ text: b[j] as string, type: 'ins' }); j++; }
        matched = true;
      }
    }
    for (let k = i + 1; k < Math.min(i + 5, a.length) + 1 && !matched; k++) {
      if (wb !== undefined && k < a.length && wb === a[k]) {
        while (i < k) { out.push({ text: a[i] as string, type: 'del' }); i++; }
        matched = true;
      }
    }
    if (!matched) {
      if (wa !== undefined) { out.push({ text: wa, type: 'del' }); i++; }
      if (wb !== undefined) { out.push({ text: wb, type: 'ins' }); j++; }
    }
  }
  return out.map((t) => ({ ...t, text: t.text.replaceAll(NL, '\n') }));
}
