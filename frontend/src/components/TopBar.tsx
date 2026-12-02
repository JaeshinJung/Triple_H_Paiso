import { useNavigate } from 'react-router-dom'

export default function TopBar({ back = false, onBack }: { back?: boolean; onBack?: () => void }) {
  const navigate = useNavigate()
  return (
    <div className="topbar">
      {back ? <button className="back" onClick={onBack || (() => navigate(-1))}>‹</button> : <span />}
      <div className="avatar">김</div>
    </div>
  )
}
