export type Status = 'Flagged' | 'Blocked' | 'Approved' | 'False positive'
export type Case = {
  id: string
  customer: string
  country?: string
  ip?: string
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

export function saveCases(userId: string, cases: Case[]) {
  localStorage.setItem('fraudguard.demo.' + userId, JSON.stringify(cases))
}

export function evaluate(data: FormData, cases: Case[]): Case {
  const field = (name: string) => String(data.get(name) ?? '').trim()
  const customer = field('customer')
  const amount = Number(field('amount'))
  const merchant = field('merchant')
  const time = Date.now()
  const count = 1 + cases.filter(c => c.customer === customer && time - c.time < 3600000).length
  const flags: string[] = []
  let score = 0
  function flag(name: string, points: number) {
    flags.push(name)
    score += points
  }
  if (amount > 5000) flag('High value', amount > 20000 ? 50 : 30)
  if (count > 5) flag('Velocity check', count > 10 ? 50 : 30)
  if (['Russia', 'China', 'Brazil', 'Nigeria'].includes(field('country'))) flag('Location anomaly', 50)
  if (['unknown_store', 'suspicious_vendor', 'darkweb_market'].includes(merchant.toLowerCase())) {
    flag('Suspicious merchant', 30)
  }
  return { id: field('id'), customer, time, amount, merchant, flags,
    country: field('country'), ip: field('ip'),
    score: Math.min(score, 100), status: score > 70 ? 'Flagged' : 'Approved' }
}
