<p align="center">
  <img src="docs/banner.svg" alt="SECRET MANITTO: 링크 하나로 참가하고, 방장도 결과를 모르는 마니또 뽑기" width="100%">
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18.3-e8177f?style=flat-square&logo=react&logoColor=white&labelColor=1a0f15">
  <img alt="Vite 5" src="https://img.shields.io/badge/Vite-5.4-e8177f?style=flat-square&logo=vite&logoColor=white&labelColor=1a0f15">
  <img alt="Firebase 11" src="https://img.shields.io/badge/Firebase-11-e8177f?style=flat-square&logo=firebase&logoColor=white&labelColor=1a0f15">
  <img alt="Cloud Firestore" src="https://img.shields.io/badge/Cloud_Firestore-rules-e8177f?style=flat-square&logo=firebase&logoColor=white&labelColor=1a0f15">
  <img alt="tweetnacl" src="https://img.shields.io/badge/tweetnacl-box-e8177f?style=flat-square&labelColor=1a0f15">
  <img alt="node:test" src="https://img.shields.io/badge/tests-node%3Atest-e8177f?style=flat-square&logo=nodedotjs&logoColor=white&labelColor=1a0f15">
</p>

<p align="center">
  <!-- 서비스 주소가 생기면 아래 href의 # 을 바꿔 주세요 -->
  <a href="#"><b>바로 써 보기</b> (서비스 주소 추가 예정)</a>
  &nbsp;·&nbsp;
  <!-- 블로그 글 주소가 생기면 아래 href의 # 을 바꿔 주세요 -->
  <a href="#"><b>만든 이야기</b> (블로그 주소 추가 예정)</a>
</p>

---

## 어떤 서비스인가요

연말 모임에서 마니또(시크릿 산타)를 뽑을 때 쓰는 웹앱이에요. 앱을 설치하거나 회원가입할 필요가 없어요.

1. 방장이 방을 만들고 링크를 단톡방에 올려요.
2. 모두 링크를 열고 **이름만 넣으면** 참가 끝.
3. 방장이 뽑기를 누르면 각자 휴대폰에 **봉투**가 도착하고, 열어 보면 내가 챙길 사람이 나와요.

뽑기 결과는 사람마다 따로 잠겨 있어서 **자기 짝만 열어 볼 수 있어요. 방을 만든 방장도 남의 결과는 몰라요.**

### 만든 계기

모임에서 마니또를 하려면 보통 누군가 한 명이 짝을 정해 주거나, 종이 쪽지를 뽑아야 했어요. 그러면 짝을 정한 사람은 결과를 다 알게 되고, 모두가 한자리에 모여야만 뽑을 수 있었어요.

그래서 **단톡방 링크 하나로 각자 참가하고, 뽑는 사람도 결과를 모르는** 방법을 만들었어요. 우리 모임에서 먼저 써 보고, 다른 모임도 쓸 수 있게 정리해서 공개했어요.

<!-- 블로그 글을 쓰면 여기에 한두 줄 덧붙여도 좋아요. -->

## 화면

![새 방 만들기, 참가하기, 참가 완료, 방장 화면, 봉투 도착, 내 마니또 화면](docs/screens.png)

<!--
시연 GIF 자리: docs/demo.gif 를 넣고 아래 주석을 풀어 주세요.
<p align="center"><img src="docs/demo.gif" alt="참가부터 봉투 열기까지 시연" width="360"></p>
-->

> 시연 GIF는 준비 중이에요.

## 이렇게 써요

### 방장(모임을 여는 사람)

1. 서비스 주소에 들어가서 **모임 이름**, **선물 금액**, **파티 날짜**를 적고 **방 만들기**를 눌러요. 금액과 날짜는 비워도 돼요.
2. 방장 화면의 **초대 메시지 복사**를 눌러 단톡방에 붙여 넣어요.
3. 방장도 마니또에 들어가려면 **참가 화면으로 가기**를 눌러 이름을 넣어요.
4. **3명 이상** 모이면 **마니또 뽑기**를 눌러요.
5. 파티가 끝나면 **방 삭제**로 방을 지워요.

