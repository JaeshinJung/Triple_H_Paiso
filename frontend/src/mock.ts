// 백엔드 나오기 전 임시 데이터. api.ts에서만 씀

const ME = 'me'
const LIMIT = 60000000
const BOTS = ['김*호', '정*윤', '심*혁', '박*수', '이*진']

const minAgo = (m) => new Date(Date.now() - m * 60000).toISOString()

function seed() {
  return {
    loggedIn: false,
    user: { id: ME, name: '김도현', phone: '010-1234-5678', market: '부산공동어시장', regNo: '12345678', status: 'none' },
    auctions: [
      {
        id: 'A-102', fish: '고등어', boxes: 50, grade: '상', hall: '1번 경매장', location: '1번 경매장 A구역',
        startAt: minAgo(5), startPrice: 5000000, step: 100000, img: 'mackerel',
        status: 'live', price: 10000000, endsAt: null, tieAt: null, closedAt: null, tradeId: null, botMax: 18000000,
        bids: [
          { id: 'b1', userId: 'kim', name: '김*호', amount: 10000000, at: minAgo(1) },
          { id: 'b2', userId: 'jung', name: '정*윤', amount: 9000000, at: minAgo(2) },
          { id: 'b3', userId: 'sim', name: '심*혁', amount: 8000000, at: minAgo(3) },
        ],
      },
      {
        id: 'B-207', fish: '오징어', boxes: 20, grade: '중', hall: '1번 경매장', location: '1번 경매장 B구역',
        startAt: minAgo(2), startPrice: 3000000, step: 100000, img: 'squid',
        status: 'live', price: 3000000, endsAt: null, tieAt: null, closedAt: null, tradeId: null, botMax: 4000000,
        bids: [],
      },
      {
        id: 'C-102', fish: '갈치', boxes: 30, grade: '상', hall: '2번 경매장', location: '2번 경매장 C구역',
        startAt: minAgo(-40), startPrice: 6000000, step: 100000, img: 'hairtail',
        status: 'scheduled', price: 6000000, endsAt: null, tieAt: null, closedAt: null, tradeId: null, botMax: 0,
        bids: [],
      },
    ],
    trades: [
      {
        id: 'TX-20261123-004', auctionId: 'B-621', title: '고등어 B-621', boxes: 40, amount: 40000000,
        wonAt: '2026-11-23T06:10:00+09:00', deposits: [],
        tx: { sig: '3vZJtq8P5n9yQe2rXw7KfLmB4sUaHc1dGjT6oNpR8iVbYzWkE2xCq5MuAh9DgFs7LtPnRb3eJw6KmZy1VaQo4TcX', slot: 371204118, hash: '9f2c4e1ab37d0c58e6f14b92a7d3c0e85b6a1f49d2c7e03b8a5f6d1c4e9b2a70' },
      },
      {
        id: 'TX-20261116-002', auctionId: 'B-204', title: '갈치 B-204', boxes: 15, amount: 18000000,
        wonAt: '2026-11-16T05:40:00+09:00',
        deposits: [
          { id: 'd1', amount: 8000000, name: '김도현', date: '2026-11-24', status: 'confirmed' },
          { id: 'd2', amount: 7000000, name: '김도현', date: '2026-11-30', status: 'confirmed' },
        ],
        tx: { sig: '5KtPq2Wn8xFv3ZbLm7YdRc9JhUe4AoGs1TiNkB6pXyQwE3MzVa8DuCj2Hf5LrSn9KbYtWg4PxZc7Qe1VoJm6RdA', slot: 369881042, hash: '4b7e1d93c2a05f68e9d3b17c4a2f60e8d15c9b3a7e04f2d6c8b1a95e3f7d0c42' },
      },
      {
        id: 'TX-20261101-001', auctionId: 'A-303', title: '오징어 A-303', boxes: 25, amount: 22000000,
        wonAt: '2026-11-01T05:20:00+09:00',
        deposits: [{ id: 'd3', amount: 22000000, name: '김도현', date: '2026-11-14', status: 'confirmed' }],
        tx: { sig: '2NcVb8Lq4Zt7XwPe1KmRj5YsHd9GaUo3FiTn6BkCy2QvWe8MxSz4DpAh7JrLf1NgEb5KtWq9PyXc3Va6RoZm8TdH', slot: 366420557, hash: 'c18a5e2f9d4b07e3a6c1f58d2b9e4a70f3c6d81b5e2a9f40d7c3b6e1a8f5d2c09' },
      },
    ],
    usedKeys: [],
    lastTick: Date.now(),
  }
}

let db = JSON.parse(localStorage.getItem('fc-mock') || 'null') || seed()
const save = () => localStorage.setItem('fc-mock', JSON.stringify(db))

export function resetMock() {
  db = seed()
  save()
}

// 주소에 ?reset 붙이면 목업 초기화
if (location.search.includes('reset')) resetMock()

const copy = (data) => JSON.parse(JSON.stringify(data))
const delay = (data, ms = 250) => new Promise<any>((r) => setTimeout(() => r(copy(data)), ms))
const fail = (msg) => new Promise<any>((_, rej) => setTimeout(() => rej(new Error(msg)), 250))

const topAmount = (a) => Math.max(0, ...a.bids.map((b) => b.amount))
const leaders = (a) => (a.bids.length ? a.bids.filter((b) => b.amount === topAmount(a)) : [])
const nextPrice = (a) => (a.bids.length ? a.price + a.step : a.price)
const unpaid = (t) => t.amount - t.deposits.filter((d) => d.status === 'confirmed').reduce((s, d) => s + d.amount, 0)
const isOpen = (a) => a.status === 'live' || a.status === 'waiting'

