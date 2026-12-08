import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMe, logout, resetDemo } from '../api'
import TopBar from '../components/TopBar'
import { Button } from '../components/ui'

export default function Me() {
  const navigate = useNavigate()
  const [me, setMe] = useState<any>(null)

  useEffect(() => {
    getMe().then((data) => setMe(data))
  }, [])

  return (
    <div className="page tab">
      <TopBar />
      <h1 className="title">내 정보</h1>
      {me && (
        <div className="card">
          <div className="row"><span className="label">이름</span><span>{me.name}</span></div>
          <div className="row"><span className="label">휴대전화</span><span>{me.phone}</span></div>
          <div className="row"><span className="label">소속</span><span>{me.market}</span></div>
          <div className="row"><span className="label">등록번호</span><span>{me.regNo}</span></div>
        </div>
      )}
      <Button secondary onClick={() => logout().then(() => navigate('/login', { replace: true }))}>로그아웃</Button>
      <Button secondary onClick={() => { resetDemo(); navigate('/login', { replace: true }) }}>시연 데이터 초기화</Button>
    </div>
  )
}
