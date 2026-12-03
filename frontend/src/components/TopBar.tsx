import { useNavigate } from 'react-router-dom'

export default function TopBar({ back = false, profile = true, onBack }: { back?: boolean; profile?: boolean; onBack?: () => void }) {
  const navigate = useNavigate()
  return (
    <div className="topbar">
      <button className="back" style={{ visibility: back ? 'visible' : 'hidden' }} onClick={onBack || (() => navigate(-1))}>
        <img src="/icons/chevron-left.svg" width="24" height="24" alt="뒤로" />
      </button>
      {profile && (
        <div className="avatar">
          <img src="/img/profile.png" width="40" height="40" alt="" />
          <img className="dot" src="/icons/dot.svg" width="8" height="8" alt="" />
        </div>
      )}
    </div>
  )
}
