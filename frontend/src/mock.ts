// 백엔드 나오기 전 임시 데이터. api.ts에서만 씀
import { fmtDate } from './utils'

const ME = 'me'
const LIMIT = 100000000
const BOTS = ['김*호', '정*윤', '심*혁', '박*수', '이*진']

const minAgo = (m) => new Date(Date.now() - m * 60000).toISOString()

const LABEL = { AWARD_CONFIRMED: '낙찰 확정', REPAYMENT_CONFIRMED: '부분상환 확정' }

function proof(receivableId, type, seq, at, amount, balance, sig, slot, hash) {
  const label = type === 'REPAYMENT_CONFIRMED' && balance === 0 ? '완납 확정' : LABEL[type]
  return {
    receipt: {
      event: {
        eventId: `${receivableId}-${seq}`, receivableId, type, sequence: seq, confirmedAt: at,
        amountKrw: String(amount), balanceAfterKrw: String(balance),
      },
      transactionId: sig,
    },
    slot,
    memo: `fishcredit:v2 | ${label} (${type}) | 순번 ${seq} | sha256=${hash}`,
    status: 'finalized',
    verify: 'ok',
  }
}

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
      // 증빙 API 가이드의 실제 Devnet 샘플 거래. Explorer에서 그대로 열림
      {
        id: 'TX-20261202-001', auctionId: 'D-115', title: '광어 D-115', boxes: 10, amount: 3500000,
        wonAt: '2026-12-01T19:00:17.000Z',
        deposits: [{ id: 'd0', amount: 3000000, name: '김도현', date: '2026-12-02', status: 'confirmed' }],
        proofs: [
          proof('sydney-smoke-262bbff9ab06875c', 'AWARD_CONFIRMED', 1, '2026-12-01T19:00:17.000Z', 3500000, 3500000,
            '3M23QMaMTjNvsaMwdV3kxiSBiqvPLmCP3a44Ni2jXL14MEbLDEgNyWuJi3UpjmsKLJRgKtWyendSeRgQ1g4VYXaQ', 528496257,
            '77a6a3bb3c61826b7ce6a1e2d4c704fc62ff4962632b6c551434302fd62c648b'),
          proof('sydney-smoke-262bbff9ab06875c', 'REPAYMENT_CONFIRMED', 2, '2026-12-01T19:00:24.000Z', 3000000, 500000,
            '28wxmkofnYjJc3UiXLkEVihoE2ZLTv5GPoPJeT8R3GXLNsLAzgcSqBPBg39EV3Vxt51NrSs1u8A2BFkFoTGFtzBD', 528496288,
            'f76c95a8373bee6d4327dd0e79041e8dade8f0fca415847c3fe967c2fe15c8c5'),
        ],
      },
      {
        id: 'TX-20261123-004', auctionId: 'B-621', title: '고등어 B-621', boxes: 40, amount: 40000000,
        wonAt: '2026-11-23T06:10:00+09:00', deposits: [],
        proofs: [
          proof('TX-20261123-004', 'AWARD_CONFIRMED', 1, '2026-11-23T06:10:00+09:00', 40000000, 40000000,
            '3vZJtq8P5n9yQe2rXw7KfLmB4sUaHc1dGjT6oNpR8iVbYzWkE2xCq5MuAh9DgFs7LtPnRb3eJw6KmZy1VaQo4TcX', 371204118,
            '9f2c4e1ab37d0c58e6f14b92a7d3c0e85b6a1f49d2c7e03b8a5f6d1c4e9b2a70'),
        ],
      },
      {
        id: 'TX-20261116-002', auctionId: 'B-204', title: '갈치 B-204', boxes: 15, amount: 18000000,
        wonAt: '2026-11-16T05:40:00+09:00',
        deposits: [
          { id: 'd1', amount: 8000000, name: '김도현', date: '2026-11-24', status: 'confirmed' },
          { id: 'd2', amount: 7000000, name: '김도현', date: '2026-11-30', status: 'confirmed' },
        ],
        proofs: [
          proof('TX-20261116-002', 'AWARD_CONFIRMED', 1, '2026-11-16T05:40:00+09:00', 18000000, 18000000,
            '5KtPq2Wn8xFv3ZbLm7YdRc9JhUe4AoGs1TiNkB6pXyQwE3MzVa8DuCj2Hf5LrSn9KbYtWg4PxZc7Qe1VoJm6RdA', 369881042,
            '4b7e1d93c2a05f68e9d3b17c4a2f60e8d15c9b3a7e04f2d6c8b1a95e3f7d0c42'),
          proof('TX-20261116-002', 'REPAYMENT_CONFIRMED', 2, '2026-11-24T15:00:00+09:00', 8000000, 10000000,
            '4hQm8WzK2Ya7Vt3NcLp9BsXe6RfJu1DgTo5Ki2MyHq8ZwCn4Ab7Ex3PvSj9Ld6GrFt2Uk5Ym1Nc8Hb4Wq7Za3XeR', 370102233,
            '1c9e5a3f7b2d4e8a0c6f1b9d3e7a5c2f8b4d0e6a1c9f3b7e5d2a8c4f0b6e1d3a'),
          proof('TX-20261116-002', 'REPAYMENT_CONFIRMED', 3, '2026-11-30T16:00:00+09:00', 7000000, 3000000,
            '2Lp7Xc4Vb9Nq1Zt6Wm3Kr8Yf5Hd2Ja7Ue4Gs1To9Pk6Bx3Cn8Mv5Rq2Le7Sw4Dy1Fh6Ug3Ij9Ok2Pl5Qm8Rn1St4Uv', 371044512,
            '6d2b8f4a0e7c3b9f5a1d8e2c6b4f0a9d3e7c1b5f8a2e6d0c4b9f3a7e1d5c8b2f'),
        ],
      },
      {
        id: 'TX-20261101-001', auctionId: 'A-303', title: '오징어 A-303', boxes: 25, amount: 22000000,
        wonAt: '2026-11-01T05:20:00+09:00',
        deposits: [{ id: 'd3', amount: 22000000, name: '김도현', date: '2026-11-14', status: 'confirmed' }],
        proofs: [
          proof('TX-20261101-001', 'AWARD_CONFIRMED', 1, '2026-11-01T05:20:00+09:00', 22000000, 22000000,
            '2NcVb8Lq4Zt7XwPe1KmRj5YsHd9GaUo3FiTn6BkCy2QvWe8MxSz4DpAh7JrLf1NgEb5KtWq9PyXc3Va6RoZm8TdH', 366420557,
            'c18a5e2f9d4b07e3a6c1f58d2b9e4a70f3c6d81b5e2a9f40d7c3b6e1a8f5d2c09'),
          proof('TX-20261101-001', 'REPAYMENT_CONFIRMED', 2, '2026-11-14T14:00:00+09:00', 22000000, 0,
            '5Yt2Rk8Nq4Wx7Lm1Zp9Cv3Bh6Js2Fd8Ga5Ue1Ko4Ti7Mx3Pq9Wn6Lr2Ys8Zc5Vb1Hk7Nj4Df9Gs3Ta6Ue2Kp8Rq5Mw', 368530990,
            'a3f9c1e7b5d2084f6c3a9e1d7b5f2c8a4e0d6b3f9a1c7e5d2b8f4a0c6e3d9b1f'),
        ],
      },
    ],
    usedKeys: [],
    nonce: randomHex().slice(0, 8),
    lastTick: Date.now(),
  }
}

