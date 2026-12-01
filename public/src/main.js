// 시작점: 각 층을 만들어 서로 연결하고(조립), 실시간 데이터를 화면에 흘려보낸다.
import { firebaseConfig } from "../firebase-config.js";
import { groupName, sanitizeRoomId } from "./domain/room.js";
import { createGuestUseCases } from "./application/guestUseCases.js";
import { createHostUseCases } from "./application/hostUseCases.js";
import { createFirebase } from "./infrastructure/firebase/client.js";
import { createRoomRepository } from "./infrastructure/firebase/roomRepository.js";
import { naclCipher } from "./infrastructure/crypto/naclCipher.js";
import { createKeyStore, createHostedRoomsStore } from "./infrastructure/storage/localStores.js";
import * as random from "./infrastructure/random.js";
import { show, setText, showMsg } from "./presentation/dom.js";
import { CRYPTO_FAIL } from "./presentation/messages.js";
import { renderHome, bindHome } from "./presentation/views/homeView.js";
import { renderGuest, bindGuest } from "./presentation/views/guestView.js";
import { renderHost, bindHost } from "./presentation/views/hostView.js";

if (!naclCipher.isAvailable()) showMsg("global-err", CRYPTO_FAIL);

// 방은 주소의 ?room=… 으로 고른다. 없으면 새 방 만들기 화면. &host 가 붙으면 방장 화면.
const params = new URLSearchParams(location.search);
const roomId = sanitizeRoomId(params.get("room"));
const isHostMode = () => location.hash === "#host" || params.has("host");
const roomUrl = (id, host) => `${location.origin}/?room=${id}${host ? "&host" : ""}`;

// ---------- 조립 ----------
const firebase = createFirebase(firebaseConfig);
const repo = createRoomRepository(firebase.db);
const hostedRooms = createHostedRoomsStore();
const keyStore = createKeyStore(roomId, naclCipher.pubOf);

const state = { uid: null, room: undefined, members: [], draw: undefined, opened: false, typedKey: null };

const ctx = {
  state,
  roomId,
  roomUrl,
  hostedRooms,
  render,
  guest: createGuestUseCases({ roomId, repo, cipher: naclCipher, keyStore }),
  host: createHostUseCases({ roomId, repo, cipher: naclCipher, hostedRooms, random }),
};

// ---------- 화면 ----------
function render() {
  if (!state.uid) { show("view-loading"); return; }
  if (!roomId) { renderHome(ctx); return; }
  if (state.room === undefined) { show("view-loading"); return; }
  const title = `${groupName(state.room)}의 마니또 뽑기`;
  setText("title", title);
  document.title = title;
  if (isHostMode()) renderHost(ctx); else renderGuest(ctx);
}

bindHome(ctx);
bindGuest(ctx);
bindHost(ctx);

// ---------- 실시간 연결 ----------
let stopWatching = () => {};
function listen() {
  stopWatching();
  if (!roomId) return;
  stopWatching = repo.watch(roomId, {
    onRoom: (room) => { state.room = room; render(); },
    onMembers: (members) => { state.members = members; render(); },
    onDraw: (draw) => {
      // 결과가 바뀌면(다시 뽑기) 봉투를 다시 닫는다.
      if (JSON.stringify(draw?.entries) !== JSON.stringify(state.draw?.entries)) state.opened = false;
      state.draw = draw;
      render();
    },
    onError: () => showMsg("global-err", "연결이 끊겼어요. 인터넷 연결을 확인하고 새로고침해 주세요."),
  });
}

window.addEventListener("hashchange", render);
firebase.signIn(
  (uid) => { state.uid = uid; listen(); render(); },
  () => showMsg("global-err", "접속하지 못했어요. 잠시 뒤에 새로고침해 주세요."),
);
render();

// 참가 화면 링크는 지금 방으로
document.querySelectorAll("a.to-join").forEach((a) => { a.href = roomId ? roomUrl(roomId) : "./"; });
