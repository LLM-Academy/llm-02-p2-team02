-- 생활지원사가 어르신의 "평소"를 고칠 때마다 한 줄씩 남기는 표예요 (정채은님 요청, 2026-12-11).
-- 아직 실행하지 않았어요. 고치는 화면도 아직 없어요. 여러 번 실행해도 괜찮아요.
-- 평소를 고치면 경고가 꺼질 수 있어서, 전담복지사가 누가 무엇을 고쳤는지 볼 수 있어야 해요.

CREATE TABLE IF NOT EXISTS "평소_고친기록" (
  "고친번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"), -- 예: E-001
  "고친사람" TEXT NOT NULL, -- 누가. 예: W-01
  "고친시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), -- 언제
  "바꾸기_전" TEXT, -- 고치기 전 "어르신" 표의 평소. 비어 있었으면 빈칸
  "바꾼_뒤" TEXT -- 고친 뒤의 평소. 모두 지웠으면 빈칸
);
CREATE INDEX IF NOT EXISTS "평소_고친기록_사례번호" ON "평소_고친기록" ("사례번호", "고친시각" DESC);
