import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { getProofs, getTrade } from '../api'
import TopBar from '../components/TopBar'
import { explorerUrl, short } from '../utils'

const verifyText = {
  ok: '증빙 원본 일치',
  not_found: '최종 확정 기록 미확인',
  mismatch: '증빙 검증 실패',
  unavailable: '검증 일시 지연',
}

function eventLabel(e) {
  if (e.type === 'AWARD_CONFIRMED') return '낙찰 확정'
  return e.balanceAfterKrw === '0' ? '완납 확정' : '부분상환 확정'
}

export default function Proof() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const [trade, setTrade] = useState<any>(null)
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    getTrade(id).then((res) => setTrade(res))
    const load = () => getProofs(id).then((res) => setData(res))
    load()
    // 기록 중이면 확정될 때까지 다시 조회
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [id])

  if (!trade || !data) return <div className="page"><TopBar back /></div>

  const eventId = params.get('event')
  const p = eventId ? data.proofs.find((x) => x.receipt.event.eventId === eventId) : data.proofs[data.proofs.length - 1]

  if (!p) {
    return (
      <div className="page">
        <TopBar back />
        <h1 className="title">거래 증빙</h1>
        <p className="sub">{trade.title} · 아직 Solana에 기록된 증빙이 없어요.</p>
      </div>
    )
  }

  const e = p.receipt.event
  const hash = (p.memo.match(/([0-9a-f]{64})\s*$/) || [])[1] || ''
  const pending = p.status !== 'finalized'

  return (
    <div className="page">
      <TopBar back />
      <h1 className="title">{eventLabel(e)}</h1>
      <p className="sub">{trade.title} · Solana Devnet</p>

      <div className="card checks">
        <div className={pending ? 'check wait' : 'check'}>{pending ? 'Solana 기록 중' : 'Solana 최종확정'}</div>
        {!pending && <div className={p.verify === 'ok' ? 'check' : 'check fail'}>{verifyText[p.verify] || '증빙 확인 중'}</div>}
      </div>

      <div className="card memo">
        <div className="label-lg">온체인 메모</div>
        <div className="row"><span className="label">이벤트</span><span>{eventLabel(e)}</span></div>
        <div className="row"><span className="label">거래 내 순번</span><span>{e.sequence}</span></div>
        <div className="row"><span className="label">증빙해시</span><span className="mono">{hash ? short(hash) : '-'}</span></div>
      </div>

      <div className="card">
        <div className="row"><span className="label">트랜잭션 ID</span><span className="mono">{p.receipt.transactionId ? short(p.receipt.transactionId) : '-'}</span></div>
      </div>

      {data.proofs.length > 1 && (
        <div className="seq">
          {data.proofs.map((x) => (
            <a key={x.receipt.event.eventId} href={`?event=${x.receipt.event.eventId}`} className={x === p ? 'on' : ''}>
              {x.receipt.event.sequence}. {eventLabel(x.receipt.event)}
            </a>
          ))}
        </div>
      )}

      <div className="actions fade">
        <a
          className={pending ? 'btn disabled' : 'btn'}
          href={pending ? undefined : explorerUrl(p.receipt.transactionId)}
          target="_blank"
          rel="noreferrer"
        >
          Solana Explorer에서 기록 보기
        </a>
      </div>
    </div>
  )
}
