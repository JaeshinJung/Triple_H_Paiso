export const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`

export function wonShort(n) {
  const eok = Math.floor(n / 100000000)
  const man = Math.floor((n % 100000000) / 10000)
  if (eok && man) return `${eok}억 ${man}만원`
  if (eok) return `${eok}억원`
  if (man) return `${man}만원`
  return won(n)
}

// 날짜는 보는 사람 시간대와 상관없이 한국 시간 기준
const kst = (date) => new Date(new Date(date).getTime() + 9 * 3600 * 1000)

export const addDays = (date, days) => new Date(new Date(date).getTime() + days * 86400000)

export function fmtDate(date) {
  const d = kst(date)
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`
}

export function fmtMD(date) {
  const d = kst(date)
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`
}

export function fmtTime(date) {
  const d = kst(date)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

export const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random())

// 상환기한은 낙찰일 + 15일
export const dueDate = (wonAt) => addDays(wonAt, 15)

export const short = (s, head = 8, tail = 6) => (s.length > head + tail ? `${s.slice(0, head)}...${s.slice(-tail)}` : s)

export const explorerUrl = (txId) => `https://explorer.solana.com/tx/${txId}?cluster=devnet`

export function tradeInfo(t) {
  const paid = t.deposits.filter((d) => d.status === 'confirmed').reduce((s, d) => s + d.amount, 0)
  const checking = t.deposits.filter((d) => d.status === 'reported').reduce((s, d) => s + d.amount, 0)
  const left = t.amount - paid
  const due = dueDate(t.wonAt)
  const overdue = left > 0 && fmtDate(due) < fmtDate(new Date())
  // 피그마 status-badge: paid(완납) / overdue(미납, 빨강) / partial(부분 상환)
  let badge = ['overdue', '미납']
  if (left === 0) badge = ['paid', '완납']
  else if (overdue) badge = ['overdue', '연체']
  else if (paid > 0) badge = ['partial', '부분 상환']
  return { paid, checking, left, due, overdue, badge }
}
