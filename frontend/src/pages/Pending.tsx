import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMe } from '../api'
import TopBar from '../components/TopBar'
import { Button } from '../components/ui'

export default function Pending() {
  const navigate = useNavigate()
  const [me, setMe] = useState<any>(null)

  useEffect(() => {
    const load = () => getMe().then((data) => setMe(data))
    load()
    const timer = setInterval(load, 1000)
    return () => clearInterval(timer)
  }, [])

  const approved = me?.status === 'approved'

  return (
    <div className="page white">
      <TopBar back profile={false} />
      <h1 className="title center">{approved ? '승인이 완료됐어요!' : '자격을 확인하고 있어요.'}</h1>
      <p className="sub center">어시장 담당자가 등록 정보를 확인하면 경매에 참여할 수 있습니다.</p>

      <div className="card steps">
        <div className="step done">본인 인증 완료</div>
        <div className="step done">자격 신청 완료</div>
        <div className={approved ? 'step done' : 'step'}>{approved ? '어시장 승인 완료' : '어시장 승인 대기'}</div>
      </div>

      <div className="actions">
        <Button disabled={!approved} onClick={() => navigate('/home', { replace: true })}>시작하기</Button>
      </div>
    </div>
  )
}