> 방장 화면은 **방을 만든 그 휴대폰, 그 브라우저**에서만 열려요. 다른 사람이 방장 링크를 열어도 방장 화면은 보이지 않아요.

### 참가자

1. 단톡방의 링크를 열고 **이름**을 넣은 뒤 **참가하기**를 눌러요.
2. 방장이 뽑을 때까지 기다려요. 이 화면에서 지금 누가 참가했는지 볼 수 있어요.
3. 뽑기가 끝나면 같은 화면에 봉투가 도착해요. 주변에 아무도 없는지 확인하고 눌러서 열어요.

> 결과를 여는 열쇠는 **참가할 때 쓴 휴대폰과 브라우저**에만 저장돼요. 카카오톡 안에서 링크를 열어 참가했다면 결과도 카카오톡 안에서 열어 주세요.
> 다른 기기에서도 보고 싶다면, 참가 완료 화면 아래의 **열쇠 코드**를 복사해 카톡 '나와의 채팅'에 보관해 두세요.

## 기능

### 참가자

| 기능 | 설명 |
| --- | --- |
| 이름만 넣고 참가 | 회원가입 없이 익명 로그인으로 참가해요. 이름은 20자까지예요. |
| 같은 이름 막기 | 띄어쓰기와 대소문자만 다른 이름도 같은 이름으로 봐요. |
| 이름 바꾸기 | 참가한 뒤에도 뽑기 전까지는 내 이름을 고칠 수 있어요. |
| 참가 현황 보기 | 지금 참가한 사람과 인원이 실시간으로 보여요. |
| 봉투 열기 | 뽑기가 끝나면 봉투가 도착하고, 누르면 열리면서 내 마니또가 나와요. 선물 금액과 파티 날짜도 함께 보여요. |
| 열쇠 코드 | `K-`로 시작하는 코드를 복사해 두면, 다른 휴대폰이나 브라우저에서 붙여 넣어 결과를 열 수 있어요. |
| 다시 뽑기 알림 | 방장이 다시 뽑으면 봉투가 다시 닫히고 새 결과로 바뀌어요. |

### 방장

| 기능 | 설명 |
| --- | --- |
| 방 만들기 | 모임 이름(30자), 선물 금액(20자), 파티 날짜(20자)를 정해 방을 열어요. 방마다 `?room=…` 링크가 따로 생겨요. |
| 내가 만든 방 | 이 기기에서 만든 방(최근 20개)의 방장 화면 바로가기가 첫 화면에 보여요. |
| 모임 정보 수정 | 입력을 멈추고 0.6초 뒤에 자동으로 저장돼요. |
| 초대 메시지 복사 | 모임 이름과 참가 링크가 들어간 문구를 한 번에 복사해요. |
| 참가 현황 | 참가자 목록이 실시간으로 보여요. |
| 빼기 | 뽑기 전이라면 중복 참가한 사람 등을 뺄 수 있어요. 한 번 더 눌러야 빠져요. |
| 마니또 뽑기 | 3명 이상이면 뽑을 수 있어요. 자기 자신은 걸리지 않고, 모두가 한 바퀴로 이어지게 뽑아요. |
| 다시 뽑기 | 모두의 짝을 새로 뽑아요. |
| 참가 다시 받기 | 결과를 지우고 참가를 다시 열어요. 늦게 온 사람을 넣을 때 써요. |
| 방 초기화 | 참가자와 결과를 모두 지우고 처음부터 다시 받아요. 방과 모임 정보는 남아요. |
| 방 삭제 | 방, 참가자, 결과를 통째로 지워요. 링크를 열면 '방을 찾을 수 없어요'가 나와요. |

### 공통

- 카카오톡 등에 링크를 올리면 미리보기 그림이 떠요 (`public/share/og.png`, 1200×630).
- 남의 방은 보이지 않아요. 방 주소를 아는 사람만 그 방을 열 수 있고, 전체 방 목록은 누구도 읽을 수 없어요.

## 기술 스택

