export type TargetKind = 'placeholder' | 'input' | 'section';
export interface Target { kind: TargetKind; start: number; end: number; label: string }

/** Blank out comments but keep length, so indices still match the original. */
const maskComments = (src: string): string =>
  src.replace(/(?<!\\)((?:\\\\)*)%[^\n]*/g, (m, slashes: string) =>
    slashes + ' '.repeat(m.length - slashes.length));

/** A section body ends at the next section, \end{document}, or the close of a wrapping environment. */
function sectionEnd(code: string, from: number): number {
  const re = /\\(begin|end)\{([^}]*)\}|\\section(?:C|\*)?\s*\{/g;
  re.lastIndex = from;
  let depth = 0, outerBegin = -1, m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[1] === 'begin') { if (depth++ === 0) outerBegin = m.index; }
    else if (m[1] === 'end') { if (depth === 0) return m.index; depth--; }
    else return depth > 0 ? outerBegin : m.index;
  }
  return code.length;
}

export function findTargets(src: string): Target[] {
  const code = maskComments(src);
  const out: Target[] = [];
  const add = (re: RegExp, kind: TargetKind) => {
    for (const m of code.matchAll(re)) {
      const after = m.index + m[0].length;
      const isSec = kind === 'section';
      out.push({ kind, start: isSec ? after : m.index, end: isSec ? sectionEnd(code, after) : after,
        label: `${m[0]} (line ${code.slice(0, m.index).split('\n').length})` });
    }
  };
  add(/\{\{PROJECTS\}\}/g, 'placeholder');
  add(/\\input\{projects(?:\.tex)?\}/g, 'input');
  add(/\\section(?:C|\*)?\s*\{\s*Projects\s*\}/gi, 'section');
  return out;
}

/** Returns a new string; the stored template is never changed. */
export function applyTarget(src: string, t: Target, block: string): string {
  const body = t.kind === 'section' ? `\n${block}\n` : block;
  return src.slice(0, t.start) + body + src.slice(t.end);
}
