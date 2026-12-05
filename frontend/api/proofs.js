// 거래 증빙 API 중계. 토큰은 서버 환경변수에만 둠
import { createHmac } from 'node:crypto'

const base = () => process.env.FISHCREDIT_BASE_URL || 'https://13.54.45.94'

function call(path, body = null) {
  return fetch(base() + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${process.env.FISHCREDIT_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
}

const verifyText = { 200: 'ok', 404: 'not_found', 422: 'mismatch' }

export default async function handler(req, res) {
  if (!process.env.FISHCREDIT_API_TOKEN) return res.status(503).json({ error: 'no token' })

  try {
    if (req.method === 'POST') {
      const e = req.body?.event || {}
      // 데모 앱이 만든 거래만 받음
      const ok =
        /^piso-[\w-]{1,60}$/.test(e.receivableId) &&
        e.eventId === `${e.receivableId}-${e.sequence}` &&
        Number.isInteger(e.sequence) && e.sequence > 0 &&
        ['AWARD_CONFIRMED', 'REPAYMENT_CONFIRMED'].includes(e.type) &&
        /^\d{1,12}$/.test(e.amountKrw) && /^\d{1,12}$/.test(e.balanceAfterKrw) &&
        /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(e.confirmedAt)
      if (!ok) return res.status(400).json({ error: 'bad event' })

      const event = {
        eventId: e.eventId, receivableId: e.receivableId, type: e.type, sequence: e.sequence,
        confirmedAt: e.confirmedAt, amountKrw: e.amountKrw, balanceAfterKrw: e.balanceAfterKrw,
      }
      // 재시도 때 같은 salt가 나와야 해서 eventId로 만듦
      const salt = createHmac('sha256', process.env.FISHCREDIT_API_TOKEN).update(e.eventId).digest('hex')
      const r = await call('/v1/events', { schemaVersion: 1, event, salt })
      return res.status(r.status).json({ status: r.status })
    }

    const id = String(req.query.receivableId || '')
    if (!id) return res.status(400).json({ error: 'receivableId' })
    const r = await call(`/v1/receivables/${encodeURIComponent(id)}/proofs`)
    if (!r.ok) return res.status(r.status).json({ error: 'proofs' })
    const data = await r.json()

    const proofs = await Promise.all(
      (data.proofs || []).map(async (p) => {
        const v = await call('/v1/proofs/verify', p.receipt)
        const body = v.ok ? await v.json() : {}
        const verify = v.ok ? (body.verified ? 'ok' : 'mismatch') : verifyText[v.status] || 'unavailable'
        return { receipt: p.receipt, slot: p.slot, memo: p.memo, status: 'finalized', verify }
      }),
    )
    res.status(200).json({ cluster: data.cluster, receivableId: id, proofs })
  } catch (err) {
    res.status(502).json({ error: 'proof api' })
  }
}
