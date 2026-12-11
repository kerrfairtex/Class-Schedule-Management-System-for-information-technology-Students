/**
 * Pure helpers for the public timetable pages (/schedules, /rooms).
 * No database access here, so they are easy to test and reuse.
 */
import type { Schedule } from '@/lib/domain/types';
import { WEEK_ORDER } from '@/lib/domain/constants';

/** The campus clock: Bongao, Tawi-Tawi. The server itself runs in UTC. */
export const CAMPUS_TIME_ZONE = 'Asia/Manila';

export interface Slot {
  id: number;
  day_of_week: string;
  start_time: string; // "HH:MM", zero-padded
  end_time: string;
}

/** "13:30" → "1:30 PM". */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

export const formatRange = (start: string, end: string) => `${formatTime(start)}–${formatTime(end)}`;

/** Year level → "1st year", "2nd year", "3rd year", "4th year", "11th year". */
export function yearLabel(level: number): string {
  const teen = level % 100 >= 11 && level % 100 <= 13;
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[level % 10] ?? 'th';
  return `${level}${suffix} year`;
}

/** Current campus weekday ("monday"), time ("HH:MM") and date ("YYYY-MM-DD"). */
export function campusNow(now: Date = new Date()): { day: string; time: string; date: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: CAMPUS_TIME_ZONE,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    day: get('weekday').toLowerCase(),
    time: `${get('hour')}:${get('minute')}`,
    date: `${get('year')}-${get('month')}-${get('day')}`,
  };
}

/** Weekday name ("monday") of a calendar date "YYYY-MM-DD". */
export function weekdayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  // UTC on purpose: a bare calendar date has no time zone.
  return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][
    new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  ];
}

const dayRank = (d: string) => {
  const i = (WEEK_ORDER as readonly string[]).indexOf(d);
  return i === -1 ? WEEK_ORDER.length : i;
};

/** Days that have slots, in week order. */
export function daysOf(slots: Pick<Slot, 'day_of_week'>[]): string[] {
  return Array.from(new Set(slots.map((s) => s.day_of_week))).sort((a, b) => dayRank(a) - dayRank(b));
}

/** Distinct start/end rows across the week, in time order. */
export function rowsOf(slots: Slot[]): { start: string; end: string }[] {
  const seen = new Map<string, string>();
  for (const s of slots) if (!seen.has(s.start_time)) seen.set(s.start_time, s.end_time);
  return Array.from(seen, ([start, end]) => ({ start, end })).sort((a, b) => a.start.localeCompare(b.start));
}

/** Classes sorted by day then time, for list views. */
export function sortByWeek(entries: Schedule[]): Schedule[] {
  return [...entries].sort(
    (a, b) =>
      dayRank(a.day_of_week ?? '') - dayRank(b.day_of_week ?? '') ||
      (a.start_time ?? '').localeCompare(b.start_time ?? '')
  );
}

const occupies = (e: Schedule, day: string, time: string) =>
  e.day_of_week === day && (e.start_time ?? '') <= time && time < (e.end_time ?? '');

/** What a room is doing at a moment: the class in it now, and the next one today. */
export function roomStatusAt(
  entries: Schedule[],
  roomId: number,
  day: string,
  time: string
): { current?: Schedule; next?: Schedule } {
  const today = sortByWeek(entries.filter((e) => e.room_id === roomId && e.day_of_week === day));
  return {
    current: today.find((e) => occupies(e, day, time)),
    next: today.find((e) => (e.start_time ?? '') > time),
  };
}

