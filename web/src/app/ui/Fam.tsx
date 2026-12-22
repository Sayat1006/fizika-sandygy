import { useState } from 'react';
import { famOfLesson, thumbOf, type Fam } from '../lib/topic';
import { FAM_ICON } from '../../shared/famIcon';
import type { Lesson } from '../lib/data';

/** Бөлімнің белгісі: түсі айналасындағы .fam--… класынан алынады */
export const FamIcon = ({ f }: { f: Fam }) => <svg className="famic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={FAM_ICON[f]} /></svg>;

/** Сабақтың суреті; сурет жоқ болса (БЖБ, практикум) — бөлімнің белгісі */
export function Thumb({ l }: { l: Lesson }) {
  const f = famOfLesson(l), src = thumbOf(l);
  const [bad, setBad] = useState(false);
  return <span className={`thumb fam--${f}`} aria-hidden>{src && !bad ? <img src={src} alt="" width={88} height={88} loading="lazy" decoding="async" onError={() => setBad(true)} /> : <FamIcon f={f} />}</span>;
}
