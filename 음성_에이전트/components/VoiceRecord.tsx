"use client";

import { useEffect, useRef, useState } from "react";
import type { Ask } from "@/lib/compare.ts";
import type { FieldConfig, Fields } from "@/lib/fields.ts";
import type { Check, TagConfig, TagResult } from "@/lib/tags.ts";
import { findUrgentWords } from "@/lib/validate.ts";
import { MISSED, opening } from "@/lib/worklog.ts";
import FieldEditor from "./FieldEditor.tsx";
import NextVisitTodos from "./NextVisitTodos.tsx";
import Recorder from "./Recorder.tsx";
import TagEditor from "./TagEditor.tsx";

type Person = { id: string; name: string; samples: { week: number; date: string; memo: string }[] };
// urgentHints: 아직 답하지 않은 긴급 확인, notUrgent: 사람이 "아니에요"라고 한 것, asks: 이유를 물어볼 항목들
// fields: 업무일지 칸, blank: 그중 AI가 비워 둔 칸
type Tagged = { memo: string; result: TagResult; issues: string[]; urgentHints: string[]; notUrgent: string[]; asks: Ask[]; fields: Fields; blank: string[]; edited?: boolean };
type TagAnswer = Omit<Tagged, "memo" | "notUrgent" | "asks" | "blank"> & { 되묻기: Ask[] | null };
// 업무내용: 서버가 저장한 글 (시작말 포함)
type Saved = { where: "DB" | "파일"; unsaved: string[]; 업무내용: string };
type Method = "방문" | "전화";

// http 주소에서는 randomUUID가 없어서 직접 만들어요
const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
};
const today = () => new Date().toLocaleDateString("sv-SE"); // 2026-12-10 모양

