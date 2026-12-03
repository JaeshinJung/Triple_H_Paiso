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
    <div className="page white auth">
      <TopBar back profile={false} />
      <div className="head">
        <h1>{approved ? '자격 확인이 완료되었어요!' : '자격을 확인하고 있어요.'}</h1>
        {approved
          ? <p>등록 정보 확인이 완료되었어요.<br />경매에 자유롭게 참여하세요!</p>
          : <p>어시장 담당자가 등록 정보를 확인하고 있어요.<br />잠시만 기다려 주세요.</p>}
      </div>

      <div className="card steps">
        <div className="step done">본인 인증 완료</div>
        <div className="step done">자격 신청 완료</div>
        <div className={approved ? 'step done' : 'step'}>{approved ? '어시장 승인 완료' : '어시장 승인 대기'}</div>
      </div>

      <div className="actions fade">
        <Button disabled={!approved} onClick={() => navigate('/home', { replace: true })}>시작하기</Button>
      </div>
    </div>
  )
}
