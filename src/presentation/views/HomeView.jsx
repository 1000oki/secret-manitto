// 주소에 방이 없을 때: 새 방 만들기.
import { useMemo, useState } from "react";
import { DEFAULT_GROUP } from "../../domain/room.js";
import { useServices } from "../services.js";
import { Msg } from "../components.jsx";

export function HomeView({ uid }) {
  const { host, hostedRooms, roomUrl } = useServices();
  const [form, setForm] = useState({ group: DEFAULT_GROUP, budget: "", date: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const mine = useMemo(() => hostedRooms.list(), [hostedRooms]);
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  async function create() {
    setErr("");
    if (!uid) return;
    setBusy(true);
    try {
      const id = await host.createRoom(uid, form);
      location.href = roomUrl(id, true);
    } catch {
      setErr("방을 만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <h2>새 방 만들기</h2>
      <p className="sub">방을 만든 사람이 방장이 돼요. 방장 화면은 지금 이 휴대폰, 이 브라우저에서만 열려요.</p>
      <label htmlFor="c-group">모임 이름 <input id="c-group" maxLength={30} {...field("group")} /></label>
      <div className="row2">
        <label htmlFor="c-budget">선물 금액 <input id="c-budget" maxLength={20} placeholder="예: 3만원 이내" {...field("budget")} /></label>
        <label htmlFor="c-date">파티 날짜 <input id="c-date" maxLength={20} placeholder="예: 12월 27일" {...field("date")} /></label>
      </div>
      <Msg>{err}</Msg>
      <button className="btn" onClick={create} disabled={busy}>방 만들기</button>
      {mine.length > 0 && (
        <div>
          <span className="label-pink">내가 만든 방</span>
          <ul className="mlist">
            {mine.map((r) => (
              <li key={r.id}><a href={roomUrl(r.id, true)}>{`${r.group || "이름 없는 방"} 방장 화면`}</a></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
