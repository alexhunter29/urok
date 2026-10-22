import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

async function load(path) {
  const {outputText} = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext},
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}

const {layoutScheduleDay, scheduleDayEntries, scheduleLessonPhase, timeMinutes} = await load('lib/schedule-layout.ts');
const {endTime} = await load('lib/model.ts');
const minutes = lesson => timeMinutes(endTime(lesson)) - timeMinutes(lesson.start);
const lesson = (start, duration, status = 'planned', actualMinutes) => ({start, minutes: duration, status, actualMinutes});

// A shorter completed lesson frees its planned tail; adjacent events reuse a lane.
const short = lesson('10:00', 60, 'done', 30);
const adjacent = lesson('10:30', 60);
const input = [adjacent, short];
const before = JSON.stringify(input);
assert.deepEqual(layoutScheduleDay(input, minutes).map(item => [item.lane, item.columns]), [[0, 1], [0, 1]]);
assert.equal(JSON.stringify(input), before, 'Layout must not mutate source records or their order');
assert.equal(layoutScheduleDay(input, minutes)[0].lesson, short, 'Opening an event must receive the original record');

// An overrun creates a genuine overlap, even when planned times were adjacent.
assert.deepEqual(layoutScheduleDay([lesson('10:00', 60, 'done', 90), lesson('11:00', 60)], minutes)
  .map(item => [item.lane, item.columns]), [[0, 2], [1, 2]]);
assert.equal(minutes(lesson('10:00', 60, 'planned', 30)), 60, 'Unfinished events keep their planned duration');
assert.equal(minutes(lesson('10:00', 60, 'done')), 60, 'Legacy completed events fall back to planned duration');

// A nested event must not split the enclosing busy interval into a false break.
assert.deepEqual(layoutScheduleDay([lesson('13:00', 120), lesson('14:00', 30), lesson('15:00', 60)], minutes)
  .map(item => [item.lane, item.columns]), [[0, 2], [1, 2], [0, 1]]);
assert.deepEqual(layoutScheduleDay([]), []);
assert.deepEqual(layoutScheduleDay([lesson('10:00', 60), lesson('11:00', 60)])
  .map(item => [item.lane, item.columns]), [[0, 1], [0, 1]], 'Default duration behavior stays compatible');
console.log('PASS: actual duration, overruns, adjacency, nested overlaps, original records and default layout.');

const columns = [lesson('15:00', 60), lesson('14:00', 30), lesson('13:00', 120), lesson('18:00', 60)];
const columnSnapshot = JSON.stringify(columns);
assert.deepEqual(scheduleDayEntries(columns).map(entry => [entry.lesson.start, entry.gap, entry.overlap, entry.first]), [
  ['13:00', 0, false, true], ['14:00', 0, true, false], ['15:00', 0, false, false], ['18:00', 120, false, false],
]);
assert.equal(JSON.stringify(columns), columnSnapshot, 'Rendering a list must not reorder stored records');
assert.equal(scheduleDayEntries(columns)[0].lesson, columns[2]);
assert.equal(scheduleDayEntries([short, lesson('11:00',60)], minutes)[1].gap, 30);
assert.deepEqual(scheduleDayEntries([]), []);

const scheduled = {...lesson('10:00', 60), date:'2026-10-22'};
const scheduledSnapshot = JSON.stringify(scheduled);
for (const [now, expected] of [
  ['2026-10-21T23:59','planned'], ['2026-10-22T09:59','planned'],
  ['2026-10-22T10:00','current'], ['2026-10-22T10:59','current'],
  ['2026-10-22T11:00','elapsed'], ['2026-10-23T00:00','elapsed'],
]) assert.equal(scheduleLessonPhase(scheduled, now), expected, now);
assert.equal(scheduleLessonPhase({...scheduled,status:'done'}, '2026-10-23T12:00'), 'done');
assert.equal(scheduleLessonPhase({...scheduled,status:'rescheduled'}, '2026-10-23T12:00'), 'rescheduled');
assert.equal(scheduleLessonPhase({...scheduled,status:'missed_paid'}, '2026-10-23T12:00'), 'missed_paid');
assert.equal(JSON.stringify(scheduled), scheduledSnapshot, 'Elapsed time must not auto-complete the lesson');
console.log('PASS: weekly list gaps, overlaps, actual end, immutable records and scheduled/current/elapsed/completed boundaries.');

