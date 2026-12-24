import { z } from 'zod';

/**
 * The admin API's request schema.
 *
 * It lives in its own module so the Master List action regression test can
 * assert against the SAME schema the route uses. A copy in the test would
 * drift and stop catching a mismatch between the form and the API.
 */

/**
 * A text field that tolerates a number.
 *
 * JSON has one number type, so a password like "224567777" is sent by some
 * clients as the number 224567777. Rejecting that made the API answer
 * "Invalid request" for a perfectly usable password, so numbers are
 * coerced to their string form instead.
 */
export const zText = z.union([z.string(), z.number()]).transform((v) => String(v));

export const AdminPostSchema = z.object({
  action: z.enum([
    'create-faculty',
    'update-faculty',
    'delete-faculty',
    'create-student',
    'update-student',
    'delete-student',
    'create-subject',
    'update-subject',
    'delete-subject',
    'create-section',
    'update-section',
    'delete-section',
    'create-room',
    'update-room',
    'delete-room',
    'create-building',
    'create-user',
    'update-user',
    'delete-user',
    'add-curriculum',
    'create-schedule',
    'move-schedule',
    'delete-schedule',
    'generate-schedules',
    'backup',
    'set-availability',
    'transition-schedule',
    'reset-password',
    'set-data-environment',
    'set-scheduling-rules',
    'create-section-sets',
    'create-class',
    'update-schedule',
    'assign-faculty',
    'move-schedule-time',
    'create-academic-year',
    'add-semester',
    'activate-semester',
    'add-time-slot',
    'delete-time-slot',
    'create-booking',
    'delete-booking',
    'create-announcement',
    'update-announcement',
    'delete-announcement',
  ]),
  data: z.unknown().optional(),
  password: zText.optional(),
  subjectIds: z.array(z.number()).optional(),
  id: z.number().optional(),
  sectionId: z.number().optional(),
  scheduleId: z.number().optional(),
  faculty_id: z.number().int().positive().nullable().optional(),
  timeSlotId: z.number().optional(),
  toStatus: z.string().optional(),
  value: z.string().optional(),
  applyToActiveSemester: z.boolean().optional(),
  days: z.array(z.string()).optional(),
  facultyId: z.number().optional(),
  isAvailable: z.boolean().optional(),
  code: zText.optional(),
  name: zText.optional(),
  credit_hours: z.number().optional(),
  program_id: z.number().optional(),
  year_level: z.number().optional(),
  semester_id: z.number().optional(),
  building_id: z.number().optional(),
  capacity: z.number().optional(),
  subject_id: z.number().optional(),
  semester_number: z.number().optional(),
  username: zText.optional(),
  role: zText.optional(),
  is_active: z.number().optional(),
  must_change_password: z.number().optional(),
  student_id: z.number().optional(),
  // Flat Master List fields. z.object drops keys it does not list, so each
  // field the route reads from the top level must appear here. They stay
  // unknown: coerceMasterListPayload validates them and answers with a
  // field-level error the form can show.
  lec_units: z.unknown().optional(),
  lab_units: z.unknown().optional(),
  lec_hours: z.unknown().optional(),
  lab_hours: z.unknown().optional(),
  adviser_id: z.unknown().optional(),
  home_room_id: z.unknown().optional(),
  room_type: z.unknown().optional(),
});

export type AdminPostBody = z.infer<typeof AdminPostSchema>;
