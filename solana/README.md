# FishCredit Devnet 증빙

한 외상거래에서 350만 원 낙찰과 300만 원 부분상환을 각각 SPL Memo 트랜잭션으로 기록한다. 공개 Memo에는 사건명, 이벤트 타입, 거래 내 순번과 해시를 담는다. 금액·거래 ID·시각과 검증용 난수는 증빙 원본에 보관한다.

```text
fishcredit:v2 | 낙찰 확정 (AWARD_CONFIRMED) | 순번 1 | sha256=<64자리 hex>
fishcredit:v2 | 부분상환 확정 (REPAYMENT_CONFIRMED) | 순번 2 | sha256=<64자리 hex>
```

잔액이 0원이 된 상환의 사건명은 `완납 확정`이다. 검증기는 첫 Devnet 게시에 사용한 `fishcredit:v1:<해시>`도 지원한다.

## 백엔드 API 실행

저장소의 `solana` 폴더에서 Node.js 22.13 이상으로 실행한다. `demo:init`은 로컬 Devnet 발행자 키를 만든다. 기존 키가 있으면 재사용한다. 발행자 키와 API 토큰은 실행 환경에서 관리한다.

```sh
npm ci
npm run demo:init
export FISHCREDIT_API_TOKEN="$(openssl rand -hex 32)"
npm run api:start
```

기본 주소는 `http://127.0.0.1:8787`이다. 서버와 백엔드가 같은 토큰을 환경 변수로 관리하고, 백엔드는 모든 요청에 `Authorization: Bearer <token>`을 보낸다. JSON 요청에는 `Content-Type: application/json`을 사용한다. 다른 호스트에 연결할 때는 `FISHCREDIT_API_HOST`와 `FISHCREDIT_API_PORT`를 지정하고 내부 HTTPS 경로를 사용한다.

서버의 `/guide`에서 현재 API 연동 가이드를 읽고, `/healthz`에서 HTTP 프로세스 상태를 확인할 수 있다.

| 요청 | 응답 |
| --- | --- |
| `POST /v1/events` | 확정 이벤트를 큐에 저장하고 `202 pending`과 상태 조회 경로를 반환한다. 이미 확정된 동일 요청은 `200 finalized`를 반환한다. |
| `GET /v1/events/{eventId}` | `pending` 또는 `finalized`와 `transactionId`, `slot`, `lastError`를 반환한다. |
| `GET /v1/receivables/{receivableId}/proofs` | 해당 거래에 대해 API가 발행한 확정 증빙을 이벤트 순번대로 반환한다. `proofs`의 각 항목에 `receipt`, `slot`, `memo`가 들어 있다. |
| `POST /v1/proofs/verify` | 증빙 `receipt` 한 건을 받아 Devnet에서 직접 검증한다. 성공하면 `200`, 해시나 발행자 불일치 시 `422`, Devnet 조회 오류 시 `503`을 반환한다. |

낙찰·입금 확인 DB 트랜잭션에서 아래 형식의 요청과 이벤트별 난수 `salt`를 Outbox에 저장한다. DB 커밋 후 백엔드가 `POST /v1/events`로 전송한다. 입금 신고는 업무 DB에서 처리한다.

```json
{
  "schemaVersion": 1,
  "event": {
    "eventId": "award-001",
    "receivableId": "receivable-001",
    "type": "AWARD_CONFIRMED",
    "sequence": 1,
    "confirmedAt": "2026-11-28T01:00:00.000Z",
    "amountKrw": "3500000",
    "balanceAfterKrw": "3500000"
  },
  "salt": "<이 이벤트에 대해 생성한 32바이트 난수의 64자리 소문자 hex>"
}
```

부분상환 승인과 완납 승인 모두 `REPAYMENT_CONFIRMED`를 쓰고, 같은 `receivableId`에 새 `eventId`와 다음 순번을 부여한다. ID는 영문·숫자로 시작하고 영문·숫자·점·밑줄·하이픈을 최대 128자까지 쓸 수 있다. 금액은 원 단위 정수 문자열이다.

재전송할 때 같은 `eventId`와 원본, `salt`를 보낸다. 같은 ID에 내용을 바꾸거나 거래 내 순번을 다른 이벤트가 이미 사용하면 `409`가 반환된다. API 큐는 기본적으로 `.devnet/api.sqlite`에 저장되며, 재시작 후에도 미확정 요청과 저장된 서명본을 이어서 처리한다. DB 경로는 `FISHCREDIT_API_DB_PATH`, 발행자 키 파일은 `FISHCREDIT_ISSUER_KEYPAIR`로 지정할 수 있다.

검증 요청의 `receipt`는 게시 요청에 `transactionId`를 추가한 형식이다. 기존 CLI 시연 증빙도 `demo-proofs.json`의 `receipts`에서 한 건씩 꺼내 검증할 수 있다.

## 배포 API 연동 확인

백엔드의 `FISHCREDIT_BASE_URL`과 `FISHCREDIT_API_TOKEN`을 환경 변수에 설정한다. 첫 명령은 배포된 샘플 두 건을 조회하고 해시 일치와 금액 변경 거부를 확인한다. 두 번째 명령은 별도의 테스트 거래에 낙찰, 부분상환, 완납을 새로 기록하고 최종 확정, 동일 요청 재전송, 충돌 응답까지 확인한다.

```sh
node scripts/check-proof-api.mjs
node scripts/check-proof-api.mjs --publish-sample
```

공개 샘플 조회와 브라우저 검증은 기존 배포 서버에서 실행한다. 새 로컬 DB에서는 `--publish-sample`로 테스트할 수 있다. [온라인 증빙 검증](https://13.54.45.94/guide#online-test)

## CLI 시연 실행

Node.js 22.13 이상에서 실행한다.

```sh
npm ci
npm run demo:init
```

출력한 주소에 수수료용 Devnet SOL을 넣은 뒤 실행한다. [Solana Devnet Faucet](https://faucet.solana.com/)

```sh
npm run demo:publish
npm run demo:verify
```

`demo:publish`를 다시 실행하면 저장된 시도와 확정 증빙을 재사용한다. 전송 전에 서명본을 `.devnet/state.json`에 저장하고, 두 건이 모두 확정되면 `demo-proofs.json`을 만든다. `.devnet/`에 보관하는 개인키는 데모 전용이며, 형상관리에서 제외된다. 비정상 종료로 `publish.lock`이 남으면 다른 게시 프로세스가 종료된 것을 확인하고 잠금 파일을 삭제한 뒤 재실행한다.

다른 이름을 넘기면 별도 샘플 거래를 게시한다. 다음 예시는 `.devnet/state-readable.json`과 `demo-proofs-readable.json`에 각각 진행 상태와 확정 증빙을 저장한다.

```sh
npm run demo:publish -- readable
npm run demo:verify -- demo-proofs-readable.json
```

다른 환경에서 샘플 증빙을 검증할 때는 별도 경로로 신뢰한 발행자 공개키를 두 번째 인자로 넘긴다. 검증 명령은 Devnet에서 최종 확정된 거래를 다시 조회해 Memo 프로그램과 발행자 서명, 이벤트 해시, 동일 거래 ID, 두 이벤트의 순서와 잔액을 확인한다.

```sh
npm run demo:verify -- demo-proofs.json <trusted-issuer-address>
npm run check
npm test
```

다른 Devnet RPC를 사용하려면 `FISHCREDIT_DEVNET_RPC_URL`을 지정한다. CLI는 RPC의 제네시스 해시를 확인한다.
