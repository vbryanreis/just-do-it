import { useState, type DragEvent } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, GripVertical, Plus } from 'lucide-react';
import { useUi } from '../components/AppContext';
import { DayPlan } from '../components/DayPlan';
import { Modal } from '../components/Modal';
import { WorkoutCounter, WorkoutToggle } from '../components/Workouts';
import { Button, cx, IconButton } from '../components/ui';
import { addDays, capFirst, formatLong, formatShort, formatWeekdayShort, fromKey, weekDays, weekStart } from '../lib/date';
import { backlog, othersOn, taskInSlot } from '../lib/logic';
import { moveTask, useAppData } from '../lib/store';
import type { Task } from '../lib/types';

const DRAG_TYPE = 'application/x-jdi-task';

function rangeLabel(days: string[]): string {
  const a = fromKey(days[0]);
  const b = fromKey(days[6]);
  const month = (d: Date) => d.toLocaleDateString('pt-BR', { month: 'long' });
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} a ${b.getDate()} de ${month(b)}`;
  return `${a.getDate()} de ${month(a)} a ${b.getDate()} de ${month(b)}`;
}

/** Agenda simplificada: sete dias, prioridades, compromissos e treinos. */
export function WeekView() {
  const { today } = useUi();
  const { tasks } = useAppData();
  const [anchor, setAnchor] = useState(() => weekStart(today));
  const [openDay, setOpenDay] = useState<string | null>(null);
  const days = weekDays(anchor);
  const isThisWeek = days.includes(today);
  const list = backlog(tasks);

  return (
    <div className="mx-auto w-full max-w-[1680px] px-5 pb-10 pt-6">
      <header className="mb-5 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="font-display text-[28px] font-semibold text-text">Semana</h1>
          <p className="mt-0.5 text-sm text-muted">{rangeLabel(days)}</p>
        </div>
        <WorkoutCounter days={days} />
        <div className="flex items-center gap-1">
          <IconButton label="Semana anterior" onClick={() => setAnchor(addDays(anchor, -7))}>
            <ChevronLeft size={17} />
          </IconButton>
          <Button variant={isThisWeek ? 'ghost' : 'outline'} size="sm" onClick={() => setAnchor(weekStart(today))} disabled={isThisWeek}>
            Esta semana
          </Button>
          <IconButton label="Próxima semana" onClick={() => setAnchor(addDays(anchor, 7))}>
            <ChevronRight size={17} />
          </IconButton>
        </div>
      </header>

      <div className="flex gap-4">
        <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
          {days.map((d) => (
            <DayColumn key={d} date={d} today={today} onOpen={() => setOpenDay(d)} />
          ))}
        </div>

        {list.length > 0 && (
          <aside className="hidden w-60 shrink-0 xl:block">
            <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">Da Lista</h2>
            <p className="mb-2 text-xs text-faint">Arraste para um dia.</p>
            <ul className="space-y-1">
              {list.slice(0, 30).map((t) => (
                <li
                  key={t.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData(DRAG_TYPE, t.id)}
                  className="flex cursor-grab items-center gap-1.5 rounded-lg border border-line/70 bg-surface px-2 py-1.5 text-[13px] text-text active:cursor-grabbing"
                >
                  <GripVertical size={13} className="shrink-0 text-faint" />
                  <span className="truncate">{t.title}</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {openDay && (
        <Modal
          title={
            <span className="flex items-center gap-3">
              <span>{capFirst(formatLong(openDay))}</span>
              <WorkoutToggle date={openDay} label="Treino" />
            </span>
          }
          onClose={() => setOpenDay(null)}
          width="max-w-3xl"
        >
          <DayPlan date={openDay} canFocus={openDay === today} />
        </Modal>
      )}
    </div>
  );
}

function DayColumn({ date, today, onOpen }: { date: string; today: string; onOpen: () => void }) {
  const { tasks } = useAppData();
  const [over, setOver] = useState(false);
  const isToday = date === today;
  const isPast = date < today;
  const main = taskInSlot(tasks, date, 'main');
  const side = taskInSlot(tasks, date, 'side');
  const fun = taskInSlot(tasks, date, 'fun');
  const others = othersOn(tasks, date);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const id = e.dataTransfer.getData(DRAG_TYPE);
    if (!id) return;
    const t = tasks.find((x) => x.id === id);
    if (!t || t.date === date) return;
    // Da Lista entra como "outro"; entre dias, tenta manter o mesmo lugar.
    moveTask(id, date, t.date ? undefined : 'other');
  };

  return (
    <section
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(DRAG_TYPE)) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cx(
        'group flex min-h-44 flex-col rounded-2xl border bg-surface p-3 transition-colors',
        isToday ? 'border-accent/45' : 'border-line',
        over && 'border-accent bg-accent-soft',
        isPast && !over && 'opacity-70',
      )}
    >
      <header className="mb-2 flex items-center gap-1">
        <button type="button" onClick={onOpen} className="flex items-baseline gap-1.5 text-left cursor-pointer">
          <span className={cx('text-sm font-semibold capitalize', isToday ? 'text-accent' : 'text-text')}>{formatWeekdayShort(date)}</span>
          <span className="text-xs text-muted tabular-nums">{formatShort(date)}</span>
          {isToday && <span className="text-[10px] uppercase tracking-wider text-accent">hoje</span>}
        </button>
        <span className="ml-auto">
          <WorkoutToggle date={date} />
        </span>
      </header>

      <ul className="flex-1 space-y-1">
        {main && <WeekItem task={main} kind="main" />}
        {side && <WeekItem task={side} kind="side" />}
        {fun && <WeekItem task={fun} kind="fun" />}
        {others.map((t) => (
          <WeekItem key={t.id} task={t} kind="other" />
        ))}
      </ul>

      <button
        type="button"
        onClick={onOpen}
        className="mt-2 inline-flex items-center gap-1 self-start rounded-md px-1.5 py-1 text-xs text-faint opacity-60 hover:bg-surface-2 hover:text-text group-hover:opacity-100 cursor-pointer"
      >
        <Plus size={13} /> Planejar
      </button>
    </section>
  );
}

const MARK: Record<'main' | 'side' | 'fun', string> = {
  main: 'bg-accent',
  side: 'border border-muted',
  fun: 'border border-dashed border-faint',
};
const KIND_TITLE = { main: 'Missão principal', side: 'Missão complementar', fun: 'Lazer opcional', other: '' };

function WeekItem({ task, kind }: { task: Task; kind: 'main' | 'side' | 'fun' | 'other' }) {
  const { edit } = useUi();
  const done = task.status === 'done';
  return (
    <li
      draggable
      onDragStart={(e) => e.dataTransfer.setData(DRAG_TYPE, task.id)}
      onClick={() => edit({ task })}
      title={KIND_TITLE[kind] ? `${KIND_TITLE[kind]}: ${task.title}` : task.title}
      className={cx(
        'flex cursor-pointer items-start gap-1.5 rounded-md px-1 py-0.5 text-[13px] leading-snug hover:bg-surface-2',
        kind === 'main' ? 'font-medium text-text' : 'text-muted',
      )}
    >
      {kind === 'other' ? (
        task.time ? (
          <span className="mt-px inline-flex shrink-0 items-center gap-0.5 text-[11px] tabular-nums text-warm">
            <Clock size={10} />
            {task.time}
          </span>
        ) : (
          <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-faint" />
        )
      ) : (
        <span className={cx('mt-[5px] h-2 w-2 shrink-0 rounded-full', MARK[kind])} />
      )}
      <span className={cx('min-w-0 break-words', done && 'text-faint line-through')}>{task.title}</span>
      {done && <Check size={12} className="mt-[3px] shrink-0 text-accent" />}
    </li>
  );
}
