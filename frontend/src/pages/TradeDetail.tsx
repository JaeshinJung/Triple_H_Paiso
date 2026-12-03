import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getMe, getTrade, reportDeposit } from '../api'
import TopBar from '../components/TopBar'
import { Badge, Button, Field, Sheet, UploadBox } from '../components/ui'
import { fmtDate, tradeInfo, won } from '../utils'

export default function TradeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [trade, setTrade] = useState<any>(null)
  const [me, setMe] = useState<any>(null)
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [name, setName] = useState('')
  const [date, setDate] = useState(fmtDate(new Date()).replace(/\./g, '-'))
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getMe().then((data) => setMe(data))
    const load = () => getTrade(id).then((data) => setTrade(data))
    load()
    // 정산팀 확인 결과 반영되게 주기적으로 다시 조회
    const timer = setInterval(load, 2000)
    return () => clearInterval(timer)
  }, [id])

  if (!trade) return <div className="page"><TopBar back /></div>

  const info = tradeInfo(trade)
  const last = trade.deposits[trade.deposits.length - 1]
  const justConfirmed = last && last.reportedAt && last.status === 'confirmed' && Date.now() - last.confirmedAt < 10 * 60 * 1000

  const handleOpen = () => {
    setAmount(String(info.left))
    setName(me?.name || '')
    setError('')
    setOpen(true)
  }

  const handleSubmit = () => {
    reportDeposit(id, { amount: Number(amount), name, date })
      .then((data) => {
        setTrade(data)
        setOpen(false)
        setFile(null)
      })
      .catch((err) => setError(err.message))
  }

  return (
    <div className="page">
      <TopBar back />
      <h1 className="title">{trade.title}</h1>
      <p className="sub">{trade.id}</p>

      {info.checking > 0 && (
        <div className="banner orange">
          <b>어시장 정산팀이 확인 중이에요.</b>
          <p>입금 내역을 확인한 뒤 잔액에 반영돼요.</p>
        </div>
      )}
      {!info.checking && justConfirmed && (
        <div className="banner green">
          <b>어시장 정산팀이 입금을 확인했어요.</b>
          <p>남은 외상대금 잔액에 반영되었어요.</p>
        </div>
      )}

      <div className="card">
        <div className="label-lg">남은 외상대금</div>
        <div className="big">{won(info.left)}</div>
        <hr />
        <div className="row"><span className="label">최초 낙찰금액</span><span>{won(trade.amount)}</span></div>
        <div className="row"><span className="label">확인된 상환금액</span><span>{won(info.paid)}</span></div>
        <div className="row">
          <span className="label">최종 상환 기한</span>
          <span className={info.overdue ? 'red' : ''}>{fmtDate(info.due)}{info.overdue && ' (연체)'}</span>
        </div>
        <div className="bar"><span style={{ width: (info.paid / trade.amount) * 100 + '%' }} /></div>
        <div className="bar-caption" style={{ textAlign: 'left' }}>전체 금액의 약 {Math.round((info.paid / trade.amount) * 100)}%를 상환했어요.</div>
      </div>

      {trade.deposits.length > 0 && <h2 className="section">상환 내역</h2>}
      {[...trade.deposits].reverse().map((d) => (
        <div key={d.id} className="card deposit">
          <div className="amount">
            {won(d.amount)}
            {d.status === 'confirmed' ? <Badge status="paid">확인 완료</Badge> : <Badge status="partial">확인 중</Badge>}
          </div>
          <div className="meta">{d.date.replace(/-/g, '.')} {d.status === 'confirmed' ? '입금확인' : '입금 신고'}</div>
        </div>
      ))}

      <div className="actions fade">
        {info.left > 0 && (
          <Button disabled={info.checking > 0} onClick={handleOpen}>
            {info.checking > 0 ? '정산팀이 확인 중이에요' : '입금 내역 제출하기'}
          </Button>
        )}
        <Button secondary onClick={() => navigate(`/trades/${id}/proof`)}>거래 증빙 확인하기</Button>
      </div>

      {open && (
        <Sheet title="입금 정보를 알려주세요" sub="은행에서 직접 송금한 뒤 입력해주세요." onClose={() => setOpen(false)}>
          <Field label="입금금액">
            <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <Field label="입금자명">
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="입금일">
            <div className="date-input">
              <span>{date.replace(/-/g, '.')}</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </Field>
          <UploadBox file={file} onFile={setFile} label="입금 증빙 첨부(선택)" doneLabel="입금 증빙이 첨부되었습니다!" />
          {error && <p className="err">{error}</p>}
          <Button disabled={!amount || !name || !date} onClick={handleSubmit}>정산팀에 제출하기</Button>
        </Sheet>
      )}
    </div>
  )
}
