// 여러 화면에서 같이 쓰는 작은 조각들.
export function Chip({ children }) {
  return <span className="chip">{children}</span>;
}

// 문구가 있을 때만 보이는 안내/오류 줄.
export function Msg({ kind = "err", children }) {
  return children ? <p className={`msg ${kind}`}>{children}</p> : null;
}

export function Header({ title, subtitle }) {
  return (
    <header className="head">
      <span className="eyebrow">SECRET MANITTO · YEAR-END PARTY</span>
      <h1 className="gloss">{title}</h1>
      <p className="sub">{subtitle}</p>
    </header>
  );
}

export function Poster({ visible, small }) {
  if (!visible) return null;
  return (
    <img className={small ? "poster small" : "poster"} src="/poster.svg" alt="마니또 포스터" width="1000" height="1347" />
  );
}

export function Loading() {
  return (
    <section className="card center">
      <p className="sub">불러오는 중이에요…</p>
    </section>
  );
}

// Enter 키로 제출
export const onEnter = (fn) => (e) => { if (e.key === "Enter") fn(); };
