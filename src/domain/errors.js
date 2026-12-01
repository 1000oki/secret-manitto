// 규칙을 어겼을 때 던지는 오류. 문구는 화면 층이 code를 보고 정한다.
export class DomainError extends Error {
  constructor(code, detail = {}) {
    super(code);
    this.name = "DomainError";
    this.code = code;
    this.detail = detail;
  }
}

export const ErrorCode = Object.freeze({
  EMPTY_NAME: "EMPTY_NAME",
  NAME_TAKEN: "NAME_TAKEN",
  DUPLICATE_NAME: "DUPLICATE_NAME",
  NOT_ENOUGH_MEMBERS: "NOT_ENOUGH_MEMBERS",
  BAD_KEY_CODE: "BAD_KEY_CODE",
  KEY_NOT_MATCH: "KEY_NOT_MATCH",
  CRYPTO_UNAVAILABLE: "CRYPTO_UNAVAILABLE",
});
