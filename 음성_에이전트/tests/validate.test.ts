import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { TagConfig } from "../lib/tags.ts";
import { validate } from "../lib/validate.ts";
import { buildPrompt, buildSchema } from "../lib/prompt.ts";

const load = (): TagConfig => JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const elder = JSON.parse(readFileSync(new URL("../data/E-001.json", import.meta.url), "utf8"));
const tags = load();
const memo12: string = elder.견본_방문[11].메모;
const empty = { 식사량: [], 상태: [], 변화한_점: [], 체크해야_할_점: [], 업무내용: "" };

test("말하지 않은 항목은 모두 '언급 없음'", () => {
  const { result, issues } = validate(empty, "별일 없었어요.", tags);
  assert.equal(Object.keys(result.상태).length, 10);
  for (const v of Object.values(result.상태)) assert.equal(v.값, "언급 없음");
  assert.equal(result.식사량.양.값, "언급 없음");
  assert.equal(result.상태["거동·낙상"].추가칸!.낙상.값, "언급 없음");
  assert.deepEqual(issues, []);
});

test("12주 예시(태그 문서 7절)는 문제없이 통과", () => {
  const { result, issues } = validate({
    ...empty,
    식사량: [{ 칸: "양", 값: "소량", 근거: "죽 몇 숟갈 드시고 그대로 두셨고" }],
    상태: [{ 소분류: "식사기능·치아", 값: "나쁨", 근거: "김장김치도 못 씹겠다고 하세요", 문항: ["P-2"] }],
  }, memo12, tags);
  assert.equal(result.식사량.양.값, "소량");
  assert.deepEqual(result.상태["식사기능·치아"], { 값: "나쁨", 근거: "김장김치도 못 씹겠다고 하세요", 문항: ["P-2"] });
  assert.deepEqual(issues, []);
});

test("근거가 메모에 없으면 '확인 필요'", () => {
  const { result } = validate({ ...empty, 상태: [{ 소분류: "복약·음주", 값: "양호", 근거: "약을 잘 드셨어요", 문항: [] }] }, memo12, tags);
  assert.equal(result.상태["복약·음주"].확인필요, true);
});

test("근거의 띄어쓰기·문장부호 차이는 봐준다", () => {
  const { result } = validate({ ...empty, 상태: [{ 소분류: "복약·음주", 값: "주의", 근거: " \"약 봉지가 이틀치 그대로 남아 있었습니다.\" ", 문항: [] }] }, memo12, tags);
  assert.equal(result.상태["복약·음주"].확인필요, undefined);
});

test("모르는 소분류와 값은 빼고 문제로 알린다", () => {
  const { result, issues } = validate({ ...empty, 상태: [
    { 소분류: "수면", 값: "주의", 근거: "누워 계셨어요", 문항: [] },
    { 소분류: "복약·음주", 값: "매우 나쁨", 근거: "누워 계셨어요", 문항: [] },
  ] }, memo12, tags);
  assert.equal("수면" in result.상태, false);
  assert.equal(result.상태["복약·음주"].값, "언급 없음");
  assert.equal(issues.length, 2);
});

test("그 소분류에 허용되지 않은 문항은 뺀다", () => {
  const { result } = validate({ ...empty, 상태: [{ 소분류: "통증·질병", 값: "주의", 근거: "누워 계셨어요", 문항: ["P-7", "M-1"] }] }, memo12, tags);
  assert.deepEqual(result.상태["통증·질병"].문항, ["P-7"]);
});

test("같은 소분류를 두 번 답하면 더 걱정되는 쪽을 남긴다", () => {
  const { result } = validate({ ...empty, 상태: [
    { 소분류: "통증·질병", 값: "나쁨", 근거: "누워 계셨어요", 문항: [] },
    { 소분류: "통증·질병", 값: "양호", 근거: "누워 계셨어요", 문항: [] },
  ] }, memo12, tags);
  assert.equal(result.상태["통증·질병"].값, "나쁨");
});

test("긴급이 붙으면 누가는 전담복지사 보고", () => {
  const memo = "화장실에서 넘어져서 팔이 부러지셨어요.";
  const { result } = validate({ ...empty, 체크해야_할_점: [
    { 항목: "거동·낙상", 할_일: "병원 확인", 누가: "다음 방문 확인", 긴급: ["사고(부상·입원)"], 근거: memo },
  ] }, memo, tags);
  assert.equal(result.체크해야_할_점[0].누가, "전담복지사 보고");
});

