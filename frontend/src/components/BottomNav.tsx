import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/home', label: '홈', icon: 'home' },
  { to: '/auctions', label: '경매', icon: 'auction' },
  { to: '/trades', label: '거래내역', icon: 'shop' },
  { to: '/me', label: '내정보', icon: 'my' },
]

export default function BottomNav() {
  return (
    <>
      <Outlet />
      <nav className="nav">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            {({ isActive }) => (
              <>
                <span className="icon"><img src={`/icons/nav-${t.icon}${isActive ? '-on' : ''}.svg`} alt="" /></span>
                {t.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
