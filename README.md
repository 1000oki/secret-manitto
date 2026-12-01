# 마니또 뽑기

단톡방에 링크 하나만 올리면 각자 휴대폰에서 이름을 넣고 참가하고, 방장이 뽑기를 누르면 각자 화면에 봉투가 도착하는 마니또(시크릿 산타) 뽑기 웹앱이에요.

- **방장도 결과를 몰라요.** 참가할 때 각자 브라우저에서 열쇠쌍을 만들고, 자물쇠(공개키)만 올려요. 뽑기 결과는 각자의 자물쇠로 잠겨서 저장되므로 자기 짝만 열 수 있어요 ([tweetnacl](https://github.com/dchest/tweetnacl-js) `box`).
- **자기 자신은 안 걸려요.** 모두가 한 바퀴로 이어지게 뽑아요.
- **서버 코드가 없어요.** Firebase Hosting + Firestore + 익명 로그인만 쓰고, Spark(무료) 요금제로 충분해요.
- **방 여러 개.** 방마다 `?room=…` 링크가 따로 생겨요.
- **이름 바꾸기.** 참가한 뒤에도 뽑기 전까지는 내 이름을 고칠 수 있어요.
- **방 삭제.** 파티가 끝나면 방장이 방을 통째로 지울 수 있어요.
- **남의 방은 안 보여요.** 방 주소를 아는 사람만 그 방을 열 수 있고, 전체 방 목록은 누구도 읽을 수 없어요.

![새 방 만들기, 참가하기, 참가 완료, 방장 화면, 봉투 도착, 내 마니또 화면](docs/screens.png)

## 구조

**React 18 + Vite**로 만들었어요. 코드는 클린 아키텍처처럼 네 층으로 나눴고, **안쪽 층은 바깥 층을 모릅니다**. React는 가장 바깥의 화면 층(`presentation/`)에만 있어서, 규칙과 유스케이스는 React 없이도 돌고 테스트돼요.

```
index.html                   Vite 시작 페이지
public/poster.svg            포스터 자리 (모임 사진으로 바꿔도 돼요)
public/share/og.png          카톡 등에 링크를 올릴 때 뜨는 미리보기 그림
src/
  main.jsx                   시작점: 층들을 조립하고 React 화면을 띄움
  firebase-config.js         내 Firebase 프로젝트 설정 (직접 채우기)
  style.css                  디자인 (검정 + Y2K 핑크)
  domain/                    규칙만. React, Firebase, 암호화를 몰라요
    draw.js                    자기 자신 제외, 한 바퀴로 이어지는 짝 뽑기
    member.js                  이름 규칙 (중복 판단)
    room.js                    방 상태, 방 id, 방장 확인
    errors.js                  규칙 위반 오류 코드
  application/               할 일(유스케이스). 저장소와 암호화는 밖에서 받아요
    guestUseCases.js           참가, 이름 바꾸기, 결과 열기, 보여 줄 화면 정하기
    hostUseCases.js            방 만들기, 정보 수정, 빼기, 뽑기, 다시 받기, 초기화, 삭제
  infrastructure/            바깥 세상과 연결
    firebase/                  익명 로그인, Firestore 읽기·쓰기
    crypto/naclCipher.js       열쇠쌍, 결과 잠그기·열기 (tweetnacl)
    storage/localStores.js     이 기기에 두는 열쇠와 "내가 만든 방"
    random.js                  안전한 난수
  presentation/              React 화면
    App.jsx                    상태를 보고 보여 줄 화면 고르기
    hooks.js                   로그인, 실시간 방 데이터, 복사 훅
    components.jsx             머리말, 포스터, 칩 같은 공통 조각
    messages.js                오류 코드 → 화면 문구
    views/                     새 방 만들기 / 참가자 / 방장 화면
tests/domain.test.js         도메인 규칙 테스트 (npm test)
firestore.rules              누가 무엇을 읽고 쓸 수 있는지
```

Firestore 구조:

```
rooms/{roomId}                 hostUid, group, budget, date, status(open|drawn)
rooms/{roomId}/members/{uid}   name, pub(공개키), joinedAt
rooms/{roomId}/draw/result     eph, base, entries[{uid, name, sealed}]
```

## 직접 띄우기

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트를 만들어요.
   - 빌드 → Authentication → 시작하기 → 로그인 방법에서 **익명** 사용 설정
   - 빌드 → Firestore Database → 데이터베이스 만들기 (프로덕션 모드)
   - 프로젝트 설정 → 내 앱 → 웹 앱 추가
2. `src/firebase-config.js`와 `.firebaserc`의 `YOUR_…` 값을 내 프로젝트 값으로 바꿔요.
3. 설치하고, 빌드하고, 배포해요. (Node 18 이상)

   ```bash
   npm install
   npm test            # 도메인 규칙 테스트
   npm run build       # dist/ 에 결과물
   npx firebase-tools login
   npx firebase-tools deploy --only hosting,firestore
   ```

   개발할 때는 `npm run dev`로 띄워요.

   링크 미리보기 그림 주소는 빌드할 때 `.firebaserc`의 프로젝트 ID로 `https://<프로젝트ID>.web.app`을 채워요. 다른 주소(내 도메인)를 쓰면 `SITE_URL=https://내주소 npm run build`로 빌드해요.

4. `https://<프로젝트ID>.web.app` 에서 방을 만들고, 방장 화면의 **초대 메시지 복사**로 나온 링크를 단톡방에 올려요.

## 사용할 때 알아 둘 것

- 결과를 여는 열쇠는 참가한 **그 휴대폰, 그 브라우저**에만 있어요. 카톡에서 열어 참가했다면 결과도 카톡에서 열어야 해요. 다른 기기에서 보려면 참가 화면의 열쇠 코드를 보관해 두세요.
- 방장 화면도 방을 만든 브라우저에서만 열려요.
- 포스터를 바꾸려면 `public/poster.svg`를 교체하거나 `src/presentation/components.jsx`의 이미지 경로를 바꿔요. `.gitignore`가 `public/*.jpg|png`를 막아 두어서 실제 사진이 실수로 올라가지 않아요.
