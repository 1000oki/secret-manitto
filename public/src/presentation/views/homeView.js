// 주소에 방이 없을 때: 새 방 만들기 화면.
import { $, show, setText, showMsg, setPoster } from "../dom.js";

export function renderHome(ctx) {
  setPoster({ visible: true });
  setText("title", "우리의 마니또 뽑기");
  setText("subtitle", "새 방을 만들고 링크를 단톡방에 올려 주세요");

  const mine = ctx.hostedRooms.list();
  const list = $("my-rooms-list");
  list.textContent = "";
  mine.forEach((r) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = ctx.roomUrl(r.id, true);
    a.textContent = `${r.group || "이름 없는 방"} 방장 화면`;
    li.appendChild(a);
    list.appendChild(li);
  });
  $("my-rooms").hidden = mine.length === 0;
  show("view-host-create");
}

export function bindHome(ctx) {
  $("btn-create").onclick = async () => {
    showMsg("create-err", "");
    if (!ctx.state.uid) return;
    $("btn-create").disabled = true;
    try {
      const id = await ctx.host.createRoom(ctx.state.uid, {
        group: $("c-group").value,
        budget: $("c-budget").value,
        date: $("c-date").value,
      });
      location.href = ctx.roomUrl(id, true);
    } catch {
      showMsg("create-err", "방을 만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
      $("btn-create").disabled = false;
    }
  };
}
