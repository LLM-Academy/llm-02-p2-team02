-- 시험할 때만 쓰는 표예요. 진짜 DB에는 실행하지 마세요. (음성_에이전트/db 에서 필요한 세 표만 옮겼어요)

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
  "낙상진단_검사일" TEXT
);

CREATE TABLE IF NOT EXISTS "방문기록" (
  "기록번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))), -- 같은 기록이 두 번 들어가는 것을 막아요
  "사례번호" TEXT NOT NULL, -- 어르신. 예: E-001
  "기록자" TEXT, -- 생활지원사. 예: W-01
  "방식" TEXT CHECK ("방식" IN ('방문', '전화')),
  "통화_상대" TEXT, -- 누구에게 들었는지. 본인 / 보호자 / 병원 / 연락 안 됨
  "긴급" TEXT CHECK ("긴급" = '예'), -- 긴급하면 '예', 아니면 빈칸
  "주차" INTEGER, -- 더미데이터에만 있어요. 음성 기록은 비워 둬요
  "일자" TEXT NOT NULL CHECK ("일자" = date("일자")), -- 2026-12-10 모양
  "서비스명" TEXT, -- 여러 개면 쌍반점으로 나눠요
  "시작시간" TEXT, -- 10:00 모양
  "종료시간" TEXT,
  "소요분" INTEGER,
  "메모" TEXT NOT NULL, -- 말한 내용을 글로 바꾼 원문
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
  "서식13호_확인" INTEGER NOT NULL DEFAULT 0 CHECK ("서식13호_확인" IN (0, 1)) -- 사람이 확인했으면 1
);


CREATE TABLE IF NOT EXISTS "AI사용" (
  "날짜" TEXT NOT NULL DEFAULT (date('now', '-8 hours')), -- 한도가 채워지는 오후 5시에 바뀌어요
  "에이전트" TEXT NOT NULL,
  "횟수" INTEGER NOT NULL DEFAULT 1 CHECK ("횟수" >= 0),
  PRIMARY KEY ("날짜", "에이전트")
);
