import { taskInSlot } from '../lib/logic';
import { useAppData } from '../lib/store';
import { EmptySlot } from './EmptySlot';
import { MissionCard } from './MissionCard';
import { OthersList } from './OthersList';

/**
 * O plano de um dia: 1 missão principal + 1 complementar + 1 lazer opcional,
 * e os compromissos/extras. Usado em Hoje e ao editar um dia na Semana.
 */
export function DayPlan({ date, canFocus }: { date: string; canFocus: boolean }) {
  const { tasks } = useAppData();
  const main = taskInSlot(tasks, date, 'main');
  const side = taskInSlot(tasks, date, 'side');
  const fun = taskInSlot(tasks, date, 'fun');

  return (
    <div className="space-y-3">
      {main ? <MissionCard task={main} slot="main" canFocus={canFocus} /> : <EmptySlot date={date} slot="main" />}
      <div className="grid gap-3 sm:grid-cols-2">
        {side ? <MissionCard task={side} slot="side" canFocus={canFocus} /> : <EmptySlot date={date} slot="side" />}
        {fun ? <MissionCard task={fun} slot="fun" canFocus={canFocus} /> : <EmptySlot date={date} slot="fun" />}
      </div>
      <div className="rounded-2xl border border-line/70 px-3 py-2">
        <OthersList date={date} />
      </div>
    </div>
  );
}
