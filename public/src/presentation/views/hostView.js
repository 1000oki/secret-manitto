// 방장 화면: 모임 정보, 초대 링크, 참가 현황, 뽑기, 다시 뽑기, 초기화.
import { $, show, setText, showMsg, setPoster, copyText } from "../dom.js";
import { errorText, NETWORK_FAIL } from "../messages.js";
import { MIN_MEMBERS } from "../../domain/draw.js";
import { groupName, isDrawn, isHostOf, isOpen } from "../../domain/room.js";

const INFO_FIELDS = [["h-group", "group"], ["h-budget", "budget"], ["h-date", "date"]];

export function renderHost(ctx) {
  const { state } = ctx;
  const room = state.room;
  setPoster({ visible: false });
  if (!room) { setText("subtitle", "방장 화면"); show("view-noroom"); return; }
  if (!isHostOf(room, state.uid)) { setText("subtitle", "방장 화면"); show("view-host-denied"); return; }
  setText("subtitle", "방장 화면 · 참가 현황이 실시간으로 보여요");

  // 입력 중인 칸은 덮어쓰지 않는다.
  for (const [id, field] of INFO_FIELDS) {
    if (document.activeElement !== $(id)) $(id).value = room[field] || "";
  }
  setText("share-text", `[${groupName(room)} 마니또] 링크 열고 이름만 넣으면 참가 끝!\n${ctx.roomUrl(ctx.roomId)}`);
  $("host-self").hidden = state.members.some((m) => m.uid === state.uid);

  renderMembers(ctx, isOpen(room));

  const count = state.members.length;
  $("host-open").hidden = isDrawn(room);
  $("host-drawn").hidden = !isDrawn(room);
  $("btn-draw").textContent = count >= MIN_MEMBERS ? `${count}명으로 마니또 뽑기` : `${MIN_MEMBERS}명 이상 모이면 뽑을 수 있어요`;
  $("btn-draw").disabled = count < MIN_MEMBERS;
  show("view-host");
}

function renderMembers(ctx, canRemove) {
  const { members } = ctx.state;
  const list = $("m-list");
  list.textContent = "";
  members.forEach((m) => {
    const li = document.createElement("li");
    const dot = document.createElement("span"); dot.className = "dot";
    const name = document.createElement("span"); name.className = "name"; name.textContent = m.name;
    li.append(dot, name);
    if (canRemove) li.appendChild(removeButton(ctx, m));
    list.appendChild(li);
  });
  setText("m-count", `참가 현황 ${members.length}명`);
  $("m-empty").hidden = members.length > 0;
}

// 한 번 누르면 "정말 뺄까요?", 한 번 더 누르면 뺀다.
function removeButton(ctx, member) {
  const del = document.createElement("button");
  del.className = "del";
  del.textContent = "빼기";
  del.onclick = async () => {
    if (!del.classList.contains("armed")) { del.classList.add("armed"); del.textContent = "정말 뺄까요?"; return; }
    try { await ctx.host.removeMember(member.uid); } catch { showMsg("draw-err", "빼지 못했어요. 잠시 뒤에 다시 해 주세요."); }
  };
  return del;
}

export function bindHost(ctx) {
  const { state } = ctx;

  // 모임 정보는 입력을 멈추고 0.6초 뒤에 저장
  let saveTimer = null;
  for (const [id, field] of INFO_FIELDS) {
    $(id).addEventListener("input", () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => {
        try {
          await ctx.host.updateInfo(field, $(id).value);
          showMsg("h-saved", "저장했어요");
          setTimeout(() => showMsg("h-saved", ""), 1500);
        } catch { showMsg("draw-err", "저장하지 못했어요. 인터넷 연결을 확인해 주세요."); }
      }, 600);
    });
  }

  $("btn-share").onclick = () => copyText($("share-text").textContent, "share-msg", "복사했어요. 단톡방에 붙여 넣으세요.");

  async function draw() {
    showMsg("draw-err", "");
    try { await ctx.host.draw(state.members); } catch (err) {
      showMsg("draw-err", errorText(err, { fallback: `뽑지 못했어요. ${NETWORK_FAIL}` }));
    }
  }
  $("btn-draw").onclick = async () => { $("btn-draw").disabled = true; await draw(); ctx.render(); };

  // 다시 뽑기 / 참가 다시 받기 확인
  let pending = null;
  const askConfirm = (kind) => {
    pending = kind;
    setText("redo-text", kind === "redo"
      ? "다시 뽑으면 모두의 마니또가 바뀌어요. 이미 결과를 본 사람에게는 새로 확인하라고 알려 주세요."
      : "참가를 다시 받으면 지금 결과는 지워져요. 새로 들어온 사람까지 모이면 다시 뽑아 주세요.");
    $("redo-box").hidden = true; $("redo-confirm").hidden = false;
  };
  const closeConfirm = () => { pending = null; $("redo-box").hidden = false; $("redo-confirm").hidden = true; };
  $("btn-redo").onclick = () => askConfirm("redo");
  $("btn-reopen").onclick = () => askConfirm("reopen");
  $("btn-redo-no").onclick = closeConfirm;
  $("btn-redo-yes").onclick = async () => {
    const kind = pending;
    closeConfirm();
    if (kind === "redo") { await draw(); return; }
    try { await ctx.host.reopen(); } catch { showMsg("draw-err", "바꾸지 못했어요. 다시 눌러 주세요."); }
  };

  // 방 초기화
  const closeReset = () => { $("btn-reset").hidden = false; $("reset-confirm").hidden = true; };
  $("btn-reset").onclick = () => {
    showMsg("reset-msg", "");
    setText("reset-text", `참가자 ${state.members.length}명과 뽑기 결과가 모두 지워지고 되돌릴 수 없어요. 모두 링크로 다시 참가해야 해요.`);
    $("btn-reset").hidden = true; $("reset-confirm").hidden = false;
  };
  $("btn-reset-no").onclick = closeReset;
  $("btn-reset-yes").onclick = async () => {
    $("btn-reset-yes").disabled = true;
    try {
      await ctx.host.reset(state.members);
      closeReset();
      showMsg("reset-msg", "초기화했어요. 단톡방에 다시 참가해 달라고 알려 주세요.");
    } catch { showMsg("draw-err", "초기화하지 못했어요. 다시 눌러 주세요."); }
    finally { $("btn-reset-yes").disabled = false; }
  };
}
