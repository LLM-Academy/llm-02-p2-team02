# 화면 ↔ 에이전트 API 계약 초안

> **제안이에요 (UI·UX 권혜림, 2026-12-10).** 신은혜(에이전트 A)·정채은(에이전트 B)과 맞추려고 만든 첫 안이에요. 이름·모양은 합의하면 바꿔요.
> 화면 코드에서 이 주소들을 부르는 곳은 `lib/api.ts` 하나뿐이고, 데이터 모양은 `lib/types.ts`에 있어요. 바꾸면 세 곳(이 문서, `lib/types.ts`, `lib/api.ts`)을 같이 고쳐요.

## 0. 지금 상태

- 1차 시연(12/11)은 **가짜 API**로 해요. `lib/api.ts`의 `USE_MOCK`이 켜져 있으면 `lib/mock.ts`의 예시 결과가 나와요.
- 에이전트가 준비되면 `.env.local`에 `NEXT_PUBLIC_USE_MOCK=false`를 넣으면 아래 주소를 실제로 불러요. `.env.local`은 저장소에 올라가지 않아요.
- 서버 쪽 `app/api/...`는 에이전트 담당(A·B)이 만들어요. 화면 담당은 고치지 않아요.
- API 키(Gemini 등)는 서버 쪽에서만 써요. 화면 코드(`NEXT_PUBLIC_...`)에 넣지 않아요. **이 저장소는 공개 저장소예요.**
- 어르신 정보는 모두 가상이에요. 실제 개인정보를 보내거나 저장하지 않아요.

## 1. 생활지원사 페이지 (에이전트 A)

### `GET /api/elders` — 담당 어르신 목록

응답: `Elder[]`

```ts
type Elder = {
  id: string;            // 가상 어르신 ID
  worker: string;        // 담당 생활지원사
  group: "일반" | "중점";
  dong: string;          // 행정동 (연계 추천에 써요)
  records: { date: string; meal: "소량" | "보통" | "많음" | null; text: string }[];
  lastNote: string;      // 방문 전 알림 한 줄 (어느 화면에 둘지 미정, project.md 5-4)
  cause: string | null;  // "이유 묻기"에서 답한 원인
  yesterdayRank: number | null;
};
```

### `POST /api/memo` — 메모 정리

메모는 **글**로 보내요. 크롬 음성 인식이 화면에서 말을 글로 바꿔요 (신은혜 정리 12/9). 소리 파일을 보낼지는 **미정**이에요.

요청:
```json
{ "elderId": "A", "text": "점심을 반 정도만 드셨어요. 다른 말씀은 없으셨어요." }
```

응답 (`MemoResult`):
```json
{
  "text": "점심을 반 정도만 드셨어요. 다른 말씀은 없으셨어요.",
  "tags": { "meal": "소량", "state": "특별한 말씀 없음", "change": "지난주보다 식사량 줄어듦", "check": "식사량 줄어든 이유 살펴보기" },
  "ask": { "question": "식사량이 줄었네요. 어르신이 이유를 말씀하셨나요?", "options": ["입맛이 없대요", "씹기 힘들대요", "모르겠어요"] },
  "emergency": null,
  "worklog": "식사량이 평소보다 적음. 특별한 말씀 없음. 식사량 줄어든 이유 살펴보기."
}
```

| 칸 | 뜻 | 확인할 것 |
|---|---|---|
| `tags.meal` | 식사량. 메모에 없으면 `null` | 값 3개는 팀 예시 (project.md 5-1) |
| `tags.state` · `change` · `check` | 태그 대분류 나머지 3개. 지금은 글 한 줄 | **태그 소분류 구조는 신은혜가 공유 예정.** 배열·코드로 바뀌면 알려 주세요 |
| `ask` | 변화가 있는데 이유가 없을 때만. 없으면 `null` (화면이 이유 묻기 단계를 건너뜀) | 하나만 고를지 여러 개 고를지 **미정** |
| `emergency` | 긴급 10가지에 해당하면 `{ "type": "사고(부상·입원)" }`, 아니면 `null` | 긴급 분류를 A가 할지 **확인 필요** (화면에는 "가정" 배지) |
| `worklog` | 서식 제10호 업무내용 초안 | 화면에서 이유를 고르면 화면이 다시 만들어요. 서버가 다시 만들어 줄지 정해야 해요 |

### `POST /api/records` — 확인한 기록 저장