let db = JSON.parse(localStorage.getItem('fc-mock5') || 'null') || seed()
const save = () => localStorage.setItem('fc-mock5', JSON.stringify(db))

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
  // 팀 결정: 갚아도 한도 회복 안 됨. 기간 내 낙찰 총액이 한도를 차지함
  const used = db.trades.reduce((s, t) => s + t.amount, 0)
  return { limit: LIMIT, limitUntil: '2026-12-31T23:59:59+09:00', outstanding, reserved, repaid, available: LIMIT - used - reserved }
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

// 새 낙찰·상환은 /api/proofs로 실제 Devnet에 기록. 실패하면 가짜 증빙으로 대신함
function addProof(t, type, at, amount, balance) {
  const seq = t.proofs.length + 1
  const rid = t.receivableId || t.id
  const p: any = proof(rid, type, seq, at, amount, balance, '', null, '')
  p.status = 'pending'
  p.verify = null
  p.memo = ''
  t.proofs.push(p)
  if (!t.receivableId) {
    fakeProof(p)
    return
  }
  p.real = true
  fetch('/api/proofs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: p.receipt.event }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.status !== 200 && data.status !== 202) throw new Error(data.status)
    })
    .catch(() => {
      const x = findProof(p.receipt.event.eventId)
      if (x) fakeProof(x)
      save()
    })
}

