// 참가자 화면: 참가하기 → 참가 완료 → 봉투 도착 → 내 마니또.
import { $, show, setText, showMsg, chip, setPoster, copyText, submitOnEnter } from "../dom.js";
import { errorText, NETWORK_FAIL } from "../messages.js";
import { ErrorCode } from "../../domain/errors.js";
import { isOpen } from "../../domain/room.js";

export function renderGuest(ctx) {
  const { state } = ctx;
  const room = state.room;
  setPoster({ visible: true });
  if (!room) { setText("subtitle", "이름만 넣으면 참가 끝!"); show("view-noroom"); return; }
  if (state.draw === undefined) { show("view-loading"); return; }

  const view = ctx.guest.resolveView(state);
  switch (view.kind) {
    case "reveal": renderReveal(ctx, view.hit); return;
    case "locked": renderLocked(view); return;
    case "wait": renderWait(ctx, view); return;
    default: renderJoin(ctx, view);
  }
}

function renderLocked({ joined }) {
  setText("subtitle", "봉투가 도착했어요!");
  setText("locked-why", joined
    ? "이 브라우저에는 열쇠가 없어요. 참가할 때 쓴 휴대폰과 브라우저로 이 링크를 열거나, 보관한 열쇠 코드를 붙여 넣어 주세요."
    : "이미 뽑기가 끝났어요. 참가했다면 참가할 때 쓴 휴대폰과 브라우저로 열거나, 보관한 열쇠 코드를 붙여 넣어 주세요. 참가하지 못했다면 방장에게 말해 주세요.");
  show("view-locked");
}

function renderWait(ctx, { me, keyCode, canRename }) {
  const { members } = ctx.state;
  setText("subtitle", "방장이 뽑을 때까지 기다려 주세요");
  setText("wait-title", `${me.name}님, 참가 완료!`);
  setText("wait-count", `지금 참가한 사람 ${members.length}명`);
  const box = $("wait-names");
  box.textContent = "";
  members.forEach((m) => box.appendChild(chip(m.name)));
  setText("key-code", keyCode);
  // 이름 바꾸는 중이면 입력칸을 그대로 둔다.
  if (!canRename) $("rename-box").hidden = true;
  $("btn-rename").hidden = !canRename || !$("rename-box").hidden;
  show("view-wait");
}

function renderJoin(ctx, { me, open }) {
  setText("subtitle", open ? "이름만 넣으면 참가 끝!" : "지금은 참가를 받지 않아요");
  $("join-rejoin").hidden = !me;
  if (me && !$("f-name").value) $("f-name").value = me.name;
  $("btn-join").disabled = !open;
  show("view-join");
}

function renderReveal(ctx, hit) {
  const { room, opened } = ctx.state;
  setPoster({ visible: opened, small: true });
  setText("subtitle", `${hit.giver}님 앞으로 봉투가 도착했어요!`);
  setText("env-to", `To. ${hit.giver}`);
  setText("res-lead", `${hit.giver}님의 마니또는`);
  setText("res-target", hit.target);
  const facts = $("res-facts");
  facts.textContent = "";
  if (room.budget) facts.appendChild(chip(`선물 ${room.budget}`));
  if (room.date) facts.appendChild(chip(`파티 ${room.date}`));
  $("envelope").classList.toggle("open", opened);
  $("envelope").hidden = opened;
  $("env-hint").hidden = opened;
  $("result").hidden = !opened;
  show("view-reveal");
}

export function bindGuest(ctx) {
  const { state } = ctx;

  // 참가하기
  $("btn-join").onclick = async () => {
    showMsg("join-err", "");
    $("btn-join").disabled = true;
    try {
      await ctx.guest.join(state, $("f-name").value);
    } catch (err) {
      showMsg("join-err", errorText(err, {
        fallback: isOpen(state.room) ? `참가하지 못했어요. ${NETWORK_FAIL}` : "지금은 참가를 받지 않아요. 방장에게 말해 주세요.",
        overrides: {
          [ErrorCode.NAME_TAKEN]: ({ name }) => `'${name}' 이름으로 이미 참가했어요. 본인이 맞다면 방장에게 말해 주세요.`,
        },
      }));
    } finally { $("btn-join").disabled = false; }
  };
  submitOnEnter("f-name", "btn-join");

  // 이름 바꾸기 (참가를 받는 동안만)
  $("btn-rename").onclick = () => {
    const me = state.members.find((m) => m.uid === state.uid);
    $("f-rename").value = me ? me.name : "";
    showMsg("rename-err", "");
    $("btn-rename").hidden = true;
    $("rename-box").hidden = false;
    $("f-rename").focus();
  };
  $("btn-rename-cancel").onclick = () => { $("rename-box").hidden = true; ctx.render(); };
  $("btn-rename-save").onclick = async () => {
    showMsg("rename-err", "");
    $("btn-rename-save").disabled = true;
    try {
      await ctx.guest.rename(state, $("f-rename").value);
      $("rename-box").hidden = true;
      ctx.render();
    } catch (err) {
      showMsg("rename-err", errorText(err, {
        fallback: isOpen(state.room) ? `바꾸지 못했어요. ${NETWORK_FAIL}` : "뽑기가 시작돼서 이름을 바꿀 수 없어요.",
        overrides: {
          [ErrorCode.NAME_TAKEN]: ({ name }) => `'${name}' 이름은 이미 다른 사람이 쓰고 있어요.`,
        },
      }));
    } finally { $("btn-rename-save").disabled = false; }
  };
  submitOnEnter("f-rename", "btn-rename-save");

  $("btn-copy-key").onclick = () =>
    copyText($("key-code").textContent, "key-copy-msg", "복사했어요. '나와의 채팅'에 붙여 넣어 보관하세요.");

  // 봉투 열기
  $("envelope").onclick = () => {
    $("envelope").classList.add("open");
    setTimeout(() => {
      state.opened = true;
      ctx.render();
      $("result").scrollIntoView({ behavior: "smooth", block: "center" });
    }, 380);
  };

  // 보관한 열쇠 코드로 열기
  $("btn-key").onclick = () => {
    try {
      state.typedKey = ctx.guest.unlockWithCode(state.draw, $("f-key").value);
      showMsg("key-err", "");
      ctx.render();
    } catch (err) {
      showMsg("key-err", errorText(err, { fallback: "열지 못했어요. 다시 눌러 주세요." }));
    }
  };
}
