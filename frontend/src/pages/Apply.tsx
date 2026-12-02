import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { applyQualification, getMe } from '../api'
import TopBar from '../components/TopBar'

export default function Apply() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [market, setMarket] = useState('부산공동어시장')
  const [regNo, setRegNo] = useState('')
  const [file, setFile] = useState(null)

  useEffect(() => {
    getMe().then((data) => data && setName(data.name))
  }, [])

  const handleSubmit = () => {
    // TODO: 백엔드 붙으면 등록증 파일 업로드
    applyQualification({ name, market, regNo }).then(() => navigate('/pending'))
  }

  return (
    <div className="page">
      <TopBar back />
      <h1 className="title center">중도매인 자격을 확인할게요.</h1>

      <div className="field" style={{ marginTop: 24 }}>
        <label>이름</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label>소속 어시장</label>
        <select value={market} onChange={(e) => setMarket(e.target.value)}>
          <option>부산공동어시장</option>
        </select>
      </div>
      <div className="field">
        <label>중도매인 등록번호</label>
        <input inputMode="numeric" value={regNo} onChange={(e) => setRegNo(e.target.value)} placeholder="12345678" />
      </div>

      <label className="upload">
        <input type="file" hidden onChange={(e) => setFile(e.target.files[0])} />
        {file ? <>✓ 중도매인 등록증이 첨부되었습니다!</> : <>⇪<br />중도매인 등록증 첨부</>}
      </label>

      <div className="actions">
        <button className="btn" disabled={!name || !regNo} onClick={handleSubmit}>확인 요청하기</button>
      </div>
    </div>
  )
}
