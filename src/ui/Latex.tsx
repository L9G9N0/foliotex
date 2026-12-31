/** Highlighting through React text nodes, so template content is never treated as HTML. */
export function Latex({ source }: { source: string }) {
  const parts = source.split(/((?<!\\)%[^\n]*|\\(?:[a-zA-Z]+|.)|[{}])/);
  return <pre className="max-h-80 overflow-auto rounded border border-(--line) p-3 text-sm">{parts.map((p, i) =>
    i % 2 === 0 ? p : <span key={i} className={p[0] === '%' ? 'opacity-60' : p[0] === '\\' ? 'text-(--blue) font-semibold' : 'text-amber-600'}>{p}</span>)}</pre>;
}
