import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMe, sendCode, verifyCode } from '../api'
import TopBar from '../components/TopBar'
import { Button } from '../components/ui'

export default function Verify() {
  const navigate = useNavigate()
  const [me, setMe] = useState<any>(null)
  const [code, setCode] = useState(['', '', '', ''])
  const [left, setLeft] = useState(180)
  const [error, setError] = useState('')
  const inputs = useRef([])

  useEffect(() => {
    getMe().then((data) => {
      setMe(data)
      if (data) sendCode(data.phone)
    })
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleChange = (i, v) => {
    const next = [...code]
    next[i] = v.replace(/\D/g, '').slice(-1)
    setCode(next)
    if (next[i] && i < 3) inputs.current[i + 1].focus()
  }

  const handleResend = () => {
    sendCode(me.phone)
    setLeft(180)
    setCode(['', '', '', ''])
    setError('')
  }

  const handleVerify = () => {
    verifyCode(me.phone, code.join(''))
      .then(() => navigate('/apply'))
      .catch((err) => setError(err.message))
  }

  return (
    <div className="page white auth">
      <TopBar back profile={false} />
      <div className="head">
        <h1>인증번호를 입력해 주세요.</h1>
        <p>{me?.phone}로 인증번호를 보냈어요.</p>
      </div>

      <div className="code-boxes">
        {code.map((c, i) => (
          <input key={i} ref={(el) => { inputs.current[i] = el }} inputMode="numeric" value={c} onChange={(e) => handleChange(i, e.target.value)} />
        ))}
      </div>
      <div className="code-meta">
        <span className="red">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</span>
        <u onClick={handleResend}>다시보내기</u>
      </div>
      {left === 0 && <p className="err">인증 시간이 지났어요. 다시 보내주세요.</p>}
      {error && <p className="err">{error}</p>}
      <p className="demo">데모 인증번호 1234</p>

      <div className="actions fade">
        <Button disabled={code.join('').length < 4 || left === 0} onClick={handleVerify}>인증하기</Button>
      </div>
    </div>
  )
}
