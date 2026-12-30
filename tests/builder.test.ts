import 'fake-indexeddb/auto';
import { it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blank } from '../src/db/projects';
import { addVersion, listVersions, type Version } from '../src/db/versions';
import { GENERIC, inLongtable, projectBlock, projectRows, projectTable, rich } from '../src/latex/generate';
import { findTargets, applyTarget } from '../src/latex/insert';

const a = { ...blank(), title: 'R&D_Tool', githubUrl: 'https://github.com/x/a#b%20', startDate: '2025-08', tech: ['C#', 'C++'],
  advisor: 'Advisor: Prof. Demo, Demo Institute', bullets: ['Served **100,000** users at 50% cost', 'Took \\textbf{23.7 seconds} \\& $5 {x} ~ ^ \\'] };
const b = { ...blank(), title: 'No Link', bullets: ['One', 'Two', 'Three', 'Four'] };

it('formats rows', () => {
  const out = projectBlock(a);
  expect(out).toContain('{\\color{blue}GitHub} & (Aug 2025 -- Present) \\\\\n\\textit{C\\#, C++} &');
  expect(out.match(/\[6pt\]/g)).toHaveLength(1);
  expect(out.endsWith('\\\\[6pt]')).toBe(true);
  expect(projectBlock(b)).not.toContain('href');
});
it('bolds and never double-escapes', () => {
  expect(rich('**23.7 seconds** \\& 5% \\textbf{a_b}')).toBe('\\textbf{23.7 seconds} \\& 5\\% \\textbf{a\\_b}');
});
it('detects an existing longtable', () => {
  const src = '\\begin{longtable}{l}\n{{PROJECTS}}\n\\end{longtable}';
  expect(inLongtable(src, src.indexOf('{{'))).toBe(true);
  expect(inLongtable(GENERIC, GENERIC.indexOf('{{'))).toBe(false);
});
const hasTex = spawnSync('pdflatex', ['--version']).status === 0;
it.skipIf(!hasTex)('compiles in both project orders', () => {
  for (const list of [[a, b], [b, a]]) {
    const dir = mkdtempSync(join(tmpdir(), 'tex-'));
    const t = findTargets(GENERIC).find(x => x.kind === 'placeholder')!;
    writeFileSync(join(dir, 'r.tex'), applyTarget(GENERIC, t, projectTable(projectRows(list))));
    execFileSync('pdflatex', ['-halt-on-error', '-interaction=nonstopmode', 'r.tex'], { cwd: dir });
  }
}, 60000);
it('never overwrites a saved version', async () => {
  const v: Version = { id: '1', company: 'A', role: '', jd: '', projectsJson: '[]', template: '', latex: 'old', createdAt: 1 };
  await addVersion(v);
  await expect(addVersion({ ...v, latex: 'new' })).rejects.toThrow();
  expect((await listVersions())[0]!.latex).toBe('old');
});
