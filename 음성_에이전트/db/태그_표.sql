-- 태그를 표와 칸으로 나눠요. npm run db:tags 가 이 파일을 실행해요 (npm run db:all 을 먼저 해요).
-- 여러 번 실행해도 이미 있는 기록은 그대로예요.
--
-- 쓰는 법: "방문기록" 한 곳에만 저장하면 아래 표는 저절로 채워져요. 아래 표에 직접 쓰지 않아요.
--   방문기록의 상태, 변화한점, 체크해야할점 칸에 신은혜님 "태그 구조.md" 7절 모양 그대로 넣어요.
--   태그를 다시 붙여서 방문기록을 고치면 아래 표도 저절로 바뀌어요.

-- ========== 나눈 표 ==========

-- 방문 한 번에 소분류 10줄
CREATE TABLE IF NOT EXISTS "상태" (
  "기록번호" TEXT NOT NULL REFERENCES "방문기록" ("기록번호") ON DELETE CASCADE,
  "사례번호" TEXT NOT NULL,
  "일자" TEXT NOT NULL,
  "소분류" TEXT NOT NULL, -- 거동·낙상, 통증·질병 …
  "값" TEXT, -- 양호 / 주의 / 나쁨 / 언급 없음
  "낙상" TEXT, -- 거동·낙상 줄에만. 넘어짐 / 휘청 / 없음 / 언급 없음
  "문항" TEXT, -- 선정조사지 문항. 여러 개면 쌍반점으로 나눠요. 예: S-2;S-4
  "근거" TEXT, -- 메모 원문
  PRIMARY KEY ("기록번호", "소분류")
);
CREATE INDEX IF NOT EXISTS "상태_사례번호_일자" ON "상태" ("사례번호", "일자");

-- 달라진 것 하나에 한 줄
CREATE TABLE IF NOT EXISTS "변화한점" (
  "기록번호" TEXT NOT NULL REFERENCES "방문기록" ("기록번호") ON DELETE CASCADE,
  "순서" INTEGER NOT NULL,
  "사례번호" TEXT NOT NULL,
  "일자" TEXT NOT NULL,
  "항목" TEXT, -- 식사량 또는 상태 소분류
  "방향" TEXT, -- 나빠짐 / 좋아짐 / 달라짐
  "지난_방문과_비교" TEXT, -- 처음 / 다시 나타남 / 그대로 / 더 나빠짐 / 나아지는 중
  "내용" TEXT,
  "이유" TEXT, -- 이유 버튼의 글자. 여러 개면 쌍반점으로 나눠요. 모르면 모름
  "이유_원문" TEXT,
  "근거" TEXT,
  PRIMARY KEY ("기록번호", "순서")
);
CREATE INDEX IF NOT EXISTS "변화한점_사례번호_일자" ON "변화한점" ("사례번호", "일자");

-- 챙길 일 하나에 한 줄
CREATE TABLE IF NOT EXISTS "체크할점" (
  "기록번호" TEXT NOT NULL REFERENCES "방문기록" ("기록번호") ON DELETE CASCADE,
  "순서" INTEGER NOT NULL,
  "사례번호" TEXT NOT NULL,
  "일자" TEXT NOT NULL,
  "항목" TEXT, -- 식사량, 상태 소분류, 또는 기타
  "할_일" TEXT,
  "누가" TEXT, -- 다음 방문 확인 / 전담복지사 보고
  "긴급" TEXT, -- 긴급 종류. 여러 개면 쌍반점으로 나눠요. 급하지 않으면 빈칸
  "직접_표시" TEXT, -- 긴급 중 생활지원사가 직접 표시한 것. 버튼을 만들기 전까지 늘 빈칸
  "신호" TEXT, -- 자기방임 의심. 아니면 빈칸
  "비교한_기록" TEXT, -- 신호나 학대 의심(큰소리 되풀이)을 붙일 때 견준 지난 기록의 일자
  "소식" TEXT, -- 퇴원 예정 / 퇴원함 / 기간 연장. 아니면 빈칸
  "근거" TEXT,
  PRIMARY KEY ("기록번호", "순서")
);
CREATE INDEX IF NOT EXISTS "체크할점_사례번호_일자" ON "체크할점" ("사례번호", "일자");

