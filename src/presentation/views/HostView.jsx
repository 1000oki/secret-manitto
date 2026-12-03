// 방장 화면: 모임 정보, 초대 링크, 참가 현황, 뽑기, 다시 뽑기, 초기화, 삭제.
import { useEffect, useRef, useState } from "react";
import { MIN_MEMBERS } from "../../domain/draw.js";
import { groupName, isDrawn, isOpen } from "../../domain/room.js";
import { useServices } from "../services.js";
import { useCopy } from "../hooks.js";
import { errorText, NETWORK_FAIL, posterError } from "../messages.js";
import { Msg } from "../components.jsx";
import { GoogleCard } from "./GoogleCard.jsx";

export function HostView({ auth, room, members, posterSrc }) {
  const { host, roomId, roomUrl } = useServices();
  const { uid } = auth;
  const [err, setErr] = useState("");
  const [drawing, setDrawing] = useState(false);
  const joined = members.some((m) => m.uid === uid);

  async function draw() {
    setErr("");
    setDrawing(true);
    try { await host.draw(members); } catch (e) {
      setErr(errorText(e, { fallback: `뽑지 못했어요. ${NETWORK_FAIL}` }));
    } finally { setDrawing(false); }
  }

  return (
    <div className="stack">
      <InfoCard room={room} onError={setErr} />
      <PosterCard src={posterSrc} />
      <ShareCard room={room} />
      {!joined && (
        <p className="note">방장도 참가해야 마니또에 들어가요. <a href={roomUrl(roomId)}>참가 화면으로 가기</a></p>
      )}
      <MembersCard members={members} canRemove={isOpen(room)} onError={setErr} />
      <Msg>{err}</Msg>
      {isDrawn(room)
        ? <DrawnPanel onRedraw={draw} onError={setErr} />
        : (
          <div className="stack">
            <button className="btn" onClick={draw} disabled={drawing || members.length < MIN_MEMBERS}>
              {members.length >= MIN_MEMBERS ? `${members.length}명으로 마니또 뽑기` : `${MIN_MEMBERS}명 이상 모이면 뽑을 수 있어요`}
            </button>
          </div>
        )}
      <ResetCard members={members} onError={setErr} />
      <DeleteCard members={members} onError={setErr} />
    </div>
  );
}

const INFO_FIELDS = ["group", "budget", "date"];

// 모임 정보는 입력을 멈추고 0.6초 뒤에 저장. 입력 중인 칸은 실시간 값으로 덮어쓰지 않는다.
function InfoCard({ room, onError }) {
  const { host } = useServices();
  const [values, setValues] = useState(() => Object.fromEntries(INFO_FIELDS.map((f) => [f, room[f] || ""])));
  const [saved, setSaved] = useState(false);
  const focused = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    setValues((v) => {
      const next = { ...v };
      INFO_FIELDS.forEach((f) => { if (focused.current !== f) next[f] = room[f] || ""; });
      return next;
    });
  }, [room.group, room.budget, room.date]);

  function change(field, value) {
    setValues((v) => ({ ...v, [field]: value }));
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        await host.updateInfo(field, value);
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } catch { onError("저장하지 못했어요. 인터넷 연결을 확인해 주세요."); }
    }, 600);
  }

  const input = (field, id, props) => (
    <input id={id} {...props} value={values[field]}
      onFocus={() => { focused.current = field; }} onBlur={() => { focused.current = null; }}
      onChange={(e) => change(field, e.target.value)} />
  );

  return (
    <section className="card">
      <label htmlFor="h-group">모임 이름 {input("group", "h-group", { maxLength: 30 })}</label>
      <div className="row2">
        <label htmlFor="h-budget">선물 금액 {input("budget", "h-budget", { maxLength: 20, placeholder: "예: 3만원 이내" })}</label>
        <label htmlFor="h-date">만나는 날 {input("date", "h-date", { maxLength: 20, placeholder: "예: 3월 14일" })}</label>
      </div>
      {saved && <p className="msg ok">저장했어요</p>}
    </section>
  );
}

