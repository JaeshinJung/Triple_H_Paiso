export const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`

export function wonShort(n) {
  const eok = Math.floor(n / 100000000)
  const man = Math.floor((n % 100000000) / 10000)
  if (eok && man) return `${eok}억 ${man}만원`
  if (eok) return `${eok}억원`
  if (man) return `${man}만원`
  return won(n)
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function fmtDate(date) {
  const d = new Date(date)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random())

// 상환기한은 낙찰일 + 15일
export const dueDate = (wonAt) => addDays(wonAt, 15)

export const short = (s, head = 8, tail = 6) => (s.length > head + tail ? `${s.slice(0, head)}...${s.slice(-tail)}` : s)

export const explorerUrl = (txId) => `https://explorer.solana.com/tx/${txId}?cluster=devnet`
