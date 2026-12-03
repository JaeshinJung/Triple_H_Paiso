import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getAuction } from '../api'
import TopBar from '../components/TopBar'
import { Button } from '../components/ui'
import { fmtTime, wonShort } from '../utils'

export default function AuctionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [auction, setAuction] = useState<any>(null)

  useEffect(() => {
    getAuction(id).then((data) => setAuction(data))
  }, [id])

  if (!auction) return <div className="page tab"><TopBar back /></div>

  const canJoin = auction.status === 'live' && !auction.busyIn

  return (
    <div className="page tab">
      <TopBar back />
      <div className="photos">
        <div className="thumb" style={{ backgroundImage: `url(/img/${auction.img}.png)` }} />
        <div className="thumb" style={{ backgroundImage: `url(/img/${auction.img}-2.png)` }} />
      </div>

      <h1 className="title" style={{ marginTop: 16 }}>{auction.fish} {auction.id}</h1>
      <p className="sub">{auction.hall}에서 현장 검품 후 입찰해 주세요.</p>

      <div className="card info">
        <div className="row"><span className="label">품위 등급</span><span>{auction.grade}</span></div>
        <div className="row"><span className="label">묶음 수량</span><span>{auction.boxes}상자</span></div>
        <div className="row"><span className="label">입찰 단위</span><span>{auction.boxes}상자</span></div>
        <div className="row"><span className="label">경매 시작</span><span>{fmtTime(auction.startAt)}</span></div>
        <div className="row"><span className="label">현장 위치</span><span>{auction.location}</span></div>
        <div className="row"><span className="label">시작 가격</span><span>{wonShort(auction.startPrice)} (상자 당 {wonShort(auction.startPrice / auction.boxes)})</span></div>
      </div>

      <div className="actions">
        {auction.busyIn && <p className="notice">{auction.busyIn} 경매가 끝나야 참여할 수 있어요. 한 번에 한 경매만 참여할 수 있어요.</p>}
        <Button disabled={!canJoin} onClick={() => navigate(`/auctions/${id}/bid`)}>
          {auction.status === 'scheduled' ? '경매 시작 전이에요' : '입찰 참여하기'}
        </Button>
      </div>
    </div>
  )
}