test("AI가 붙이지 않기로 한 긴급(연락 두절)은 빼고 알린다", () => {
  const memo = "전화를 안 받으셨어요.";
  const { result, issues } = validate({ ...empty, 체크해야_할_점: [
    { 항목: "가족·사회관계", 할_일: "다시 전화", 누가: "다음 방문 확인", 긴급: ["연락 두절"], 근거: memo },
  ] }, memo, tags);
  assert.deepEqual(result.체크해야_할_점[0].긴급, []);
  assert.equal(issues.length, 1);
});

test("AI가 놓친 위험한 낱말은 긴급 확인으로 알린다", () => {
  assert.deepEqual(validate(empty, "자꾸 죽고 싶다고 하세요.", tags).urgentHints, ["자살 관련 표현"]);
});

test("평범한 말은 긴급 확인에 걸리지 않는다", () => {
  for (const m of ["목욕을 도와 드렸어요.", "독감 주사를 맞으셨대요.", "죽을 조금 드셨어요.", ...elder.견본_방문.map((v: { 메모: string }) => v.메모)])
    assert.deepEqual(validate(empty, m, tags).urgentHints, [], m);
});

test("AI가 이미 붙인 긴급은 다시 알리지 않는다", () => {
  const memo = "자꾸 죽고 싶다고 하세요.";
  const { urgentHints } = validate({ ...empty, 체크해야_할_점: [
    { 항목: "기분·정서", 할_일: "즉시 확인", 누가: "전담복지사 보고", 긴급: ["자살 관련 표현"], 근거: memo },
  ] }, memo, tags);
  assert.deepEqual(urgentHints, []);
});

test("메모에 없는 이유는 지우고 '모름'으로", () => {
  const { result } = validate({ ...empty, 변화한_점: [
    { 항목: "식사량", 방향: "나빠짐", 내용: "줄어듦", 근거: "죽 몇 숟갈 드시고 그대로 두셨고", 이유: [], 이유_원문: "입맛이 없으셔서" },
  ] }, memo12, tags);
  assert.equal(result.변화한_점[0].이유_원문, "");
  assert.deepEqual(result.변화한_점[0].이유, ["모름"]);
});

test("보기에 없는 이유 문장이 있으면 '기타'", () => {
  const memo = "경로당에 안 가셨대요. 추워서 그렇다고 하시네요.";
  const { result } = validate({ ...empty, 변화한_점: [
    { 항목: "가족·사회관계", 방향: "나빠짐", 내용: "경로당 안 감", 근거: "경로당에 안 가셨대요", 이유: ["모름"], 이유_원문: "추워서 그렇다고 하시네요" },
  ] }, memo, tags);
  assert.deepEqual(result.변화한_점[0].이유, ["기타"]);
});

test("AI 답이 이상한 모양이어도 멈추지 않는다", () => {
  for (const raw of [null, "글", [], { 상태: "x" }, { 상태: [null, 1] }])
    assert.equal(validate(raw, "메모", tags).result.식사량.양.값, "언급 없음");
});

test("tags.json에 소분류를 더하면 코드를 안 고쳐도 나온다", () => {
  const t = load();
  t.상태.소분류.push({ 이름: "수면", 예: "잠을 못 주무심", 문항: [], 추가칸: [{ 이름: "낮잠", 뜻: "낮잠", 값: [{ 값: "있음", 뜻: "잤음" }] }] });
  assert.match(JSON.stringify(buildSchema(t)), /수면[^]*낮잠|낮잠[^]*수면/);
  assert.match(buildPrompt(t, { memo: "m", usual: [], history: [], visitDate: "2026-12-15" }).system, /수면/);
  const { result } = validate({ ...empty, 상태: [{ 소분류: "수면", 값: "주의", 근거: "잠을 못 주무셨대요", 문항: [], 추가칸: [{ 이름: "낮잠", 값: "있음", 근거: "잠을 못 주무셨대요" }] }] }, "잠을 못 주무셨대요", t);
  assert.equal(result.상태.수면.값, "주의");
  assert.equal(result.상태.수면.추가칸!.낮잠.값, "있음");
});