export default function VoiceRecord({ people, tags, fieldConfig }: { people: Person[]; tags: TagConfig; fieldConfig: FieldConfig }) {
  const [elderId, setElderId] = useState(people[0].id);
  const [visitDate, setVisitDate] = useState("");
  const [method, setMethod] = useState<Method>("방문");
  // 첫 화면에서 먼저 골라요: 만났어요 → 메모 화면, 못 만났어요 → 메모 없이 안전확인 결과만 저장
  const [met, setMet] = useState<"" | "만남" | "못 만남">("");
  const [missed, setMissed] = useState("");
  const [memo, setMemo] = useState("");
  const [unsure, setUnsure] = useState<string[]>([]);
  const [tagged, setTagged] = useState<Tagged | null>(null);
  const [busy, setBusy] = useState<"" | "tag" | "save">("");
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Saved | null>(null);
  const attempt = useRef({ body: "", id: "" });
  const [copied, setCopied] = useState(false);

  // 서버가 아니라 쓰는 사람의 오늘 날짜를 넣어야 해서, 화면이 열린 다음에 정해요
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setVisitDate(today()), []);

  const locked = busy !== "" || recording;
  const person = people.find((p) => p.id === elderId)!;
  const changed = tagged !== null && tagged.memo !== memo.trim();

  async function post<T>(url: string, body: object): Promise<T | null> {
    setError("");
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (res.ok) return data;
      setError(data.error);
    } catch {
      setError("서버에 연결하지 못했어요. 인터넷을 확인해 주세요.");
    }
    return null;
  }

  // 사람이 직접 고친 것을 버리기 전에 물어봐요
  const okToDiscard = () =>
    !(tagged?.edited || Object.values(tagged?.fields ?? {}).some((v) => v.출처 === "직접 씀")) || window.confirm("직접 고친 내용이 사라져요. 계속할까요?");

  // 어르신이나 방문일이 바뀌면 앞에서 만든 태그와 칸은 버려요
  const clearTags = () => setTagged(null);

  async function makeTags() {
    if (!okToDiscard()) return;
    setBusy("tag");
    const text = memo.trim();
    const data = await post<TagAnswer>("/api/tag", { elderId, visitDate, method, memo: text });
    if (data) {
      const { 되묻기, ...rest } = data;
      setTagged({ ...rest, memo: text, notUrgent: [], asks: 되묻기 ?? [], blank: Object.keys(data.fields).filter((k) => !data.fields[k].출처) });
    }
    setBusy("");
  }

  async function save() {
    if (!tagged) return;
    setBusy("save");
    const record = { elderId, visitDate, method, memo: tagged.memo, result: tagged.result, notUrgent: tagged.notUrgent, fields: tagged.fields };
    // 같은 내용을 다시 저장할 때는 같은 번호를 써서 두 번 들어가지 않게 해요
    const body = JSON.stringify(record);
    if (attempt.current.body !== body) attempt.current = { body, id: newId() };
    const data = await post<Saved>("/api/records", { ...record, id: attempt.current.id });
    if (data) setSaved(data);
    setBusy("");
  }

  // [못 만났어요]: AI를 부르지 않고 고른 값만 저장해요. 다시 시도하면 '다음 기록 하기' 뒤에 새 기록으로 남아요
  async function saveMissed() {
    setBusy("save");
    const record = { elderId, visitDate, method, missed };
    const body = JSON.stringify(record);
    if (attempt.current.body !== body) attempt.current = { body, id: newId() };
    const data = await post<Saved>("/api/records", { ...record, id: attempt.current.id });
    if (data) setSaved(data);
    setBusy("");
  }

  // AI가 놓쳤을 수 있는 긴급을 사람이 확인해요. 맞으면 "체크해야 할 점"에 남겨서 저장돼요.
  function answerHint(kind: string, yes: boolean) {
    if (!tagged) return;
    const cfg = tags.체크해야_할_점;
    const urgentHints = tagged.urgentHints.filter((u) => u !== kind);
    if (!yes) return setTagged({ ...tagged, edited: true, urgentHints, notUrgent: [...tagged.notUrgent, kind] });
    const row: Check = {
      항목: cfg.긴급.find((u) => u.값 === kind)!.항목, 할_일: `${kind} — 바로 전화로 보고`, 누가: cfg.긴급이면_누가, 긴급: [kind], 직접_표시: [], 신호: "", 비교한_기록: "", 소식: "", 근거: tagged.memo,
    };
    setTagged({ ...tagged, edited: true, urgentHints, result: { ...tagged.result, 체크해야_할_점: [row, ...tagged.result.체크해야_할_점] } });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(saved!.업무내용);
      setCopied(true);
    } catch {
      setError("복사하지 못했어요. 글을 길게 눌러 복사해 주세요.");
    }
  }

  function reset() {
    setMemo(""); setUnsure([]); clearTags(); setSaved(null); attempt.current = { body: "", id: "" }; setCopied(false); setError(""); setVisitDate(today()); setMethod("방문"); setMet(""); setMissed("");
  }

  if (saved)
    return (
      <>
        <div className="saved" role="status">{saved.where === "DB" ? "DB에 저장했어요." : "내 컴퓨터에 저장했어요. 아직 팀 DB가 연결되지 않았어요."} {person.name} 어르신 · {visitDate}</div>
        {!!saved.unsaved.length && <div className="notice">DB에 넣을 칸이 없어서 저장하지 못한 것: <b>{saved.unsaved.join(", ")}</b></div>}
        <section className="card panel">
          <h2>업무내용</h2>
          <div style={{ whiteSpace: "pre-wrap" }}>{saved.업무내용}</div>
          <button type="button" className="btn" onClick={copy}>{copied ? "복사했어요" : "업무내용 복사하기"}</button>
        </section>
        {error && <div className="error" role="alert">{error}</div>}
        <button type="button" className="btn pri" onClick={reset}>다음 기록 하기</button>
      </>
    );

  const urgent = [...new Set(tagged?.result.체크해야_할_점.flatMap((c) => c.긴급) ?? [])];

  return (
    <>
      <section className="card panel">
        <div className="two">
          <label className="field"><span>어르신</span>
            <select value={elderId} disabled={locked} onChange={(e) => {
              // 앞 어르신의 메모가 다음 어르신 기록에 섞이지 않게 해요
              if (memo.trim() && !window.confirm("지금 쓰던 메모와 태그가 지워져요. 어르신을 바꿀까요?")) return;
              setElderId(e.target.value); setMemo(""); setUnsure([]); clearTags();
            }}>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="field"><span>기록 종류</span>
            <select value={method} disabled={locked} onChange={(e) => { if (!okToDiscard()) return; setMethod(e.target.value as Method); setMissed(""); clearTags(); }}>
              <option>방문</option><option>전화</option>
            </select>
          </label>
          <label className="field"><span>방문일</span>
            <input type="date" value={visitDate} disabled={locked} onChange={(e) => { if (!okToDiscard()) return; setVisitDate(e.target.value); clearTags(); }} />
          </label>
        </div>
        {visitDate === today() && <NextVisitTodos elderId={elderId} />}
        <div className="field"><span>어르신과 연락이 됐나요?</span>
          <div className="chips" role="group" aria-label="연락이 됐나요">
            {(["만남", "못 만남"] as const).map((m) => (
              <button type="button" key={m} className={`chip ${met === m ? "on" : ""}`} aria-pressed={met === m} disabled={locked}
                onClick={() => setMet(m)}>{m === "만남" ? "만났어요" : "못 만났어요"}</button>
            ))}
          </div>
        </div>
        {met === "못 만남" && (
          <>
            <div className="field"><span>어떻게 됐나요?</span>
              <div className="chips" role="group" aria-label="못 만난 까닭">
                {MISSED[method].map((v) => (
                  <button type="button" key={v} className={`chip ${missed === v ? "on" : ""}`} aria-pressed={missed === v} disabled={locked} onClick={() => setMissed(v)}>{v}</button>
                ))}
              </div>
            </div>
            <div className="muted">메모 없이 이것만 저장해요. 다시 연락해 보시고, 그때 한 번 더 남겨 주세요.</div>
            {error && <div className="error" role="alert">{error}</div>}
            <button type="button" className="btn pri" disabled={!missed || locked} onClick={saveMissed}>{busy === "save" ? "저장하는 중…" : "저장하기"}</button>
          </>
        )}
        {met === "만남" && <>
        <Recorder disabled={busy !== ""} onActive={setRecording} onError={setError}
          onText={(text, words) => { setMemo((m) => (m.trim() ? `${m.trim()} ${text}` : text)); setUnsure(words); }} />
        <label className="field"><span>메모 (고칠 수 있어요)</span>
          <textarea value={memo} readOnly={busy !== ""} maxLength={1000} rows={6} onChange={(e) => setMemo(e.target.value)}
            placeholder="식사, 건강, 기분, 달라진 점을 편하게 말해 주세요." />
        </label>
        {!!unsure.length && <div className="notice">잘 안 들린 낱말이 있어요. 맞는지 봐 주세요: <b>{unsure.join(", ")}</b></div>}
        {!!person.samples.length && <label className="field"><span>시험용 견본 메모 넣기</span>
          <select value="" disabled={locked} onChange={(e) => {
            const s = person.samples.find((x) => String(x.week) === e.target.value);
            if (s && okToDiscard()) { setMemo(s.memo); setVisitDate(s.date); setUnsure([]); clearTags(); }
          }}>
            <option value="">고르기</option>
            {person.samples.map((s) => <option key={s.week} value={s.week}>{s.week}주 ({s.date})</option>)}
          </select>
        </label>}
        {error && <div className="error" role="alert">{error}</div>}
        <button type="button" className={`btn ${tagged && !changed ? "" : "pri"}`} disabled={!memo.trim() || locked} onClick={makeTags}>
          {busy === "tag" ? "태그 나누는 중…" : tagged ? "태그 다시 나누기" : "태그 나누기"}
        </button>
        </>}
      </section>

      {tagged && met === "만남" && (
        <>
          {!!urgent.length && (
            <div className="urgent" role="alert">
              <b>바로 전담복지사에게 전화해 주세요</b>
              <ul>{urgent.map((u) => <li key={u}>{u}</li>)}</ul>
            </div>
          )}
          {tagged.urgentHints.map((u) => (
            <div className="error" role="alert" key={u}>
              메모에 ‘{u}’와 관련된 말이 있어요. 긴급한 일인가요?
              <div className="row" style={{ marginTop: 8 }}>
                <button type="button" className="btn sm danger" disabled={locked} onClick={() => answerHint(u, true)}>네, 긴급이에요</button>
                <button type="button" className="btn sm" disabled={locked} onClick={() => answerHint(u, false)}>아니에요</button>
              </div>
            </div>
          ))}
          {changed && <div className="notice">메모가 바뀌었어요. 태그를 다시 나눠야 저장할 수 있어요.</div>}
          {!!tagged.issues.length && (
            <details className="card panel"><summary>AI 답에서 뺀 것 {tagged.issues.length}개</summary><ul>{tagged.issues.map((i, n) => <li key={n}>{i}</li>)}</ul></details>
          )}
          <fieldset className="plain" disabled={locked}>
            <TagEditor tags={tags} value={tagged.result} asks={tagged.asks} opening={opening(method, tagged.result)}
              onSpoken={(said) => {
                const more = findUrgentWords(said, tags, [...tagged.urgentHints, ...tagged.notUrgent, ...urgent]);
                if (more.length) setTagged({ ...tagged, urgentHints: [...tagged.urgentHints, ...more] });
              }} onChange={(result) => setTagged({ ...tagged, edited: true, result })} />
          </fieldset>
          <FieldEditor config={fieldConfig} value={tagged.fields} blank={tagged.blank} locked={locked} onChange={(fields) => setTagged({ ...tagged, fields })} />
          {tagged.urgentHints.length > 0 && <div className="notice">위의 긴급 확인에 답하면 저장할 수 있어요.</div>}
          {error && <div className="error" role="alert">{error}</div>}
          <button type="button" className="btn pri" disabled={changed || locked || tagged.urgentHints.length > 0} onClick={save}>{busy === "save" ? "저장하는 중…" : "확인했어요. 저장하기"}</button>
        </>
      )}
    </>
  );
}
