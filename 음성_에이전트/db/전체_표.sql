-- 방문기록 말고 나머지 표를 만들어요. npm run db:all 이 방문기록_표.sql 다음에 이 파일을 실행해요.
-- 여러 번 실행해도 이미 있는 표와 기록은 그대로예요.
-- 칸 이름: 어르신·선정조사·제공계획은 지해나님 CSV 그대로, 나머지는 권혜림님 lib/types.ts 와 정채은님 화면 요구사항에 맞췄어요.

-- ========== 1. 어르신 기본 정보 (지해나님 더미데이터) ==========

-- CSV 70칸 중 5칸은 뺐어요.
--   위도·경도·아파트명: 주소는 행정동까지만 쓰기로 해서 (에이전트 B 5단계)
--   줄거리유형·줄거리: 데이터를 만들 때 정한 "정답"이라, 에이전트가 읽으면 시험이 안 돼서
CREATE TABLE IF NOT EXISTS "어르신" (
  "사례번호" TEXT NOT NULL PRIMARY KEY, -- 예: E-001
  "담당_생활지원사" TEXT NOT NULL, -- 예: W-01
  "담당_전담복지사" TEXT, -- 예: S-01
  "가명" TEXT NOT NULL,
  "성별" TEXT,
  "출생연도" INTEGER,
  "나이" INTEGER,
  "교육연수" INTEGER,
  "시군구" TEXT,
  "행정동" TEXT, -- 같은 동 경로당을 찾을 때 써요
  "행정기관코드" TEXT,
  "가구유형" TEXT,
  "소득자격" TEXT,
  "대상자군" TEXT, -- 일반돌봄군 / 중점돌봄군
  "상담일시" TEXT,
  "상담장소" TEXT,
  "상담자" TEXT,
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
  "주요욕구1" TEXT,
  "주요욕구2" TEXT,
  "주요욕구3" TEXT,
  "평소" TEXT, -- 변화를 비교하는 기준
  "특화지원" TEXT,
  "심화_조사일" TEXT,
  "심화_구분" TEXT,
  "심화_우울" INTEGER,
  "심화_자살생각" INTEGER,
  "심화_고독감" INTEGER,
  "선정_총점" INTEGER,
  "선정_사회" INTEGER,
  "선정_신체" INTEGER,
  "선정_정신" INTEGER,
  "영역분류" TEXT,
  "종합의견" TEXT,
  "제공기간_시작" TEXT,
  "제공기간_종료" TEXT,
  "타서비스연계" TEXT,
  "담당_시작월" TEXT,
  "비상연락처_관계" TEXT,
  "비상연락처_번호" TEXT,
  "서비스_개시일" TEXT,
  "직전_재사정일" TEXT,
  "재사정_대체" TEXT,
  "마지막_모니터링일" TEXT,
  "서비스상태" TEXT NOT NULL DEFAULT '서비스중',
  "중지_시작일" TEXT,
  "중지_예정기간" TEXT,
  "중지_사유" TEXT,
  "종결일" TEXT,
  "종결_사유" TEXT,
  "PHQ9_점수" INTEGER,
  "PHQ9_검사일" TEXT,
  "MMSEDS_점수" INTEGER,
  "MMSEDS_검사일" TEXT,
  "낙상진단_점수" INTEGER,
  "낙상진단_검사일" TEXT,
  "위도" REAL, -- 지도로 보기용 (더미: 해나님 어르신 CSV의 값)
  "경도" REAL
);
CREATE INDEX IF NOT EXISTS "어르신_담당_생활지원사" ON "어르신" ("담당_생활지원사");

CREATE TABLE IF NOT EXISTS "선정조사" (
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
  "문항" TEXT NOT NULL, -- S-1 ~ S-9, P-1 ~ P-7, M-1 ~ M-7
  "응답" TEXT,
  "점수" INTEGER,
  "이유" TEXT,
  PRIMARY KEY ("사례번호", "문항")
);

CREATE TABLE IF NOT EXISTS "제공계획" (
  "계획번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
  "대분류" TEXT NOT NULL,
  "중분류" TEXT,
  "소분류" TEXT,
  "서비스목표" TEXT,
  "상세내용" TEXT,
  "제공자" TEXT,
  "주기" TEXT,
  "횟수" INTEGER,
  "1회_분" INTEGER,
  "월_분" INTEGER
);
CREATE INDEX IF NOT EXISTS "제공계획_사례번호" ON "제공계획" ("사례번호");

-- ========== 2. 전담복지사 페이지가 저장하는 것 (에이전트 B, 화면) ==========

