// The ride as they see it from the back seat: the game itself in a frame (src/seated.js), which hears from our line where everything is. Until it is there, and where it cannot be, they have the map.
import { useEffect, useRef, useState } from 'react';
import { SIGNS } from '@/src/cities/signs.js';
import type { Line, Ride } from './line';

const PATIENCE = 120_000; // milliseconds after which a picture that has not come does not come any more: a phone has better things to do
const FELL = 'tarifas-seat'; // that it is on. Whoever finds this when the page opens had it closed by the phone, for want of memory, and does not try it again

/** frame: for the <iframe>. src: its address, or nothing for no frame. on: the picture is there. */
export function useBack(ride: Ride, city: string, line: Line) {
  const frame = useRef<HTMLIFrameElement>(null), [src, setSrc] = useState(''), [on, setOn] = useState(false), tried = useRef(false);
  const { at, licence, woman, meter, phase, pays } = ride, there = !!at;
  const say = useRef(() => {});
  say.current = () => void (licence && frame.current?.contentWindow?.postMessage({ licence, woman: !!woman, meter: phase === 'in' ? meter ?? 0 : null }, location.origin));
  useEffect(() => { say.current(); }, [licence, woman, meter, phase]);
  useEffect(() => {
    if (!there || tried.current) return;
    tried.current = true;
    try {
      if (sessionStorage.getItem(FELL)) return;
      sessionStorage.setItem(FELL, '1');
    } catch {} // it is switched off: then we do not know
    setSrc(`${SIGNS[city as keyof typeof SIGNS].path}?seat=${at!.join()}`);
  }, [there, at, city]);
  useEffect(() => {
    if (!src) return;
    const over = () => { try { sessionStorage.removeItem(FELL); } catch {} };
    const give = (news: ArrayBuffer) => frame.current?.contentWindow?.postMessage(news, location.origin);
    const late = setTimeout(() => (setSrc(''), over()), PATIENCE);
    const hear = ({ source, origin, data }: MessageEvent) => {
      if (source !== frame.current?.contentWindow || origin !== location.origin) return;
      if (data?.seat === 'hears') setOn(false), say.current(), line.sees(give); // also when it has begun anew by itself
      if (data?.seat === 'ready') clearTimeout(late), setOn(true);
    };
    addEventListener('message', hear), addEventListener('pagehide', over);
    return () => { clearTimeout(late), removeEventListener('message', hear), removeEventListener('pagehide', over), over(), line.sees(), setOn(false); };
  }, [src, line]);
  // at the end they look at the tip, and nothing has to be drawn
  useEffect(() => { if (pays) setSrc(''); }, [pays]);
  return { frame, src, on: on && ride.phase === 'in' };
}
