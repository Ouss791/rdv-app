export type Hours = { dayOfWeek: number; startTime: string; endTime: string };

const toDate = (day: Date, time: string) => {
  const [h, m] = time.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
};

// Opening hours are in the server's local time. With none configured, any time is allowed.
export function isOpen(hours: Hours[], start: Date, end: Date) {
  if (!hours.length) return true;
  return hours.some(
    (h) =>
      h.dayOfWeek === start.getDay() &&
      start >= toDate(start, h.startTime) &&
      end <= toDate(start, h.endTime),
  );
}

export function freeSlots(
  hours: Hours[],
  day: Date,
  minutes: number,
  busy: { date: Date; endDate: Date }[],
  now = new Date(),
) {
  const slots = new Set<string>();
  for (const h of hours.filter((x) => x.dayOfWeek === day.getDay())) {
    const close = toDate(day, h.endTime).getTime();
    for (
      let t = toDate(day, h.startTime).getTime();
      t + minutes * 60000 <= close;
      t += minutes * 60000
    ) {
      const end = t + minutes * 60000;
      if (
        t > now.getTime() &&
        !busy.some((b) => b.date.getTime() < end && b.endDate.getTime() > t)
      )
        slots.add(new Date(t).toISOString());
    }
  }
  return [...slots].sort();
}
