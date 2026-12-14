-- Cloudflare D1에 방문기록 표를 만들어요. npm run db 가 이 파일을 실행해요.
-- 여러 번 실행해도 이미 있는 기록은 그대로예요.
-- 칸 이름은 지해나님 "더미데이터_생성규칙.md" 2-5절을 따르고, 음성 기록에 필요한 칸을 더했어요.

CREATE TABLE IF NOT EXISTS "방문기록" (
  "기록번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))), -- 같은 기록이 두 번 들어가는 것을 막아요
  "사례번호" TEXT NOT NULL, -- 어르신. 예: E-001
  "기록자" TEXT, -- 생활지원사. 예: W-01
  "방식" TEXT CHECK ("방식" IN ('방문', '전화')),
  "통화_상대" TEXT, -- 누구에게 들었는지. 본인 / 보호자 / 병원 / 연락 안 됨
  "안전확인_결과" TEXT, -- 연결됨 / 전화 안 받음 / 방문했는데 안 계심 / 장기부재
  "긴급" TEXT CHECK ("긴급" = '예'), -- 긴급하면 '예', 아니면 빈칸
  "주차" INTEGER, -- 더미데이터에만 있어요. 음성 기록은 비워 둬요
  "일자" TEXT NOT NULL CHECK ("일자" = date("일자")), -- 2026-12-10 모양
  "서비스명" TEXT, -- 여러 개면 쌍반점으로 나눠요
  "시작시간" TEXT, -- 10:00 모양
  "종료시간" TEXT,
  "소요분" INTEGER,
  "메모" TEXT NOT NULL, -- 말한 내용을 글로 바꾼 원문. [못 만났어요]로 저장하면 빈 글
  "업무내용_초안" TEXT,
  -- 태그 4가지
  "식사량" TEXT, -- 소량 / 보통 / 많음
  "끼니" TEXT, -- 거름 / 거르지 않음
  "식사량_자세히" TEXT CHECK (json_type("식사량_자세히") = 'object'), -- 양, 끼니와 근거
  "상태" TEXT CHECK (json_type("상태") = 'object'),
  "변화한점" TEXT CHECK (json_type("변화한점") = 'array'),
  "체크해야할점" TEXT CHECK (json_type("체크해야할점") = 'array'),
  -- 음성 기록에서 더 남기는 것
  "추가칸" TEXT CHECK (json_valid("추가칸")), -- 상담 내용, 사고 내용 등 AI가 채운 나머지 칸
  "확인필요" TEXT CHECK (json_valid("확인필요")), -- 사람이 다시 봐야 하는 칸 이름
  "긴급_아님_확인" TEXT CHECK (json_valid("긴급_아님_확인")), -- 사람이 "긴급 아님"이라고 답한 것
  "태그_버전" TEXT,
  "저장시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 어르신별로 최근 기록을 빨리 찾게 해요
CREATE INDEX IF NOT EXISTS "방문기록_사례번호_일자" ON "방문기록" ("사례번호", "일자" DESC);

-- 태그를 한 줄에 하나씩 펼쳐 보는 표. 방문기록에 저장하면 저절로 보여요.
-- 전담복지사 페이지(우선순위)에서 이 표를 읽으면 편해요.
DROP VIEW IF EXISTS "방문태그";
CREATE VIEW "방문태그" AS
SELECT * FROM (
  SELECT r."기록번호", r."사례번호", r."일자", '식사량' AS "대분류", a.key AS "소분류", a.value ->> '값' AS "값", NULL AS "내용", a.value ->> '근거' AS "근거", '[]' AS "긴급"
  FROM "방문기록" r, json_each(r."식사량_자세히") a
  UNION ALL
  SELECT r."기록번호", r."사례번호", r."일자", '상태', a.key, a.value ->> '값', NULL, a.value ->> '근거', '[]'
  FROM "방문기록" r, json_each(r."상태") a
  UNION ALL -- 상태 안에 또 있는 칸 (예: 거동·낙상 안의 낙상)
  SELECT r."기록번호", r."사례번호", r."일자", '상태', a.key || ' > ' || b.key, b.value ->> '값', NULL, b.value ->> '근거', '[]'
  FROM "방문기록" r, json_each(r."상태") a, json_each(a.value) b
  WHERE b.type = 'object'
  UNION ALL
  SELECT r."기록번호", r."사례번호", r."일자", '변화한 점', a.value ->> '항목', a.value ->> '방향', a.value ->> '내용', a.value ->> '근거', '[]'
  FROM "방문기록" r, json_each(r."변화한점") a
  UNION ALL
  SELECT r."기록번호", r."사례번호", r."일자", '체크해야 할 점', a.value ->> '항목', a.value ->> '누가', a.value ->> '할_일', a.value ->> '근거', a.value -> '긴급'
  FROM "방문기록" r, json_each(r."체크해야할점") a
)
WHERE "값" <> '언급 없음';
