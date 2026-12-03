# Secret Manitto

단톡방 링크로 참가하고, 방장도 결과를 모르는 마니또 뽑기 웹앱.

![React](https://img.shields.io/badge/React-18.3-61dafb?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.4-646cff?style=flat-square&logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-11-ffca28?style=flat-square&logo=firebase&logoColor=black)
![tweetnacl](https://img.shields.io/badge/tweetnacl-1.0.3-555?style=flat-square)
![node:test](https://img.shields.io/badge/tests-node%3Atest-339933?style=flat-square&logo=nodedotjs&logoColor=white)

![새 방 만들기, 참가하기, 참가 완료, 방장 화면, 봉투 도착, 내 마니또 화면](docs/screens.png)

## Features

**참가자**
- 이름만 입력해 참가 (Firebase 익명 로그인)
- 뽑기 전까지 이름 변경
- 실시간 참가 현황
- 결과 봉투 열기, 열쇠 코드로 다른 기기에서 열기

**방장**
- 구글 로그인 후 방 생성 (모임 이름, 선물 금액, 만나는 날), 정보 자동 저장
- 초대 메시지 복사
- 모임 사진 올리기 (참가자 화면 포스터 자리에 표시, 브라우저에서 약 100KB JPEG로 줄여 저장)
- 참가자 제외 (뽑기 전)
- 뽑기, 다시 뽑기, 참가 다시 받기, 초기화, 방 삭제
- 같은 구글 계정이면 다른 기기·브라우저에서도 방장 화면과 내가 만든 방 목록을 연다

**규칙**
- 3명 이상부터 뽑기, 자기 자신 제외, 전원이 하나의 순환으로 연결
- 공백·대소문자만 다른 이름은 중복으로 처리
- 방장 화면은 방을 만든 계정만 접근

## Architecture

의존 방향은 바깥에서 안쪽으로만 향한다. React와 Firebase는 바깥 계층에만 있다.

| Layer | 역할 |
| --- | --- |
| `domain` | 짝 뽑기, 이름 규칙, 방 상태, 오류 코드. 외부 의존 없음 |
| `application` | 참가·뽑기·결과 열기 등 유스케이스. 저장소, 암호화, 키 저장소를 주입받음 |
| `infrastructure` | Firestore, 익명 로그인, tweetnacl, localStorage, 난수 |
| `presentation` | React 화면. 상태에 따라 화면 선택, 오류 코드를 문구로 변환 |

계층 조립은 `src/main.jsx`에서만 한다.

## Data Model

```
rooms/{roomId}                 hostUid, group, budget, date, status(open|drawn), createdAt, posterAt?
rooms/{roomId}/members/{uid}   name, pub, joinedAt
rooms/{roomId}/draw/result     eph, base, entries[{ uid, name, sealed }], createdAt
rooms/{roomId}/assets/poster   data(JPEG data URL), updatedAt
```

`firestore.rules` 요약:
- 방 생성은 구글 계정이 연결된 사용자만. 방은 id로 단건 조회만 허용한다. 목록 조회는 `hostUid`가 내 uid인 방만. 수정·삭제는 방장만.
- 참가자는 본인 문서만, 방이 `open`일 때만 쓸 수 있다.
- 뽑기 결과와 모임 사진은 방장만 쓴다. 사진은 JPEG data URL, 200,000자 이하만.
- 문서 필드와 문자열 길이를 검사한다.
- 만든 지 30일이 지난 방은 방과 참가자, 결과를 읽거나 쓸 수 없다. 방장이 첫 화면에 들어오면 지난 방을 지운다.

## Encryption

tweetnacl `box` (X25519 + XSalsa20-Poly1305)를 쓴다.

1. 참가 시 참가자 브라우저에서 키쌍을 만든다. 비밀키는 `localStorage`에 두고 공개키만 Firestore에 저장한다.
2. 뽑기 시 방장 브라우저에서 짝을 정하고, 일회용 키쌍으로 각 결과(마니또 이름)를 해당 참가자의 공개키로 암호화한다. nonce는 무작위 24바이트에 순번을 XOR해 항목마다 다르게 만든다.
3. 참가자는 자기 비밀키로 복호화되는 항목만 열 수 있다.

열쇠 코드(`K-…`)는 비밀키를 URL-safe Base64로 바꾼 값이다.

### Limitations

- 짝은 방장 브라우저에서 평문으로 정한 뒤 암호화한다. 방장이 개발자 도구로 그 시점의 값을 볼 수 있다.
- 서버 로직이 없어 뽑기 결과의 공정성을 검증하지 않는다. 방장이 클라이언트를 수정하면 임의의 결과를 저장할 수 있다.
- 참가자 이름과 각 봉투의 수신자 이름은 평문이다. 암호화되는 것은 마니또 이름뿐이다.
- 지난 방은 방장이 다시 들어오거나 정리 작업(아래)이 돌아야 지워진다. 그 전까지는 규칙으로 막힌 채 저장돼 있다.
- 방 id(8자)를 아는 사람은 참가자 목록을 읽고, 참가를 받는 동안 참가할 수 있다.
- 비밀키는 브라우저에만 있다. 저장소를 지우면 열쇠 코드 없이는 결과를 열 수 없다.
- 구글 로그인은 카카오톡 등 앱 안 브라우저(웹뷰)에서 막힌다(`disallowed_useragent`). 방장은 외부 브라우저에서 로그인해야 한다.

## Getting Started

Node 18 이상이 필요하다.

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트를 만든다.
   - Authentication → 익명, Google 로그인 사용
   - Firestore Database → 프로덕션 모드로 생성
   - 웹 앱 추가
2. `src/firebase-config.js`와 `.firebaserc`의 `YOUR_…` 값을 채운다.
3. 빌드하고 배포한다.

```bash
npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore
```

로컬 개발은 `npm run dev`. 링크 미리보기(`og:image`) 주소는 빌드 시 `https://<projectId>.web.app`으로 채워지며, 다른 도메인은 `SITE_URL=https://example.com npm run build`로 지정한다.

### 30일 지난 방 자동 정리 (선택)

`.github/workflows/cleanup.yml`이 매일 03:00(KST)에 `scripts/cleanup`을 실행해 30일 지난 방을 하위 문서까지 지운다. 기본은 꺼져 있다.

1. Firebase 콘솔 → 프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성
2. GitHub 저장소 Settings → Secrets and variables → Actions
   - Secrets: `FIREBASE_SERVICE_ACCOUNT` = 키 JSON 전체
   - Variables: `CLEANUP_ENABLED` = `true` (예약 실행 켜기)
3. Actions 탭 → cleanup → Run workflow로 손으로 돌릴 수 있다. 기본은 지울 개수만 세는 시험 실행이다.

실행 기록에는 개수만 남긴다. 공개 저장소는 60일 동안 커밋이 없으면 GitHub가 예약 실행을 멈춘다.

## Test

```bash
npm test
```

`node:test`로 도메인 규칙(순환 뽑기, 최소 인원, 중복 이름, 이름 정규화, 방 id)을 검사한다.