test("지시문에 메모·평소 정보·지난 기록이 들어간다", () => {
  const { user } = buildPrompt(tags, { memo: "오늘 메모", usual: ["세 끼 드심"], history: [{ 방문일: "2026-12-08", 메모: "지난 메모" }], visitDate: "2026-12-15" });
  for (const s of ["오늘 메모", "세 끼 드심", "2026-12-08", "지난 메모"]) assert.ok(user.includes(s));
});

test("근거가 그 칸과 상관없는 말이면 '언급 없음' (별일 없음 → 식사 보통)", () => {
  const { result, issues } = validate({ ...empty, 식사량: [
    { 칸: "양", 값: "보통", 근거: "별일 없었어요." }, { 칸: "끼니", 값: "거르지 않음", 근거: "별일 없었어요." },
  ] }, "별일 없었어요.", tags);
  assert.equal(result.식사량.양.값, "언급 없음");
  assert.equal(result.식사량.끼니.값, "언급 없음");
  assert.equal(issues.length, 2);
});

test("넘어졌다는 말이 없으면 낙상 '없음'이라고 단정하지 않는다", () => {
  const row = { 소분류: "거동·낙상", 값: "주의", 근거: "기운이 없으셔서 누워 계셨어요", 문항: ["P-4"] };
  const { result } = validate({ ...empty, 상태: [{ ...row, 추가칸: [{ 이름: "낙상", 값: "없음", 근거: "혼자 가기 힘들다고 하십니다" }] }] }, memo12, tags);
  assert.equal(result.상태["거동·낙상"].추가칸!.낙상.값, "언급 없음");
  const memo = "안 넘어지셨대요. " + memo12;
  const said = validate({ ...empty, 상태: [{ ...row, 추가칸: [{ 이름: "낙상", 값: "없음", 근거: "안 넘어지셨대요" }] }] }, memo, tags);
  assert.equal(said.result.상태["거동·낙상"].추가칸!.낙상.값, "없음");
});

test("약 이야기가 없으면 복약을 붙이지 않는다", () => {
  const memo2: string = elder.견본_방문[1].메모;
  const { result, issues } = validate({ ...empty, 상태: [{ 소분류: "복약·음주", 값: "양호", 근거: "아침은 된장찌개 끓여서 드셨고", 문항: [] }] }, memo2, tags);
  assert.equal(result.상태["복약·음주"].값, "언급 없음");
  assert.equal(issues.length, 1);
});

const one = (more: object) => ({ 항목: "기타", 할_일: "확인", 누가: "다음 방문 확인", 긴급: [], 신호: "", 비교한_기록: "", 소식: "", 근거: "", ...more });

test("넘어지셨으면 거동·낙상을 '나쁨'으로 올리고 전담복지사 보고를 남긴다", () => {
  const memo = "어제 넘어지셨대요. 다치지는 않으셨어요.";
  const { result } = validate({ ...empty, 상태: [{ 소분류: "거동·낙상", 값: "주의", 근거: "어제 넘어지셨대요", 문항: ["P-4"], 추가칸: [{ 이름: "낙상", 값: "넘어짐", 근거: "어제 넘어지셨대요" }] }] }, memo, tags);
  assert.equal(result.상태["거동·낙상"].값, "나쁨");
  assert.deepEqual(result.체크해야_할_점.map((c) => [c.항목, c.누가]), [["거동·낙상", "전담복지사 보고"]]);
});

test("휘청이셨으면 '주의', 이미 '나쁨'이면 내리지 않는다", () => {
  const memo = "휘청하셨대요.";
  const run = (값: string) => validate({ ...empty, 상태: [{ 소분류: "거동·낙상", 값, 근거: memo, 문항: [], 추가칸: [{ 이름: "낙상", 값: "휘청", 근거: memo }] }] }, memo, tags).result.상태["거동·낙상"].값;
  assert.equal(run("양호"), "주의");
  assert.equal(run("나쁨"), "나쁨");
});

test("자살 관련 긴급이 붙으면 기분·정서는 '나쁨'", () => {
  const memo = "죽고 싶다고 하세요.";
  const { result } = validate({ ...empty, 체크해야_할_점: [one({ 항목: "기분·정서", 긴급: ["자살 관련 표현"], 근거: memo })] }, memo, tags);
  assert.equal(result.상태["기분·정서"].값, "나쁨");
  assert.equal(result.체크해야_할_점.length, 1);
});

