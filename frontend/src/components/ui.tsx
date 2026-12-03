// 피그마 컴포넌트(button large/small, secondarybutton, status-badge, field, auction-card,
// transaction-card, tab-list/filter, search-bar, upload-box, popup, modal) 대응
import { Link } from 'react-router-dom'

export function Button({ children, small = false, secondary = false, ...props }: any) {
  const cls = ['btn', small && 'small', secondary && 'secondary', props.className].filter(Boolean).join(' ')
  return <button {...props} className={cls}>{children}</button>
}

const badgeLabel = { ongoing: '진행 중', paid: '완납', overdue: '미납', partial: '부분 상환', scheduled: '예정' }

export function Badge({ status, children }: { status: string; children?: any }) {
  return <span className={'badge ' + status}>{children || badgeLabel[status]}</span>
}

export function Field({ label, children }: { label: string; children: any }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Chevron() {
  return <img className="chevron" src="/icons/chevron-card.svg" width="16" height="16" alt="" />
}

export function AuctionCard({ auction, compact = false }: { auction: any; compact?: boolean }) {
  return (
    <Link to={`/auctions/${auction.id}`} className={'card list-card' + (compact ? ' compact' : '')}>
      {!compact && (
        <div className="card-head">
          <span>경매번호 {auction.id}</span>
          <Chevron />
        </div>
      )}
      <div className="auction-body">
        <div className="thumb" style={{ backgroundImage: `url(/img/${auction.img}.png)` }} />
        <div className="auction-info">
          <div className="auction-title">
            <span>{auction.fish}</span>
            <Badge status={auction.status === 'scheduled' ? 'scheduled' : 'ongoing'} />
          </div>
          <div className="meta">{auction.boxes} 상자 / {auction.hall}</div>
          <u className="link">경매 상세보기</u>
        </div>
      </div>
    </Link>
  )
}

export function TransactionCard({ to, title, status, label, amount, due }: any) {
  return (
    <Link to={to} className="card list-card">
      <div className="card-head">
        <span className="title-row">
          {title}
          <Badge status={status}>{label}</Badge>
        </span>
        <Chevron />
      </div>
      <div>
        <div className="amount">{amount}</div>
        <div className="meta">{due}</div>
      </div>
    </Link>
  )
}

export function Tabs({ tabs, value, onChange }: { tabs: string[][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="tabs">
      {tabs.map(([key, label]) => (
        <button key={key} className={value === key ? 'on' : ''} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  )
}

export function SearchBar({ value, onChange, placeholder }: any) {
  return (
    <div className="search">
      <input value={value} onChange={onChange} placeholder={placeholder} />
      <img src="/icons/search.svg" width="24" height="24" alt="" />
    </div>
  )
}

export function UploadBox({ file, onFile, label, doneLabel }: any) {
  return (
    <label className="upload">
      <input type="file" hidden onChange={(e) => onFile(e.target.files[0])} />
      <img src={file ? '/icons/check.svg' : '/icons/upload.svg'} width="24" height="24" alt="" />
      <span>{file ? doneLabel : label}</span>
    </label>
  )
}

export function FishIcon() {
  return (
    <div className="fish-icon">
      <img src="/img/fish-icon.png" alt="" />
    </div>
  )
}

export function Popup({ fish = false, title, children }: any) {
  return (
    <div className="dim">
      <div className="popup">
        {fish && <FishIcon />}
        <div className="popup-text">
          <p className="popup-title">{title}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

export function Sheet({ title, sub, onClose, children }: any) {
  return (
    <div className="dim sheet-dim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="handlebar" />
        <h2>{title}</h2>
        <p className="sheet-sub">{sub}</p>
        {children}
      </div>
    </div>
  )
}
