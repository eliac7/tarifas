import { Suspense } from 'react';
import { requireReader } from '@/lib/admin';
import { built } from '@/lib/city';
import { settled } from '@/lib/settings';
import { Listen } from './listen';
import { glance } from './kept';
import { Going } from './going';
import { Frame, type Glance } from './nav';
import { Rights } from './only';
import { Card } from './player';
import { SIGNS } from '@/src/cities/signs.js';

/** The wireless, as soon as it is known in which cities there is one. */
async function Radio({ of }: { of: Promise<Glance> }) {
  const all = await of.catch(() => null), heard = all?.towns.filter((t) => t.now || t.doors !== 'off') || []; // as airing() in wireless/airing.ts, from what is here already
  return heard.length > 0 && <Listen cities={heard.map(({ id, is }) => ({ id, name: is }))} />;
}

export default async function Inside({ children }: { children: React.ReactNode }) {
  const { role } = await requireReader();
  const first = glance(), all = built(), { radio } = await settled(); // no page waits for `first`: it asks every city, and the slowest one may take seconds
  first.catch(() => {});
  return (
    <Rights edits={role === 'admin'}>
      <div className="app">
        <Going />
        <Frame first={first} towns={all.map((id) => ({ id, is: SIGNS[id].is }))} />
        <main className="page">{children}</main>
        <Card many={all.length > 1} />
        {!!radio && <Suspense><Radio of={first} /></Suspense>}
      </div>
    </Rights>
  );
}
