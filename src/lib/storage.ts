import type { CardState } from "./srs"

export interface SessionRecord {
  id: string
  date: number
  stateId: string
  stateName: string
  total: number
  correct: number
  duration: number
}

export interface AppData {
  cards: Record<number, CardState>
  sessions: SessionRecord[]
  lastStateId?: string
}

const STORAGE_KEY = "einbuergerungstest-v1"
const SELECTED_STATE_KEY = "einbuergerungstest-selected-state"

export function getSelectedState(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(SELECTED_STATE_KEY)
}

export function setSelectedState(stateId: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem(SELECTED_STATE_KEY, stateId)
}

const DEFAULT_DATA: AppData = { cards: {}, sessions: [] }

export function loadAppData(): AppData {
  if (typeof window === "undefined") return DEFAULT_DATA
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DATA
    const parsed = JSON.parse(raw)
    return {
      cards: parsed.cards ?? {},
      sessions: parsed.sessions ?? [],
      lastStateId: parsed.lastStateId,
    }
  } catch {
    return DEFAULT_DATA
  }
}

export function saveAppData(data: AppData): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage full or unavailable
  }
}

export function addSession(session: SessionRecord): void {
  const data = loadAppData()
  data.sessions = [session, ...data.sessions].slice(0, 50)
  saveAppData(data)
}

export function getStateProgress(
  _stateId: string,
  stateStart: number,
  stateEnd: number,
): { studied: number; due: number; total: number } {
  if (typeof window === "undefined") return { studied: 0, due: 0, total: 310 }
  const data = loadAppData()
  const total = 300 + (stateEnd - stateStart)
  let studied = 0
  let due = 0
  const now = Date.now()

  // General questions: 1-300
  for (let i = 1; i <= 300; i++) {
    const card = data.cards[i]
    if (card && card.reps > 0) {
      studied++
      if (now >= card.dueDate) due++
    } else if (!card || card.reps === 0) {
      // new or due
    }
  }
  // State-specific questions: stateStart+1 to stateEnd
  for (let i = stateStart + 1; i <= stateEnd; i++) {
    const card = data.cards[i]
    if (card && card.reps > 0) {
      studied++
      if (now >= card.dueDate) due++
    }
  }

  return { studied, due, total }
}

export function getDueCount(stateStart: number, stateEnd: number): number {
  if (typeof window === "undefined") return 0
  const data = loadAppData()
  const now = Date.now()
  let due = 0

  for (let i = 1; i <= 300; i++) {
    const card = data.cards[i]
    if (!card || now >= card.dueDate) due++
  }
  for (let i = stateStart + 1; i <= stateEnd; i++) {
    const card = data.cards[i]
    if (!card || now >= card.dueDate) due++
  }

  return due
}

export function getOverallStats(): {
  totalStudied: number
  accuracy: number
  streak: number
  dueToday: number
} {
  if (typeof window === "undefined")
    return { totalStudied: 0, accuracy: 0, streak: 0, dueToday: 0 }

  const data = loadAppData()
  const now = Date.now()

  const totalStudied = Object.values(data.cards).filter((c) => c.reps > 0).length
  const dueToday = Object.values(data.cards).filter((c) => now >= c.dueDate).length

  // Accuracy from recent sessions (last 10)
  const recentSessions = data.sessions.slice(0, 10)
  const totalAnswered = recentSessions.reduce((s, r) => s + r.total, 0)
  const totalCorrect = recentSessions.reduce((s, r) => s + r.correct, 0)
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0

  // Streak: consecutive days with sessions
  const dayMs = 24 * 60 * 60 * 1000
  const today = Math.floor(now / dayMs)
  let streak = 0
  let checkDay = today

  const sessionDays = new Set(data.sessions.map((s) => Math.floor(s.date / dayMs)))
  while (sessionDays.has(checkDay)) {
    streak++
    checkDay--
  }

  return { totalStudied, accuracy, streak, dueToday }
}
