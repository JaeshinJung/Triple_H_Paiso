import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getAuction, getCredit, leaveAuction, placeBid } from '../api'
import TopBar from '../components/TopBar'
import { newKey, won } from '../utils'

export default function Bid() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [auction, setAuction] = useState<any>(null)
  const [credit, setCredit] = useState<any>(null)
  const [now, setNow] = useState(Date.now())
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [tieNotice, setTieNotice] = useState(false)
  const [askLeave, setAskLeave] = useState(false)
  const lastTie = useRef(null)

  // TODO: 백엔드 붙으면 웹소켓으로 교체
  useEffect(() => {
    const load = () => {
      getAuction(id).then((data) => setAuction(data))
      getCredit().then((data) => setCredit(data))
    }
    load()
    const poll = setInterval(load, 1000)
    const clock = setInterval(() => setNow(Date.now()), 250)
    return () => {
      clearInterval(poll)
      clearInterval(clock)
    }
  }, [id])

  useEffect(() => {
    if (!auction) return
    if (lastTie.current && auction.tieAt && auction.tieAt !== lastTie.current) setTieNotice(true)
    lastTie.current = auction.tieAt || 'none'
    if (auction.status === 'closed' && auction.tradeId) navigate(`/trades/${auction.tradeId}/result`, { replace: true })
  }, [auction, navigate])

  const joined = auction && auction.status === 'live' && auction.bids.some((b) => b.mine)

  // 새로고침이나 창 닫기는 브라우저 기본 경고만. 실제 취소는 서버가 접속 끊김으로 처리
  useEffect(() => {
    if (!joined) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [joined])

  if (!auction || !credit) return <div className="page"><TopBar back /></div>

  const left = auction.endsAt ? Math.max(0, Math.ceil((auction.endsAt - now) / 1000)) : 30
  const myTop = auction.bids.find((b) => b.mine && b.top)
  const need = auction.nextPrice - (myTop ? myTop.amount : 0)
  const noLimit = need > credit.available
  const live = auction.status === 'live'

  const handleBid = () => {
    setSending(true)
    setError('')
    placeBid(id, newKey())
      .then((data) => setAuction(data))
      .catch((err) => setError(err.message))
      .finally(() => setSending(false))
  }

  const handleBack = () => (joined ? setAskLeave(true) : navigate(-1))

  const handleLeave = () => {
    leaveAuction(id).then(() => navigate(-1))
  }

  return (
    <div className="page">
      <TopBar back onBack={handleBack} />
      <h1 className="title">{auction.fish} {auction.id}</h1>
      <p className="sub">{auction.boxes}상자</p>

      <div className="card center">
        <div className="muted">현재 가격</div>
        <div className="price">{won(auction.price)}</div>
      </div>

      <div className={'card center timer' + (left === 0 || !live ? ' done' : '')}>
        <div className="count">⏱ 00:{String(left).padStart(2, '0')}</div>
        <div className="muted small">
          {auction.endsAt ? '최고가 갱신 없이 30초가 지나면 경매가 종료돼요.' : '새 입찰이 들어오면 30초 카운트다운이 시작돼요.'}
        </div>
      </div>

      <h2 className="section">입찰 신청 현황</h2>
      <div className="bids">
        {auction.bids.map((b, i) => (
          <div key={b.id} className={'bid' + (b.top ? ' top' : '')}>
            <span className="rank">{b.top ? '최고가' : i + 1}</span>
            <span className="amount-row">
              <span>{b.mine ? '나' : b.name}</span>
              <span>{won(b.amount)}</span>
            </span>
          </div>
        ))}
        {auction.bids.length === 0 && <p className="sub center">아직 입찰한 사람이 없어요.</p>}
      </div>

      <div className="actions sticky">
        {error && <p className="err">{error}</p>}
        {live && !noLimit && <p className="hint">손들면 {won(auction.nextPrice)}에 입찰돼요.</p>}
        <button className="btn" disabled={!live || noLimit || sending} onClick={handleBid}>
          {noLimit ? '신용한도 초과로 입찰 신청이 불가능해요' : '입찰 손들기'}
        </button>
      </div>

      {askLeave && (
        <div className="dim">
          <div className="modal">
            <b>경매에서 나가시겠어요?</b>
            <p className="muted">나가면 이 경매에서 한 입찰이 모두 취소돼요.</p>
            <button className="btn" onClick={() => setAskLeave(false)}>계속 참여하기</button>
            <button className="btn white" onClick={handleLeave}>나가기</button>
          </div>
        </div>
      )}

      {tieNotice && (
        <div className="dim">
          <div className="modal">
            <p>
              현재 낙찰후보의 금액이 동일하여 <b>부산공동어시장</b>님이 입찰금액을 10만원 상향하였습니다.
            </p>
            <button className="btn" onClick={() => setTieNotice(false)}>확인</button>
          </div>
        </div>
      )}

      {auction.status === 'waiting' && auction.iWon && (
        <div className="dim">
          <div className="modal">
            <div className="fish">🐟</div>
            <b>최고 입찰가를 제안하셨어요.</b>
            <p className="muted">경매사가 낙찰 결과를 최종 확정하는 동안 조금만 기다려주세요.</p>
          </div>
        </div>
      )}

      {!live && !auction.iWon && (
        <div className="dim">
          <div className="modal">
            <b>경매가 끝났어요.</b>
            <p className="muted">이번 경매는 다른 분이 최고가로 입찰했어요.</p>
            <button className="btn" onClick={() => navigate('/auctions')}>다른 경매 보러가기</button>
          </div>
        </div>
      )}
    </div>
  )
}
