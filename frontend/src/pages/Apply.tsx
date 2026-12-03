import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { applyQualification, getMe } from '../api'
import TopBar from '../components/TopBar'
import { Button, Field, UploadBox } from '../components/ui'

export default function Apply() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [regNo, setRegNo] = useState('')
  const [file, setFile] = useState(null)

  useEffect(() => {
    getMe().then((data) => data && setName(data.name))
  }, [])

  const handleSubmit = () => {
    // TODO: 백엔드 붙으면 등록증 파일 업로드
    applyQualification({ name, market: '부산공동어시장', regNo }).then(() => navigate('/pending'))
  }

  return (
    <div className="page white auth">
      <TopBar back profile={false} />
      <div className="head">
        <h1>중도매인 자격을 확인할게요.</h1>
      </div>

      <div className="fields">
      <Field label="이름">
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="중도매인 등록번호">
        <input inputMode="numeric" value={regNo} onChange={(e) => setRegNo(e.target.value)} placeholder="12345678" />
      </Field>
      </div>

      <UploadBox file={file} onFile={setFile} label="중도매인 등록증 첨부" doneLabel="중도매인 등록증이 첨부되었습니다!" />

      <div className="actions fade">
        <Button disabled={!name || !regNo} onClick={handleSubmit}>확인 요청하기</Button>
      </div>
    </div>
  )
}
