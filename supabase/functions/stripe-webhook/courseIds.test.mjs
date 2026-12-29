import test from 'node:test';
import assert from 'node:assert/strict';

import { resolveCourseIds } from './courseIds.mjs';

// Stands in for the database: applies the is_active filter and returns only the
// columns that were asked for, as the real API does.
const fakeSupabase = (courses, error = null) => ({
  from(table) {
    assert.equal(table, 'courses');
    return {
      select: (columns) => ({
        eq: async (column, value) => {
          if (error) return { data: null, error };
          const rows = courses.filter((c) => c[column] === value);
          return {
            data: rows.map(({ id, lessons }) => (columns.includes('lessons(') ? { id, lessons } : { id })),
            error: null,
          };
        },
      }),
    };
  },
});

const courses = [
  { id: 'full', is_active: true, lessons: [{ id: 'l1' }, { id: 'l2' }] },
  { id: 'empty', is_active: true, lessons: [] },
  { id: 'off', is_active: false, lessons: [{ id: 'l3' }] },
];

test('a plan unlocks active courses that have lessons, and skips empty ones', async () => {
  assert.deepEqual(await resolveCourseIds(fakeSupabase(courses), null), ['full']);
});

test('a plan unlocks nothing when every course is empty', async () => {
  assert.deepEqual(await resolveCourseIds(fakeSupabase([courses[1]]), null), []);
});

test('buying one named course unlocks exactly that course', async () => {
  assert.deepEqual(await resolveCourseIds(fakeSupabase(courses), 'empty'), ['empty']);
});

test('a failed course lookup is logged and unlocks nothing', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  assert.deepEqual(await resolveCourseIds(fakeSupabase(courses, { message: 'down' }), null), []);
  assert.equal(log.mock.callCount(), 1);
});
