// 참가자 화면들: 참가하기 → 참가 완료 → 봉투 도착 → 내 마니또, 그리고 열쇠가 없을 때.
import { useEffect, useRef, useState } from "react";
import { ErrorCode } from "../../domain/errors.js";
import { useServices } from "../services.js";
import { useCopy } from "../hooks.js";
import { errorText, NETWORK_FAIL } from "../messages.js";
import { Chip, Msg, onEnter } from "../components.jsx";

export function JoinView({ uid, me, open, members }) {
  const { guest } = useServices();
  const [name, setName] = useState(me?.name ?? "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function join() {
    setErr("");
    setBusy(true);
    try {
      await guest.join({ uid, members }, name);
    } catch (e) {
      setErr(errorText(e, {
        fallback: open ? `참가하지 못했어요. ${NETWORK_FAIL}` : "지금은 참가를 받지 않아요. 방장에게 말해 주세요.",
        overrides: {
          [ErrorCode.NAME_TAKEN]: ({ name: n }) => `'${n}' 이름으로 이미 참가했어요. 본인이 맞다면 방장에게 말해 주세요.`,
        },
      }));
    } finally { setBusy(false); }
  }

  return (
    <section className="card">
      {me && <p className="note warn">이 브라우저에는 결과를 여는 열쇠가 없어요. 이름을 넣고 다시 참가해 주세요.</p>}
      <label htmlFor="f-name">내 이름
        <input id="f-name" maxLength={20} placeholder="예: 김민수" autoComplete="nickname"
          value={name} onChange={(e) => setName(e.target.value)} onKeyDown={onEnter(join)} />
      </label>
      <Msg>{err}</Msg>
      <button className="btn" onClick={join} disabled={busy || !open}>참가하기</button>
    </section>
  );
}

export function WaitView({ uid, me, keyCode, canRename, members }) {
  const [copyMsg, copy] = useCopy();
  return (
    <div className="stack">
      <section className="card center">
        <span className="heart" aria-hidden="true">♥</span>
        <h2>{me.name}님, 참가 완료!</h2>
        <p className="sub">방장이 뽑기를 누르면 이 화면에<br />봉투가 도착해요.</p>
        {canRename && <RenameForm uid={uid} me={me} members={members} />}
      </section>
      <section className="card">
        <span className="label-pink">지금 참가한 사람 {members.length}명</span>
        <div className="chips">{members.map((m) => <Chip key={m.uid}>{m.name}</Chip>)}</div>
      </section>
      <p className="sub center-text">결과도 이 휴대폰, 이 브라우저로 확인해 주세요</p>
      <details className="backup">
        <summary>다른 휴대폰이나 브라우저로 결과를 볼 수도 있다면</summary>
        <div className="keybox">
          <p className="hint">아래 열쇠 코드를 카톡 '나와의 채팅'에 보관해 두세요. 남에게는 보여 주지 마세요.</p>
          <div className="mono">{keyCode}</div>
          <button className="btn ghost small" onClick={() => copy(keyCode, "복사했어요. '나와의 채팅'에 붙여 넣어 보관하세요.")}>열쇠 코드 복사</button>
          <Msg kind="ok">{copyMsg}</Msg>
        </div>
      </details>
    </div>
  );
}

// 뽑기 전까지 이름 바꾸기
function RenameForm({ uid, me, members }) {
  const { guest } = useServices();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  function start() { setName(me.name); setErr(""); setEditing(true); }

  async function save() {
    setErr("");
    setBusy(true);
    try {
      await guest.rename({ uid, members }, name);
      setEditing(false);
    } catch (e) {
      setErr(errorText(e, {
        fallback: `바꾸지 못했어요. ${NETWORK_FAIL}`,
        overrides: { [ErrorCode.NAME_TAKEN]: ({ name: n }) => `'${n}' 이름은 이미 다른 사람이 쓰고 있어요.` },
      }));
    } finally { setBusy(false); }
  }

  if (!editing) return <button className="btn ghost small" onClick={start}>이름 바꾸기</button>;
  return (
    <div className="confirm rename">
      <label htmlFor="f-rename">새 이름
        <input id="f-rename" maxLength={20} autoComplete="nickname" autoFocus
          value={name} onChange={(e) => setName(e.target.value)} onKeyDown={onEnter(save)} />
      </label>
      <Msg>{err}</Msg>
      <button className="btn" onClick={save} disabled={busy}>바꾸기</button>
      <button className="btn ghost" onClick={() => setEditing(false)}>취소</button>
    </div>
  );
}

export function RevealView({ hit, room, opened, onOpen }) {
  const [opening, setOpening] = useState(false);
  const resultRef = useRef(null);

  useEffect(() => { if (!opened) setOpening(false); }, [opened]);
  useEffect(() => {
    if (opened) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [opened]);

  function open() {
    setOpening(true);
    setTimeout(onOpen, 380); // 봉투 열리는 애니메이션 뒤에 결과를 보여 준다
  }

  return (
    <div className="stack center-items">
      {!opened && (
        <>
          <button className={opening ? "envelope open" : "envelope"} onClick={open} aria-label="봉투 열기">
            <span className="seal" aria-hidden="true">♥</span>
            <span className="to">To. {hit.giver}</span>
          </button>
          <p className="sub center-text">봉투를 눌러 열어 보세요.<br />주변에 아무도 없는지 확인!</p>
        </>
      )}
      {opened && (
        <section className="result" ref={resultRef}>
          <p className="sub">{hit.giver}님의 마니또는</p>
          <div className="target">{hit.target}</div>
          <p className="sub">님을 몰래 챙겨 주세요</p>
          <div className="chips center">
            {room.budget && <Chip>선물 {room.budget}</Chip>}
            {room.date && <Chip>만나는 날 {room.date}</Chip>}
          </div>
          <p className="secret">만나는 날까지 절대 비밀이에요</p>
        </section>
      )}
    </div>
  );
}

export function LockedView({ joined, draw, onUnlock }) {
  const { guest } = useServices();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  function unlock() {
    try {
      const key = guest.unlockWithCode(draw, code);
      setErr("");
      onUnlock(key);
    } catch (e) {
      setErr(errorText(e, { fallback: "열지 못했어요. 다시 눌러 주세요." }));
    }
  }

  return (
    <section className="card">
      <h2>봉투가 도착했지만 열쇠가 없어요</h2>
      <p className="sub">
        {joined
          ? "이 브라우저에는 열쇠가 없어요. 참가할 때 쓴 휴대폰과 브라우저로 이 링크를 열거나, 보관한 열쇠 코드를 붙여 넣어 주세요."
          : "이미 뽑기가 끝났어요. 참가했다면 참가할 때 쓴 휴대폰과 브라우저로 열거나, 보관한 열쇠 코드를 붙여 넣어 주세요. 참가하지 못했다면 방장에게 말해 주세요."}
      </p>
      <label htmlFor="f-key">열쇠 코드
        <input id="f-key" placeholder="K-로 시작하는 코드" autoComplete="off"
          value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={onEnter(unlock)} />
      </label>
      <Msg>{err}</Msg>
      <button className="btn" onClick={unlock}>봉투 열기</button>
    </section>
  );
}

export function NoRoomView() {
  return (
    <section className="card center">
      <h2>방을 찾을 수 없어요</h2>
      <p className="sub">받은 링크가 맞는지 확인해 주세요. 방장이 방을 지웠을 수도 있어요.</p>
      <a className="btn ghost small" href="/">새 방 만들기</a>
    </section>
  );
}