| 영역 | 사용한 것 |
| --- | --- |
| 화면 | React 18, Vite 5 |
| 백엔드 | Firebase Hosting, Cloud Firestore, Firebase 익명 로그인 (서버 코드 없음) |
| 암호화 | [tweetnacl](https://github.com/dchest/tweetnacl-js) `box` |
| 테스트 | Node.js 내장 테스트 러너 (`node:test`) |
| 요금제 | Firebase Spark(무료) 요금제로 충분해요 |

## 프로젝트 구조와 설계

코드는 클린 아키텍처처럼 네 층으로 나눴어요. **안쪽 층은 바깥 층을 모릅니다.** React는 가장 바깥의 화면 층에만 있어서, 뽑기 규칙과 유스케이스는 React나 Firebase 없이도 돌고 테스트돼요.

```mermaid
flowchart LR
  P["presentation<br/>React 화면"] --> A["application<br/>유스케이스"]
  A --> D["domain<br/>규칙"]
  I["infrastructure<br/>Firebase · 암호화 · 저장소"] --> D
  M["main.jsx<br/>조립"] --> P
  M --> A
  M --> I
```

| 층 | 하는 일 | 알지 못하는 것 |
| --- | --- | --- |
| `domain/` | 짝 뽑기, 이름 규칙, 방 상태, 오류 코드 | React, Firebase, 암호화 |
| `application/` | 참가, 이름 바꾸기, 결과 열기, 방 만들기, 뽑기 등 할 일 | 저장소와 암호화의 실제 구현 (밖에서 받아요) |
| `infrastructure/` | Firestore 읽기·쓰기, 익명 로그인, 암호화, localStorage, 난수 | 화면 |
| `presentation/` | 상태를 보고 화면을 고르고 그려요 | Firestore 문서 구조 |

설계 의도는 이래요.

- **규칙을 한곳에.** "자기 자신은 안 걸린다", "3명 이상", "같은 이름 금지" 같은 규칙은 `domain/`에만 있어요. 화면이 바뀌어도 규칙은 그대로예요.
- **바꿔 끼울 수 있게.** 유스케이스는 저장소(`repo`), 암호(`cipher`), 열쇠 보관함(`keyStore`)을 인자로 받아요. 그래서 테스트할 때는 가짜를 넣을 수 있고, 저장소를 Firebase가 아닌 것으로 바꿔도 유스케이스는 그대로예요.
- **조립은 한 군데서.** 무엇을 무엇에 연결할지는 `main.jsx`에서만 정해요.
- **오류 문구는 화면에서.** 도메인은 `NAME_TAKEN` 같은 오류 코드만 던지고, 사람이 읽는 문구는 `presentation/messages.js`가 정해요.

```
index.html                   Vite 시작 페이지 (링크 미리보기 태그 포함)
public/poster.svg            포스터 자리 (모임 사진으로 바꿔도 돼요)
public/share/og.png          링크 미리보기 그림
src/
  main.jsx                   시작점: 층들을 조립하고 React 화면을 띄움
  firebase-config.js         내 Firebase 프로젝트 설정 (직접 채우기)
  style.css                  디자인 (검정 + Y2K 핑크)
  domain/                    규칙만
    draw.js                    자기 자신 제외, 한 바퀴로 이어지는 짝 뽑기
    member.js                  이름 규칙 (중복 판단)
    room.js                    방 상태, 방 id, 방장 확인
    errors.js                  규칙 위반 오류 코드
  application/               유스케이스
    guestUseCases.js           참가, 이름 바꾸기, 결과 열기, 보여 줄 화면 정하기
    hostUseCases.js            방 만들기, 정보 수정, 빼기, 뽑기, 다시 받기, 초기화, 삭제
  infrastructure/            바깥 세상과 연결
    firebase/client.js         Firebase 연결, 익명 로그인
    firebase/roomRepository.js Firestore 읽기·쓰기
    crypto/naclCipher.js       열쇠쌍, 결과 잠그기·열기 (tweetnacl)
    storage/localStores.js     이 기기에 두는 열쇠와 "내가 만든 방"
    random.js                  안전한 난수 (crypto.getRandomValues)
  presentation/              React 화면
    App.jsx                    상태를 보고 보여 줄 화면 고르기
    hooks.js                   로그인, 실시간 방 데이터, 방장 모드, 복사 훅
    components.jsx             머리말, 포스터, 칩 같은 공통 조각
    messages.js                오류 코드 → 화면 문구
    views/                     새 방 만들기 / 참가자 / 방장 화면
tests/domain.test.js         도메인 규칙 테스트
firestore.rules              누가 무엇을 읽고 쓸 수 있는지
firebase.json                Hosting(dist/, SPA 주소 처리, 캐시)과 규칙 파일 설정
vite.config.js               빌드 설정 (라이브러리 분리, 미리보기 주소 채우기)
```

### Firestore 데이터 구조

```
rooms/{roomId}                 hostUid, group, budget, date, status(open|drawn), createdAt
rooms/{roomId}/members/{uid}   name, pub(공개키), joinedAt
rooms/{roomId}/draw/result     eph, base, entries[{ uid, name, sealed }], createdAt
```

### 보안 규칙 (`firestore.rules`)

| 대상 | 읽기 | 쓰기 |
| --- | --- | --- |
| 방 | 주소(id)를 아는 사람이 그 방 하나만. 전체 목록은 읽을 수 없어요. | 만들기는 로그인한 누구나(만든 사람이 방장), 수정·삭제는 방장만. 방장은 바뀌지 않아요. 정해진 칸만, 화면 입력 길이까지만 저장돼요. |
| 참가자 | 누구나 | 본인 자리만, 참가를 받는 동안에만. 이름 1~20자, 공개키 100자 미만. 지우기는 본인이나 방장. |
| 뽑기 결과 | 누구나 (잠겨 있어요) | 방장만 |

## 암호화 방식

방장도 결과를 모르게 하려고 **공개키 암호화**를 써요. 자물쇠(공개키)는 누구나 잠글 수 있지만, 열쇠(비밀키)가 있는 사람만 열 수 있는 방식이에요.

1. **참가할 때**: 참가자 브라우저에서 열쇠쌍(X25519)을 만들어요. 열쇠(비밀키)는 그 브라우저의 `localStorage`에만 두고, 자물쇠(공개키)만 Firestore에 올려요.
2. **뽑을 때**: 방장 브라우저에서 짝을 정한 뒤, 일회용 열쇠쌍을 하나 만들어요. 그리고 "A가 챙길 사람은 B" 같은 결과를 **A의 자물쇠로** 하나씩 잠가요 (`nacl.box`, XSalsa20-Poly1305). 잠근 결과만 저장하고, 일회용 비밀키는 버려요.
3. **열 때**: 참가자 브라우저가 가진 열쇠로 결과 목록을 하나씩 열어 봐요. 내 자물쇠로 잠긴 것만 열려요.

열쇠 코드(`K-…`)는 이 비밀키를 옮겨 적기 쉬운 형태로 바꾼 거예요.

### 보안상 제약사항

솔직하게 적으면, 이 앱은 **모임 안에서 결과가 실수로 새는 것**을 막는 수준이에요. 작정하고 속이려는 사람까지 막지는 못해요.

- **방장이 개발자 도구를 열면 결과를 볼 수 있어요.** 짝은 방장 브라우저에서 정한 뒤에 잠가요. 그래서 그 순간 방장 브라우저 메모리에는 결과가 잠기지 않은 채로 있어요. 화면에는 보이지 않을 뿐이에요.
- **결과가 공정하게 뽑혔는지 서버가 확인하지 않아요.** 서버 코드가 없어서, 방장이 코드를 고쳐 원하는 짝을 넣어도 막을 수 없어요.
- **누가 참가했는지는 보여요.** 참가자 이름과 결과 목록의 "누구 앞으로 온 봉투인지"는 잠기지 않아요. 잠기는 건 "누구를 챙기는지"뿐이에요. 방 링크를 아는 사람은 참가자 이름을 볼 수 있어요.
- **방 링크가 곧 출입증이에요.** 링크를 가진 사람은 참가를 받는 동안 누구나 참가할 수 있어요. 방 id는 8글자(약 1조 가지)라 맞혀서 들어오기는 어렵지만, 링크가 퍼지면 막을 방법은 없어요.
- **열쇠를 잃으면 결과를 못 봐요.** 브라우저 데이터를 지우거나 다른 브라우저로 열면 열쇠가 없어요. 열쇠 코드를 보관하지 않았다면 방장이 '참가 다시 받기'나 '다시 뽑기'를 해야 해요.
- **열쇠 코드는 비밀번호와 같아요.** 코드를 본 사람은 내 결과를 열 수 있어요.
- **방장 권한은 브라우저에 묶여 있어요.** 익명 로그인이라, 방장이 브라우저 데이터를 지우면 그 방을 더는 관리할 수 없어요.
- **무료 요금제 한도.** Spark 요금제는 하루 읽기·쓰기 횟수에 한도가 있어요. 넘으면 요금이 나가지 않는 대신 그날은 서비스가 멈춰요.

## 직접 띄우기

### 1. Firebase 프로젝트 만들기

[Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트를 만들어요.

- **빌드 → Authentication → 시작하기 → 로그인 방법**에서 **익명**을 사용 설정해요.
- **빌드 → Firestore Database → 데이터베이스 만들기**에서 **프로덕션 모드**로 만들어요. 위치는 가까운 곳(예: `asia-northeast3`, 서울)을 고르면 돼요.
- **프로젝트 설정 → 내 앱 → 웹 앱 추가**로 웹 앱을 등록하고 설정값을 확인해요.

### 2. 내 프로젝트 값 넣기

- `src/firebase-config.js`의 `YOUR_…` 값을 웹 앱 설정값으로 바꿔요. 웹 `apiKey`는 공개용 식별자라 비밀은 아니에요. 접근은 `firestore.rules`가 막아요.
- `.firebaserc`의 `YOUR_PROJECT_ID`를 내 프로젝트 ID로 바꿔요.

### 3. 설치, 빌드, 배포 (Node 18 이상)

```bash
npm install
npm test
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore
```

- `npm run build`는 `dist/`에 결과물을 만들어요.
- `deploy`는 화면(Hosting)과 보안 규칙(`firestore.rules`)을 함께 올려요.
- 개발할 때는 `npm run dev`로 띄워요.
- 링크 미리보기 그림 주소는 빌드할 때 `.firebaserc`의 프로젝트 ID로 `https://<프로젝트ID>.web.app`을 채워요. 다른 주소(내 도메인)를 쓰면 `SITE_URL=https://내주소 npm run build`로 빌드해요.

### 4. 써 보기

`https://<프로젝트ID>.web.app`에서 방을 만들고, 방장 화면의 **초대 메시지 복사**로 나온 링크를 단톡방에 올려요.

### 포스터 바꾸기

`public/poster.svg`를 교체하거나 `src/presentation/components.jsx`의 이미지 경로를 바꿔요. `.gitignore`가 `public/` 바로 아래의 `jpg`·`jpeg`·`png`를 막아 두어서, 모임 사진이 실수로 저장소에 올라가지 않아요.

## 테스트

```bash
npm test
```

Node.js 내장 테스트 러너로 `tests/domain.test.js`의 도메인 규칙 6가지를 확인해요.

- 3~30명을 각각 300번씩 뽑아도 자기 자신은 안 걸리고, 모두 정확히 한 번씩 뽑히고, 한 바퀴로 이어진다
- 3명 미만이면 뽑을 수 없다
- 같은 이름이 두 번 있으면 뽑을 수 없다
- 짝 목록은 참가자 순서 그대로다
- 띄어쓰기와 대소문자만 다른 이름은 같은 이름으로 본다 (본인은 빼고)
- 방 id는 8자이고 헷갈리는 글자가 없으며, 주소 값 정리와 방장 확인이 맞다
