// 고른 사진을 브라우저에서 작게 줄여 data URL(JPEG)로 만든다. 무료 한도를 아끼려고 100KB 안팎으로.
const MAX_SIDE = 800;
const MAX_CHARS = 140_000; // data URL 길이(≈ 100KB). 규칙 상한(200,000자)보다 넉넉히 작게.

async function load(file) {
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { /* 아래 방식으로 */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

export async function shrinkImage(file) {
  if (!file?.type?.startsWith("image/")) throw new Error("not-image");
  const src = await load(file);
  let side = MAX_SIDE;
  for (let i = 0; i < 6; i += 1) {
    const scale = Math.min(1, side / Math.max(src.width, src.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(src.width * scale);
    canvas.height = Math.round(src.height * scale);
    canvas.getContext("2d").drawImage(src, 0, 0, canvas.width, canvas.height);
    for (const q of [0.7, 0.5]) {
      const url = canvas.toDataURL("image/jpeg", q);
      if (url.length <= MAX_CHARS) return url;
    }
    side = Math.round(side * 0.75);
  }
  throw new Error("too-big");
}
