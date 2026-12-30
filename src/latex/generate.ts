import type { StoredProject } from '../db/projects';
import { escapeLatex, escapeUrl } from './escape';

/** Keeps existing escapes and \textbf/\textit/\emph, turns **x** into bold, escapes the rest once. */
export const rich = (s: string): string => s.replace(
  /(\\[&%$#_{}])|\*\*(.+?)\*\*|\\(textbf|textit|emph)\{((?:\\.|[^{}\\])*)\}|[\\&%$#_{}~^]/g,
  (m: string, done?: string, bold?: string, cmd?: string, arg?: string) =>
    done ?? (bold !== undefined ? `\\textbf{${rich(bold)}}` : cmd ? `\\${cmd}{${rich(arg!)}}` : escapeLatex(m)));

const month = (v: string) => {
  const [y, m] = v.split('-');
  return `${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(m) - 1] ?? ''} ${y}`.trim();
};

export function projectBlock(p: StoredProject): string {
  const link = p.githubUrl ? ` | \\href{${escapeUrl(p.githubUrl)}}{\\color{blue}GitHub}` : '';
  const date = p.startDate ? `(${month(p.startDate)} -- ${p.endDate ? month(p.endDate) : 'Present'})` : '';
  const rows = [`\\textbf{${rich(p.title)}}${link} & ${date}`];
  if (p.tech.length) rows.push(`\\textit{${rich(p.tech.join(', '))}} &`);
  if (p.advisor.trim()) rows.push(`\\textit{${rich(p.advisor)}} &`);
  for (const b of p.bullets) rows.push(`\\multicolumn{2}{@{}p{0.95\\textwidth}}{\\textbullet{}~${rich(b)}}`);
  return rows.map((r, i) => `${r} \\\\${i === rows.length - 1 ? '[6pt]' : ''}`).join('\n');
}
export const projectRows = (ps: StoredProject[]) => ps.map(projectBlock).join('\n\n');
export const projectTable = (rows: string) =>
  `\\begin{longtable}{p{0.80\\textwidth}p{0.18\\textwidth}}\n\n${rows}\n\n\\end{longtable}`;
export const projectSection = (rows: string) =>
  `\\begin{contained}\n\\sectionC{Projects}\n${projectTable(rows)}\n\\end{contained}`;

/** True when position `at` is already inside a longtable (comments ignored). */
export function inLongtable(src: string, at: number): boolean {
  const before = src.slice(0, at).replace(/(?<!\\)%[^\n]*/g, '');
  return before.split('\\begin{longtable}').length > before.split('\\end{longtable}').length;
}

export const GENERIC = `\\documentclass[11pt]{article}
\\usepackage[T1]{fontenc}
\\usepackage[margin=1.5cm]{geometry}
\\usepackage{longtable,xcolor}
\\usepackage{hyperref}
\\newenvironment{contained}{}{}
\\newcommand{\\sectionC}[1]{\\section*{#1}}
\\begin{document}
\\begin{contained}
\\sectionC{Projects}
{{PROJECTS}}
\\end{contained}
\\end{document}
`;
