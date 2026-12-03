import { useEffect, useState } from 'react'
import { getAuctions } from '../api'
import TopBar from '../components/TopBar'
import { AuctionCard, SearchBar, Tabs } from '../components/ui'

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
      <h1 className="title" style={{ marginBottom: 16 }}>경매</h1>
      <SearchBar placeholder="어종, 경매번호 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      <Tabs tabs={[['live', '진행 중'], ['scheduled', '예정']]} value={tab} onChange={setTab} />
      {list.map((a) => <AuctionCard key={a.id} auction={a} />)}
      {list.length === 0 && <p className="sub">경매가 없어요.</p>}
    </div>
  )
}
