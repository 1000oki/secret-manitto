// 시작점: 각 층을 만들어 서로 연결(조립)하고 React 화면을 띄운다.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { firebaseConfig } from "./firebase-config.js";
import { sanitizeRoomId } from "./domain/room.js";
import { createGuestUseCases } from "./application/guestUseCases.js";
import { createHostUseCases } from "./application/hostUseCases.js";
import { createFirebase } from "./infrastructure/firebase/client.js";
import { createRoomRepository } from "./infrastructure/firebase/roomRepository.js";
import { naclCipher } from "./infrastructure/crypto/naclCipher.js";
import { createKeyStore, createHostedRoomsStore, createPosterCache } from "./infrastructure/storage/localStores.js";
import { shrinkImage } from "./infrastructure/image.js";
import * as random from "./infrastructure/random.js";
import { ServicesContext } from "./presentation/services.js";
import { App } from "./presentation/App.jsx";

// 방은 주소의 ?room=… 으로 고른다. 없으면 새 방 만들기 화면. &host 가 붙으면 방장 화면.
const params = new URLSearchParams(location.search);
const roomId = sanitizeRoomId(params.get("room"));
const roomUrl = (id, host) => `${location.origin}/?room=${id}${host ? "&host" : ""}`;

const firebase = createFirebase(firebaseConfig);
const repo = createRoomRepository(firebase.db);
const hostedRooms = createHostedRoomsStore();
const posterCache = createPosterCache();
const keyStore = createKeyStore(roomId, naclCipher.pubOf);

const services = {
  roomId,
  roomUrl,
  hostParam: params.has("host"),
  cryptoReady: naclCipher.isAvailable(),
  auth: firebase,
  repo,
  hostedRooms,
  posterCache,
  guest: createGuestUseCases({ roomId, repo, cipher: naclCipher, keyStore }),
  host: createHostUseCases({ roomId, repo, cipher: naclCipher, hostedRooms, posterCache, random, shrinkImage }),
};

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ServicesContext.Provider value={services}>
      <App />
    </ServicesContext.Provider>
  </StrictMode>,
);
