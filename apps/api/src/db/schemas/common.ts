import { Schema } from 'mongoose';

/**
 * Reusable sub-schemas shared by several models. Times are stored as
 * "HH:mm" strings in the salon's local timezone (IST for launch market) —
 * the availability engine (Phase 5) converts to concrete Dates per day.
 */

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface TimeRange {
  start: string; // "09:30"
  end: string; // "18:00"
}

export const timeRangeSchema = new Schema<TimeRange>(
  {
    start: { type: String, required: true, match: TIME_PATTERN },
    end: { type: String, required: true, match: TIME_PATTERN },
  },
  { _id: false },
);

/** One entry per weekday; absent day or closed=true ⇒ not working that day. */
export interface DaySchedule {
  day: number; // 0 = Sunday … 6 = Saturday
  closed: boolean;
  ranges: TimeRange[]; // supports split shifts, e.g. 10:00–13:00 + 16:00–20:00
}

export const dayScheduleSchema = new Schema<DaySchedule>(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    closed: { type: Boolean, default: false },
    ranges: { type: [timeRangeSchema], default: [] },
  },
  { _id: false },
);
