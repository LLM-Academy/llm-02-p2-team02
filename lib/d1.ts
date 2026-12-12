// Cloudflare D1에 SQL을 보내요. 열쇠(API 토큰)는 서버에서만 써요.
import { callService, UserError } from "./errors.ts";

const NAMES = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_D1_DATABASE_ID", "CLOUDFLARE_API_TOKEN"] as const;

/** DB가 연결돼 있나요? 설정이 하나도 없으면 false, 일부만 있으면 알려 줘요. */
export function hasDatabase() {
  const missing = NAMES.filter((name) => !process.env[name]);
  if (missing.length === NAMES.length) return false;
  if (missing.length) throw new UserError(`DB 설정이 덜 됐어요. .env.local에 ${missing.join(", ")}을(를) 넣어 주세요.`, 503);
  return true;
}

/** SQL을 실행하고 나온 줄을 돌려줘요. 값은 SQL에 이어 붙이지 말고 ?1, ?2 자리에 params로 넣어요. */
export async function runSql<Row>(sql: string, params: string[]): Promise<Row[]> {
  const [account, database, token] = NAMES.map((name) => process.env[name]!);
  const base = process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";
  const res = await callService("DB", `${base}/accounts/${encodeURIComponent(account)}/d1/database/${encodeURIComponent(database)}/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ sql, params }),
  });
  const data = (await res.json()) as { success?: boolean; errors?: unknown; result?: { success?: boolean; results?: Row[] }[] };
  if (!data.success || !data.result?.[0]?.success) {
    console.error("DB 답이 이상해요.", JSON.stringify(data.errors)?.slice(0, 500));
    throw new UserError("DB에서 오류가 났어요. 다시 해 보세요.");
  }
  return data.result[0].results ?? [];
}
