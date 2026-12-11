// 진짜 DB의 가상 어르신과 진짜 AI로 초안을 만들어 봐요. 초안은 DB에 저장하지 않고, AI를 부른 횟수만 적어요.
// 이 폴더에서:  node --env-file=../음성_에이전트/.env.local 시험/돌려보기.ts E-049 "급격한 건강악화"
import { collectCase, draftForm13, Form13Error } from "../사이트에_넣을_것/lib/form13.ts";

const [id = "E-049", kind = "사고(부상·입원)"] = process.argv.slice(2);
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_D1_DATABASE_ID: database, CLOUDFLARE_API_TOKEN: token } = process.env;
if (!account || !database || !token) throw new Form13Error("DB 설정이 없어요. --env-file 을 확인해 주세요.", 503);
const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}/query`, {
  method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ sql: `SELECT "기록번호", "메모", "저장시각" FROM "방문기록" WHERE "사례번호" = ?1 AND "긴급" = '예' ORDER BY "일자" DESC LIMIT 1`, params: [id] }),
});
const visit = (await res.json()).result?.[0]?.results?.[0];
if (!visit) throw new Error(`${id}에는 긴급 기록이 없어요.`);
const c = await collectCase({ 사례번호: id, 기록번호: visit.기록번호, 종류: kind, 내용: visit.메모, 등록시각: visit.저장시각, 처리결과: "서비스 중지" });
console.log(JSON.stringify(await draftForm13(c), null, 1));
