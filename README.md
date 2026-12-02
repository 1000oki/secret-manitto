<p align="center">
  <img src="docs/banner.svg" alt="SECRET MANITTO: 링크 하나로 참가하고, 방장도 결과를 모르는 마니또 뽑기" width="100%">
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18.3-e8177f?style=flat-square&logo=react&logoColor=white&labelColor=1a0f15">
  <img alt="Vite 5" src="https://img.shields.io/badge/Vite-5.4-e8177f?style=flat-square&logo=vite&logoColor=white&labelColor=1a0f15">
  <img alt="Firebase 11" src="https://img.shields.io/badge/Firebase-11-e8177f?style=flat-square&logo=firebase&logoColor=white&labelColor=1a0f15">
  <img alt="tweetnacl" src="https://img.shields.io/badge/tweetnacl-box-e8177f?style=flat-square&labelColor=1a0f15">
  <img alt="node:test" src="https://img.shields.io/badge/tests-node%3Atest-e8177f?style=flat-square&logo=nodedotjs&logoColor=white&labelColor=1a0f15">
</p>

<p align="center">
  <!-- 서비스 주소: href의 # 을 바꿔 주세요 -->
  <a href="#"><b>바로 써 보기</b></a> (준비 중)
  &nbsp;·&nbsp;
  <!-- 블로그 주소: href의 # 을 바꿔 주세요 -->
  <a href="#"><b>만든 이야기</b></a> (준비 중)
</p>

## 소개

단톡방에 링크 하나만 올리면 각자 이름을 넣고 참가하고, 방장이 뽑기를 누르면 각자 휴대폰에 봉투가 도착하는 마니또 뽑기예요. 설치도 회원가입도 없어요.

짝을 정해 주는 사람이 결과를 다 알게 되는 게 아쉬워서 만들었어요. 결과는 사람마다 따로 잠겨 있어서 **방장도 남의 짝을 몰라요.**

![새 방 만들기, 참가하기, 참가 완료, 방장 화면, 봉투 도착, 내 마니또 화면](docs/screens.png)

<!-- 시연 GIF: docs/demo.gif 를 넣고 주석을 풀어 주세요.
<p align="center"><img src="docs/demo.gif" alt="참가부터 봉투 열기까지" width="360"></p>
-->

## 사용 방법

1. **방장**이 방을 만들고 초대 메시지를 단톡방에 올려요.
2. **참가자**는 링크를 열고 이름만 넣어요. (방장도 참가해야 마니또에 들어가요)
3. 3명 이상 모이면 방장이 **뽑기**를 눌러요.
4. 각자 화면에 온 봉투를 열면 내 마니또가 나와요.

> 결과를 여는 열쇠는 **참가한 휴대폰, 그 브라우저**에만 있어요. 카톡에서 참가했다면 카톡에서 열어 주세요. 다른 기기에서 보려면 참가 화면의 열쇠 코드를 보관해 두세요.

## 기능

**참가자**: 이름으로 참가 · 뽑기 전 이름 바꾸기 · 실시간 참가 현황 · 봉투 열기 · 열쇠 코드로 다른 기기에서 열기

**방장**: 방 만들기(모임 이름, 선물 금액, 파티 날짜) · 정보 자동 저장 · 초대 메시지 복사 · 참가자 빼기 · 뽑기 / 다시 뽑기 · 참가 다시 받기 · 초기화 · 방 삭제

**공통**: 같은 이름 중복 참가 막기 · 자기 자신은 안 걸리는 한 바퀴 뽑기 · 카톡 링크 미리보기 · 방장 화면은 만든 브라우저에서만

## 구조

클린 아키텍처처럼 네 층으로 나눴고, 안쪽 층은 바깥 층을 모릅니다. React와 Firebase는 바깥에만 있어서 규칙은 그것들 없이 테스트돼요.

```
src/
  domain/          규칙: 짝 뽑기, 이름 중복, 방 상태
  application/     유스케이스: 참가, 뽑기, 결과 열기 (저장소·암호화는 주입받음)
  infrastructure/  Firestore, 익명 로그인, tweetnacl, localStorage
  presentation/    React 화면
  main.jsx         층들을 조립
firestore.rules    접근 규칙
tests/             도메인 테스트
```

```
rooms/{roomId}                 hostUid, group, budget, date, status
rooms/{roomId}/members/{uid}   name, pub(공개키), joinedAt
rooms/{roomId}/draw/result     eph, base, entries[{ uid, name, sealed }]
```

## 암호화와 한계

참가할 때 각자 브라우저에서 열쇠쌍을 만들고 공개키만 올려요. 뽑을 때 방장 브라우저가 각 결과를 그 사람의 공개키로 잠가 저장해요 (tweetnacl `box`). 그래서 비밀키가 있는 본인만 열 수 있어요.

모임 안에서 결과가 실수로 새는 걸 막는 정도이고, 작정한 사람까지 막지는 못해요.

- 방장이 개발자 도구를 열면 잠그기 전의 결과를 볼 수 있어요. 서버가 없어서 뽑기가 공정했는지도 확인하지 않아요.
- 참가자 이름은 잠기지 않아요. 방 링크를 아는 사람은 볼 수 있어요.
- 브라우저 데이터를 지우면 열쇠(결과)와 방장 권한이 사라져요.
- Firebase 무료 한도를 넘으면 요금 대신 그날 서비스가 멈춰요.

## 직접 띄우기

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트를 만들고, **익명 로그인**과 **Firestore**(프로덕션 모드)를 켜고, 웹 앱을 추가해요.
2. `src/firebase-config.js`와 `.firebaserc`의 `YOUR_…` 값을 내 프로젝트 값으로 바꿔요.
3. 빌드하고 배포해요. (Node 18 이상)

```bash
npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore
```

개발할 때는 `npm run dev`, 내 도메인을 쓰면 `SITE_URL=https://내주소 npm run build`로 빌드해요 (링크 미리보기 주소용).

## 테스트

```bash
npm test
```

뽑기 규칙(자기 자신 제외, 한 바퀴, 3명 이상, 중복 이름 금지)과 이름·방 id 규칙을 확인해요.
