// 자물쇠(공개키)와 열쇠(비밀키)로 짝을 잠그고 여는 부분. 전역 nacl(tweetnacl)을 쓴다.
const te = new TextEncoder();
const td = new TextDecoder("utf-8", { fatal: true });

export function toB64(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return btoa(s);
}
export function fromB64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function newKeyPair() {
  const kp = nacl.box.keyPair();
  return { pub: toB64(kp.publicKey), sec: toB64(kp.secretKey) };
}
export function pubOf(secB64) {
  return toB64(nacl.box.keyPair.fromSecretKey(fromB64(secB64)).publicKey);
}

// 열쇠 코드: 사람이 옮겨 적기 쉬운 형태
export function keyCode(secB64) { return "K-" + secB64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export function parseKeyCode(text) {
  const m = String(text || "").trim().match(/K-([A-Za-z0-9_-]{40,})/);
  if (!m) return null;
  let b = m[1].replace(/-/g, "+").replace(/_/g, "/");
  while (b.length % 4) b += "=";
  try { const k = fromB64(b); return k.length === 32 ? toB64(k) : null; } catch { return null; }
}

function nonceFor(base, i) {
  const n = base.slice();
  n[23] ^= i & 255;
  n[22] ^= (i >> 8) & 255;
  return n;
}

// 모두가 자기 자신이 아닌 사람을, 한 바퀴로 이어지게 뽑는다.
export function drawCycle(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let j = n - 1; j > 0; j--) {
    const r = new Uint32Array(1);
    crypto.getRandomValues(r);
    const k = r[0] % (j + 1);
    [a[j], a[k]] = [a[k], a[j]];
  }
  const to = new Array(n);
  for (let x = 0; x < n; x++) to[a[x]] = a[(x + 1) % n];
  return to;
}

// members: [{ uid, name, pub }] → 저장할 뽑기 결과. 방장도 열 수 없다.
export function sealDraw(members) {
  const to = drawCycle(members.length);
  const eph = nacl.box.keyPair();
  const base = nacl.randomBytes(24);
  const entries = members.map((m, i) => ({
    uid: m.uid,
    name: m.name,
    sealed: toB64(nacl.box(te.encode(members[to[i]].name), nonceFor(base, i), fromB64(m.pub), eph.secretKey)),
  }));
  return { eph: toB64(eph.publicKey), base: toB64(base), entries };
}

// 가진 열쇠들로 열어 본다. 열리면 { giver, target }.
export function openDraw(draw, secs) {
  if (!draw || !Array.isArray(draw.entries)) return null;
  const eph = fromB64(draw.eph), base = fromB64(draw.base);
  for (const s of secs) {
    const sec = fromB64(s);
    for (let i = 0; i < draw.entries.length; i++) {
      const e = draw.entries[i];
      const plain = nacl.box.open(fromB64(e.sealed), nonceFor(base, i), eph, sec);
      if (plain) { try { return { giver: e.name, target: td.decode(plain) }; } catch { /* 다음 */ } }
    }
  }
  return null;
}
