import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api'
import { Button, Field, FishIcon } from '../components/ui'

export default function Login() {
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleLogin = () => {
    setError('')
    login(phone, password)
      .then((user) => navigate(user.status === 'approved' ? '/home' : '/verify'))
      .catch((err) => setError(err.message))
  }

  return (
    <div className="page white login">
      <div className="hero">
        <FishIcon />
        <h1>안녕하세요!<br />부산공동어시장 거래를<br />시작해볼까요?</h1>
        <p>등록된 중도매인만 이용할 수 있어요.</p>
      </div>

      <div className="fields">
        <Field label="휴대전화 번호">
          <input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="010-1234-5678" />
        </Field>
        <Field label="비밀번호">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="err">{error}</p>}
      </div>

      <p className="links">
        비밀번호를 잊으셨나요? <u>비밀번호 찾기</u>
        <br />
        <u>신규 가입하기</u>
      </p>

      <div>
        <Button disabled={!phone || !password} onClick={handleLogin}>로그인</Button>
        <p className="demo">데모 비밀번호 demo1234</p>
      </div>

      <p className="center label-lg">간편 로그인</p>
      <div className="social">
        <img src="/icons/kakao.svg" width="64" height="64" alt="카카오" />
        <img src="/icons/naver.svg" width="64" height="64" alt="네이버" />
        <span className="google">
          <img src="/icons/google-bg.svg" width="64" height="64" alt="구글" />
          <img className="g" src="/img/google.png" alt="" />
        </span>
      </div>
    </div>
  )
}
