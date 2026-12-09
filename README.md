# 파이소 (Paiso) · FishCredit

부산 블록체인 해커톤에 낸 중도매인용 앱이다. 수산물 경매에서 외상으로 낙찰받은 거래를 Solana Devnet에 기록해 둔다.

중도매인은 앱으로 경매에 들어가 손들기로 입찰하고, 자기 한도 안에서 외상으로 낙찰받는다. 낙찰이 확정되거나 입금이 확인될 때마다 그 기록의 해시가 메모 트랜잭션으로 올라간다. 앱의 거래 증빙 화면에서 원본과 체인 기록이 일치하는지 볼 수 있고, Explorer 링크로 트랜잭션을 직접 열어볼 수도 있다.

- 라이브 데모: https://triple-h-piso.vercel.app (휴대폰에서 열면 앱처럼 동작)
- 데모 영상: https://youtu.be/hYnP5Aq6YpQ
- 증빙 예시 (Devnet)
  - 낙찰: https://explorer.solana.com/tx/329gt54PtwR35C1dunR9y8vd1pakJ4jjVkxhgnWmBBWKjSj3G3McocNVg6owe2vNtZVB3HhLLFBvbQ9t4TacBJ2G?cluster=devnet
  - 완납: https://explorer.solana.com/tx/5uW3vGmHpuVPKHsKYULMK9rPNovb4CkC5PKWRBQ6V6KDcLKoeCZr4izhgoEA3rNJX9DXWagSMnrdXYqTW5Zi1yTt?cluster=devnet

## 구조

```
frontend/         중도매인 앱 (React, Vite). Vercel에 배포
  api/proofs.js   증빙 API 중계. 토큰은 서버에만 두고 이벤트별 salt를 만들어 넘김
solana/           증빙 API 서버. 이벤트를 큐에 넣고 SPL Memo로 Devnet에 기록, 검증
```

## 증빙 흐름

1. 앱에서 낙찰이나 입금이 확정되면 `frontend/api/proofs.js`가 `POST /v1/events`로 이벤트를 보낸다.
2. `solana` 서버가 원본 해시를 담은 메모 트랜잭션을 Devnet에 올린다.
   `fishcredit:v2 | 완납 확정 (REPAYMENT_CONFIRMED) | 순번 2 | sha256=...`
3. 거래 증빙 화면은 `GET /v1/receivables/{id}/proofs`로 기록을 가져오고 `POST /v1/proofs/verify`로 원본과 체인 기록이 맞는지 확인한다.

메모에는 이벤트 이름, 순번, 해시만 들어간다. 금액과 거래 ID는 체인에 공개되지 않는다.

## 실행

프론트만 볼 때는

```
cd frontend
npm install
npm run dev
```

경매, 거래 데이터는 목업이라 서버 없이 바로 돌아간다. 화면 구성과 목업 규칙은 [frontend/README.md](frontend/README.md)에 있다.

증빙 서버까지 로컬에서 띄우려면 Node.js 22.13 이상이 필요하다.

```
cd solana
npm ci
npm run demo:init        # 발행자 키 생성. 출력된 주소에 Devnet SOL 충전
set FISHCREDIT_API_TOKEN=local-dev-token     # Mac/Linux는 export
npm run api:start        # http://127.0.0.1:8787
```

`frontend/.env.local`에

```
FISHCREDIT_BASE_URL=http://127.0.0.1:8787
FISHCREDIT_API_TOKEN=local-dev-token
```

넣고 다른 창에서

```
cd frontend
npm run dev
```

요청 형식과 응답 코드는 [solana/README.md](solana/README.md)에 정리돼 있다.

## 데모 팁

- 로그인 비밀번호 `demo1234`, 인증번호 `1234`
- 시연 데이터 초기화: 주소 뒤에 `?reset`, 또는 내 정보 탭 맨 아래 버튼
