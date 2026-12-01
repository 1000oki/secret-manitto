# 마니또 뽑기

단톡방에 링크 하나만 올리면 각자 휴대폰에서 이름을 넣고 참가하고, 방장이 뽑기를 누르면 각자 화면에 봉투가 도착하는 마니또(시크릿 산타) 뽑기 웹앱이에요.

- **방장도 결과를 몰라요.** 참가할 때 각자 브라우저에서 열쇠쌍을 만들고, 자물쇠(공개키)만 올려요. 뽑기 결과는 각자의 자물쇠로 잠겨서 저장되므로 자기 짝만 열 수 있어요 ([tweetnacl](https://github.com/dchest/tweetnacl-js) `box`).
- **자기 자신은 안 걸려요.** 모두가 한 바퀴로 이어지게 뽑아요.
- **서버 코드가 없어요.** Firebase Hosting + Firestore + 익명 로그인만 쓰고, Spark(무료) 요금제로 충분해요.
- **방 여러 개.** 방마다 `?room=…` 링크가 따로 생겨요.
- **이름 바꾸기.** 참가한 뒤에도 뽑기 전까지는 내 이름을 고칠 수 있어요.

![새 방 만들기, 참가하기, 참가 완료, 방장 화면, 봉투 도착, 내 마니또 화면](docs/screens.png)

## 구조

```
public/
  index.html          화면
  style.css           디자인 (검정 + Y2K 핑크)
  app.js              화면 흐름과 Firestore 연결
  crypto.js           열쇠 만들기, 뽑기, 잠그고 열기
  firebase-config.js  내 Firebase 프로젝트 설정 (직접 채우기)
  poster.svg          포스터 자리 (모임 사진으로 바꿔도 돼요)
firestore.rules       누가 무엇을 읽고 쓸 수 있는지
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
2. `public/firebase-config.js`와 `.firebaserc`의 `YOUR_…` 값을 내 프로젝트 값으로 바꿔요.
3. 배포해요.

   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only hosting,firestore
   ```

4. `https://<프로젝트ID>.web.app` 에서 방을 만들고, 방장 화면의 **초대 메시지 복사**로 나온 링크를 단톡방에 올려요.

## 사용할 때 알아 둘 것

- 결과를 여는 열쇠는 참가한 **그 휴대폰, 그 브라우저**에만 있어요. 카톡에서 열어 참가했다면 결과도 카톡에서 열어야 해요. 다른 기기에서 보려면 참가 화면의 열쇠 코드를 보관해 두세요.
- 방장 화면도 방을 만든 브라우저에서만 열려요.
- 포스터를 바꾸려면 `public/poster.svg`를 교체하거나 `index.html`의 이미지 경로를 바꿔요. `.gitignore`가 `public/*.jpg|png`를 막아 두어서 실제 사진이 실수로 올라가지 않아요.
