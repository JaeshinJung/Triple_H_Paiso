import axios from 'axios'
import { mock, resetMock } from './mock'

const useMock = import.meta.env.VITE_USE_MOCK !== 'false'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
})

const get = (url) => http.get(url).then((res) => res.data)
const post = (url, data?, headers?) => http.post(url, data, { headers }).then((res) => res.data)

// TODO: 백엔드 스펙 나오면 경로 맞추기
export const login = (phone, password) => (useMock ? mock.login(phone, password) : post('/auth/login', { phone, password }))
export const sendCode = (phone) => (useMock ? mock.sendCode() : post('/auth/code', { phone }))
export const verifyCode = (phone, code) => (useMock ? mock.verifyCode(code) : post('/auth/code/verify', { phone, code }))
export const applyQualification = (form) => (useMock ? mock.apply(form) : post('/me/qualification', form))
export const logout = () => (useMock ? mock.logout() : post('/auth/logout'))
// 시연용. 폰 홈 화면 앱은 주소창이 없어서 ?reset을 못 붙임
export const resetDemo = () => resetMock()
export const getMe = () => (useMock ? mock.me() : get('/me'))
export const getCredit = () => (useMock ? mock.credit() : get('/me/credit'))

export const getAuctions = () => (useMock ? mock.auctions() : get('/auctions'))
export const getAuction = (id) => (useMock ? mock.auction(id) : get(`/auctions/${id}`))
export const placeBid = (id, key) =>
  useMock ? mock.bid(id, key) : post(`/auctions/${id}/bids`, null, { 'Idempotency-Key': key })
// 입찰 중 나가면 내 입찰 취소
export const leaveAuction = (id) => (useMock ? mock.leave(id) : post(`/auctions/${id}/leave`))

export const getTrades = () => (useMock ? mock.trades() : get('/trades'))
export const getTrade = (id) => (useMock ? mock.trade(id) : get(`/trades/${id}`))
// 증빙 API는 백엔드가 토큰 들고 호출. 프론트는 백엔드 결과만 받음
export const getProofs = (id) => (useMock ? mock.proofs(id) : get(`/trades/${id}/proofs`))
export const reportDeposit = (id, form) => (useMock ? mock.reportDeposit(id, form) : post(`/trades/${id}/deposits`, form))
