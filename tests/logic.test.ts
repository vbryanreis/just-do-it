import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, formatBR, formatLong, weekDays, weekStart } from '../src/lib/date';
import { dayLevel, needsRecovery, placeOnDate, taskInSlot, workoutsInWeek } from '../src/lib/logic';
import * as store from '../src/lib/store';
import type { Task } from '../src/lib/types';
import { emptyData, makeBackup, normalizeData, parseBackup } from '../src/lib/validate';

const T = (p: Partial<Task>): Task => ({
  id: p.id ?? Math.random().toString(36).slice(2),
  title: 'x',
  firstStep: '',
  goal: '',
  date: null,
  slot: null,
  time: null,
  status: 'todo',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...p,
});

describe('datas', () => {
  it('semana começa na segunda e vira o mês/ano corretamente', () => {
    expect(weekStart('2026-12-15')).toBe('2026-12-14'); // terça → segunda
    expect(weekStart('2026-12-20')).toBe('2026-12-14'); // domingo → segunda anterior
    expect(weekDays('2026-12-31')).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  it('formato brasileiro', () => {
    expect(formatBR('2026-12-15')).toBe('15/12/2026');
    expect(formatLong('2026-12-15')).toBe('terça-feira, 15 de dezembro');
  });
});

describe('níveis do dia', () => {
  const d = '2026-12-15';
  it('sem principal ou não iniciada: sem nível (nunca negativo)', () => {
    expect(dayLevel([], d)).toBeNull();
    expect(dayLevel([T({ date: d, slot: 'main' })], d)).toBeNull();
  });
  it('mínimo / satisfatório / excelente', () => {
    const main = T({ date: d, slot: 'main', status: 'started' });
    const side = T({ date: d, slot: 'side' });
    const fun = T({ date: d, slot: 'fun' });
    const appt = T({ date: d, slot: 'other', time: '14:00' });
    expect(dayLevel([main, side, fun, appt], d)).toBe('minimo');
    const doneMain = { ...main, status: 'done' as const };
    expect(dayLevel([doneMain, side, fun, appt], d)).toBe('satisfatorio');
    // Lazer e compromisso não concluídos não impedem o dia excelente.
    expect(dayLevel([doneMain, { ...side, status: 'done' }, fun, appt], d)).toBe('excelente');
  });
});

describe('recuperação', () => {
  it('lista só o que ficou para trás, sem lazer, concluídas ou mantidas', () => {
    const today = '2026-12-15';
    const tasks = [
      T({ id: 'a', date: '2026-12-14', slot: 'main' }),
      T({ id: 'b', date: '2026-12-14', slot: 'fun' }),
      T({ id: 'c', date: '2026-12-14', slot: 'side', status: 'done' }),
      T({ id: 'd', date: '2026-12-13', slot: 'other', time: '10:00' }),
      T({ id: 'e', date: '2026-12-13', slot: 'other', time: '10:00', kept: true }),
      T({ id: 'f', date: today, slot: 'main' }),
      T({ id: 'g', date: null }),
    ];
    expect(needsRecovery(tasks, today).map((t) => t.id)).toEqual(['d', 'a']);
  });
});

describe('agenda', () => {
  it('nunca substitui um lugar ocupado', () => {
    const d = '2026-12-16';
    const occupant = T({ id: 'o', date: d, slot: 'main' });
    const moved = placeOnDate([occupant], T({ id: 'n' }), d, 'main');
    expect(moved.slot).toBe('other');
    expect(placeOnDate([occupant], T({ id: 'n' }), d, 'side').slot).toBe('side');
  });
  it('conta treinos da semana', () => {
    expect(workoutsInWeek(['2026-12-13', '2026-12-14', '2026-12-16'], weekDays('2026-12-15'))).toBe(2);
  });
});

describe('store: fluxo completo', () => {
  beforeEach(() => store.hydrate(emptyData()));

  it('nome + Enter basta; enviar para hoje, outro dia e de volta', () => {
    const id = store.addTask({ title: '  Comprar pilhas ' })!;
    let t = store.getState().tasks[0];
    expect(t).toMatchObject({ title: 'Comprar pilhas', date: null, slot: null });
    store.moveTask(id, '2026-12-15', 'main');
    expect(taskInSlot(store.getState().tasks, '2026-12-15', 'main')?.id).toBe(id);
    store.moveTask(id, '2026-12-18');
    t = store.getState().tasks[0];
    expect(t).toMatchObject({ date: '2026-12-18', slot: 'main' });
    store.moveTask(id, null);
    expect(store.getState().tasks[0]).toMatchObject({ date: null, slot: null, time: null });
    expect(store.addTask({ title: '   ' })).toBeNull();
  });

  it('excluir e desfazer', () => {
    const id = store.addTask({ title: 'A' })!;
    store.addTask({ title: 'B' });
    store.deleteTask(id);
    expect(store.getState().tasks.map((t) => t.title)).toEqual(['B']);
    store.getNotice()!.undo!();
    expect(store.getState().tasks.map((t) => t.title)).toEqual(['A', 'B']);
    store.getNotice()!.undo!(); // desfazer duas vezes não duplica
    expect(store.getState().tasks).toHaveLength(2);
  });

  it('trocar lugar no mesmo dia troca com quem estava lá', () => {
    const d = '2026-12-15';
    const a = store.addTask({ title: 'A', date: d, slot: 'main' })!;
    const b = store.addTask({ title: 'B', date: d, slot: 'side' })!;
    store.setSlot(b, 'main');
    const tasks = store.getState().tasks;
    expect(tasks.find((t) => t.id === b)!.slot).toBe('main');
    expect(tasks.find((t) => t.id === a)!.slot).toBe('side');
  });

  it('treino liga e desliga', () => {
    store.toggleWorkout('2026-12-15');
    expect(store.getState().workouts).toEqual(['2026-12-15']);
    store.toggleWorkout('2026-12-15');
    expect(store.getState().workouts).toEqual([]);
  });
});

describe('backup', () => {
  it('exporta e restaura sem perdas', () => {
    store.hydrate(emptyData());
    store.addTask({ title: 'Estudar', firstStep: 'Abrir o PDF', goal: '4h', date: '2026-12-15', slot: 'main', time: null });
    store.addTask({ title: 'Dentista', date: '2026-12-17', slot: 'other', time: '09:30' });
    store.toggleWorkout('2026-12-15');
    store.updateSettings({ theme: 'light', timerMinutes: 15 });
    const file = JSON.parse(JSON.stringify(makeBackup(store.getState())));
    expect(parseBackup(file)).toEqual(store.getState());
  });
  it('recusa arquivos estranhos e conserta dados quebrados', () => {
    expect(() => parseBackup({ foo: 1 })).toThrow();
    expect(() => parseBackup(null)).toThrow();
    const fixed = normalizeData({
      tasks: [
        { title: 'A', date: '2026-12-15', slot: 'main' },
        { title: 'B', date: '2026-12-15', slot: 'main' },
        { title: '' },
        { title: 'C', date: 'lixo', slot: 'main', time: '10:00' },
      ],
      workouts: ['2026-12-15', 'x', '2026-12-15'],
      settings: { timerMinutes: 9999, theme: 'neon' },
    });
    expect(fixed.tasks.map((t) => [t.title, t.slot])).toEqual([['A', 'main'], ['B', 'other'], ['C', null]]);
    expect(fixed.tasks[2].time).toBeNull();
    expect(fixed.workouts).toEqual(['2026-12-15']);
    expect(fixed.settings.timerMinutes).toBe(120);
    expect(fixed.settings.theme).toBe('dark');
  });
});
