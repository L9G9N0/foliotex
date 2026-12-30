const ALIASES: Record<string, string> = {
  js: 'javascript', ts: 'typescript', reactjs: 'react', 'react.js': 'react', nodejs: 'node.js',
  node: 'node.js', postgres: 'postgresql', ml: 'machine learning', cpp: 'c++', k8s: 'kubernetes',
};
const SKILLS = ['c++', 'python', 'java', 'javascript', 'typescript', 'react', 'node.js', 'postgresql',
  'sql', 'docker', 'kubernetes', 'aws', 'machine learning', 'rest api', 'git', 'linux', 'supabase'];

export const tokenize = (s: string): string[] =>
  (s.toLowerCase().match(/[a-z0-9][a-z0-9+#.]*/g) ?? [])
    .map(t => t.replace(/\.+$/, ''))
    .flatMap(t => (ALIASES[t] ?? t).split(' '));

export function extractSkills(text: string): Set<string> {
  const joined = ` ${tokenize(text).join(' ')} `;
  return new Set(SKILLS.filter(s => joined.includes(` ${s} `)));
}

type Vec = Map<string, number>;
function tfidf(docs: string[][]): Vec[] {
  const df = new Map<string, number>();
  docs.forEach(d => new Set(d).forEach(t => df.set(t, (df.get(t) ?? 0) + 1)));
  return docs.map(d => {
    const v: Vec = new Map();
    d.forEach(t => v.set(t, (v.get(t) ?? 0) + 1));
    v.forEach((tf, t) => v.set(t, tf * (Math.log((1 + docs.length) / (1 + df.get(t)!)) + 1)));
    return v;
  });
}
export function cosine(a: Vec, b: Vec): number {
  let dot = 0;
  a.forEach((x, t) => { dot += x * (b.get(t) ?? 0); });
  const norm = (v: Vec) => Math.hypot(...v.values());
  const d = norm(a) * norm(b);
  return d === 0 ? 0 : Math.min(1, dot / d);
}

export interface Project { id: string; title: string; description: string; tech: string[]; category: string; bullets: string[] }
export interface Ranked { id: string; score: number; matching: string[]; missing: string[]; reasons: string[] }

export function rankProjects(projects: Project[], role: string, jd: string): Ranked[] {
  const text = (p: Project) => [p.title, p.description, p.category, ...p.tech, ...p.bullets].join(' ');
  const [query, ...vecs] = tfidf([tokenize(`${role} ${jd}`), ...projects.map(p => tokenize(text(p)))]);
  const wanted = [...extractSkills(jd)];
  const roleWords = [...new Set(tokenize(role))];
  return projects.map((p, i) => {
    const have = extractSkills(text(p));
    const matching = wanted.filter(s => have.has(s));
    const coverage = wanted.length ? matching.length / wanted.length : 0;
    const sim = cosine(query!, vecs[i]!);
    const words = new Set(tokenize(`${p.title} ${p.category}`));
    const relevance = roleWords.length ? roleWords.filter(w => words.has(w)).length / roleWords.length : 0;
    return {
      id: p.id, score: 0.45 * coverage + 0.35 * sim + 0.2 * relevance,
      matching, missing: wanted.filter(s => !have.has(s)),
      reasons: [`Skills ${matching.length}/${wanted.length}`, `Text similarity ${sim.toFixed(2)}`, `Role match ${relevance.toFixed(2)}`],
    };
  }).sort((a, b) => b.score - a.score);
}
