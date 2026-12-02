import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAuctions } from '../api'
import TopBar from '../components/TopBar'

export default function AuctionList() {
  const [auctions, setAuctions] = useState([])
  const [tab, setTab] = useState('live')
  const [q, setQ] = useState('')

  useEffect(() => {
    getAuctions().then((data) => setAuctions(data))
  }, [])

  const list = auctions
    .filter((a) => (tab === 'live' ? a.status === 'live' || a.status === 'waiting' : a.status === 'scheduled'))
    .filter((a) => !q || a.fish.includes(q) || a.id.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="page tab">
      <TopBar />
      <h1 className="title">경매</h1>

      <div className="search">
        <input placeholder="어종, 경매번호 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <span>⌕</span>
      </div>

      <div className="tabs">
        <button className={tab === 'live' ? 'on' : ''} onClick={() => setTab('live')}>진행 중</button>
        <button className={tab === 'scheduled' ? 'on' : ''} onClick={() => setTab('scheduled')}>예정</button>
      </div>

      {list.map((a) => (
        <Link key={a.id} to={`/auctions/${a.id}`} className="card auction-card">
          <div className="auction-card-head">
            <span>경매번호 {a.id}</span>
            <span>›</span>
          </div>
          <div className="auction-card-body">
            <div className="thumb" style={{ backgroundImage: `url(/img/${a.img}.jpg)` }} />
            <div>
              <div>
                {a.fish}{' '}
                {a.status === 'scheduled' ? <span className="badge gray">예정</span> : <span className="badge green">진행 중</span>}
              </div>
              <div className="muted">{a.boxes} 상자 / {a.hall}</div>
              <u>경매 상세보기</u>
            </div>
          </div>
        </Link>
      ))}
      {list.length === 0 && <p className="sub">경매가 없어요.</p>}
    </div>
  )
}