-- 방문에서 들은 상담 내용 (서식 제4호 칸). 말한 것이 있을 때만 한 줄
CREATE TABLE IF NOT EXISTS "상담기록" (
  "기록번호" TEXT NOT NULL PRIMARY KEY REFERENCES "방문기록" ("기록번호") ON DELETE CASCADE,
  "사례번호" TEXT NOT NULL,
  "일자" TEXT NOT NULL,
  "가족사항" TEXT,
  "사회참여" TEXT,
  "경제상태" TEXT,
  "주거환경" TEXT,
  "신체_고려사항" TEXT,
  "신체_상담기록" TEXT,
  "정신_고려사항" TEXT,
  "정신_상담기록" TEXT,
  "강점및자원" TEXT,
  "기타사항" TEXT,
  "주요욕구" TEXT,
  "생활지원연계" TEXT,
  "주거지원연계" TEXT,
  "건강지원연계" TEXT,
  "기타지원연계" TEXT,
  "종합의견" TEXT
);

-- 사고·특이사항 (서식 제13호 칸). 긴급한 일이 있을 때만 한 줄
CREATE TABLE IF NOT EXISTS "사고기록" (
  "기록번호" TEXT NOT NULL PRIMARY KEY REFERENCES "방문기록" ("기록번호") ON DELETE CASCADE,
  "사례번호" TEXT NOT NULL,
  "일자" TEXT NOT NULL,
  "사고유형" TEXT,
  "발생장소" TEXT,
  "발생장소_자세히" TEXT,
  "발생일시" TEXT,
  "원인" TEXT,
  "발견일시" TEXT,
  "최초발견자" TEXT,
  "상세내용" TEXT,
  "조치현황" TEXT,
  "향후계획" TEXT
);

-- ========== 저절로 나누기 ==========

DROP TRIGGER IF EXISTS "방문기록_새로";
DROP TRIGGER IF EXISTS "방문기록_나누기";

-- @@
-- 새 기록이 들어오면 아래 "나누기"를 한 번 돌려요
CREATE TRIGGER "방문기록_새로" AFTER INSERT ON "방문기록"
WHEN NEW."상태" IS NOT NULL OR NEW."변화한점" IS NOT NULL OR NEW."체크해야할점" IS NOT NULL OR NEW."추가칸" IS NOT NULL
BEGIN
  UPDATE "방문기록" SET "상태" = "상태" WHERE "기록번호" = NEW."기록번호";
