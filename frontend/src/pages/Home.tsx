import { useEffect, useState } from 'react'
import { getCredit } from '../api'
import TopBar from '../components/TopBar'
import { won } from '../utils'

// 임시. 4단계에서 시안대로 다시 만듦
export default function Home() {
  const [credit, setCredit] = useState<any>(null)

  useEffect(() => {
    getCredit().then((data) => setCredit(data))
  }, [])

  return (
    <div className="page tab">
      <TopBar />
      <h1 className="title">홈</h1>
      {credit && (
        <div className="card">
          <div className="row"><span className="label">승인한도</span><span>{won(credit.limit)}</span></div>
          <div className="row"><span className="label">미상환액</span><span>{won(credit.outstanding)}</span></div>
          <div className="row"><span className="label">입찰 예약액</span><span>{won(credit.reserved)}</span></div>
          <div className="row"><span className="label">구매 가능액</span><b>{won(credit.available)}</b></div>
        </div>
      )}
    </div>
  )
}
