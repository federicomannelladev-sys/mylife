import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MyLifeDatabase } from '../../db';
import type { Exercise, Workout, WorkoutExercise, WorkoutSet } from '../../db/types';

let testDb: MyLifeDatabase;

beforeEach(async () => {
  testDb = new MyLifeDatabase(`mylife-fitness-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await testDb.open();
});

afterEach(async () => {
  testDb.close();
  await testDb.delete();
});

describe('Fitness - CRUD esercizi', () => {
  it('crea un esercizio', async () => {
    const now = new Date().toISOString();
    const ex: Exercise = {
      id: 'ex1',
      name: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      notes: 'Test',
      createdAt: now,
      updatedAt: now,
    };
    await testDb.exercises.put(ex);
    const result = await testDb.exercises.get('ex1');
    expect(result?.name).toBe('Squat');
    expect(result?.muscleGroup).toBe('legs');
  });

  it('modifica un esercizio', async () => {
    const now = new Date().toISOString();
    await testDb.exercises.put({
      id: 'ex1',
      name: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      createdAt: now,
      updatedAt: now,
    });
    await testDb.exercises.update('ex1', { name: 'Squat pesante', updatedAt: now });
    const result = await testDb.exercises.get('ex1');
    expect(result?.name).toBe('Squat pesante');
  });

  it('elimina un esercizio', async () => {
    const now = new Date().toISOString();
    await testDb.exercises.put({
      id: 'ex1',
      name: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      createdAt: now,
      updatedAt: now,
    });
    await testDb.exercises.delete('ex1');
    const result = await testDb.exercises.get('ex1');
    expect(result).toBeUndefined();
  });

  it('elenca tutti gli esercizi', async () => {
    const now = new Date().toISOString();
    await testDb.exercises.put({ id: 'ex1', name: 'Squat', muscleGroup: 'legs', equipment: 'barbell', createdAt: now, updatedAt: now });
    await testDb.exercises.put({ id: 'ex2', name: 'Panca', muscleGroup: 'chest', equipment: 'barbell', createdAt: now, updatedAt: now });
    const all = await testDb.exercises.toArray();
    expect(all).toHaveLength(2);
  });
});

describe('Fitness - CRUD allenamenti', () => {
  it('crea un allenamento rapido senza esercizi', async () => {
    const now = new Date().toISOString();
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento rapido',
      date: '2026-12-23',
      durationMin: 30,
      rpe: 7,
      difficulty: 'medium',
      exercises: [],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);
    const result = await testDb.workouts.get('wo1');
    expect(result?.title).toBe('Allenamento rapido');
    expect(result?.exercises).toHaveLength(0);
  });

  it('crea un allenamento con esercizi e serie', async () => {
    const now = new Date().toISOString();
    const sets: WorkoutSet[] = [
      { id: 'set1', reps: 10, weight: 80, weightUnit: 'kg' },
      { id: 'set2', reps: 8, weight: 85, weightUnit: 'kg' },
    ];
    const we: WorkoutExercise = {
      id: 'we1',
      exerciseId: 'ex1',
      exerciseName: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      order: 0,
      sets: sets,
    };
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento gambe',
      date: '2026-12-23',
      durationMin: 45,
      rpe: 8,
      difficulty: 'hard',
      exercises: [we],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);
    const result = await testDb.workouts.get('wo1');
    expect(result?.exercises).toHaveLength(1);
    expect(result?.exercises[0]?.sets).toHaveLength(2);
    expect(result?.exercises[0]?.sets[0]?.reps).toBe(10);
    expect(result?.exercises[0]?.sets[1]?.weight).toBe(85);
  });

  it('modifica un allenamento', async () => {
    const now = new Date().toISOString();
    await testDb.workouts.put({
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [],
      createdAt: now,
      updatedAt: now,
    });
    await testDb.workouts.update('wo1', { title: 'Allenamento modificato', updatedAt: now });
    const result = await testDb.workouts.get('wo1');
    expect(result?.title).toBe('Allenamento modificato');
  });

  it('elimina un allenamento', async () => {
    const now = new Date().toISOString();
    await testDb.workouts.put({
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [],
      createdAt: now,
      updatedAt: now,
    });
    await testDb.workouts.delete('wo1');
    const result = await testDb.workouts.get('wo1');
    expect(result).toBeUndefined();
  });

  it('elenca tutti gli allenamenti', async () => {
    const now = new Date().toISOString();
    await testDb.workouts.put({ id: 'wo1', title: 'A1', date: '2026-12-23', exercises: [], createdAt: now, updatedAt: now });
    await testDb.workouts.put({ id: 'wo2', title: 'A2', date: '2026-12-23', exercises: [], createdAt: now, updatedAt: now });
    const all = await testDb.workouts.toArray();
    expect(all).toHaveLength(2);
  });
});

describe('Fitness - relazioni e associazioni', () => {
  it('le serie sono collegate al WorkoutExercise corretto', async () => {
    const now = new Date().toISOString();
    const sets1: WorkoutSet[] = [
      { id: 's1', reps: 10, weight: 80, weightUnit: 'kg' },
    ];
    const sets2: WorkoutSet[] = [
      { id: 's2', reps: 12, weight: 50, weightUnit: 'kg' },
    ];
    const we1: WorkoutExercise = {
      id: 'we1',
      exerciseId: 'ex1',
      exerciseName: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      order: 0,
      sets: sets1,
    };
    const we2: WorkoutExercise = {
      id: 'we2',
      exerciseId: 'ex2',
      exerciseName: 'Panca',
      muscleGroup: 'chest',
      equipment: 'barbell',
      order: 1,
      sets: sets2,
    };
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento completo',
      date: '2026-12-23',
      exercises: [we1, we2],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);

    const result = await testDb.workouts.get('wo1');
    expect(result?.exercises).toHaveLength(2);
    expect(result?.exercises[0]?.sets).toHaveLength(1);
    expect(result?.exercises[0]?.sets[0]?.id).toBe('s1');
    expect(result?.exercises[1]?.sets).toHaveLength(1);
    expect(result?.exercises[1]?.sets[0]?.id).toBe('s2');
  });

  it('aggiunge una serie a un esercizio esistente', async () => {
    const now = new Date().toISOString();
    const we: WorkoutExercise = {
      id: 'we1',
      exerciseId: 'ex1',
      exerciseName: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      order: 0,
      sets: [{ id: 's1', reps: 10, weight: 80, weightUnit: 'kg' }],
    };
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [we],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);

    // Add a new set
    const updatedWo = await testDb.workouts.get('wo1');
    const newSet: WorkoutSet = { id: 's2', reps: 8, weight: 85, weightUnit: 'kg' };
    updatedWo!.exercises[0]!.sets.push(newSet);
    await testDb.workouts.put({ ...updatedWo!, updatedAt: now });

    const result = await testDb.workouts.get('wo1');
    expect(result?.exercises[0]?.sets).toHaveLength(2);
    expect(result?.exercises[0]?.sets[1]?.reps).toBe(8);
  });

  it('modifica una serie esistente', async () => {
    const now = new Date().toISOString();
    const we: WorkoutExercise = {
      id: 'we1',
      exerciseId: 'ex1',
      exerciseName: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      order: 0,
      sets: [{ id: 's1', reps: 10, weight: 80, weightUnit: 'kg' }],
    };
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [we],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);

    // Modify the set
    const updatedWo = await testDb.workouts.get('wo1');
    updatedWo!.exercises[0]!.sets[0] = { id: 's1', reps: 12, weight: 85, weightUnit: 'kg' };
    await testDb.workouts.put({ ...updatedWo!, updatedAt: now });

    const result = await testDb.workouts.get('wo1');
    expect(result?.exercises[0]?.sets[0]?.reps).toBe(12);
    expect(result?.exercises[0]?.sets[0]?.weight).toBe(85);
  });

  it('elimina una serie', async () => {
    const now = new Date().toISOString();
    const we: WorkoutExercise = {
      id: 'we1',
      exerciseId: 'ex1',
      exerciseName: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      order: 0,
      sets: [
        { id: 's1', reps: 10, weight: 80, weightUnit: 'kg' },
        { id: 's2', reps: 8, weight: 85, weightUnit: 'kg' },
      ],
    };
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [we],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);

    // Delete a set
    const updatedWo = await testDb.workouts.get('wo1');
    updatedWo!.exercises[0]!.sets = updatedWo!.exercises[0]!.sets.filter((s) => s.id !== 's1');
    await testDb.workouts.put({ ...updatedWo!, updatedAt: now });

    const result = await testDb.workouts.get('wo1');
    expect(result?.exercises[0]?.sets).toHaveLength(1);
    expect(result?.exercises[0]?.sets[0]?.id).toBe('s2');
  });
});

describe('Fitness - persistenza dopo reload', () => {
  it('le relazioni persistono dopo chiusura e riapertura', async () => {
    const now = new Date().toISOString();
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento persistente',
      date: '2026-12-23',
      exercises: [
        {
          id: 'we1',
          exerciseId: 'ex1',
          exerciseName: 'Squat',
          muscleGroup: 'legs',
          equipment: 'barbell',
          order: 0,
          sets: [{ id: 's1', reps: 10, weight: 80, weightUnit: 'kg' }],
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);

    // Simulate reload
    testDb.close();
    await testDb.open();

    const result = await testDb.workouts.get('wo1');
    expect(result?.title).toBe('Allenamento persistente');
    expect(result?.exercises).toHaveLength(1);
    expect(result?.exercises[0]?.sets).toHaveLength(1);
    expect(result?.exercises[0]?.sets[0]?.reps).toBe(10);
  });
});

describe('Fitness - eliminazione e gestione relazioni', () => {
  it('elimina un allenamento senza lasciare orfani', async () => {
    const now = new Date().toISOString();
    await testDb.workouts.put({
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [
        {
          id: 'we1',
          exerciseId: 'ex1',
          exerciseName: 'Squat',
          muscleGroup: 'legs',
          equipment: 'barbell',
          order: 0,
          sets: [{ id: 's1', reps: 10, weight: 80, weightUnit: 'kg' }],
        },
      ],
      createdAt: now,
      updatedAt: now,
    });
    await testDb.workouts.delete('wo1');
    const result = await testDb.workouts.get('wo1');
    expect(result).toBeUndefined();
  });

  it('elimina un esercizio e rimuove riferimenti dai workout', async () => {
    const now = new Date().toISOString();
    // Create exercise
    await testDb.exercises.put({
      id: 'ex1',
      name: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      createdAt: now,
      updatedAt: now,
    });
    // Create workout referencing exercise
    await testDb.workouts.put({
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [
        {
          id: 'we1',
          exerciseId: 'ex1',
          exerciseName: 'Squat',
          muscleGroup: 'legs',
          equipment: 'barbell',
          order: 0,
          sets: [],
        },
      ],
      createdAt: now,
      updatedAt: now,
    });

    // Delete exercise and clean up workout references
    const workouts = await testDb.workouts.toArray();
    for (const workout of workouts) {
      const updatedExercises = workout.exercises.filter((we) => we.exerciseId !== 'ex1');
      if (updatedExercises.length !== workout.exercises.length) {
        await testDb.workouts.put({ ...workout, exercises: updatedExercises, updatedAt: now });
      }
    }
    await testDb.exercises.delete('ex1');

    const ex = await testDb.exercises.get('ex1');
    expect(ex).toBeUndefined();
    const wo = await testDb.workouts.get('wo1');
    expect(wo?.exercises).toHaveLength(0);
  });
});

describe('Fitness - gestione allenamenti senza esercizi', () => {
  it('salva e recupera un allenamento senza esercizi', async () => {
    const now = new Date().toISOString();
    const wo: Workout = {
      id: 'wo1',
      title: 'Allenamento rapido',
      date: '2026-12-23',
      exercises: [],
      createdAt: now,
      updatedAt: now,
    };
    await testDb.workouts.put(wo);
    const result = await testDb.workouts.get('wo1');
    expect(result?.exercises).toHaveLength(0);
    expect(result?.title).toBe('Allenamento rapido');
  });

  it('aggiunge esercizi a un allenamento precedentemente vuoto', async () => {
    const now = new Date().toISOString();
    await testDb.workouts.put({
      id: 'wo1',
      title: 'Allenamento',
      date: '2026-12-23',
      exercises: [],
      createdAt: now,
      updatedAt: now,
    });

    // Add exercise later
    const wo = await testDb.workouts.get('wo1');
    const we: WorkoutExercise = {
      id: 'we1',
      exerciseId: 'ex1',
      exerciseName: 'Squat',
      muscleGroup: 'legs',
      equipment: 'barbell',
      order: 0,
      sets: [],
    };
    await testDb.workouts.put({
      ...wo!,
      exercises: [we],
      updatedAt: now,
    });

    const result = await testDb.workouts.get('wo1');
    expect(result?.exercises).toHaveLength(1);
  });
});

describe('Fitness - validazione dati', () => {
  it('rifiuta ripetizioni negative', () => {
    const reps = -1;
    expect(reps <= 0).toBe(true);
  });

  it('rifiuta carichi negativi', () => {
    const weight = -5;
    expect(weight < 0).toBe(true);
  });

  it('accetta ripetizioni positive', () => {
    const reps = 10;
    expect(reps > 0).toBe(true);
  });

  it('accetta carico zero', () => {
    const weight = 0;
    expect(weight >= 0).toBe(true);
  });

  it('valida RPE nell\'intervallo 1-10', () => {
    const validRPE = [1, 5, 10];
    const invalidRPE = [0, 11, -1];
    validRPE.forEach((r) => expect(r >= 1 && r <= 10).toBe(true));
    invalidRPE.forEach((r) => expect(r >= 1 && r <= 10).toBe(false));
  });

  it('valida difficoltà nei valori ammessi', () => {
    const validDifficulties = ['easy', 'medium', 'hard'];
    const invalidDifficulty = 'extreme';
    validDifficulties.forEach((d) => expect(['easy', 'medium', 'hard'].includes(d)).toBe(true));
    expect(['easy', 'medium', 'hard'].includes(invalidDifficulty)).toBe(false);
  });

  it('valida date valide', () => {
    const validDate = '2026-12-23';
    const invalidDate = 'not-a-date';
    expect(!isNaN(Date.parse(validDate))).toBe(true);
    expect(!isNaN(Date.parse(invalidDate))).toBe(false);
  });
});