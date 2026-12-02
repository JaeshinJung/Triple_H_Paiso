import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getAuction } from '../api'
import TopBar from '../components/TopBar'
import { won } from '../utils'

export default function AuctionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [auction, setAuction] = useState<any>(null)

  useEffect(() => {
    getAuction(id).then((data) => setAuction(data))
  }, [id])

  if (!auction) return <div className="page tab"><TopBar back /></div>

  const start = new Date(auction.startAt)
  const canJoin = auction.status === 'live' && !auction.busyIn

  return (
    <div className="page tab">
      <TopBar back />
      <div className="photos">
        <div className="thumb big" style={{ backgroundImage: `url(/img/${auction.img}.jpg)` }} />
        <div className="thumb big" style={{ backgroundImage: `url(/img/${auction.img}-2.jpg)` }} />
      </div>

      <h1 className="title">{auction.fish} {auction.id}</h1>
      <p className="sub">{auction.hall}에서 현장 검품 후 입찰해 주세요.</p>

      <div className="card">
        <div className="row"><span className="label">품위 등급</span><span>{auction.grade}</span></div>
        <div className="row"><span className="label">묶음 수량</span><span>{auction.boxes}상자</span></div>
        <div className="row"><span className="label">입찰 단위</span><span>{won(auction.step)}</span></div>
        <div className="row"><span className="label">경매 시작</span><span>{String(start.getHours()).padStart(2, '0')}:{String(start.getMinutes()).padStart(2, '0')}</span></div>
        <div className="row"><span className="label">현장 위치</span><span>{auction.location}</span></div>
        <div className="row"><span className="label">시작 가격</span><span>{won(auction.startPrice)}</span></div>
      </div>

      <div className="actions">
        {auction.busyIn && <p className="notice">{auction.busyIn} 경매가 끝나야 참여할 수 있어요. 한 번에 한 경매만 참여할 수 있어요.</p>}
        <button className="btn" disabled={!canJoin} onClick={() => navigate(`/auctions/${id}/bid`)}>
          {auction.status === 'scheduled' ? '경매 시작 전이에요' : '입찰 참여하기'}
        </button>
      </div>
    </div>
  )
}