test("신호와 소식은 전담복지사 보고, 소식의 항목은 기타", () => {
  const memo = "병원에 안 가겠다고 하세요. 다음 주에 퇴원하신대요.";
  const { result } = validate({ ...empty, 체크해야_할_점: [
    one({ 항목: "통증·질병", 신호: "자기방임 의심", 비교한_기록: "2026-12-01", 근거: "병원에 안 가겠다고 하세요" }),
    one({ 항목: "통증·질병", 소식: "퇴원 예정", 비교한_기록: "2026-12-01", 근거: "다음 주에 퇴원하신대요" }),
    one({ 신호: "모르는 신호", 근거: memo }),
  ] }, memo, tags);
  assert.deepEqual(result.체크해야_할_점.map((c) => [c.항목, c.누가, c.신호, c.비교한_기록, c.소식]), [
    ["통증·질병", "전담복지사 보고", "자기방임 의심", "2026-12-01", ""], ["기타", "전담복지사 보고", "", "", "퇴원 예정"], ["기타", "다음 방문 확인", "", "", ""],
  ]);
});

test("연락이 안 됐으면 다시 연락할 일을 남기고, 통화 상대가 없으면 본인", () => {
  const { result } = validate({ ...empty, 통화_상대: "연락 안 됨" }, "전화를 안 받으심", tags);
  assert.equal(result.통화_상대, "연락 안 됨");
  assert.match(result.체크해야_할_점[0].할_일, /다시 연락/);
  assert.equal(validate(empty, "메모", tags).result.통화_상대, "본인");
});

test("전화를 안 받아 찾아가서 만났으면 다시 연락할 일을 남기지 않는다", () => {
  const run = (memo: string) => { const { result } = validate({ ...empty, 통화_상대: "연락 안 됨" }, memo, tags); return [result.통화_상대, result.체크해야_할_점.length]; };
  assert.deepEqual(run("전화를 안 받으셔서 가 봤어요. 방에 쓰러져 계셨어요. 119 불렀어요."), ["본인", 0]);
  assert.deepEqual(run("문 안 여심. 문 너머로 가라고 하심."), ["본인", 0]);
  assert.deepEqual(run("전화를 안 받으셔서 가 봤는데 안 계셨어요."), ["연락 안 됨", 1]);
  assert.deepEqual(run("전화했는데 안 받으세요. 두 번 걸었어요. 가 볼게요."), ["연락 안 됨", 1]);
});

test("문을 안 열고 가라고 하셨는데 AI가 긴급을 안 붙이면 사람에게 묻는다", () => {
  assert.deepEqual(validate(empty, "문 안 여심. 문 너머로 가라고 하심. 우유 배달이 사흘 치 쌓여 있음.", tags).urgentHints, ["서비스 거부"]);
  assert.deepEqual(validate(empty, "병원에 가 보시라고 말씀드렸어요. 선생님이 큰 병원에 가라고 하셨대요.", tags).urgentHints, []);
});

test("큰소리: 처음이면 긴급 없이 나쁨과 전담복지사 보고", () => {
  const memo = "아드님과 전화로 언성을 높이셨대요.";
  const row = one({ 항목: "가족·사회관계", 긴급: ["학대 의심"], 근거: memo });
  for (const answer of [{ 집안_큰소리: memo }, { 체크해야_할_점: [row] }, { 집안_큰소리: memo, 체크해야_할_점: [row] }]) {
    const { result, urgentHints } = validate({ ...empty, ...answer }, memo, tags);
    assert.equal(result.상태["가족·사회관계"].값, "나쁨");
    assert.deepEqual(result.체크해야_할_점.flatMap((c) => c.긴급), []);
    assert.ok(result.체크해야_할_점.some((c) => c.항목 === "가족·사회관계" && c.누가 === "전담복지사 보고"));
    assert.deepEqual(urgentHints, []);
    assert.equal(result.큰소리, memo);
  }
  assert.equal(validate({ ...empty, 집안_큰소리: "메모에 없는 말" }, memo, tags).result.큰소리, undefined);
});

