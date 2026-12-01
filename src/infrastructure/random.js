// 브라우저의 안전한 난수.
export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));

export function randomInt(max) {
  const r = new Uint32Array(1);
  crypto.getRandomValues(r);
  return r[0] % max;
}
