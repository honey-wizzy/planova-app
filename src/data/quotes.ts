import type { QuoteItem } from '../types/schema';

export const MOTIVATIONAL_QUOTES: QuoteItem[] = [
  {
    id: 'q1',
    text: 'Clarity of priorities turns an ordinary day into measurable progress.',
    author: 'PLANOVA Daily',
    theme: 'Clarity',
  },
  {
    id: 'q2',
    text: 'You do not rise to the level of your goals. You fall to the level of your systems.',
    author: 'James Clear',
    theme: 'Discipline',
  },
  {
    id: 'q3',
    text: 'Concentrate all your thoughts upon the work at hand. The sun’s rays do not burn until brought to a focus.',
    author: 'Alexander Graham Bell',
    theme: 'Focus',
  },
  {
    id: 'q4',
    text: 'Small, consistent actions compound far faster than rare bursts of intensity.',
    author: 'PLANOVA Daily',
    theme: 'Growth',
  },
  {
    id: 'q5',
    text: 'Plans are nothing; planning is everything. Review, adapt, and keep moving forward.',
    author: 'Dwight D. Eisenhower',
    theme: 'Clarity',
  },
  {
    id: 'q6',
    text: 'Discipline is choosing between what you want now and what you want most.',
    author: 'Abraham Lincoln',
    theme: 'Discipline',
  },
  {
    id: 'q7',
    text: 'The secret of getting ahead is getting started. Break complex work into small manageable tasks.',
    author: 'Mark Twain',
    theme: 'Focus',
  },
  {
    id: 'q8',
    text: 'Energy flows where attention goes. Protect your deep work hours like your most valuable asset.',
    author: 'PLANOVA Daily',
    theme: 'Focus',
  },
  {
    id: 'q9',
    text: 'What gets measured and reflected upon consistently improves over time.',
    author: 'Peter Drucker',
    theme: 'Growth',
  },
  {
    id: 'q10',
    text: 'Difficult roads often lead to lasting capability. Stay steady on days when momentum feels slow.',
    author: 'PLANOVA Daily',
    theme: 'Resilience',
  },
  {
    id: 'q11',
    text: 'Simplicity is about subtracting the obvious and adding the meaningful.',
    author: 'John Maeda',
    theme: 'Clarity',
  },
  {
    id: 'q12',
    text: 'Progress begins the moment you decide to finish what matters most before checking what shouts loudest.',
    author: 'PLANOVA Daily',
    theme: 'Resilience',
  },
];

export const REFLECTION_PROMPTS: { id: string; title: string; prompt: string; field: 'achievements' | 'experiences' | 'growth_reflection' | 'tomorrow_focus' }[] = [
  {
    id: 'p1',
    title: 'Highlight of the Day',
    prompt: 'What is one meaningful win you completed today, no matter how small?',
    field: 'achievements',
  },
  {
    id: 'p2',
    title: 'Energy & Friction Check',
    prompt: 'Which moment gave you the most momentum, and what created unnecessary friction?',
    field: 'experiences',
  },
  {
    id: 'p3',
    title: 'Lesson Worth Keeping',
    prompt: 'What did you learn about your focus, habits, or mindset that you want to carry forward?',
    field: 'growth_reflection',
  },
  {
    id: 'p4',
    title: 'Single Priority for Tomorrow',
    prompt: 'If tomorrow only had room for one decisive outcome, what would it be?',
    field: 'tomorrow_focus',
  },
];

export function getDailyQuoteIndex(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return hash % MOTIVATIONAL_QUOTES.length;
}
