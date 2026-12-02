import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api'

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
    <div className="page">
      <div className="hero">
        <img src="/fish.svg" alt="" width="52" />
        <h1>안녕하세요!<br />부산공동어시장 거래를<br />시작해볼까요?</h1>
        <p className="sub">등록된 중도매인만 이용할 수 있습니다.</p>
      </div>

      <div className="field">
        <label>휴대전화 번호</label>
        <input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="010-1234-5678" />
      </div>
      <div className="field">
        <label>비밀번호</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="err">{error}</p>}
      </div>

      <p className="links">
        비밀번호를 잊으셨나요? <u>비밀번호 찾기</u>
        <br />
        <u>신규 가입하기</u>
      </p>

      <button className="btn" disabled={!phone || !password} onClick={handleLogin}>로그인</button>
      <p className="demo">데모 비밀번호 demo1234</p>

      <p className="center muted" style={{ marginTop: 24 }}>간편 로그인</p>
      <div className="social">
        <span className="kakao">TALK</span>
        <span className="naver">N</span>
        <span className="google">G</span>
      </div>
    </div>
  )
}
