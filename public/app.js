import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { newKeyPair, pubOf, keyCode, parseKeyCode, sealDraw, openDraw } from "./crypto.js";

const $ = (id) => document.getElementById(id);
const VIEWS = ["view-loading", "view-noroom", "view-join", "view-wait", "view-reveal", "view-locked", "view-host-create", "view-host-denied", "view-host"];
function show(id) { VIEWS.forEach((v) => { $(v).hidden = v !== id; }); }
function setText(id, text) { $(id).textContent = text; }
function showMsg(id, text) { const el = $(id); el.textContent = text; el.hidden = !text; }

if (typeof nacl === "undefined") {
  showMsg("global-err", "필요한 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.");
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// 방은 주소의 ?room=… 으로 고른다. 없으면 새 방 만들기 화면.
const params = new URLSearchParams(location.search);
const ROOM_ID = (params.get("room") || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 40) || null;
const roomRef = ROOM_ID && doc(db, "rooms", ROOM_ID);
const membersRef = ROOM_ID && collection(db, "rooms", ROOM_ID, "members");
const drawRef = ROOM_ID && doc(db, "rooms", ROOM_ID, "draw", "result");
const roomUrl = (id, host) => `${location.origin}/?room=${id}${host ? "&host" : ""}`;

// 이 기기에서 만든 방 목록 (방장 화면 바로가기용)
const HOSTED = "manitto:hosted";
function loadHosted() { try { return JSON.parse(localStorage.getItem(HOSTED) || "[]"); } catch { return []; } }
function saveHosted(id, group) {
  const list = loadHosted().filter((r) => r.id !== id);
  list.unshift({ id, group });
  try { localStorage.setItem(HOSTED, JSON.stringify(list.slice(0, 20))); } catch { /* 무시 */ }
}

// ---------- 이 기기에 보관하는 열쇠 ----------
const KEY_STORE = `manitto:${ROOM_ID}:keys`;
function loadKeys() { try { return JSON.parse(localStorage.getItem(KEY_STORE) || "[]"); } catch { return []; } }
function saveKey(sec) {
  const keys = loadKeys();
  if (!keys.includes(sec)) keys.push(sec);
  try { localStorage.setItem(KEY_STORE, JSON.stringify(keys)); } catch { /* 저장 못 해도 진행 */ }
}
function keyForPub(pub) { return loadKeys().find((s) => { try { return pubOf(s) === pub; } catch { return false; } }) || null; }

// ---------- 상태 ----------
const state = { uid: null, room: undefined, members: [], draw: undefined, opened: false, typedKey: null };
const isHost = () => location.hash === "#host" || params.has("host");

function copy(text, msgId, okText) {
  const done = () => showMsg(msgId, okText);
  const fallback = () => {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy") ? done() : showMsg(msgId, "복사가 안 돼요. 위 내용을 길게 눌러 직접 복사해 주세요."); }
    catch { showMsg(msgId, "복사가 안 돼요. 위 내용을 길게 눌러 직접 복사해 주세요."); }
    ta.remove();
  };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}
function chip(text) { const c = document.createElement("span"); c.className = "chip"; c.textContent = text; return c; }

// ---------- 화면 그리기 ----------
function render() {
  if (!state.uid) { show("view-loading"); return; }
  if (!ROOM_ID) { renderHome(); return; }
  if (state.room === undefined) { show("view-loading"); return; }
  const room = state.room;
  const group = room?.group || "우리 모임";
  setText("title", `${group}의 마니또 뽑기`);
  document.title = `${group}의 마니또 뽑기`;
  if (isHost()) renderHost(room); else renderGuest(room);
}

function renderHome() {
  $("poster").hidden = false;
  $("poster").classList.remove("small");
  setText("title", "우리의 마니또 뽑기");
  setText("subtitle", "새 방을 만들고 링크를 단톡방에 올려 주세요");
  const mine = loadHosted();
  const list = $("my-rooms-list"); list.textContent = "";
  mine.forEach((r) => {
    const li = document.createElement("li");
    const a = document.createElement("a"); a.href = roomUrl(r.id, true); a.textContent = `${r.group || "이름 없는 방"} 방장 화면`;
    li.appendChild(a); list.appendChild(li);
  });
  $("my-rooms").hidden = mine.length === 0;
  show("view-host-create");
}

function renderGuest(room) {
  $("poster").hidden = false;
  $("poster").classList.remove("small");
  if (!room) { setText("subtitle", "이름만 넣으면 참가 끝!"); show("view-noroom"); return; }
  if (state.draw === undefined) { show("view-loading"); return; }

  const me = state.members.find((m) => m.uid === state.uid);

  // 1) 뽑기 결과가 있으면 열어 본다
  if (state.draw) {
    const secs = loadKeys();
    if (state.typedKey) secs.unshift(state.typedKey);
    const hit = openDraw(state.draw, secs);
    if (hit) { if (state.typedKey) saveKey(state.typedKey); renderReveal(room, hit); return; }
    setText("subtitle", "봉투가 도착했어요!");
    setText("locked-why", me
      ? "이 브라우저에는 열쇠가 없어요. 참가할 때 쓴 휴대폰과 브라우저로 이 링크를 열거나, 보관한 열쇠 코드를 붙여 넣어 주세요."
      : "이미 뽑기가 끝났어요. 참가했다면 참가할 때 쓴 휴대폰과 브라우저로 열거나, 보관한 열쇠 코드를 붙여 넣어 주세요. 참가하지 못했다면 방장에게 말해 주세요.");
    show("view-locked");
    return;
  }

  // 2) 참가했고 열쇠도 있으면 기다리는 화면
  const mySec = me ? keyForPub(me.pub) : null;
  if (me && mySec) {
    setText("subtitle", "방장이 뽑을 때까지 기다려 주세요");
    setText("wait-title", `${me.name}님, 참가 완료!`);
    setText("wait-count", `지금 참가한 사람 ${state.members.length}명`);
    const box = $("wait-names"); box.textContent = "";
    state.members.forEach((m) => box.appendChild(chip(m.name)));
    setText("key-code", keyCode(mySec));
    const canRename = room.status === "open";
    $("btn-rename").hidden = !canRename || !$("rename-box").hidden;
    if (!canRename) $("rename-box").hidden = true;
    show("view-wait");
    return;
  }

  // 3) 아직 참가 전
  setText("subtitle", room.status === "open" ? "이름만 넣으면 참가 끝!" : "지금은 참가를 받지 않아요");
  $("join-rejoin").hidden = !me;
  if (me && !$("f-name").value) $("f-name").value = me.name;
  $("btn-join").disabled = room.status !== "open";
  show("view-join");
}

function renderReveal(room, hit) {
  $("poster").hidden = !state.opened;
  $("poster").classList.add("small");
  setText("subtitle", `${hit.giver}님 앞으로 봉투가 도착했어요!`);
  setText("env-to", `To. ${hit.giver}`);
  setText("res-lead", `${hit.giver}님의 마니또는`);
  setText("res-target", hit.target);
  const facts = $("res-facts"); facts.textContent = "";
  if (room.budget) facts.appendChild(chip(`선물 ${room.budget}`));
  if (room.date) facts.appendChild(chip(`파티 ${room.date}`));
  $("envelope").classList.toggle("open", state.opened);
  $("envelope").hidden = state.opened;
  $("env-hint").hidden = state.opened;
  $("result").hidden = !state.opened;
  show("view-reveal");
}

function renderHost(room) {
  $("poster").hidden = true;
  if (!room) { setText("subtitle", "방장 화면"); show("view-noroom"); return; }
  if (room.hostUid !== state.uid) { setText("subtitle", "방장 화면"); show("view-host-denied"); return; }
  setText("subtitle", "방장 화면 · 참가 현황이 실시간으로 보여요");

  for (const [id, key] of [["h-group", "group"], ["h-budget", "budget"], ["h-date", "date"]]) {
    if (document.activeElement !== $(id)) $(id).value = room[key] || "";
  }
  const link = roomUrl(ROOM_ID);
  setText("share-text", `[${room.group || "우리 모임"} 마니또] 링크 열고 이름만 넣으면 참가 끝!\n${link}`);

  $("host-self").hidden = state.members.some((m) => m.uid === state.uid);

  const list = $("m-list"); list.textContent = "";
  state.members.forEach((m) => {
    const li = document.createElement("li");
    const dot = document.createElement("span"); dot.className = "dot";
    const name = document.createElement("span"); name.className = "name"; name.textContent = m.name;
    li.append(dot, name);
    if (room.status === "open") {
      const del = document.createElement("button"); del.className = "del"; del.textContent = "빼기";
      del.onclick = async () => {
        if (!del.classList.contains("armed")) { del.classList.add("armed"); del.textContent = "정말 뺄까요?"; return; }
        try { await deleteDoc(doc(membersRef, m.uid)); } catch (e) { showMsg("draw-err", "빼지 못했어요. 잠시 뒤에 다시 해 주세요."); }
      };
      li.appendChild(del);
    }
    list.appendChild(li);
  });
  setText("m-count", `참가 현황 ${state.members.length}명`);
  $("m-empty").hidden = state.members.length > 0;

  const drawn = room.status === "drawn";
  $("host-open").hidden = drawn;
  $("host-drawn").hidden = !drawn;
  $("btn-draw").textContent = state.members.length >= 3 ? `${state.members.length}명으로 마니또 뽑기` : "3명 이상 모이면 뽑을 수 있어요";
  $("btn-draw").disabled = state.members.length < 3;
  show("view-host");
}

// ---------- 참가자 동작 ----------
$("btn-join").onclick = async () => {
  const name = $("f-name").value.trim();
  if (!name) { showMsg("join-err", "이름을 넣어 주세요."); return; }
  const norm = (s) => s.replace(/\s+/g, "").toLowerCase();
  if (state.members.some((m) => m.uid !== state.uid && norm(m.name) === norm(name))) {
    showMsg("join-err", `'${name}' 이름으로 이미 참가했어요. 본인이 맞다면 방장에게 말해 주세요.`);
    return;
  }
  if (typeof nacl === "undefined") return;
  showMsg("join-err", "");
  $("btn-join").disabled = true;
  const kp = newKeyPair();
  saveKey(kp.sec);
  try {
    await setDoc(doc(membersRef, state.uid), { name, pub: kp.pub, joinedAt: serverTimestamp() });
  } catch (e) {
    showMsg("join-err", state.room?.status === "open" ? "참가하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요." : "지금은 참가를 받지 않아요. 방장에게 말해 주세요.");
  } finally { $("btn-join").disabled = false; }
};
$("f-name").addEventListener("keydown", (e) => { if (e.key === "Enter") $("btn-join").click(); });

// 참가 뒤 이름 바꾸기 (참가를 받는 동안만)
const normName = (s) => s.replace(/\s+/g, "").toLowerCase();
$("btn-rename").onclick = () => {
  const me = state.members.find((m) => m.uid === state.uid);
  $("f-rename").value = me ? me.name : "";
  showMsg("rename-err", "");
  $("btn-rename").hidden = true;
  $("rename-box").hidden = false;
  $("f-rename").focus();
};
$("btn-rename-cancel").onclick = () => { $("rename-box").hidden = true; render(); };
$("btn-rename-save").onclick = async () => {
  const name = $("f-rename").value.trim();
  if (!name) { showMsg("rename-err", "이름을 넣어 주세요."); return; }
  if (state.members.some((m) => m.uid !== state.uid && normName(m.name) === normName(name))) {
    showMsg("rename-err", `'${name}' 이름은 이미 다른 사람이 쓰고 있어요.`);
    return;
  }
  $("btn-rename-save").disabled = true;
  try {
    await updateDoc(doc(membersRef, state.uid), { name });
    $("rename-box").hidden = true;
    render();
  } catch (e) {
    showMsg("rename-err", state.room?.status === "open" ? "바꾸지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요." : "뽑기가 시작돼서 이름을 바꿀 수 없어요.");
  } finally { $("btn-rename-save").disabled = false; }
};
$("f-rename").addEventListener("keydown", (e) => { if (e.key === "Enter") $("btn-rename-save").click(); });

$("btn-copy-key").onclick = () => copy($("key-code").textContent, "key-copy-msg", "복사했어요. '나와의 채팅'에 붙여 넣어 보관하세요.");

$("envelope").onclick = () => {
  $("envelope").classList.add("open");
  setTimeout(() => { state.opened = true; render(); $("result").scrollIntoView({ behavior: "smooth", block: "center" }); }, 380);
};

$("btn-key").onclick = () => {
  const k = parseKeyCode($("f-key").value);
  if (!k) { showMsg("key-err", "열쇠 코드 형식이 아니에요. K-로 시작하는 코드 전체를 붙여 넣어 주세요."); return; }
  if (!openDraw(state.draw, [k])) { showMsg("key-err", "이 열쇠로는 열리지 않아요. 이번 뽑기에 참가할 때 받은 열쇠인지 확인해 주세요."); return; }
  showMsg("key-err", "");
  state.typedKey = k;
  render();
};

// ---------- 방장 동작 ----------
$("btn-create").onclick = async () => {
  showMsg("create-err", "");
  if (!state.uid) return;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  const group = $("c-group").value.trim() || "우리 모임";
  $("btn-create").disabled = true;
  try {
    await setDoc(doc(db, "rooms", id), {
      hostUid: state.uid,
      group,
      budget: $("c-budget").value.trim(),
      date: $("c-date").value.trim(),
      status: "open",
      createdAt: serverTimestamp(),
    });
    saveHosted(id, group);
    location.href = roomUrl(id, true);
  } catch (e) {
    showMsg("create-err", "방을 만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
    $("btn-create").disabled = false;
  }
};

let saveTimer = null;
for (const [id, key] of [["h-group", "group"], ["h-budget", "budget"], ["h-date", "date"]]) {
  $(id).addEventListener("input", () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { await updateDoc(roomRef, { [key]: $(id).value.trim() }); showMsg("h-saved", "저장했어요"); setTimeout(() => showMsg("h-saved", ""), 1500); }
      catch { showMsg("draw-err", "저장하지 못했어요. 인터넷 연결을 확인해 주세요."); }
    }, 600);
  });
}

