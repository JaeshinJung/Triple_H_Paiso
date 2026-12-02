import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAuctions, getCredit, getMe, getTrades } from '../api'
import TopBar from '../components/TopBar'
import { dueDate, fmtDate, fmtMD, won, wonShort } from '../utils'

export default function Home() {
  const navigate = useNavigate()
  const [me, setMe] = useState<any>(null)
  const [credit, setCredit] = useState<any>(null)
  const [auctions, setAuctions] = useState([])
  const [trades, setTrades] = useState([])

  useEffect(() => {
    getMe().then((data) => setMe(data))
    getCredit().then((data) => setCredit(data))
    getAuctions().then((data) => setAuctions(data.filter((a) => a.status === 'live')))
    getTrades().then((data) => setTrades(data))
  }, [])

  const today = fmtDate(new Date())

  const unpaid = trades
    .map((t) => ({
      ...t,
      left: t.amount - t.deposits.filter((d) => d.status === 'confirmed').reduce((s, d) => s + d.amount, 0),
      due: dueDate(t.wonAt),
    }))
    .filter((t) => t.left > 0)
    .sort((a, b) => a.due.getTime() - b.due.getTime())
  const overdue = unpaid.filter((t) => fmtDate(t.due) < today)
  const soon = unpaid.filter((t) => fmtDate(t.due) >= today).slice(0, 3)

  return (
    <div className="page tab">
      <TopBar />
      <h1 className="title hello">
        {me && <>{me.name}님,<br /></>}
        안녕하세요!
      </h1>

      {credit && (
        <div className="card">
          <div className="label-lg">나의 남은 신용한도</div>
          <div className="price left">{won(credit.available)}</div>
          <div className="bar">
            <span style={{ width: (credit.repaid / credit.limit) * 100 + '%' }} />
            <span className="unpaid" style={{ width: (credit.outstanding / credit.limit) * 100 + '%' }} />
          </div>
          <div className="bar-caption">
            총 승인한도(~{fmtDate(credit.limitUntil)}) <b>{wonShort(credit.limit)}</b>
          </div>
          <hr />
          <div className="row"><span className="label">미상환 외상대금</span><span>{wonShort(credit.outstanding)}</span></div>
          <div className="row"><span className="label">상환 완료 금액</span><span>{wonShort(credit.repaid)}</span></div>
        </div>
      )}

      <button className="btn" onClick={() => navigate('/trades')}>내 거래 내역 자세히 보기</button>

      <div className="section-head">
        <h2>진행중인 경매</h2>
        <Link to="/auctions">전체보기</Link>
      </div>
      <div className="hscroll">
        {auctions.map((a) => (
          <Link key={a.id} to={`/auctions/${a.id}`} className="card mini-auction">
            <div className="thumb" style={{ backgroundImage: `url(/img/${a.img}.jpg)` }} />
            <div>
              <div>{a.fish} <span className="badge green">진행 중</span></div>
              <div className="muted">{a.boxes} 상자 / {a.hall}</div>
              <u>경매 상세보기</u>
            </div>
          </Link>
        ))}
        {auctions.length === 0 && <p className="sub">진행 중인 경매가 없어요.</p>}
      </div>

      <div className="section-head">
        <h2>오늘 확인할 내용</h2>
      </div>
      <div className="card">
        <div className="label-lg">곧 갚아야 할 외상대금</div>
        {soon.map((t) => (
          <Link key={t.id} to={`/trades/${t.id}`} className="due-row">
            <span className="circle">✓</span>
            <b>{wonShort(t.left)}</b>
            <span className="muted">{t.title} {fmtMD(t.due)}까지</span>
          </Link>
        ))}
        {soon.length === 0 && <p className="muted">곧 갚아야 할 외상대금이 없어요.</p>}
        <hr />
        <div className="label-lg">연체중인 거래</div>
        {overdue.map((t) => (
          <Link key={t.id} to={`/trades/${t.id}`} className="due-row overdue">
            <span className="circle">!</span>
            <b>{wonShort(t.left)}</b>
            <span className="muted">{t.title} {fmtMD(t.due)} 기한</span>
          </Link>
        ))}
        {overdue.length === 0 && <p className="muted">연체중인 거래가 없어요.</p>}
      </div>
    </div>
  )
}
