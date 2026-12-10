"use client";

import { asText, MAX_TEXT, withDuration, type FieldConfig, type FieldDef, type Fields, type FieldValue } from "@/lib/fields.ts";

type Props = { config: FieldConfig; value: Fields; blank: string[]; locked: boolean; onChange: (next: Fields) => void };

/** AI가 채운 칸을 확인하고 고쳐요. 빈칸은 접어 둬요. */
export default function FieldEditor({ config, value, blank, locked, onChange }: Props) {
  const groups = config.묶음.map((g) => ({ ...g, 칸: g.칸.filter((d) => value[d.이름]) })).filter((g) => g.칸.length);
  const all = groups.flatMap((g) => g.칸);
  const isEmpty = (d: FieldDef) => blank.includes(d.이름); // 쓰는 동안 칸이 다른 자리로 옮겨 가지 않게, 처음 자리를 지켜요
  const row = (d: FieldDef) => (
    <Field key={d.이름} def={d} value={value[d.이름]} locked={locked || d.자동 === "소요시간"}
      onChange={(v) => onChange(withDuration(all, { ...value, [d.이름]: v }))} />
  );
  const empty = all.filter(isEmpty);

  return (
    <>
      {groups.map((g) => {
        const filled = g.칸.filter((d) => !isEmpty(d));
        return !!filled.length && <section className="card panel" key={g.이름}><h2>{g.이름}</h2>{filled.map(row)}</section>;
      })}
      {!!empty.length && (
        <details className="card panel"><summary>AI가 비워 둔 칸 {empty.length}개</summary>{empty.map(row)}</details>
      )}
    </>
  );
}

function Field({ def, value, locked, onChange }: { def: FieldDef; value: FieldValue; locked: boolean; onChange: (v: FieldValue) => void }) {
  const name = def.이름.replaceAll("_", " ");
  const write = (값: string | string[]) => onChange({ 값, 출처: "직접 씀" });
  const picked = Array.isArray(value.값) ? value.값 : [value.값];
  const toggle = (o: string) =>
    write(def.종류 === "고르기" ? (picked.includes(o) ? "" : o) : picked.includes(o) ? picked.filter((p) => p !== o) : [...picked, o]);

  return (
    <div className="tagrow" role="group" aria-label={name}>
      <div className="row between">
        <b>{name}</b>
        {value.확인필요 && (
          <div className="row">
            <span className="badge attn">확인 필요</span>
            <button type="button" className="btn sm" disabled={locked} onClick={() => write(value.값)}>맞아요</button>
          </div>
        )}
      </div>
      {def.보기 ? (
        <div className="chips">
          {def.보기.map((o) => (
            <button type="button" key={o} aria-pressed={picked.includes(o)} className={`chip ${picked.includes(o) ? "on" : ""}`} disabled={locked} onClick={() => toggle(o)}>{o}</button>
          ))}
        </div>
      ) : (
        <textarea aria-label={name} rows={Math.max(def.종류 === "긴글" ? 2 : 1, asText(value).split("\n").length)} maxLength={MAX_TEXT} readOnly={locked}
          value={asText(value)} onChange={(e) => write(e.target.value)} />
      )}
      {value.근거 && <p className="quote">{value.근거}</p>}
    </div>
  );
}
