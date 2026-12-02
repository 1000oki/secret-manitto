// 방장용 구글 로그인 카드. 방장 권한이 구글 계정에 묶여 다른 기기·브라우저에서도 방장 화면을 열 수 있다.
import { useState } from "react";
import { Msg } from "../components.jsx";

// 구글은 앱 안 브라우저(웹뷰)에서 로그인을 막는다(disallowed_useragent).
const IN_APP = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i;
const isKakao = () => /KAKAOTALK/i.test(navigator.userAgent);

export function GoogleCard({ auth, title, desc, onDone }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (IN_APP.test(navigator.userAgent)) {
    const openOutside = () => {
      location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`;
    };
    return (
      <section className="card">
        <h2>{title}</h2>
        <p className="sub">앱 안 브라우저에서는 구글이 로그인을 막아요. 크롬이나 사파리에서 열어 주세요.</p>
        {isKakao() && <button className="btn ghost small" onClick={openOutside}>다른 브라우저로 열기</button>}
      </section>
    );
  }

  async function connect() {
    setErr("");
    setBusy(true);
    try {
      await auth.connectGoogle();
      onDone?.();
    } catch (e) {
      if (e?.code !== "auth/popup-closed-by-user" && e?.code !== "auth/cancelled-popup-request") {
        setErr(e?.code === "auth/popup-blocked"
          ? "팝업이 막혔어요. 팝업을 허용하고 다시 눌러 주세요."
          : "구글 로그인을 하지 못했어요. 다시 눌러 주세요.");
      }
    } finally { setBusy(false); }
  }

  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="sub">{desc}</p>
      <Msg>{err}</Msg>
      <button className="btn ghost small" onClick={connect} disabled={busy}>구글로 로그인</button>
    </section>
  );
}
