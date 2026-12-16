// 시연용 로그인 (1안, 12/15 재훈 결정) — 서버(proxy.ts, /api/login)에서만 써요.
// 비밀번호와 쿠키 서명 값은 환경 변수(LOGIN_PASSWORD, LOGIN_SECRET)로만 받아요. 공개 저장소라 코드에 쓰지 않아요.
// 둘 다 비어 있으면 비밀번호 없이 시연 화면을 둘러볼 수 있어요.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

type Env = Record<string, string | undefined>;

export type Role = "caregiver" | "social-worker";
export type Account = { id: string; role: Role; label: string; home: string };

/** 시연 계정. 더미데이터 번호와 같아요 (W-01 담당 어르신 15명, S-01 전 어르신). 늘리면 API의 고정값(CAREGIVER_ID·SW_ID)도 로그인 값으로 바꿔야 해요 */
export const ACCOUNTS: Account[] = [
  { id: "W-01", role: "caregiver", label: "생활지원사", home: "/caregiver" },
  { id: "S-01", role: "social-worker", label: "전담복지사", home: "/social-worker" },
];

export const COOKIE = "login";
export const MAX_AGE = 12 * 60 * 60; // 12시간 (초)

/** off: 로그인 없음(둘 다 비어 있음) · on: 로그인 켜짐 · half: 하나만 넣어서 막아 둠 */
export function loginMode(env: Env): "off" | "on" | "half" {
  const pw = Boolean(env.LOGIN_PASSWORD), secret = Boolean(env.LOGIN_SECRET);
  return pw && secret ? "on" : pw || secret ? "half" : "off";
}

export const findAccount = (id: string | null | undefined) => ACCOUNTS.find((a) => a.id === id) ?? null;

const hash = (s: string) => createHash("sha256").update(s).digest();
const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

export function passwordOk(input: string, env: Env): boolean {
  const pw = env.LOGIN_PASSWORD;
  return Boolean(pw) && timingSafeEqual(hash(input), hash(pw as string));
}

/** 쿠키 값: "계정번호.만료(초).서명" */
export function makeToken(id: string, secret: string, nowSec: number): string {
  const body = `${id}.${nowSec + MAX_AGE}`;
  return `${body}.${sign(body, secret)}`;
}

export function readToken(token: string | null | undefined, secret: string, nowSec: number): Account | null {
  if (!token || !secret) return null;
  const cut = token.lastIndexOf(".");
  if (cut < 0) return null;
  const body = token.slice(0, cut), mac = Buffer.from(token.slice(cut + 1));
  const want = Buffer.from(sign(body, secret));
  if (mac.length !== want.length || !timingSafeEqual(mac, want)) return null;
  const [id, exp] = body.split(".");
  if (!(Number(exp) > nowSec)) return null;
  return findAccount(id);
}

export type Decision =
  | { kind: "pass" }
  | { kind: "redirect"; to: string }
  | { kind: "deny"; status: number; message: string };

const OPEN = ["/login", "/api/login", "/api/logout"];
/** 생활지원사 화면이 쓰는 API. 여기 없는 /api/* 는 모두 전담복지사 것으로 봐요 → 새 API를 만들면 생활지원사에게는 저절로 막혀요 */
const CAREGIVER_API = ["/api/caregiver-requests", "/api/caregiver-todos", "/api/elders", "/api/records", "/api/tag", "/api/transcribe", "/api/service-logs"];
const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** 주소 하나를 들여보낼지 정해요. who: 쿠키로 확인한 계정 (없으면 null) */
export function decide(path: string, mode: "off" | "on" | "half", who: Account | null): Decision {
  if (mode === "off") return { kind: "pass" };
  if (mode === "half") return { kind: "deny", status: 503, message: "로그인 설정이 반만 되어 있어요. LOGIN_PASSWORD 와 LOGIN_SECRET 을 둘 다 넣거나 둘 다 비워 주세요." };
  if (OPEN.some((p) => under(path, p))) return { kind: "pass" }; // 로그인한 사람도 다른 계정으로 다시 들어갈 수 있게 열어 둬요
  if (!who) return under(path, "/api") ? { kind: "deny", status: 401, message: "로그인이 필요해요." } : { kind: "redirect", to: "/login" };
  if (path === "/") return { kind: "redirect", to: who.home };
  const other = ACCOUNTS.find((a) => a.role !== who.role && under(path, a.home));
  if (other) return { kind: "redirect", to: who.home }; // 다른 직군 화면은 내 화면으로 돌려보내요
  if (under(path, "/api") && (CAREGIVER_API.includes(path) ? "caregiver" : "social-worker") !== who.role)
    return { kind: "deny", status: 403, message: "이 계정으로는 볼 수 없는 자료예요." }; // 화면뿐 아니라 자료 주소도 직군별로 막아요 (12/16)
  return { kind: "pass" };
}
