export const timeMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const minuteLabel = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function scheduleDayEntries<T extends {start: string; minutes: number}>(lessons: T[], getMinutes: (lesson: T) => number = lesson => lesson.minutes) {
  let busyUntil = 0;
  return [...lessons].sort((a, b) => timeMinutes(a.start) - timeMinutes(b.start) || getMinutes(b) - getMinutes(a)).map((lesson, index) => {
    const start = timeMinutes(lesson.start);
    const previousEnd = busyUntil;
    const gap = index ? Math.max(0, start - previousEnd) : 0;
    const overlap = index > 0 && start < previousEnd;
    busyUntil = Math.max(busyUntil, start + getMinutes(lesson));
    return {lesson, gap, previousEnd, overlap, first: index === 0};
  });
}

export function scheduleLessonPhase(lesson: {date: string; start: string; minutes: number; status: string; actualMinutes?: number}, nowKey: string) {
  if (lesson.status !== 'planned') return lesson.status;
  const date = nowKey.slice(0, 10);
  if (lesson.date < date) return 'elapsed';
  if (lesson.date > date) return 'planned';
  const now = timeMinutes(nowKey.slice(11));
  const start = timeMinutes(lesson.start);
  return now < start ? 'planned' : now < start + lesson.minutes ? 'current' : 'elapsed';
}

// Connected overlaps share columns; adjacent events can reuse the same column.
export function layoutScheduleDay<T extends {start: string; minutes: number}>(lessons: T[], getMinutes: (lesson: T) => number = lesson => lesson.minutes) {
  const result: {lesson: T; lane: number; columns: number}[] = [];
  let cluster: {lesson: T; lane: number; columns: number}[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const item of cluster) result.push({...item, columns: laneEnds.length});
    cluster = [];
    laneEnds = [];
  };
  for (const lesson of [...lessons].sort((a, b) => timeMinutes(a.start) - timeMinutes(b.start) || getMinutes(b) - getMinutes(a))) {
    const start = timeMinutes(lesson.start);
    if (start >= clusterEnd) flush();
    let lane = laneEnds.findIndex(end => end <= start);
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = start + getMinutes(lesson);
    clusterEnd = Math.max(start + getMinutes(lesson), cluster.length ? clusterEnd : -1);
    cluster.push({lesson, lane, columns: 0});
  }
  flush();
  return result;
}
