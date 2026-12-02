import { Navigate, Route, Routes } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import TopBar from './components/TopBar'
import AuctionDetail from './pages/AuctionDetail'
import AuctionList from './pages/AuctionList'
import Bid from './pages/Bid'
import Home from './pages/Home'
import Proof from './pages/Proof'
import Result from './pages/Result'

function Todo({ title, back = false }) {
  return (
    <div className="page tab">
      <TopBar back={back} />
      <h1 className="title">{title}</h1>
    </div>
  )
}

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/login" element={<Todo title="로그인" />} />
        <Route path="/verify" element={<Todo title="휴대전화 인증" back />} />
        <Route path="/apply" element={<Todo title="자격 신청" back />} />
        <Route path="/pending" element={<Todo title="승인 대기" back />} />

        <Route element={<BottomNav />}>
          <Route path="/home" element={<Home />} />
          <Route path="/auctions" element={<AuctionList />} />
          <Route path="/auctions/:id" element={<AuctionDetail />} />
          <Route path="/trades" element={<Todo title="거래 내역" />} />
          <Route path="/trades/:id" element={<Todo title="상환 상세" back />} />
          <Route path="/me" element={<Todo title="내 정보" />} />
        </Route>

        <Route path="/auctions/:id/bid" element={<Bid />} />
        <Route path="/trades/:id/result" element={<Result />} />
        <Route path="/trades/:id/proof" element={<Proof />} />

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </div>
  )
}
