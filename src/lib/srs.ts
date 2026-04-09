export type Rating = "again" | "hard" | "good" | "easy"

export interface CardState {
  ease: number
  interval: number
  reps: number
  dueDate: number
  lapses: number
}

export const DEFAULT_CARD_STATE: CardState = {
  ease: 2.5,
  interval: 0,
  reps: 0,
  dueDate: 0,
  lapses: 0,
}

const RATING_SCORE: Record<Rating, number> = {
  again: 0,
  hard: 1,
  good: 2,
  easy: 3,
}

export function scheduleCard(card: CardState, rating: Rating): CardState {
  const q = RATING_SCORE[rating]
  let { ease, interval, reps, lapses } = card

  if (q < 2) {
    lapses++
    reps = 0
    interval = 1
  } else {
    if (reps === 0) interval = 1
    else if (reps === 1) interval = 6
    else interval = Math.round(interval * ease)
    reps++
  }

  ease = Math.max(1.3, ease + 0.1 - (3 - q) * (0.08 + (3 - q) * 0.02))
  interval = Math.max(1, Math.min(interval, 365))
  const dueDate = Date.now() + interval * 24 * 60 * 60 * 1000

  return { ease, interval, reps, dueDate, lapses }
}

export function isDue(card: CardState): boolean {
  return Date.now() >= card.dueDate
}

export function isNew(card: CardState): boolean {
  return card.reps === 0 && card.lapses === 0
}