// 모임 사진: 참가자 화면 위쪽 포스터 자리에 보인다.
function PosterCard({ src }) {
  const { host } = useServices();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef(null);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setBusy(true);
    try { await host.setPoster(file); } catch (x) { setErr(posterError(x)); } finally { setBusy(false); }
  }

  async function remove() {
    setErr("");
    setBusy(true);
    try { await host.removePoster(); } catch { setErr(`사진을 지우지 못했어요. ${NETWORK_FAIL}`); } finally { setBusy(false); }
  }

  return (
    <section className="card">
      <span className="label-pink">모임 사진</span>
      <p className="sub">참가자 화면 위쪽에 보여요. 방 링크를 아는 사람은 누구나 볼 수 있어요.</p>
      {src && <img className="poster-preview" src={src} alt="모임 사진 미리보기" />}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      <Msg>{err}</Msg>
      <div className="row-btns">
        <button className="btn ghost small" onClick={() => fileRef.current?.click()} disabled={busy}>
          {busy ? "올리는 중…" : src ? "사진 바꾸기" : "사진 올리기"}
        </button>
        {src && <button className="btn ghost small" onClick={remove} disabled={busy}>사진 지우기</button>}
      </div>
    </section>
  );
}

function ShareCard({ room }) {
  const { roomId, roomUrl } = useServices();
  const [msg, copy] = useCopy();
  const text = `[${groupName(room)} 마니또] 링크 열고 이름만 넣으면 참가 끝!\n${roomUrl(roomId)}`;
  return (
    <section className="card">
      <span className="label-pink">단톡방에 올릴 링크</span>
      <div className="mono">{text}</div>
      <button className="btn ghost small" onClick={() => copy(text, "복사했어요. 단톡방에 붙여 넣으세요.")}>초대 메시지 복사</button>
      <Msg kind="ok">{msg}</Msg>
    </section>
  );
}

function MembersCard({ members, canRemove, onError }) {
  return (
    <section className="card members">
      <span className="label-pink">참가 현황 {members.length}명</span>
      <ul className="mlist">
        {members.map((m) => (
          <li key={m.uid}>
            <span className="dot" />
            <span className="name">{m.name}</span>
            {canRemove && <RemoveButton uid={m.uid} onError={onError} />}
          </li>
        ))}
      </ul>
      {members.length === 0 && <p className="sub">아직 참가한 사람이 없어요. 링크를 단톡방에 올려 주세요.</p>}
    </section>
  );
}

// 한 번 누르면 "정말 뺄까요?", 한 번 더 누르면 뺀다.
function RemoveButton({ uid, onError }) {
  const { host } = useServices();
  const [armed, setArmed] = useState(false);
  async function click() {
    if (!armed) { setArmed(true); return; }
    try { await host.removeMember(uid); } catch { onError("빼지 못했어요. 잠시 뒤에 다시 해 주세요."); }
  }
  return <button className={armed ? "del armed" : "del"} onClick={click}>{armed ? "정말 뺄까요?" : "빼기"}</button>;
}

const CONFIRM_TEXT = {
  redo: "다시 뽑으면 모두의 마니또가 바뀌어요. 이미 결과를 본 사람에게는 새로 확인하라고 알려 주세요.",
  reopen: "참가를 다시 받으면 지금 결과는 지워져요. 새로 들어온 사람까지 모이면 다시 뽑아 주세요.",
};

