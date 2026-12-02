import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getCredit, getTrade } from '../api'
import TopBar from '../components/TopBar'
import { dueDate, fmtDate, won } from '../utils'

export default function Result() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [trade, setTrade] = useState<any>(null)
  const [credit, setCredit] = useState<any>(null)

  useEffect(() => {
    getTrade(id).then((data) => setTrade(data))
    getCredit().then((data) => setCredit(data))
  }, [id])

  if (!trade || !credit) return <div className="page"><TopBar back /></div>

  const paid = trade.deposits.filter((d) => d.status === 'confirmed').reduce((s, d) => s + d.amount, 0)

  return (
    <div className="page">
      <TopBar back />
      <h1 className="title">낙찰이 확정되었습니다!</h1>
      <p className="sub">경매사가 낙찰 결과를 최종 확정했어요.</p>

      <div className="card">
        <div className="muted">최종 낙찰 금액</div>
        <div className="price left">{won(trade.amount)}</div>
        <hr />
        <div className="row"><span className="label">항목</span><span>{trade.title}</span></div>
        <div className="row"><span className="label">거래번호</span><span>{trade.id}</span></div>
        <div className="row"><span className="label">상환기한</span><span>{fmtDate(dueDate(trade.wonAt))}</span></div>
      </div>

      <div className="card">
        <div className="muted" style={{ marginBottom: 8 }}>거래 세부내역</div>
        <div className="row"><span className="label">미상환 외상대금</span><span>{won(trade.amount - paid)}</span></div>
        <div className="row"><span className="label">입찰 예약금액</span><span>{won(credit.reserved)}</span></div>
      </div>

      <Link to={`/trades/${id}/proof`} className="text-link">거래 증빙 확인하기</Link>

      <div className="actions">
        <button className="btn" onClick={() => navigate('/trades')}>거래 목록 보기</button>
        <button className="btn white" onClick={() => navigate('/auctions')}>다른 경매 보러가기</button>
      </div>
    </div>
  )
}
