import { useEffect, useState } from 'react'
import { getTrades } from '../api'
import TopBar from '../components/TopBar'
import { Tabs, TransactionCard } from '../components/ui'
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
      <p className="sub">경매사가 낙찰 결과를 최종 확정했어요.</p>

      <div className="card">
        <div className="label-lg">전체 남은 외상대금</div>
        <div className="big">{won(totalLeft)}</div>
        <hr />
        <div className="row"><span className="label">연체금액</span><span className={overdue ? 'red' : ''}>{won(overdue)}</span></div>
        <div className="row"><span className="label">입금 확인 중</span><span>{won(checking)}</span></div>
      </div>

      <Tabs tabs={[['all', '전체'], ['unpaid', '미상환'], ['paid', '완납']]} value={tab} onChange={setTab} />

      {list.map((t) => (
        <TransactionCard
          key={t.id}
          to={`/trades/${t.id}`}
          title={t.title}
          status={t.info.badge[0]}
          label={t.info.badge[1]}
          amount={`${t.info.paid > 0 && t.info.left > 0 ? '남은 외상대금' : '외상대금'} ${won(t.info.left)}`}
          due={`상환기한 ${fmtDate(t.info.due)}`}
        />
      ))}
    </div>
  )
}
