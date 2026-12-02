import { useNavigate } from 'react-router-dom'

export default function TopBar({ back = false }: { back?: boolean }) {
  const navigate = useNavigate()
  return (
    <div className="topbar">
      {back ? <button className="back" onClick={() => navigate(-1)}>‹</button> : <span />}
      <div className="avatar">김</div>
    </div>
  )
}