function DrawnPanel({ onRedraw, onError }) {
  const { host } = useServices();
  const [pending, setPending] = useState(null); // "redo" | "reopen" | null

  async function confirm() {
    const kind = pending;
    setPending(null);
    if (kind === "redo") { await onRedraw(); return; }
    try { await host.reopen(); } catch { onError("바꾸지 못했어요. 다시 눌러 주세요."); }
  }

  return (
    <div className="stack">
      <section className="card center">
        <span className="heart" aria-hidden="true">♥</span>
        <h2>뽑기 완료!</h2>
        <p className="sub">모두의 화면에 봉투가 도착했어요. 짝은 각자의 열쇠로 잠겨 있어서 방장도 몰라요.</p>
      </section>
      {pending ? (
        <div className="confirm">
          <p className="sub">{CONFIRM_TEXT[pending]}</p>
          <button className="btn" onClick={confirm}>네, 할게요</button>
          <button className="btn ghost" onClick={() => setPending(null)}>취소</button>
        </div>
      ) : (
        <div className="confirm">
          <button className="btn ghost" onClick={() => setPending("redo")}>다시 뽑기</button>
          <button className="btn ghost" onClick={() => setPending("reopen")}>참가 다시 받기</button>
        </div>
      )}
    </div>
  );
}

// 참가자와 결과를 지우고 참가를 다시 받는다. 방장과 모임 정보는 남는다.
function ResetCard({ members, onError }) {
  const { host } = useServices();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function reset() {
    setBusy(true);
    try {
      await host.reset(members);
      setConfirming(false);
      setMsg("초기화했어요. 단톡방에 다시 참가해 달라고 알려 주세요.");
    } catch { onError("초기화하지 못했어요. 다시 눌러 주세요."); } finally { setBusy(false); }
  }

  return (
    <section className="card">
      <span className="label-pink">방 초기화</span>
      <p className="sub">참가자와 뽑기 결과를 모두 지우고 처음부터 다시 받아요. 방장과 모임 정보는 그대로예요.</p>
      {confirming ? (
        <div className="confirm">
          <p className="sub">참가자 {members.length}명과 뽑기 결과가 모두 지워지고 되돌릴 수 없어요. 모두 링크로 다시 참가해야 해요.</p>
          <button className="btn" onClick={reset} disabled={busy}>네, 모두 지울게요</button>
          <button className="btn ghost" onClick={() => setConfirming(false)}>취소</button>
        </div>
      ) : (
        <button className="btn ghost small" onClick={() => { setMsg(""); setConfirming(true); }}>방 초기화</button>
      )}
      <Msg kind="ok">{msg}</Msg>
    </section>
  );
}

// 방을 통째로 지운다. 지우면 처음 화면으로 간다.
function DeleteCard({ members, onError }) {
  const { host } = useServices();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await host.deleteRoom(members);
      location.href = "/";
    } catch {
      onError("방을 지우지 못했어요. 다시 눌러 주세요.");
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <span className="label-pink">방 삭제</span>
      <p className="sub">마니또가 끝났다면 방을 지워 주세요. 모임 정보, 참가자, 뽑기 결과가 모두 사라져요.</p>
      {confirming ? (
        <div className="confirm">
          <p className="sub">이 방과 링크가 완전히 사라지고 되돌릴 수 없어요. 링크를 열면 '방을 찾을 수 없어요'가 나와요.</p>
          <button className="btn" onClick={remove} disabled={busy}>네, 방을 지울게요</button>
          <button className="btn ghost" onClick={() => setConfirming(false)}>취소</button>
        </div>
      ) : (
        <button className="btn ghost small" onClick={() => setConfirming(true)}>방 삭제</button>
      )}
    </section>
  );
}

export function HostDeniedView({ auth }) {
  const { roomId, roomUrl } = useServices();
  return (
    <div className="stack">
      <section className="card center">
        <h2>방장 화면은 방을 연 사람만 볼 수 있어요</h2>
        <p className="sub">참가하려면 아래 버튼을 눌러 주세요.</p>
        <a className="btn" href={roomUrl(roomId)}>참가 화면으로</a>
      </section>
      {!auth.google && (
        <GoogleCard
          auth={auth}
          title="방장이신가요?"
          desc="방을 만들 때 쓴 구글 계정으로 로그인하면 방장 화면이 열려요."
        />
      )}
    </div>
  );
}