$("btn-share").onclick = () => copy($("share-text").textContent, "share-msg", "복사했어요. 단톡방에 붙여 넣으세요.");

async function doDraw() {
  showMsg("draw-err", "");
  const counts = {};
  state.members.forEach((m) => { counts[m.name] = (counts[m.name] || 0) + 1; });
  const dup = Object.keys(counts).find((n) => counts[n] > 1);
  if (dup) { showMsg("draw-err", `'${dup}' 이름이 두 번 있어요. 중복 참가한 쪽을 '빼기'로 정리해 주세요.`); return false; }
  if (state.members.length < 3) { showMsg("draw-err", "3명 이상 모여야 뽑을 수 있어요."); return false; }
  const sealed = sealDraw(state.members.map((m) => ({ uid: m.uid, name: m.name, pub: m.pub })));
  const batch = writeBatch(db);
  batch.set(drawRef, { ...sealed, createdAt: serverTimestamp() });
  batch.update(roomRef, { status: "drawn" });
  try { await batch.commit(); return true; }
  catch { showMsg("draw-err", "뽑지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); return false; }
}
$("btn-draw").onclick = async () => { $("btn-draw").disabled = true; await doDraw(); render(); };

let pending = null;
function askConfirm(kind) {
  pending = kind;
  setText("redo-text", kind === "redo"
    ? "다시 뽑으면 모두의 마니또가 바뀌어요. 이미 결과를 본 사람에게는 새로 확인하라고 알려 주세요."
    : "참가를 다시 받으면 지금 결과는 지워져요. 새로 들어온 사람까지 모이면 다시 뽑아 주세요.");
  $("redo-box").hidden = true; $("redo-confirm").hidden = false;
}
function closeConfirm() { pending = null; $("redo-box").hidden = false; $("redo-confirm").hidden = true; }
$("btn-redo").onclick = () => askConfirm("redo");
$("btn-reopen").onclick = () => askConfirm("reopen");
$("btn-redo-no").onclick = closeConfirm;
$("btn-redo-yes").onclick = async () => {
  const kind = pending; closeConfirm();
  if (kind === "redo") { await doDraw(); return; }
  const batch = writeBatch(db);
  batch.delete(drawRef);
  batch.update(roomRef, { status: "open" });
  try { await batch.commit(); } catch { showMsg("draw-err", "바꾸지 못했어요. 다시 눌러 주세요."); }
};

// 방 초기화: 참가자와 결과를 지우고 참가를 다시 받는다. 방장과 모임 정보는 남긴다.
$("btn-reset").onclick = () => {
  showMsg("reset-msg", "");
  setText("reset-text", `참가자 ${state.members.length}명과 뽑기 결과가 모두 지워지고 되돌릴 수 없어요. 모두 링크로 다시 참가해야 해요.`);
  $("btn-reset").hidden = true; $("reset-confirm").hidden = false;
};
function closeReset() { $("btn-reset").hidden = false; $("reset-confirm").hidden = true; }
$("btn-reset-no").onclick = closeReset;
$("btn-reset-yes").onclick = async () => {
  $("btn-reset-yes").disabled = true;
  const batch = writeBatch(db);
  state.members.forEach((m) => batch.delete(doc(membersRef, m.uid)));
  batch.delete(drawRef);
  batch.update(roomRef, { status: "open" });
  try { await batch.commit(); closeReset(); showMsg("reset-msg", "초기화했어요. 단톡방에 다시 참가해 달라고 알려 주세요."); }
  catch { showMsg("draw-err", "초기화하지 못했어요. 다시 눌러 주세요."); }
  finally { $("btn-reset-yes").disabled = false; }
};

// ---------- 실시간 연결 ----------
let unsubs = [];
function listen() {
  unsubs.forEach((u) => u()); unsubs = [];
  if (!ROOM_ID) return;
  const fail = () => showMsg("global-err", "연결이 끊겼어요. 인터넷 연결을 확인하고 새로고침해 주세요.");
  unsubs.push(onSnapshot(roomRef, (s) => { state.room = s.exists() ? s.data() : null; render(); }, fail));
  unsubs.push(onSnapshot(membersRef, (qs) => {
    state.members = qs.docs.map((d) => ({ uid: d.id, ...d.data() }))
      .sort((a, b) => (a.joinedAt?.toMillis?.() ?? Infinity) - (b.joinedAt?.toMillis?.() ?? Infinity));
    render();
  }, fail));
  unsubs.push(onSnapshot(drawRef, (s) => {
    const next = s.exists() ? s.data() : null;
    if (JSON.stringify(next?.entries) !== JSON.stringify(state.draw?.entries)) state.opened = false;
    state.draw = next; render();
  }, fail));
}

window.addEventListener("hashchange", render);
onAuthStateChanged(auth, (user) => {
  if (user) { state.uid = user.uid; listen(); render(); }
});
signInAnonymously(auth).catch(() => {
  showMsg("global-err", "접속하지 못했어요. 잠시 뒤에 새로고침해 주세요.");
});
render();

// 참가 화면 링크는 지금 방으로
document.querySelectorAll("a.to-join").forEach((a) => { a.href = ROOM_ID ? roomUrl(ROOM_ID) : "./"; });
