export type Status = 'Flagged' | 'Blocked' | 'Approved' | 'False positive'
export type Case = {
  id: string
  customer: string
  time: number
  amount: number
  merchant: string
  score: number
  flags: string[]
  status: Status
}

export function loadCases(userId: string): Case[] {
  const key = 'fraudguard.demo.' + userId
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch { return [] }
}
