// 화면에 보이는 오류 문구. 도메인 오류(code)를 사람이 읽는 말로 바꾼다.
import { DomainError, ErrorCode } from "../domain/errors.js";

export const NETWORK_FAIL = "인터넷 연결을 확인하고 다시 눌러 주세요.";
export const CRYPTO_FAIL = "필요한 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.";

const common = {
  [ErrorCode.EMPTY_NAME]: () => "이름을 넣어 주세요.",
  [ErrorCode.CRYPTO_UNAVAILABLE]: () => CRYPTO_FAIL,
  [ErrorCode.DUPLICATE_NAME]: ({ name }) => `'${name}' 이름이 두 번 있어요. 중복 참가한 쪽을 '빼기'로 정리해 주세요.`,
  [ErrorCode.NOT_ENOUGH_MEMBERS]: ({ min }) => `${min}명 이상 모여야 뽑을 수 있어요.`,
  [ErrorCode.BAD_KEY_CODE]: () => "열쇠 코드 형식이 아니에요. K-로 시작하는 코드 전체를 붙여 넣어 주세요.",
  [ErrorCode.KEY_NOT_MATCH]: () => "이 열쇠로는 열리지 않아요. 이번 뽑기에 참가할 때 받은 열쇠인지 확인해 주세요.",
};

// 같은 code라도 상황에 따라 문구가 다를 때 overrides로 바꾼다.
// 도메인 오류가 아니면(네트워크, 권한 등) fallback 문구를 쓴다.
export function errorText(err, { fallback, overrides = {} }) {
  if (!(err instanceof DomainError)) return fallback;
  const pick = overrides[err.code] || common[err.code];
  return pick ? pick(err.detail) : fallback;
}

// 모임 사진을 고르거나 올리다 실패했을 때.
export function posterError(err) {
  if (err?.message === "not-image") return "사진 파일만 올릴 수 있어요.";
  if (err?.message === "too-big") return "사진을 줄이지 못했어요. 다른 사진으로 해 주세요.";
  return `사진을 올리지 못했어요. ${NETWORK_FAIL}`;
}
