import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export const Empty = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <div className="card grid justify-items-center gap-3 border-dashed py-12 text-center"><Icon size={32} className="text-(--blue)" /><p className="text-(--muted)">{children}</p></div>);
export const Skeleton = () => (
  <div role="status" aria-label="Loading" className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map(i => <div key={i} className="card h-28 animate-pulse" />)}</div>);
