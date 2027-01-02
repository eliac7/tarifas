'use client';
// Whoever has opened the page on a computer can carry on from their phone. They need not: everything works on both.
import { useEffect, useRef, useState } from 'react';

const FOR = 85_000; // milliseconds that the code is on the screen: a little less than it is good for (CARRY in lib/riders.ts)
/** What the code on the screen opens. The key is behind the #, so that no server writes it down. */
export const AT = '#k=';

/** ask: gets the key that takes their place in the list along, or null if there is no place to take. Without it the code is only the address of the page. gave(): there is a code out with their place in it. */
export function Phone({ ask, gave }: { ask?: () => Promise<string | null>; gave?: () => void }) {
  const [code, setCode] = useState<{ size: number; path: string } | null>(null), [failed, setFailed] = useState(false), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const show = async () => {
    setFailed(false);
    try {
      const key = ask && (await ask());
      if (ask && !key) return setFailed(true);
      const { encode } = await import('uqr'), { data, size } = encode(location.origin + location.pathname + (key ? AT + key : ''), { ecc: 'L', border: 3 });
      setCode({ size, path: data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('') });
      if (key) gave?.(), clearTimeout(t.current), (t.current = setTimeout(() => setCode(null), FOR));
    } catch { setFailed(true); }
  };
  if (!code) return <div className="phone"><button onClick={() => void show()}>Συνεχίστε από το κινητό</button>{failed && <small role="alert">Δεν έγινε. Δοκιμάστε ξανά.</small>}</div>;
  return <div className="phone">
    <svg viewBox={`0 0 ${code.size} ${code.size}`} role="img" aria-label="Κωδικός για την κάμερα του κινητού"><path d={code.path} /></svg>
    <p>Δείξτε το στην κάμερα του κινητού σας.{ask ? ' Ισχύει για μία φορά και για ενάμισι λεπτό. Μην το δείξετε σε άλλον: παίρνει τη θέση σας.' : ''}</p>
    <button onClick={() => (clearTimeout(t.current), setCode(null))}>Κλείστε τον κωδικό</button>
  </div>;
}
