-- AI(제미나이)를 하루에 몇 번 불렀는지 팀이 함께 세는 표예요. 무료 한도는 gemini-3.5-flash-lite 기준 하루 500번이에요.
-- 여러 번 실행해도 이미 있는 표와 횟수는 그대로예요.

CREATE TABLE IF NOT EXISTS "AI사용" (
  "날짜" TEXT NOT NULL DEFAULT (date('now', '-8 hours')), -- 한도가 채워지는 오후 5시에 바뀌어요. 11일 오후 5시 ~ 12일 오후 5시 = 2026-12-11
  "에이전트" TEXT NOT NULL, -- 음성 / B / 특이사항 보고 / 태깅
  "횟수" INTEGER NOT NULL DEFAULT 1 CHECK ("횟수" >= 0),
  PRIMARY KEY ("날짜", "에이전트")
);

-- 쓰는 법 (아래는 설명이라 실행되지 않아요)
--
-- 1. AI를 부를 때마다 한 번. 실패해서 다시 부른 것도 세요. 날짜는 DB가 알아서 넣어요.
--    INSERT INTO "AI사용" ("에이전트") VALUES ('B') ON CONFLICT ("날짜", "에이전트") DO UPDATE SET "횟수" = "횟수" + 1
--
-- 2. 오늘 내가 쓴 횟수
--    SELECT coalesce(sum("횟수"), 0) AS "쓴횟수" FROM "AI사용" WHERE "날짜" = date('now', '-8 hours') AND "에이전트" = 'B'
--
-- 3. 오늘 팀 전체가 쓴 횟수
--    SELECT coalesce(sum("횟수"), 0) AS "쓴횟수" FROM "AI사용" WHERE "날짜" = date('now', '-8 hours')
