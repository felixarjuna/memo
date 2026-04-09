import questionsData from "../../data/einbuergerungstest.json"

export interface Question {
  question_number: number
  question: string
  options: string[]
  answer: string
}

export interface StateInfo {
  id: string
  name: string
  emoji: string
  stateStart: number
  stateEnd: number
}

export const STATES: StateInfo[] = [
  { id: "bw", name: "Baden-Württemberg", emoji: "🦌", stateStart: 300, stateEnd: 310 },
  { id: "by", name: "Bayern", emoji: "🦁", stateStart: 310, stateEnd: 320 },
  { id: "be", name: "Berlin", emoji: "🐻", stateStart: 320, stateEnd: 330 },
  { id: "bb", name: "Brandenburg", emoji: "🦅", stateStart: 330, stateEnd: 340 },
  { id: "hb", name: "Bremen", emoji: "🔑", stateStart: 340, stateEnd: 350 },
  { id: "hh", name: "Hamburg", emoji: "⚓", stateStart: 350, stateEnd: 360 },
  { id: "he", name: "Hessen", emoji: "🦁", stateStart: 360, stateEnd: 370 },
  { id: "sl", name: "Saarland", emoji: "⚜️", stateStart: 370, stateEnd: 380 },
  { id: "mv", name: "Mecklenburg-Vorpommern", emoji: "🐄", stateStart: 380, stateEnd: 390 },
  { id: "ni", name: "Niedersachsen", emoji: "🐴", stateStart: 390, stateEnd: 400 },
  { id: "nw", name: "Nordrhein-Westfalen", emoji: "🏭", stateStart: 400, stateEnd: 410 },
  { id: "rp", name: "Rheinland-Pfalz", emoji: "🍷", stateStart: 410, stateEnd: 420 },
  { id: "sn", name: "Sachsen", emoji: "🦁", stateStart: 420, stateEnd: 430 },
  { id: "st", name: "Sachsen-Anhalt", emoji: "🦅", stateStart: 430, stateEnd: 440 },
  { id: "sh", name: "Schleswig-Holstein", emoji: "⚓", stateStart: 440, stateEnd: 450 },
  { id: "th", name: "Thüringen", emoji: "🌲", stateStart: 450, stateEnd: 460 },
]

const allQuestions = questionsData as Question[]

export function getStateById(id: string): StateInfo | undefined {
  return STATES.find((s) => s.id === id)
}

export function getQuestionsForState(stateId: string): Question[] {
  const state = getStateById(stateId)
  if (!state) return []
  const general = allQuestions.slice(0, 300)
  const stateSpecific = allQuestions.slice(state.stateStart, state.stateEnd)
  return [...general, ...stateSpecific]
}

export function isImageQuestion(q: Question): boolean {
  return q.options.every((o) => /^\d+$/.test(o.trim()))
}

export function formatOption(option: string, isImage: boolean): string {
  if (isImage) return `Bild ${option}`
  return option
}
