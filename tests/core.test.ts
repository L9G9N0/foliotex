import { describe, it, expect } from 'vitest';
import { escapeLatex } from '../src/latex/escape';
import { findTargets, applyTarget } from '../src/latex/insert';
import { rankProjects, extractSkills, type Project } from '../src/recommend/rank';

describe('latex', () => {
  it('escapes specials once', () => {
    expect(escapeLatex('50% & a_b \\')).toBe('50\\% \\& a\\_b \\textbackslash{}');
  });
  it('replaces only the Projects body in a contained/longtable layout', () => {
    const head = '% \\sectionC{Projects}\n\\begin{contained}\n\\sectionC{Projects}';
    const tail = '\\end{contained}\n\\begin{contained}\n\\sectionC{Skills}\nC++\n\\end{contained}';
    const src = `${head}\n\\begin{longtable}{l}\nOLD\n\\end{longtable}\n${tail}`;
    const targets = findTargets(src);
    expect(targets).toHaveLength(1);
    expect(applyTarget(src, targets[0]!, 'NEW')).toBe(`${head}\nNEW\n${tail}`);
  });
  it('finds placeholder and input', () => {
    expect(findTargets('{{PROJECTS}} \\input{projects.tex}').map(t => t.kind)).toEqual(['placeholder', 'input']);
  });
});

describe('ranking', () => {
  const p = (id: string, tech: string[], category: string): Project =>
    ({ id, title: id, description: '', tech, category, bullets: [] });
  it('normalises aliases', () => {
    expect([...extractSkills('ReactJS, Postgres and cpp.')]).toEqual(['c++', 'react', 'postgresql']);
  });
  it('orders by relevance with scores in [0,1]', () => {
    const r = rankProjects([p('game', ['Java'], 'games'), p('shop', ['React', 'TS'], 'frontend')],
      'Frontend Developer', 'React and TypeScript');
    expect(r[0]!.id).toBe('shop');
    r.forEach(x => { expect(x.score).toBeGreaterThanOrEqual(0); expect(x.score).toBeLessThanOrEqual(1); });
  });
  it('handles empty input', () => {
    expect(rankProjects([p('', [], '')], '', '')[0]!.score).toBe(0);
  });
});
