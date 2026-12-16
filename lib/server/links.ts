// 연계 추천 [채택]·[거절]·[연계 끝남] → DB "연계" 표 (POST /api/elders/[id]/links)
// 화면 종류(lib/links.ts LinkKind)가 DB 연계종류보다 잘게 나뉘어서(건강지원 3가지), 화면 종류를 추천내용 JSON에 같이 남겨요.
// 상태: 채택 = 승인 · [거절 · 이미 받고 계심] = 거절 + 거절이유 "이미 받고 계심" · 다른 거절 = 거절 + 거절이유(적은 말) · [연계 끝남] = 완료
// 거절 이유는 "거절이유" 칸에 써요 (12/14 칸 추가). 그 전에 "근거"에 넣은 줄도 읽어요
import type { LinkRec } from "@/lib/types";
import { UserError } from "@/lib/errors.ts";
import { nowIso, ownElder, q, text } from "./sw.ts";

const DB_KIND: Record<string, string> = {
  생활지원: "생활지원", 주거지원: "주거지원", "건강지원 · 보건소": "건강지원", "건강지원 · 틀니": "건강지원", "건강지원 · 치매안심센터": "건강지원",
  특화: "특화지원", 사회참여: "사회참여", 장기요양: "장기요양",
};
const ALREADY = "이미 받고 계심";

/** DB 줄 → 화면 종류 */
export const kindOfLink = (추천내용: string | null, 연계종류: string) => {
  try { const k = (JSON.parse(추천내용 ?? "null") as { 화면종류?: string } | null)?.화면종류; if (k) return k; } catch { /* 옛 모양이면 DB 종류 그대로 */ }
  return 연계종류 === "특화지원" ? "특화" : 연계종류;
};

type Row = { 연계번호: string; 연계종류: string; 추천내용: string | null; 거절이유: string | null; 상태: string };
/** 거절 이유: 새 칸, 없으면 예전에 "근거"에 넣은 것 */
export const REJECT_REASON = `coalesce("거절이유", CASE WHEN "상태" = '거절' THEN "근거" END)`;

/** 화면이 보낸 전체 목록과 DB를 맞춰요. 달라진 것만 써요 */
export async function saveLinks(elderId: string, body: Record<string, unknown>) {
  await ownElder(elderId);
  const links = body.links, rejected = body.rejected, note = text(body.note, 200);
  if (!Array.isArray(links) || !Array.isArray(rejected) || links.length > 20 || rejected.length > 20) throw new UserError("연계 목록 모양이 맞지 않아요.", 400);
  const want = links.map((l) => l as LinkRec);
  if (!want.every((l) => DB_KIND[l?.kind] && (l.state === "진행" || l.state === "이미") && (l.org === undefined || (typeof l.org === "string" && l.org.length <= 100)))
    || !rejected.every((k) => typeof k === "string" && DB_KIND[k])) throw new UserError("연계 종류가 맞지 않아요.", 400);

  const rows = await q<Row>(`SELECT "연계번호", "연계종류", "추천내용", ${REJECT_REASON} AS "거절이유", "상태" FROM "연계" WHERE "사례번호" = ?1 AND "상태" IN ('승인', '거절')`, [elderId]);
  const now = nowIso();
  const linkRows = rows.filter((r) => r.상태 === "승인" || r.거절이유 === ALREADY);
  const rejectedKinds = rows.filter((r) => r.상태 === "거절" && r.거절이유 !== ALREADY).map((r) => kindOfLink(r.추천내용, r.연계종류));
  const add = (kind: string, 상태: string, 기관명: string | null, 거절이유: string | null) => q(
    `INSERT INTO "연계" ("사례번호", "연계종류", "기관명", "추천내용", "거절이유", "상태", "결정시각") VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
    [elderId, DB_KIND[kind], 기관명, JSON.stringify({ 화면종류: kind }), 거절이유, 상태, now]);

  for (const l of want) if (!linkRows.some((r) => kindOfLink(r.추천내용, r.연계종류) === l.kind))
    await add(l.kind, l.state === "진행" ? "승인" : "거절", l.org ?? null, l.state === "이미" ? ALREADY : null);
  for (const r of linkRows) if (!want.some((l) => l.kind === kindOfLink(r.추천내용, r.연계종류)))
    await q(`UPDATE "연계" SET "상태" = '완료', "결정시각" = ?2, "후속업무" = ?3 WHERE "연계번호" = ?1`, [r.연계번호, now, note || "연계 끝남"]);
  // [되돌리기]로 거절을 푼 것: 화면이 보낸 거절 목록에 없으면 거절 줄을 닫아요
  for (const r of rows) if (r.상태 === "거절" && r.거절이유 !== ALREADY && !(rejected as string[]).includes(kindOfLink(r.추천내용, r.연계종류) ?? ""))
    await q(`UPDATE "연계" SET "상태" = '완료', "결정시각" = ?2, "후속업무" = ?3 WHERE "연계번호" = ?1`, [r.연계번호, now, "거절 되돌림"]);
  for (const k of rejected as string[]) if (!rejectedKinds.includes(k)) await add(k, "거절", null, note || null);
}