요청 (`SaveRecordInput`):
```json
{
  "elderId": "A",
  "text": "점심을 반 정도만 드셨어요. 다른 말씀은 없으셨어요.",
  "reason": "씹기 힘들대요",
  "tags": { "meal": "소량", "state": "…", "change": "…", "check": "…" },
  "worklog": "…",
  "emergency": null
}
```
응답: `{ "elder": Elder, "emergency": Emergency | null }`
- 사람이 고친 태그·업무일지를 그대로 저장해요.
- `emergency`가 있으면 전담복지사 긴급 칸에 **바로** 떠요 (아침 목록과 따로).

## 2. 전담복지사 페이지 (에이전트 B)

### `GET /api/social-worker/dashboard` — 한 화면에 필요한 것 한 번에

```ts
type Dashboard = {
  builtAt: string;                       // 오늘의 목록 만든 시각 ("매일 아침 한 번, 하루 고정")
  elders: Elder[];
  emergencies: Emergency[];
  today: TodayItem[];                    // 신호가 있는 분만
  feedback: Record<string, Feedback>;    // 어르신 ID → 오늘 피드백
  requests: Record<string, CheckRequest>; // "어르신ID|주제" → 열린 확인 요청
};
type TodayItem = {
  elderId: string; rank: number;
  score: number | null;          // 점수 계산 방식 미정 (2단계). 정해질 때까지 null
  reason: string;                // 이유 한 줄 (25자 안팎이면 한 줄에 들어가요)
  evidence: string;              // 근거 원문 (40자 넘으면 두 줄로 줄여 보여요)
  yesterdayRank: number | null;  // null = 오늘 새로 들어옴
};
type Emergency = {
  id: string; elderId: string; type: string; at: string; text: string;
  status: "종결" | "서비스 중지" | "계속+관찰 강화" | "오분류" | null;
  decidedAt: string; form13: Form13 | null; checked: boolean; isNew: boolean; assumed: boolean;
};
```

### 그 밖의 주소

| 주소 | 요청 | 하는 일 |
|---|---|---|
| `POST /api/emergencies/{id}/status` | `{ "status": "종결" \| … \| null }` | 처리 결과. 오분류가 아니면 서식 제13호 초안(`form13`)을 만들어요. `null`은 되돌리기 |
| `POST /api/emergencies/{id}/form13` | `{ "form": Form13, "checked": boolean }` | 사람이 고친 초안 저장. **제출 API는 만들지 않아요** (제출은 사람이 직접) |
| `POST /api/feedback` | `{ "elderId", "feedback": { "kind": "확인"\|"수정"\|"무시", "date", "why"?, "note"? } \| null }` | 오늘의 목록 피드백 (이유 칩 3개 + 60자 메모) |
| `POST /api/check-requests` | `{ "elderId", "topic", "note", "date" }` | 생활지원사에게 확인 요청. 같은 어르신·같은 주제가 열려 있으면 **409** |

- 연계 추천(서식 제7호 한 줄, 같은 동 경로당·같은 구 복지관)은 지금 화면 안의 예시예요. B와 응답 모양을 다음에 맞춰요: 기관은 **이름 + 주소**만, 좌표는 저장하지 않아요 (B 요구사항 F-3).

## 3. 공통 약속 (제안)

- 실패하면 HTTP 상태 코드 + `{ "message": "쉬운 말 한 줄" }`. 화면은 "쓴 내용은 남아 있어요"를 같이 보여 줘요 (디자인 `상태화면_v1.html`).
- 정리(`/api/memo`)가 10초를 넘으면 화면이 "조금 더 걸려요"를 보여 줘요. 그때 **메모만 먼저 저장**해도 되는지 A에게 확인이 필요해요.
- 날짜는 지금 데모에서 `"12/11"`처럼 쓰고 있어요. 실제는 ISO(`2026-12-11`)로 바꾸는 걸 제안해요.

## 4. A·B에게 물어볼 것

| 누구 | 질문 |
|---|---|
| 신은혜 (A) | 태그 소분류 모양 / `ask` 여러 개 선택 / 긴급 분류를 A가 하는지 / 정리가 늦을 때 메모만 저장해도 되는지 / 확인 요청을 생활지원사 화면에서 받고 답하는 기능 |
| 정채은 (B) | `score` 계산 방식과 보일 인원 / 기록 끊긴 기준 일수 / 연계 추천 응답 모양 / 오늘의 목록을 실패했을 때 다시 만들 수 있는지 |
