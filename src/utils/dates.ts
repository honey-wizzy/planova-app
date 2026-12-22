import type { Habit, HabitCompletion, TaskRecurrence } from '../types/schema';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toISODate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateStr: string, days: number): string {
  const dt = parseISODate(dateStr);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function diffDays(a: string, b: string): number {
  const dtA = parseISODate(a);
  const dtB = parseISODate(b);
  const ms = dtA.getTime() - dtB.getTime();
  return Math.round(ms / 86400000);
}

export function formatShortDate(dateStr: string): string {
  const dt = parseISODate(dateStr);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatFullDate(date: Date = new Date()): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDate(dateStr: string, todayStr: string = toISODate()): string {
  const diff = diffDays(dateStr, todayStr);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff <= 6) {
    return parseISODate(dateStr).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }
  return parseISODate(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: diff > 300 || diff < -180 ? 'numeric' : undefined });
}

export function formatTime12h(time: string | null): string {
  if (!time) return '';
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h)) return time;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${pad2(m || 0)} ${suffix}`;
}

export function formatTimestamp(iso: string): string {
  const dt = new Date(iso);
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getGreeting(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getNextRecurrenceDate(currentDate: string, recurrence: TaskRecurrence): string | null {
  if (recurrence === 'none') return null;
  const dt = parseISODate(currentDate);
  if (recurrence === 'daily') {
    dt.setDate(dt.getDate() + 1);
  } else if (recurrence === 'weekdays') {
    dt.setDate(dt.getDate() + 1);
    while (dt.getDay() === 0 || dt.getDay() === 6) {
      dt.setDate(dt.getDate() + 1);
    }
  } else if (recurrence === 'weekly') {
    dt.setDate(dt.getDate() + 7);
  } else if (recurrence === 'monthly') {
    dt.setMonth(dt.getMonth() + 1);
  }
  return toISODate(dt);
}

export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  const day = parseISODate(dateStr).getDay(); // 0 = Sun, 6 = Sat
  if (habit.frequency === 'weekdays') return day >= 1 && day <= 5;
  if (habit.frequency === 'weekends') return day === 0 || day === 6;
  return true;
}

export function calculateHabitStreaks(
  habitId: string,
  completions: HabitCompletion[],
  todayStr: string = toISODate()
): { currentStreak: number; bestStreak: number; totalCompletions: number; last30Rate: number } {
  const dateSet = new Set(
    completions.filter((c) => c.habit_id === habitId).map((c) => c.date)
  );
  const totalCompletions = dateSet.size;

  // Current streak: count backwards from today (or yesterday if today isn't checked yet)
  let currentStreak = 0;
  let cursor = dateSet.has(todayStr) ? todayStr : addDays(todayStr, -1);
  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Best streak: sort ascending and measure longest consecutive run
  const sortedDates = Array.from(dateSet).sort();
  let bestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sortedDates) {
    if (prev && diffDays(d, prev) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = d;
  }

  // Last 30 days completion rate
  let doneLast30 = 0;
  for (let i = 0; i < 30; i++) {
    if (dateSet.has(addDays(todayStr, -i))) doneLast30 += 1;
  }
  const last30Rate = Math.round((doneLast30 / 30) * 100);

  return { currentStreak, bestStreak, totalCompletions, last30Rate };
}

export function getMonthDays(year: number, month: number): { dateStr: string; day: number; isCurrentMonth: boolean }[] {
  const firstOfMonth = new Date(year, month, 1);
  const startDayOfWeek = firstOfMonth.getDay(); // 0 (Sun) .. 6 (Sat)
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: { dateStr: string; day: number; isCurrentMonth: boolean }[] = [];

  // Previous month padding
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const dt = new Date(year, month - 1, day);
    cells.push({ dateStr: toISODate(dt), day, isCurrentMonth: false });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(year, month, day);
    cells.push({ dateStr: toISODate(dt), day, isCurrentMonth: true });
  }

  // Next month padding to complete 35 or 42 grid cells
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let day = 1; day <= needed; day++) {
      const dt = new Date(year, month + 1, day);
      cells.push({ dateStr: toISODate(dt), day, isCurrentMonth: false });
    }
  }

  return cells;
}

export function getWeekDates(anchorDateStr: string): string[] {
  const anchor = parseISODate(anchorDateStr);
  const day = anchor.getDay(); // 0=Sun
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toISODate(d);
  });
}

export function formatMinutesAsHours(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}