-- 화면 맨 위 긴급 칸. lib/types.ts 의 Emergency
CREATE TABLE IF NOT EXISTS "긴급" (
  "긴급번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
  "기록번호" TEXT REFERENCES "방문기록" ("기록번호"), -- 어느 방문에서 나왔는지
  "종류" TEXT NOT NULL, -- 긴급 11가지 중 하나. 여러 개면 쌍반점으로 나눠요
  "내용" TEXT NOT NULL, -- 메모 원문
  "등록시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "등록자" TEXT, -- 직접 등록한 전담복지사. 예: S-01. 생활지원사 메모에서 저절로 올라온 것은 빈칸
  "처리결과" TEXT CHECK ("처리결과" IN ('종결', '서비스 중지', '계속+관찰 강화', '입원·사고 처리함', '오분류')), -- 빈칸이면 아직 처리 전
  "처리시각" TEXT,
  "신고자" TEXT, -- 학대 의심 카드에서 [신고함]을 누른 사람. 빈칸이면 신고 기록 없음
  "신고시각" TEXT,
  "서식13호" TEXT CHECK (json_valid("서식13호")), -- 특이사항 보고 초안
  "서식13호_확인" INTEGER NOT NULL DEFAULT 0 CHECK ("서식13호_확인" IN (0, 1)), -- 사람이 확인했으면 1
  "발생일시" TEXT, -- 전담복지사가 [긴급 직접 등록]에서 적은 값 (제13호에 들어가요)
  "발견일시" TEXT,
  "발생장소" TEXT, -- 집 안 / 집 밖
  "최초발견자" TEXT
);

-- 매일 아침 한 번 만들어요. 날짜별로 남겨야 "어제 18위 → 1위"를 보여 줄 수 있어요. lib/types.ts 의 TodayItem
CREATE TABLE IF NOT EXISTS "오늘의목록" (
  "날짜" TEXT NOT NULL CHECK ("날짜" = date("날짜")),
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
  "순위" INTEGER NOT NULL,
  "점수" REAL, -- 계산 방식이 정해질 때까지 빈칸
  "이유" TEXT NOT NULL,
  "근거" TEXT, -- 메모 원문
  "기록번호" TEXT REFERENCES "방문기록" ("기록번호"),
  "꼬리표" TEXT, -- 중점 / 새. 여러 개면 쌍반점으로 나눠요
  "만든시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "이전순위" INTEGER, -- 다시 계산하기 전 순위 ("↑ 방금 올라옴"에 써요)
  "AI한줄" TEXT CHECK ("AI한줄" IS NULL OR json_valid("AI한줄")), -- AI 문장 + 읽은 마지막 기록번호 + 만든 시각 (JSON)
  PRIMARY KEY ("날짜", "사례번호")
);

-- 오늘의 목록에 전담복지사가 남긴 답. lib/types.ts 의 Feedback
CREATE TABLE IF NOT EXISTS "피드백" ( -- 누를 때마다 한 줄. 같은 날 여러 번 눌러도 돼요
  "피드백번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  "날짜" TEXT NOT NULL CHECK ("날짜" = date("날짜")),
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
  "종류" TEXT NOT NULL CHECK ("종류" IN ('확인', '수정', '무시')), -- 화면: 확인함 / 순서 바꿈 / 이번 주 제외
  "순위" INTEGER, -- 누른 순간의 순위
  "이유" TEXT,
  "메모" TEXT,
  "제외기한" TEXT, -- 무시(이번 주 제외)일 때 이날까지 빼요
  "저장시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), -- 누른 시각
  "알림" TEXT -- 어느 알림에서 눌렀는지 (예: '돌봄군 전환', '연락 확인'). 오늘의 목록에서 누르면 NULL
);
CREATE INDEX IF NOT EXISTS "피드백_사례번호" ON "피드백" ("사례번호", "저장시각" DESC);

-- 전담복지사 → 생활지원사 확인 요청. lib/types.ts 의 CheckRequest
CREATE TABLE IF NOT EXISTS "확인요청" (
  "요청번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
  "주제" TEXT NOT NULL,
  "메모" TEXT,
  "요청시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "상태" TEXT NOT NULL DEFAULT '열림' CHECK ("상태" IN ('열림', '닫힘')),
  "답변" TEXT,
  "답변시각" TEXT
);
-- 같은 어르신, 같은 주제는 열린 요청이 하나만 (화면의 409)
CREATE UNIQUE INDEX IF NOT EXISTS "확인요청_하나만" ON "확인요청" ("사례번호", "주제") WHERE "상태" = '열림';

-- 복지자원 연계 추천 → 전담복지사 승인 → 후속 업무 (Agent 03). 추천내용의 모양은 아직 정해지지 않아서 JSON으로 둬요
CREATE TABLE IF NOT EXISTS "연계" (
  "연계번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
  "연계종류" TEXT NOT NULL CHECK ("연계종류" IN ('생활지원', '주거지원', '건강지원', '사회참여', '특화지원', '장기요양', '통합돌봄')),
  "기관명" TEXT,
  "추천내용" TEXT CHECK (json_valid("추천내용")), -- 서식 제7호 한 줄
  "근거" TEXT,
  "상태" TEXT NOT NULL DEFAULT '추천' CHECK ("상태" IN ('추천', '승인', '거절', '완료')),
  "후속업무" TEXT,
  "추천시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  "결정시각" TEXT,
  "거절이유" TEXT -- 거절했을 때 이유 (예: '이미 받고 계심'). 비어 있어도 돼요
);
CREATE INDEX IF NOT EXISTS "연계_사례번호" ON "연계" ("사례번호");
