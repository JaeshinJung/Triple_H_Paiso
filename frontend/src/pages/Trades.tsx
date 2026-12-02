import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTrades } from '../api'
import TopBar from '../components/TopBar'
import { fmtDate, tradeInfo, won } from '../utils'

export default function Trades() {
  const [trades, setTrades] = useState([])
  const [tab, setTab] = useState('all')

  useEffect(() => {
    getTrades().then((data) => setTrades(data.map((t) => ({ ...t, info: tradeInfo(t) }))))
  }, [])

  const totalLeft = trades.reduce((s, t) => s + t.info.left, 0)
  const overdue = trades.filter((t) => t.info.overdue).reduce((s, t) => s + t.info.left, 0)
  const checking = trades.reduce((s, t) => s + t.info.checking, 0)

  const list = trades.filter((t) => (tab === 'all' ? true : tab === 'unpaid' ? t.info.left > 0 : t.info.left === 0))

  return (
    <div className="page tab">
      <TopBar />
      <h1 className="title">거래 내역</h1>
      <p className="sub">경매사가 최종 확정한 낙찰 거래예요.</p>

      <div className="card">
        <div className="label-lg">전체 남은 외상대금</div>
        <div className="price left">{won(totalLeft)}</div>
        <hr />
        <div className="row"><span className="label">연체금액</span><span className={overdue ? 'red' : ''}>{won(overdue)}</span></div>
        <div className="row"><span className="label">입금 확인 중</span><span>{won(checking)}</span></div>
      </div>

      <div className="tabs">
        <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>전체</button>
        <button className={tab === 'unpaid' ? 'on' : ''} onClick={() => setTab('unpaid')}>미상환</button>
        <button className={tab === 'paid' ? 'on' : ''} onClick={() => setTab('paid')}>완납</button>
      </div>

      {list.map((t) => (
        <Link key={t.id} to={`/trades/${t.id}`} className="card trade-card">
          <div className="auction-card-head">
            <span>{t.title} <span className={'badge ' + t.info.badge[1]}>{t.info.badge[0]}</span></span>
            <span>›</span>
          </div>
          <div className="trade-amount">
            {t.info.paid > 0 && t.info.left > 0 ? '남은 외상대금' : '외상대금'} {won(t.info.left)}
          </div>
          <div className="muted">상환기한 {fmtDate(t.info.due)}</div>
        </Link>
      ))}
    </div>
  )
}