END;
-- @@
CREATE TRIGGER "방문기록_나누기" AFTER UPDATE OF "상태", "변화한점", "체크해야할점", "추가칸", "사례번호", "일자" ON "방문기록"
BEGIN
  DELETE FROM "상태" WHERE "기록번호" = NEW."기록번호";
  DELETE FROM "변화한점" WHERE "기록번호" = NEW."기록번호";
  DELETE FROM "체크할점" WHERE "기록번호" = NEW."기록번호";
  DELETE FROM "상담기록" WHERE "기록번호" = NEW."기록번호";
  DELETE FROM "사고기록" WHERE "기록번호" = NEW."기록번호";

  INSERT INTO "상태" ("기록번호", "사례번호", "일자", "소분류", "값", "낙상", "문항", "근거")
  SELECT NEW."기록번호", NEW."사례번호", NEW."일자", a.key, a.value ->> '$.값', a.value ->> '$.낙상.값',
    (SELECT group_concat(q.value, ';') FROM json_each(a.value, '$.문항') q), a.value ->> '$.근거'
  FROM json_each(NEW."상태") a WHERE a.type = 'object';

  INSERT INTO "변화한점" ("기록번호", "순서", "사례번호", "일자", "항목", "방향", "지난_방문과_비교", "내용", "이유", "이유_원문", "근거")
  SELECT NEW."기록번호", a.key + 1, NEW."사례번호", NEW."일자", a.value ->> '$.항목', a.value ->> '$.방향', a.value ->> '$.지난_방문과_비교', a.value ->> '$.내용',
    (SELECT group_concat(q.value, ';') FROM json_each(a.value, '$.이유') q), nullif(a.value ->> '$.이유_원문', ''), a.value ->> '$.근거'
  FROM json_each(NEW."변화한점") a WHERE a.type = 'object';

  INSERT INTO "체크할점" ("기록번호", "순서", "사례번호", "일자", "항목", "할_일", "누가", "긴급", "직접_표시", "신호", "비교한_기록", "소식", "근거")
  SELECT NEW."기록번호", a.key + 1, NEW."사례번호", NEW."일자", a.value ->> '$.항목', a.value ->> '$.할_일', a.value ->> '$.누가',
    (SELECT group_concat(q.value, ';') FROM json_each(a.value, '$.긴급') q), (SELECT group_concat(q.value, ';') FROM json_each(a.value, '$.직접_표시') q),
    nullif(a.value ->> '$.신호', ''), nullif(a.value ->> '$.비교한_기록', ''), nullif(a.value ->> '$.소식', ''), nullif(a.value ->> '$.근거', '')
  FROM json_each(NEW."체크해야할점") a WHERE a.type = 'object';

  -- 긴급이 붙으면 전담복지사 화면 맨 위의 긴급 칸에 올려요. 이미 올린 기록은 건드리지 않아요
  INSERT INTO "긴급" ("긴급번호", "사례번호", "기록번호", "종류", "내용")
  SELECT '긴급-' || NEW."기록번호", NEW."사례번호", NEW."기록번호", k."종류", NEW."메모"
  FROM (SELECT group_concat(v, ';') AS "종류" FROM (
    SELECT DISTINCT q.value AS v FROM json_each(NEW."체크해야할점") c, json_each(c.value, '$.긴급') q
  )) k
  WHERE k."종류" IS NOT NULL
    AND EXISTS (SELECT 1 FROM "어르신" WHERE "사례번호" = NEW."사례번호")
    AND NOT EXISTS (SELECT 1 FROM "긴급" WHERE "기록번호" = NEW."기록번호");

  INSERT INTO "상담기록"
  SELECT NEW."기록번호", NEW."사례번호", NEW."일자",
    x ->> '$.가족사항', x ->> '$.사회참여', x ->> '$.경제상태', x ->> '$.주거환경',
    (SELECT group_concat(q.value, ';') FROM json_each(x, '$.신체_고려사항') q), x ->> '$.신체_상담기록',
    (SELECT group_concat(q.value, ';') FROM json_each(x, '$.정신_고려사항') q), x ->> '$.정신_상담기록',
    x ->> '$.강점및자원', x ->> '$.기타사항', x ->> '$.주요욕구',
    x ->> '$.생활지원연계', x ->> '$.주거지원연계', x ->> '$.건강지원연계', x ->> '$.기타지원연계', x ->> '$.종합의견'
  FROM (SELECT NEW."추가칸" AS x)
  WHERE EXISTS (SELECT 1 FROM json_each(x) WHERE key IN ('가족사항', '사회참여', '경제상태', '주거환경', '신체_고려사항', '신체_상담기록', '정신_고려사항', '정신_상담기록',
    '강점및자원', '기타사항', '주요욕구', '생활지원연계', '주거지원연계', '건강지원연계', '기타지원연계', '종합의견'));

  INSERT INTO "사고기록"
  SELECT NEW."기록번호", NEW."사례번호", NEW."일자",
    (SELECT group_concat(q.value, ';') FROM json_each(x, '$.사고유형') q), x ->> '$.발생장소', x ->> '$.발생장소_자세히', x ->> '$.발생일시', x ->> '$.원인',
    x ->> '$.발견일시', x ->> '$.최초발견자', x ->> '$.상세내용', x ->> '$.조치현황', x ->> '$.향후계획'
  FROM (SELECT NEW."추가칸" AS x)
  WHERE EXISTS (SELECT 1 FROM json_each(x) WHERE key IN ('사고유형', '발생장소', '발생장소_자세히', '발생일시', '원인', '발견일시', '최초발견자', '상세내용', '조치현황', '향후계획'));
