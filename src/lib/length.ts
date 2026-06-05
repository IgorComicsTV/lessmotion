export const LENGTH_PRESETS_MINUTES = [10, 20, 40, 60] as const;

export function minutesToDurationSeconds(minutes: number) {
  return Math.max(1, Math.round(minutes)) * 60;
}

export function durationSecondsToMinutes(seconds: number) {
  return Math.max(1, Math.round(seconds / 60));
}