/** Rooms with no published class in the given slot. */
export function freeRoomIds(entries: Schedule[], roomIds: number[], day: string, time: string): number[] {
  const busy = new Set(entries.filter((e) => occupies(e, day, time)).map((e) => e.room_id));
  return roomIds.filter((id) => !busy.has(id));
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Weekly teaching load for a set of class meetings. */
export function teachingLoad(entries: Schedule[]): {
  meetings: number;
  hours: number;
  subjects: number;
  sections: number;
  byDay: { day: string; meetings: number; hours: number }[];
} {
  const byDay = new Map<string, { meetings: number; minutes: number }>();
  let total = 0;
  for (const e of entries) {
    const m = e.start_time && e.end_time ? Math.max(minutes(e.end_time) - minutes(e.start_time), 0) : 0;
    total += m;
    const d = byDay.get(e.day_of_week ?? '') ?? { meetings: 0, minutes: 0 };
    byDay.set(e.day_of_week ?? '', { meetings: d.meetings + 1, minutes: d.minutes + m });
  }
  const round = (m: number) => Math.round((m / 60) * 10) / 10;
  return {
    meetings: entries.length,
    hours: round(total),
    subjects: new Set(entries.map((e) => e.subject_id)).size,
    sections: new Set(entries.map((e) => e.section_id)).size,
    byDay: Array.from(byDay, ([day, v]) => ({ day, meetings: v.meetings, hours: round(v.minutes) })).sort(
      (a, b) => dayRank(a.day) - dayRank(b.day)
    ),
  };
}

/** "2026-11-25" → "Wednesday, 25 November 2026". */
export function formatCampusDate(date: string, opts: { weekday?: boolean; year?: boolean } = {}): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'UTC', // a bare calendar date; no shift
    weekday: opts.weekday === false ? undefined : 'long',
    day: 'numeric',
    month: 'long',
    year: opts.year === false ? undefined : 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** ISO-8601 week number of a calendar date "YYYY-MM-DD". */
export function isoWeek(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day); // Thursday of this week
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/** "2026-11-25" plus n days. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Registrar-style day codes: M T W Th F S Su. */
const DAY_CODES: Record<string, string> = {
  monday: 'M',
  tuesday: 'T',
  wednesday: 'W',
  thursday: 'Th',
  friday: 'F',
  saturday: 'S',
  sunday: 'Su',
};

/** One time and room a part of a subject meets in, on one or more days ("MW"). */
export interface ClassListMeeting {
  time: string;
  days: string;
  room: string;
}

/** One row of the printed class list: a subject, with its lecture and lab meetings. */
export interface ClassListRow {
  key: string;
  subjectCode: string;
  description: string;
  units: number | null;
  sectionCode: string;
  lecture: ClassListMeeting[];
  lab: ClassListMeeting[];
}

/** Meetings with the same time and room become one line, their days joined. */
function meetingsOf(entries: Schedule[]): ClassListMeeting[] {
  const byTimeRoom = new Map<string, { time: string; room: string; days: string[] }>();
  for (const e of sortByWeek(entries)) {
    const time = formatRange(e.start_time ?? '', e.end_time ?? '');
    const room = e.room_code ?? '';
    const k = `${time}|${room}`;
    const line = byTimeRoom.get(k) ?? { time, room, days: [] };
    const day = e.day_of_week ?? '';
    line.days.push(DAY_CODES[day] ?? day);
    byTimeRoom.set(k, line);
  }
  return Array.from(byTimeRoom.values(), ({ time, room, days }) => ({ time, room, days: days.join('') }));
}

/**
 * Class meetings → one row per subject (and section), in the registrar's
 * format: code, description, units, then lecture and lab time, day and room.
 */
export function classListRows(entries: Schedule[]): ClassListRow[] {
  const groups = new Map<string, Schedule[]>();
  for (const e of entries) {
    const k = `${e.section_id}:${e.subject_id}`;
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return Array.from(groups, ([key, list]) => {
    const first = list[0];
    return {
      key,
      subjectCode: first.subject_code ?? '',
      description: first.subject_name ?? '',
      units: first.subject_units ?? null,
      sectionCode: first.section_code ?? '',
      lecture: meetingsOf(list.filter((e) => e.component !== 'LAB')),
      lab: meetingsOf(list.filter((e) => e.component === 'LAB')),
    };
  }).sort((a, b) => a.subjectCode.localeCompare(b.subjectCode) || a.sectionCode.localeCompare(b.sectionCode));
}
