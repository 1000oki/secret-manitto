// 화면을 다루는 작은 도구들.
export const $ = (id) => document.getElementById(id);

const VIEWS = [
  "view-loading", "view-noroom", "view-join", "view-wait", "view-reveal", "view-locked",
  "view-host-create", "view-host-denied", "view-host",
];
export function show(id) { VIEWS.forEach((v) => { $(v).hidden = v !== id; }); }
export function setText(id, text) { $(id).textContent = text; }
export function showMsg(id, text) { const el = $(id); el.textContent = text; el.hidden = !text; }

export function chip(text) {
  const c = document.createElement("span");
  c.className = "chip";
  c.textContent = text;
  return c;
}

export function setPoster({ visible, small = false }) {
  $("poster").hidden = !visible;
  $("poster").classList.toggle("small", small);
}

// 클립보드 복사. 막혀 있으면 예전 방식으로 한 번 더 시도한다.
export function copyText(text, msgId, okText) {
  const failText = "복사가 안 돼요. 위 내용을 길게 눌러 직접 복사해 주세요.";
  const done = () => showMsg(msgId, okText);
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy") ? done() : showMsg(msgId, failText); } catch { showMsg(msgId, failText); }
    ta.remove();
  };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}

// Enter 키로 버튼 누르기
export function submitOnEnter(inputId, buttonId) {
  $(inputId).addEventListener("keydown", (e) => { if (e.key === "Enter") $(buttonId).click(); });
}
