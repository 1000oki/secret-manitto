// 자물쇠(공개키)와 열쇠(비밀키)로 짝을 잠그고 여는 부분. tweetnacl의 box를 쓴다.
import nacl from "tweetnacl";
// 저장 형식: { eph, base, entries: [{ uid, name, sealed }] } — 바꾸면 이미 뽑은 결과를 못 연다.
const te = new TextEncoder();
const td = new TextDecoder("utf-8", { fatal: true });

function toB64(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return btoa(s);
}
function fromB64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function nonceFor(base, i) {
  const n = base.slice();
  n[23] ^= i & 255;
  n[22] ^= (i >> 8) & 255;
  return n;
}

export const naclCipher = {
  isAvailable: () => !!nacl?.box,

  newKeyPair() {
    const kp = nacl.box.keyPair();
    return { pub: toB64(kp.publicKey), sec: toB64(kp.secretKey) };
  },

  pubOf(secB64) {
    return toB64(nacl.box.keyPair.fromSecretKey(fromB64(secB64)).publicKey);
  },

  // 열쇠 코드: 사람이 옮겨 적기 쉬운 형태
  keyCode(secB64) {
    return "K-" + secB64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },

  parseKeyCode(text) {
    const m = String(text || "").trim().match(/K-([A-Za-z0-9_-]{40,})/);
    if (!m) return null;
    let b = m[1].replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    try { const k = fromB64(b); return k.length === 32 ? toB64(k) : null; } catch { return null; }
  },

  // assignments: [{ giver: {uid, name, pub}, target: {name} }] → 저장할 뽑기 결과. 방장도 열 수 없다.
  seal(assignments) {
    const eph = nacl.box.keyPair();
    const base = nacl.randomBytes(24);
    const entries = assignments.map(({ giver, target }, i) => ({
      uid: giver.uid,
      name: giver.name,
      sealed: toB64(nacl.box(te.encode(target.name), nonceFor(base, i), fromB64(giver.pub), eph.secretKey)),
    }));
    return { eph: toB64(eph.publicKey), base: toB64(base), entries };
  },

  // 가진 열쇠들로 열어 본다. 열리면 { giver, target }.
  open(draw, secs) {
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
  },
};