function credit() {
  const outstanding = db.trades.reduce((s, t) => s + unpaid(t), 0)
  const repaid = db.trades.reduce((s, t) => s + t.amount - unpaid(t), 0)
  const reserved = db.auctions
    .filter((a) => isOpen(a) && leaders(a).some((b) => b.userId === ME))
    .reduce((s, a) => s + topAmount(a), 0)
  return { limit: LIMIT, limitUntil: '2026-12-31', outstanding, reserved, repaid, available: LIMIT - outstanding - reserved }
}

function addBid(a, userId, name, amount) {
  const now = new Date().toISOString()
  a.bids.unshift({ id: 'b' + Date.now() + Math.random(), userId, name, amount, at: now })
  a.price = amount
  a.endsAt = Date.now() + 30000
}

function randomSig() {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  let s = ''
  for (let i = 0; i < 88; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return s
}

function randomHex() {
  let s = ''
  for (let i = 0; i < 64; i++) s += Math.floor(Math.random() * 16).toString(16)
  return s
}

function makeTrade(a) {
  const now = new Date()
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const t = {
    id: `TX-${ymd}-${String(db.trades.length + 1).padStart(3, '0')}`,
    auctionId: a.id,
    title: `${a.fish} ${a.id}`,
    boxes: a.boxes,
    amount: topAmount(a),
    wonAt: now.toISOString(),
    deposits: [],
    tx: { sig: randomSig(), slot: 372000000 + Math.floor(Math.random() * 100000), hash: randomHex() },
  }
  db.trades.unshift(t)
  return t
}

// 서버가 할 일(타이머 종료, 동률 처리, 경매사 승인, 다른 중도매인 입찰)을 흉내냄
function tick() {
  const now = Date.now()
  const secs = Math.min(5, (now - db.lastTick) / 1000)
  db.lastTick = now

  for (const a of db.auctions) {
    if (a.status === 'live' && a.endsAt) {
      if (now < a.endsAt) {
        const next = nextPrice(a)
        const lead = leaders(a)
        if (next <= a.botMax && Math.random() < 0.06 * secs) {
          const name = BOTS.filter((n) => !lead.some((b) => b.name === n))[Math.floor(Math.random() * 3)]
          addBid(a, 'bot-' + name, name, next)
        }
      } else if (leaders(a).length > 1) {
        a.price += 100000
        a.tieAt = now
        a.endsAt = now + 30000
      } else {
        a.status = 'waiting'
        a.closedAt = now
      }
    }
    // 데모용: 경매사 승인은 5초 뒤 자동
    if (a.status === 'waiting' && now - a.closedAt >= 5000) {
      a.status = 'closed'
      if (leaders(a)[0]?.userId === ME) a.tradeId = makeTrade(a).id
    }
  }
  save()
}

function view(a) {
  const lead = leaders(a)
  const other = db.auctions.find((x) => x.id !== a.id && isOpen(x) && x.bids.some((b) => b.userId === ME))
  return {
    ...a,
    nextPrice: nextPrice(a),
    bids: a.bids.map((b) => ({ ...b, mine: b.userId === ME, top: lead.includes(b) })),
    iWon: a.status !== 'live' && lead[0]?.userId === ME,
    busyIn: other ? other.id : null,
  }
}

export const mock = {
  login(phone, password) {
    if (password !== 'demo1234') return fail('휴대전화 번호나 비밀번호가 맞지 않습니다.')
    db.loggedIn = true
    if (phone) db.user.phone = phone
    save()
    return delay(db.user)
  },
  sendCode: () => delay({ ok: true }),
  verifyCode(code) {
    if (code !== '1234') return fail('인증번호가 맞지 않습니다.')
    return delay({ ok: true })
  },
  apply(form) {
    db.user = { ...db.user, ...form, status: 'pending' }
    save()
    // 데모용 자동 승인
    setTimeout(() => {
      db.user.status = 'approved'
      save()
    }, 2000)
    return delay(db.user)
  },
  logout() {
    db.loggedIn = false
    save()
    return delay({ ok: true })
  },
  me: () => delay(db.loggedIn ? db.user : null, 50),
  credit() {
    tick()
    return delay(credit(), 100)
  },
  auctions() {
    tick()
    return delay(db.auctions.map(view))
  },
  auction(id) {
    tick()
    return delay(view(db.auctions.find((a) => a.id === id)), 100)
  },
  bid(id, key) {
    tick()
    const a = db.auctions.find((x) => x.id === id)
    if (db.usedKeys.includes(key)) return delay(view(a))
    if (a.status !== 'live') return fail('진행 중인 경매가 아닙니다.')
    if (view(a).busyIn) return fail(`${view(a).busyIn} 경매가 끝나야 참여할 수 있어요.`)

    const amount = nextPrice(a)
    const mine = leaders(a).some((b) => b.userId === ME) ? topAmount(a) : 0
    if (amount - mine > credit().available) return fail('구매 가능 금액이 부족해 입찰할 수 없습니다.')

    addBid(a, ME, '나', amount)
    // 가끔 다른 사람이 같은 가격에 동시에 손든 상황 (동률 테스트용)
    if (Math.random() < 0.25) addBid(a, 'bot-tie', BOTS[3], amount)
    db.usedKeys.push(key)
    save()
    return delay(view(a))
  },
  trades() {
    tick()
    return delay(db.trades)
  },
  trade(id) {
    tick()
    return delay(db.trades.find((t) => t.id === id), 100)
  },
  reportDeposit(id, form) {
    const t = db.trades.find((x) => x.id === id)
    t.deposits.push({ id: 'd' + Date.now(), ...form, status: 'reported' })
    save()
    return delay(t)
  },
}
