import { describe, it, expect } from 'vitest';
import { classListRows } from '@/lib/modules/mod-03-schedule-engine/public-timetable';
import type { Schedule } from '@/lib/domain/types';

let nextId = 1;
const meeting = (over: Partial<Schedule>): Schedule => ({
  id: nextId++,
  section_id: 1,
  subject_id: 1,
  faculty_id: 1,
  room_id: 1,
  time_slot_id: null,
  semester_id: 1,
  section_code: 'BSIT-2A',
  subject_code: 'IT 211',
  subject_name: 'Data Structures',
  subject_units: 3,
  room_code: 'IT-101',
  component: 'LEC',
  ...over,
});

describe('classListRows', () => {
  it('puts a subject on one row with its lecture and lab side by side', () => {
    const rows = classListRows([
      meeting({ day_of_week: 'wednesday', start_time: '08:00', end_time: '09:00' }),
      meeting({ day_of_week: 'monday', start_time: '08:00', end_time: '09:00' }),
      meeting({ component: 'LAB', room_code: 'LAB-1', day_of_week: 'thursday', start_time: '13:00', end_time: '16:00' }),
    ]);
    expect(rows).toEqual([
      {
        key: '1:1',
        subjectCode: 'IT 211',
        description: 'Data Structures',
        units: 3,
        sectionCode: 'BSIT-2A',
        lecture: [{ time: '8:00 AM–9:00 AM', days: 'MW', room: 'IT-101' }],
        lab: [{ time: '1:00 PM–4:00 PM', days: 'Th', room: 'LAB-1' }],
      },
    ]);
  });

  it('keeps meetings at different times or rooms on separate lines', () => {
    const [row] = classListRows([
      meeting({ day_of_week: 'tuesday', start_time: '08:00', end_time: '09:30' }),
      meeting({ day_of_week: 'friday', start_time: '10:00', end_time: '11:30' }),
    ]);
    expect(row.lecture.map((m) => m.days)).toEqual(['T', 'F']);
    expect(row.lab).toEqual([]);
  });

  it('gives each section its own row, sorted by subject code', () => {
    const rows = classListRows([
      meeting({ subject_id: 2, subject_code: 'IT 212', day_of_week: 'monday', start_time: '07:30', end_time: '08:30' }),
      meeting({ section_id: 2, section_code: 'BSIT-2B', day_of_week: 'monday', start_time: '10:00', end_time: '11:00' }),
      meeting({ day_of_week: 'monday', start_time: '08:00', end_time: '09:00' }),
    ]);
    expect(rows.map((r) => `${r.subjectCode} ${r.sectionCode}`)).toEqual([
      'IT 211 BSIT-2A',
      'IT 211 BSIT-2B',
      'IT 212 BSIT-2A',
    ]);
  });
});
