import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 카톡 같은 메신저는 미리보기 그림을 전체 주소로만 읽는다.
// SITE_URL을 주지 않으면 .firebaserc의 프로젝트 ID로 https://<ID>.web.app 을 쓴다.
function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  try {
    const id = JSON.parse(readFileSync(".firebaserc", "utf8")).projects?.default;
    if (id) return `https://${id}.web.app`;
  } catch { /* 없으면 아래 기본값 */ }
  return "";
}

const fillSiteUrl = () => ({
  name: "fill-site-url",
  transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", siteUrl()),
});

export default defineConfig({
  plugins: [react(), fillSiteUrl()],
  build: {
    rollupOptions: {
      output: {
        // 자주 안 바뀌는 라이브러리는 따로 묶어서 브라우저 캐시를 오래 쓴다.
        manualChunks: { firebase: ["firebase/app", "firebase/auth", "firebase/firestore"], react: ["react", "react-dom"] },
      },
    },
  },
});
