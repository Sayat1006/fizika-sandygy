import { L } from '../../lib/i18n';
import { Note } from '../../ui/kit';
import ClassPicker, { useClassPicker } from './ClassPicker';

/** Алғашқы кіру: бір ғана сұрақ, содан кейін бірден жақын сабақ ашылады */
export default function FirstRun({ name, ready, onDone }: { name: string; ready: Set<string>; onDone: () => void }) {
  const p = useClassPicker(true, () => { onDone(); window.scrollTo(0, 0); });
  return (
    <section className="first rise">
      <h1 className="t-title">{L(`Қош келдіңіз${name ? `, ${name}` : ''}!`, `Добро пожаловать${name ? `, ${name}` : ''}!`)}</h1>
      <p>{L('Сабақ беретін сыныптарыңызды және күндерін белгілеңіз. Жақын сабағыңыз бірден ашылады.', 'Отметьте свои классы и дни уроков. Сразу откроется ближайший урок.')}</p>
      <ClassPicker p={p} ready={ready} />
      <div className="first__go">
        <Note>{p.err}</Note>
        <button className="btn btn--lg btn--primary btn--block" type="button" onClick={p.save} disabled={p.busy}>{L('Сабағымды ашу', 'Открыть мой урок')}</button>
        <button className="link" type="button" onClick={onDone}>{L('Кейін белгілеймін', 'Отмечу позже')}</button>
      </div>
    </section>
  );
}
