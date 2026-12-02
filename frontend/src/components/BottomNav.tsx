import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/home', label: '홈', icon: '⌂' },
  { to: '/auctions', label: '경매', icon: '⚖' },
  { to: '/trades', label: '거래내역', icon: '▤' },
  { to: '/me', label: '내정보', icon: '◯' },
]

export default function BottomNav() {
  return (
    <>
      <Outlet />
      <nav className="nav">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="icon">{t.icon}</span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