test("큰소리와 함께 때리거나 성적 수치심을 준 이야기가 있으면 긴급을 그대로 둔다", () => {
  for (const memo of ["아드님이 소리를 지르면서 어르신을 때렸대요.", "아드님이 욕설을 하고 듣기 민망한 말을 한대요."]) {
    const { result } = validate({ ...empty, 집안_큰소리: memo, 체크해야_할_점: [one({ 항목: "가족·사회관계", 긴급: ["학대 의심"], 근거: memo })] }, memo, tags);
    assert.deepEqual(result.체크해야_할_점.flatMap((c) => c.긴급), ["학대 의심"]);
  }
});

test("직접_표시는 AI가 채워도 늘 빈 목록이다", () => {
  const { result } = validate({ ...empty, 통화_상대: "연락 안 됨", 체크해야_할_점: [one({ 긴급: ["학대 의심"], 직접_표시: ["학대 의심"], 근거: "메모" })] }, "메모", tags);
  assert.ok(result.체크해야_할_점.length > 1);
  for (const c of result.체크해야_할_점) assert.deepEqual(c.직접_표시, []);
});

test("같은 항목의 변화는 한 줄로 모으고 더 걱정되는 방향을 남긴다", () => {
  const memo = "밥을 남기셨어요. 점심은 많이 드셨대요.";
  const row = { 항목: "식사량", 지난_방문과_비교: "처음", 이유: [], 이유_원문: "" };
  const { result } = validate({ ...empty, 변화한_점: [{ ...row, 방향: "좋아짐", 내용: "많이 드심", 근거: "점심은 많이 드셨대요" }, { ...row, 방향: "나빠짐", 내용: "남기심", 근거: "밥을 남기셨어요" }] }, memo, tags);
  assert.equal(result.변화한_점.length, 1);
  assert.equal(result.변화한_점[0].방향, "나빠짐");
});

test("다치지 않았다는데 AI가 사고 긴급을 붙이면, 바로 붙이지 않고 사람에게 묻는다", () => {
  const run = (memo: string) => {
    const v = validate({ ...empty, 체크해야_할_점: [one({ 항목: "거동·낙상", 누가: "전담복지사 보고", 긴급: ["사고(부상·입원)"], 근거: memo })] }, memo, tags);
    return [v.result.체크해야_할_점[0].긴급, v.urgentHints];
  };
  const accident = "사고(부상·입원)";
  assert.deepEqual(run("무릎에 멍 있음. 그저께 방에서 주저앉았다고 하심. 다치지는 않았다고 하심."), [[], [accident]]);
  assert.deepEqual(run("휘청하셔서 넘어질 뻔하셨대요."), [[], [accident]]);
  assert.deepEqual(run("넘어지셨는데 다치지는 않았다고 하세요. 그래도 응급실에 다녀오셨대요."), [[accident], []]);
  assert.deepEqual(run("현관 턱에 걸려서 넘어지셨대요. 무릎이 까졌더라고요."), [[accident], []]);
});

test("드셨다는 말만 있으면 양은 '보통', 덜 드셨다는 말이 있으면 채우지 않는다", () => {
  const run = (memo: string, 값 = "거르지 않음") => validate({ ...empty, 식사량: [{ 칸: "끼니", 값, 근거: memo }] }, memo, tags).result.식사량.양.값;
  assert.equal(run("아침은 라면 끓여 드셨대요."), "보통");
  assert.equal(run("아침은 조금 드셨대요."), "언급 없음");
  assert.equal(run("점심은 안 드셨대요.", "거름"), "언급 없음");
});

test("'거의 안 드심'처럼 짧게 적어도 식사량으로 본다", () => {
  const { result, issues } = validate({ ...empty, 식사량: [{ 칸: "양", 값: "소량", 근거: "오늘도 거의 안 드심." }] }, "오늘도 거의 안 드심.", tags);
  assert.equal(result.식사량.양.값, "소량");
  assert.deepEqual(issues, []);
});

test("무슨 일인지만 적은 문장을 이유라고 하면 짐작으로 보고 '모름'", () => {
  const memo = "경로당은 이번 주에도 안 가셨대요.";
  const { result } = validate({ ...empty, 변화한_점: [{ 항목: "가족·사회관계", 방향: "나빠짐", 내용: "안 가심", 근거: memo, 이유: ["가실 곳·만날 분이 없어졌대요"], 이유_원문: "경로당은 이번 주에도 안 가셨대요" }] }, memo, tags);
  assert.deepEqual([result.변화한_점[0].이유, result.변화한_점[0].이유_원문], [["모름"], ""]);
});
