import { useEffect, useState } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { getMe } from './api'
import BottomNav from './components/BottomNav'
import Apply from './pages/Apply'
import AuctionDetail from './pages/AuctionDetail'
import AuctionList from './pages/AuctionList'
import Bid from './pages/Bid'
import Home from './pages/Home'
import Login from './pages/Login'
import Me from './pages/Me'
import Pending from './pages/Pending'
import Proof from './pages/Proof'
import Result from './pages/Result'
import TradeDetail from './pages/TradeDetail'
import Trades from './pages/Trades'
import Verify from './pages/Verify'

function RequireAuth() {
  const [me, setMe] = useState<any>(undefined)

  useEffect(() => {
    getMe().then((data) => setMe(data))
  }, [])

  if (me === undefined) return null
  if (!me) return <Navigate to="/login" replace />
  if (me.status === 'none') return <Navigate to="/verify" replace />
  if (me.status !== 'approved') return <Navigate to="/pending" replace />
  return <Outlet />
}

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/apply" element={<Apply />} />
        <Route path="/pending" element={<Pending />} />

        <Route element={<RequireAuth />}>
          <Route element={<BottomNav />}>
            <Route path="/home" element={<Home />} />
            <Route path="/auctions" element={<AuctionList />} />
            <Route path="/auctions/:id" element={<AuctionDetail />} />
            <Route path="/trades" element={<Trades />} />
            <Route path="/me" element={<Me />} />
          </Route>

          <Route path="/auctions/:id/bid" element={<Bid />} />
          <Route path="/trades/:id" element={<TradeDetail />} />
          <Route path="/trades/:id/result" element={<Result />} />
          <Route path="/trades/:id/proof" element={<Proof />} />
        </Route>

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </div>
  )
}