function fakeProof(p) {
  const e = p.receipt.event
  const f = proof(e.receivableId, e.type, e.sequence, e.confirmedAt, +e.amountKrw, +e.balanceAfterKrw,
    randomSig(), 528500000 + Math.floor(Math.random() * 100000), randomHex())
  Object.assign(p, f, { status: 'pending', verify: null, real: false })
}

function findProof(eventId) {
  for (const t of db.trades) for (const p of t.proofs) if (p.receipt.event.eventId === eventId) return p
}

function makeTrade(a) {
  const now = new Date()
  const ymd = fmtDate(now).replace(/\./g, '')
  if (!db.nonce) db.nonce = randomHex().slice(0, 8)
  const id = `TX-${ymd}-${String(db.trades.length + 1).padStart(3, '0')}`
  const t: any = {
    id,
    receivableId: `piso-${id}-${db.nonce}`,
    auctionId: a.id,
    title: `${a.fish} ${a.id}`,
    boxes: a.boxes,
    amount: topAmount(a),
    wonAt: now.toISOString(),
    deposits: [],
    proofs: [],
  }
  db.trades.unshift(t)
  addProof(t, 'AWARD_CONFIRMED', t.wonAt, t.amount, t.amount)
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
  // 데모용: 정산팀 입금 확인은 신고 5초 뒤 자동 승인
  for (const t of db.trades) {
    for (const d of t.deposits) {
      if (d.status === 'reported' && now - d.reportedAt >= 5000) {
        d.status = 'confirmed'
        d.confirmedAt = now
        addProof(t, 'REPAYMENT_CONFIRMED', new Date(now).toISOString(), d.amount, unpaid(t))
      }
    }
  }

  // 데모용: Solana 기록은 6초 뒤 최종확정
  for (const t of db.trades) {
    for (const p of t.proofs) {
      if (p.status === 'pending' && !p.real && now - new Date(p.receipt.event.confirmedAt).getTime() >= 6000) {
        p.status = 'finalized'
        p.verify = 'ok'
      }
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
    // 데모용: 신청 3초 뒤 자동 승인
    db.user = { ...db.user, ...form, status: 'pending', approveAt: Date.now() + 3000 }
    save()
    return delay(db.user)
  },
  logout() {
    db.loggedIn = false
    save()
    return delay({ ok: true })
  },
  me() {
    if (db.user.status === 'pending' && Date.now() >= db.user.approveAt) {
      db.user.status = 'approved'
      save()
    }
    return delay(db.loggedIn ? db.user : null, 50)
  },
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
  leave(id) {
    tick()
    const a = db.auctions.find((x) => x.id === id)
    if (a.status === 'live' && a.bids.some((b) => b.userId === ME)) {
      a.bids = a.bids.filter((b) => b.userId !== ME)
      if (a.bids.length) {
        a.price = topAmount(a)
        a.endsAt = Date.now() + 30000
      } else {
        a.price = a.startPrice
        a.endsAt = null
      }
      save()
    }
    return delay({ ok: true }, 100)
  },
  trades() {
    tick()
    return delay(db.trades)
  },
  trade(id) {
    tick()
    return delay(db.trades.find((t) => t.id === id), 100)
  },
  async proofs(id) {
    tick()
    const t = db.trades.find((x) => x.id === id)
    if (t.proofs.some((p) => p.real && p.verify !== 'ok')) {
      await fetch(`/api/proofs?receivableId=${encodeURIComponent(t.receivableId)}`)
        .then((res) => res.json())
        .then((data) => {
          for (const x of data.proofs || []) {
            const p = findProof(x.receipt.event.eventId)
            if (p) Object.assign(p, x)
          }
          save()
        })
        .catch(() => {})
    }
    return delay({ cluster: 'devnet', receivableId: t.receivableId || t.proofs[0]?.receipt.event.receivableId, proofs: t.proofs }, 300)
  },
  reportDeposit(id, form) {
    const t = db.trades.find((x) => x.id === id)
    if (!(form.amount > 0) || form.amount > unpaid(t)) return fail('입금금액을 다시 확인해 주세요.')
    t.deposits.push({ id: 'd' + Date.now(), ...form, status: 'reported', reportedAt: Date.now() })
    save()
    return delay(t)
  },
}
