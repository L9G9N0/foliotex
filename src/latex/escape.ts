const MAP: Record<string, string> = {
  '\\': '\\textbackslash{}', '&': '\\&', '%': '\\%', '$': '\\$', '#': '\\#',
  '_': '\\_', '{': '\\{', '}': '\\}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}',
};
// Single pass: already-inserted braces are never escaped again.
export const escapeLatex = (s: string): string => s.replace(/[\\&%$#_{}~^]/g, c => MAP[c]!);
export const escapeUrl = (u: string): string =>
  u.replace(/[\\{}\s]/g, c => encodeURIComponent(c)).replace(/[%#]/g, c => '\\' + c);
