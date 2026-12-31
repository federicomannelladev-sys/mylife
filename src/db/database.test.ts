import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { MyLifeDatabase, db } from './database';
import { getSetting, removeSetting, setSetting } from './settings';

let testDb: MyLifeDatabase;

beforeEach(async () => {
  testDb = new MyLifeDatabase(`mylife-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await testDb.open();
});

afterEach(async () => {
  testDb.close();
  await testDb.delete();
});

describe('schema IndexedDB', () => {
  it('crea gli archivi legacy e quelli della release 2027', () => {
    const names = testDb.tables.map((table) => table.name).sort();
    expect(names).toEqual([
      'dailyRecords',
      'diary',
      'exams',
      'exercises',
      'fitness',
      'goals',
      'grades',
      'habits',
      'learning',
      'plans',
      'projects',
      'school',
      'sessions',
      'settings',
      'studySessions',
      'subjects',
      'targets',
      'tasks',
      'workoutExercises',
      'workoutSets',
      'workouts',
      'yearGoals',
    ]);
  });

  it('salva, legge, aggiorna ed elimina record in ogni archivio', async () => {
    const now = new Date().toISOString();

    // settings
    await testDb.settings.put({ key: 'profile.displayName', value: 'Federico', updatedAt: now });
    expect(await testDb.settings.get('profile.displayName')).toMatchObject({ value: 'Federico' });

    // habits
    await testDb.habits.put({
      id: 'h1',
      name: 'Lettura',
      schedule: [1, 2, 3, 4, 5, 6, 7],
      area: 'habits',
      createdAt: now,
      updatedAt: now,
      completedDates: [],
      skipReasons: {},
    });
    await testDb.habits.update('h1', { name: 'Lettura serale' });
    expect((await testDb.habits.get('h1'))?.name).toBe('Lettura serale');

    // dailyRecords
    await testDb.dailyRecords.put({
      id: 'd1',
      date: '2026-12-21',
      kind: 'habit',
      habitId: 'h1',
      value: 1,
      createdAt: now,
    });
    const dayRecords = await testDb.dailyRecords.where('date').equals('2026-12-21').toArray();
    expect(dayRecords).toHaveLength(1);
    const habitRecords = await testDb.dailyRecords.where('[date+kind]').equals(['2026-12-21', 'habit']).toArray();
    expect(habitRecords.map((record) => record.id)).toEqual(['d1']);

    // goals
    await testDb.goals.put({
      id: 'g1',
      title: 'Leggere 12 libri',
      area: 'learning',
      horizon: 'yearly',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    const activeGoals = await testDb.goals.where('status').equals('active').toArray();
    expect(activeGoals.map((goal) => goal.id)).toEqual(['g1']);

    // projects
    await testDb.projects.put({
      id: 'p1',
      name: 'MYLIFE',
      status: 'active',
      goalId: 'g1',
      createdAt: now,
      updatedAt: now,
    });
    const goalProjects = await testDb.projects.where('goalId').equals('g1').toArray();
    expect(goalProjects.map((project) => project.id)).toEqual(['p1']);

    // school
    await testDb.school.put({
      id: 's1',
      title: 'Analisi matematica',
      kind: 'exam',
      status: 'planned',
      createdAt: now,
      updatedAt: now,
    });
    const plannedSchool = await testDb.school.where('status').equals('planned').toArray();
    expect(plannedSchool.map((record) => record.id)).toEqual(['s1']);

    // fitness
    await testDb.fitness.put({
      id: 'f1',
      date: '2026-12-21',
      kind: 'workout',
      title: 'Forza — parte alta',
      durationMin: 45,
      metrics: { reps: 40 },
      createdAt: now,
    });
    const workouts = await testDb.fitness.where('[date+kind]').equals(['2026-12-21', 'workout']).toArray();
    expect(workouts).toHaveLength(1);
    expect(workouts[0]?.durationMin).toBe(45);

    // learning
    await testDb.learning.put({
      id: 'l1',
      title: 'Clean Code',
      kind: 'book',
      status: 'inProgress',
      progress: 40,
      createdAt: now,
      updatedAt: now,
    });
    const inProgress = await testDb.learning.where('status').equals('inProgress').toArray();
    expect(inProgress[0]?.progress).toBe(40);

    // eliminazione
    await testDb.learning.delete('l1');
    expect(await testDb.learning.count()).toBe(0);

    // conteggi complessivi
    expect(await testDb.habits.count()).toBe(1);
    expect(await testDb.dailyRecords.count()).toBe(1);
    expect(await testDb.goals.count()).toBe(1);
    expect(await testDb.projects.count()).toBe(1);
    expect(await testDb.school.count()).toBe(1);
    expect(await testDb.fitness.count()).toBe(1);
  });
});

describe('helper settings', () => {
  beforeEach(async () => {
    if (!db.isOpen()) await db.open();
    await db.settings.clear();
  });

  afterEach(async () => {
    await db.settings.clear();
  });

  it('legge, sovrascrive e rimuove un\'impostazione', async () => {
    expect(await getSetting<string>('profile.displayName')).toBeUndefined();

    await setSetting('profile.displayName', 'Federico');
    expect(await getSetting<string>('profile.displayName')).toBe('Federico');

    await setSetting('profile.displayName', 'Fede');
    expect(await getSetting<string>('profile.displayName')).toBe('Fede');

    await removeSetting('profile.displayName');
    expect(await getSetting<string>('profile.displayName')).toBeUndefined();
  });

  it('registra updatedAt quando salva', async () => {
    await setSetting('preferences.weekStartsOn', 1);
    const row = await db.settings.get('preferences.weekStartsOn');
    expect(row?.value).toBe(1);
    expect(Number.isNaN(Date.parse(row?.updatedAt ?? ''))).toBe(false);
  });
});

describe('migrazione obiettivi 2027', () => {
  it('toglie le voci eliminate, rinumera le altre e conserva i valori salvati', async () => {
    const name = `mylife-mig-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const old = new Dexie(name);
    old.version(6).stores({ yearGoals: 'id, kind, order' });
    await old.open();
    const now = new Date().toISOString();
    await old.table('yearGoals').bulkPut([
      { id: 'annuale-05', kind: 'annual', title: 'App', current: 0, target: 20, unit: 'utenti', done: false, order: 5, updatedAt: now },
      { id: 'annuale-06', kind: 'annual', title: '24 libri letti', current: 7, target: 24, unit: 'libri', done: false, order: 6, updatedAt: now },
      { id: 'mese-03', kind: 'monthly', month: 'Marzo', title: 'Presentare', current: 0, target: 1, unit: '', done: false, order: 3, updatedAt: now },
      { id: 'mese-06', kind: 'monthly', month: 'Giugno', title: 'Rivedere', current: 0, target: 1, unit: '', done: true, order: 6, updatedAt: now },
    ]);
    old.close();

    const migrated = new MyLifeDatabase(name);
    try {
      await migrated.open();
      expect(await migrated.yearGoals.get('annuale-05')).toBeUndefined();
      expect(await migrated.yearGoals.get('mese-03')).toBeUndefined();
      const books = await migrated.yearGoals.get('annuale-06');
      expect(books?.order).toBe(5);
      expect(books?.current).toBe(7);
      const june = await migrated.yearGoals.get('mese-06');
      expect(june?.order).toBe(3);
      expect(june?.done).toBe(true);
    } finally {
      migrated.close();
      await migrated.delete();
    }
  });
});