END;
-- @@
-- ========== 보기 편한 표 ==========

-- 방문 한 번을 한 줄로 쭉 펼쳐 봐요
DROP VIEW IF EXISTS "방문_한눈에";
CREATE VIEW "방문_한눈에" AS
SELECT r."일자", r."사례번호", e."가명", r."방식", r."통화_상대", r."식사량", r."끼니",
  r."상태" ->> '$."거동·낙상".값' AS "거동·낙상", r."상태" ->> '$."거동·낙상".낙상.값' AS "낙상", r."상태" ->> '$."통증·질병".값' AS "통증·질병",
  r."상태" ->> '$."식사기능·치아".값' AS "식사기능·치아", r."상태" ->> '$."복약·음주".값' AS "복약·음주", r."상태" ->> '$."기분·정서".값' AS "기분·정서",
  r."상태" ->> '$."기억·인지".값' AS "기억·인지", r."상태" ->> '$."위생·일상생활".값' AS "위생·일상생활", r."상태" ->> '$."가족·사회관계".값' AS "가족·사회관계",
  r."상태" ->> '$."주거·안전".값' AS "주거·안전", r."상태" ->> '$."경제·생활여건".값' AS "경제·생활여건",
  (SELECT group_concat(c."항목" || ' ' || c."방향" || '(' || ifnull(c."지난_방문과_비교", '') || ')', ', ') FROM "변화한점" c WHERE c."기록번호" = r."기록번호") AS "변화한점",
  (SELECT group_concat(c."할_일", ', ') FROM "체크할점" c WHERE c."기록번호" = r."기록번호") AS "체크할점",
  r."긴급", r."메모", r."기록번호"
FROM "방문기록" r LEFT JOIN "어르신" e ON e."사례번호" = r."사례번호"
WHERE r."상태" IS NOT NULL;

-- 아직 안 끝난 챙길 일. 그 항목 이야기가 다음 기록에 나오면 저절로 빠져요. 기타는 다음 방문 때 빠져요
-- 기타는 "만난" 방문(안전확인 결과 = 연결됨, 비어 있는 예전 기록도 만난 것으로 봄)에서만 빠져요.
-- [못 만났어요] 방문에는 안 빠지고, [메모만 저장]은 만난 방문이라 빠져요 (2026-12-14 신은혜 제안, 이재훈 확인)
DROP VIEW IF EXISTS "남은할일";
CREATE VIEW "남은할일" AS
SELECT c.* FROM "체크할점" c JOIN "방문기록" r ON r."기록번호" = c."기록번호"
WHERE NOT EXISTS (
  SELECT 1 FROM "방문기록" n
  WHERE n."사례번호" = c."사례번호" AND (n."일자", n."저장시각") > (r."일자", r."저장시각")
    AND CASE c."항목"
      WHEN '기타' THEN n."방식" = '방문' AND COALESCE(n."안전확인_결과", '연결됨') = '연결됨'
      WHEN '식사량' THEN n."식사량" IS NOT NULL OR n."끼니" IS NOT NULL
      ELSE EXISTS (SELECT 1 FROM "상태" s WHERE s."기록번호" = n."기록번호" AND s."소분류" = c."항목" AND s."값" <> '언급 없음')
    END
);
