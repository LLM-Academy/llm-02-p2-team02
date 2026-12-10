import { createHash, timingSafeEqual } from "node:crypto";

type Env = Record<string, string | undefined>;

const hash = (s: string) => createHash("sha256").update(s).digest();
const refuse = (message: string, status: number, headers: Record<string, string> = {}) =>
  new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", ...headers } });

/** 비밀번호가 맞으면 null, 아니면 거절하는 답을 돌려줘요. 사용자 이름은 무엇이든 괜찮아요.
 *  ask가 false면 비밀번호 창을 띄우지 않고, 화면에 보여 줄 안내만 보내요. */
export function gate(header: string | null, env: Env, ask = true): Response | null {
  const refused = check(header, env);
  if (!refused || ask) return refused;
  const error = refused.status === 401 ? "비밀번호가 필요해요. 화면을 새로 고쳐 주세요." : "비밀번호(APP_PASSWORD)를 아직 정하지 않았어요.";
  return Response.json({ error }, { status: refused.status, headers: { "cache-control": "no-store" } });
}

function check(header: string | null, env: Env): Response | null {
  if (env.NODE_ENV === "development" && !env.VERCEL) return null; // 내 컴퓨터(npm run dev)
  const password = env.APP_PASSWORD;
  // 인터넷에 올렸는데 비밀번호를 안 정했으면 열지 않고 막아요.
  if (!password) return env.VERCEL || env.NODE_ENV === "production" ? refuse("비밀번호(APP_PASSWORD)를 아직 정하지 않았어요.", 503) : null;
  const decoded = header?.startsWith("Basic ") ? Buffer.from(header.slice(6), "base64").toString("utf8") : "";
  const colon = decoded.indexOf(":");
  if (colon >= 0 && timingSafeEqual(hash(decoded.slice(colon + 1)), hash(password))) return null;
  return refuse("비밀번호가 필요해요.", 401, { "www-authenticate": 'Basic realm="voice-record", charset="UTF-8"' });
}
