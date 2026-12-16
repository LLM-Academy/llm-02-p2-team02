// 제미나이를 부른 횟수를 팀이 함께 쓰는 DB의 "AI사용" 표에 세요. (표 설명: db/AI사용_표.sql)
import { hasDatabase, runSql } from "./d1.ts";

const MAX_WAIT = 3000; // 세는 것 때문에 사람이 기다리지 않게, 이보다 오래 걸리면 그냥 넘어가요

/** 한 번 불렀다고 적어요. 적지 못해도 오류를 내지 않아요. 날짜는 DB가 오후 5시(한도가 채워지는 때) 기준으로 넣어요. */
export async function countAi(agent: string) {
  try {
    if (!hasDatabase()) return;
    const late = new Promise((_, fail) => setTimeout(fail, MAX_WAIT, new Error("너무 늦어요")).unref());
    await Promise.race([late, runSql(
      `INSERT INTO "AI사용" ("에이전트") VALUES (?1) ON CONFLICT ("날짜", "에이전트") DO UPDATE SET "횟수" = "횟수" + 1`, [agent],
    )]);
  } catch (e) {
    console.error("AI 사용 횟수를 세지 못했어요.", e instanceof Error ? e.message : e);
  }
}
