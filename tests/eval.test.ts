import { it, expect } from 'vitest';
import demo from '../demo/demo-backup.json';
import { rankProjects } from '../src/recommend/rank';

// [role, job description, expected top project number]
const CASES: [string, string, number][] = [
  ['Frontend Developer', 'React and TypeScript UI work', 1], ['UI Engineer', 'Accessible web components in ReactJS', 1],
  ['Web Developer', 'JavaScript interfaces for an online store', 1], ['Backend Developer', 'Node.js services with Postgres', 2],
  ['API Engineer', 'Design REST API endpoints and SQL schema', 2], ['Database Developer', 'SQL and PostgreSQL schema design', 2],
  ['Server Developer', 'Nodejs backend for booking system', 2], ['ML Intern', 'Python and ML model training', 3],
  ['Data Scientist', 'Evaluate classification models in Python', 3], ['Computer Vision Intern', 'Image classification research', 3],
  ['Systems Programmer', 'C++ on Linux with sockets', 4], ['Network Engineer', 'TCP servers and multithreaded networking', 4],
  ['Software Engineer', 'Low level cpp development', 4], ['DevOps Engineer', 'Docker and k8s deployment', 5],
  ['Cloud Intern', 'AWS containers and automation', 5], ['Site Reliability Engineer', 'Kubernetes pipelines on Linux', 5],
  ['Java Developer', 'Object oriented Java applications', 6], ['Application Developer', 'Desktop software using Java and Git', 6],
  ['Platform Engineer', 'Containerization and release automation', 5], ['Full Stack Developer', 'React frontend with Node.js and PostgreSQL', 2],
];
it('ranking evaluation', () => {
  const projects = demo.projects;
  let top1 = 0, top3 = 0;
  for (const [role, jd, want] of CASES) {
    const ids = rankProjects(projects, role, jd).map(r => r.id);
    const at = ids.indexOf(projects[want - 1]!.id);
    if (at === 0) top1++; else console.log(`MISS: ${role} (expected ${projects[want - 1]!.title}, rank ${at + 1})`);
    if (at < 3) top3++;
  }
  console.log(`top1 ${top1}/${CASES.length}, top3 ${top3}/${CASES.length}`);
  expect(CASES).toHaveLength(20);
  expect(top3).toBeGreaterThanOrEqual(18); // regression floor
});
