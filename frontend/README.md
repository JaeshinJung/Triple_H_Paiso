# fishcredit-web

부산 블록체인 해커톤 FishCredit 중도매인 앱 프론트.

## 실행

레포 맨 위에서 Windows는 `start.bat`, Mac은 `start.command` 더블클릭. Node.js 없으면 설치부터 하고, 설치돼 있으면 바로 실행됨.

Mac에서 "확인되지 않은 개발자" 경고가 뜨면 우클릭 → 열기.

직접 하려면

```
cd frontend
npm install
npm run dev
```

백엔드 없이 목업 데이터로 돌아감. 백엔드 붙일 때는 `.env.example`을 `.env`로 복사하고 `VITE_USE_MOCK=false`, `VITE_API_BASE_URL` 설정.

목업 상태는 localStorage(`fc-mock5`)에 저장됨. 주소 뒤에 `?reset` 붙이면 초기화.

## 거래 증빙

`api/proofs.js`가 거래 증빙 API를 대신 호출함 (Vercel 함수, `npm run dev`에서도 동작). 토큰은 서버에만 둠.

- 로컬: `frontend/.env.local`에 `FISHCREDIT_API_TOKEN=...`
- 배포: Vercel 프로젝트 환경변수에 `FISHCREDIT_API_TOKEN`

목업에서 새로 낙찰되거나 입금이 확인되면 Devnet에 실제로 기록됨. 토큰이 없으면 가짜 증빙으로 대신함.

## 데모

- 로그인 비밀번호 `demo1234`, 휴대폰 번호는 아무거나
- 인증번호 `1234`, 자격 신청은 3초 뒤 자동 승인
- 경매는 30초 동안 새 입찰 없으면 종료, 5초 뒤 낙찰 확정
- 입금 신고는 5초 뒤 자동 승인
- 한도 초과는 고등어 A-102에서 계속 손들면 나옴 (남은 한도 1,650만)
- 진짜 Devnet 트랜잭션은 광어 D-115 거래 증빙에서 확인

## 구조

```
api/
  proofs.js     거래 증빙 API 중계 (토큰 보관)
src/
  api.ts        API 호출 전부 여기. 목업/실서버 분기
  mock.ts       목업 데이터랑 가짜 응답
  utils.ts      금액, 날짜 포맷
  components/   TopBar, BottomNav, ui.tsx(피그마 컴포넌트)
  pages/        화면들
  styles.css
```
