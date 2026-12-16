"use client";

import type { Ask } from "@/lib/compare.ts";
import { checkItems, itemNames, reasonsFor, type Change, type Check, type FieldDef, type StateValue, type TagConfig, type TagResult, type TagValue, type ValueDef } from "@/lib/tags.ts";

// asks: 이유를 물어볼 항목들 (한 화면에 모아 물어요), opening: 업무내용 앞에 프로그램이 붙이는 시작말
type Props = { tags: TagConfig; value: TagResult; asks: Ask[]; opening: string; onChange: (next: TagResult) => void; onSpoken: (text: string) => void };

const ABUSE = "학대 의심";

export default function TagEditor({ tags, value, asks, opening, onChange, onSpoken }: Props) {
  const set = (part: Partial<TagResult>) => onChange({ ...value, ...part });
  const asked = new Set(asks.map((a) => a.항목));
  const { 이유_모를때: unknown, 이유_그밖: other, 더_물을_이유: more } = tags.변화한_점;

  // 이유 버튼과 "들은 말 그대로" 칸. 여러 개 고를 수 있고 "모름"은 혼자만 골라져요
  const reasonPicker = (c: Change, update: (next: Change) => void) => (
    <>
      <div className="chips" role="group" aria-label={`${c.항목} 이유`}>
        {reasonsFor(tags, c.항목).map((r) => (
          <button type="button" key={r} className={`chip ${c.이유.includes(r) ? "on" : ""}`} aria-pressed={c.이유.includes(r)}
            onClick={() => update({ ...c, 이유: pickReason(c.이유, r, unknown) })}>{r === unknown ? "모르겠어요" : r}</button>
        ))}
      </div>
      {(c.이유_원문 || asked.has(c.항목) || c.이유.some((r) => [other, ...more].includes(r))) && (
        <input type="text" style={{ marginTop: 8 }} aria-label={`${c.항목} 이유를 말한 그대로`} value={c.이유_원문} onBlur={(e) => onSpoken(e.target.value)}
          placeholder={c.이유.some((r) => more.includes(r)) ? "어떻게 그러신지 한마디만 더 적어 주세요 (안 적어도 돼요)" : "들은 말을 그대로 적어도 돼요"}
          onChange={(e) => update({ ...c, 이유_원문: e.target.value, 이유: e.target.value && c.이유.join() === unknown ? [other] : c.이유 })} />
      )}
    </>
  );
  const updateChange = (c: Change) => (next: Change) => set({ 변화한_점: value.변화한_점.map((x) => (x === c ? { ...next, 확인필요: undefined } : x)) });
  const none = tags.비어있을때;
  const isOpen = (v: StateValue) => v.값 !== none || Object.values(v.추가칸 ?? {}).some((e) => e.값 !== none);
  const subTags = tags.상태.소분류;
  const spoken = subTags.filter((s) => isOpen(value.상태[s.이름]));
  const silent = subTags.filter((s) => !isOpen(value.상태[s.이름]));

  const stateRow = (s: (typeof subTags)[number]) => {
    const v = value.상태[s.이름];
    const update = (next: StateValue) => set({ 상태: { ...value.상태, [s.이름]: next } });
    return (
      <div className="tagrow" key={s.이름}>
        <TagPicker name={s.이름} defs={tags.상태.값} none={none} value={v}
          onChange={(next) => update({ ...next, ...(next.값 !== none && { 문항: v.문항 ?? [] }), ...(v.추가칸 && { 추가칸: v.추가칸 }) })} />
        {!!v.문항?.length && <div className="muted">관련 문항: {v.문항.map((c) => `${c} ${tags.문항_뜻[c] ?? ""}`).join(", ")}</div>}
        {isOpen(v) && (s.추가칸 ?? []).map((f) => (
          <TagPicker key={f.이름} name={f.이름} defs={f.값} none={none} value={v.추가칸![f.이름]}
            onChange={(next) => update({ ...v, 추가칸: { ...v.추가칸, [f.이름]: next } })} />
        ))}
      </div>
    );
  };

  return (
    <>
      {!!asks.length && (
        <section className="card panel">
          <h2>👉 이유를 골라 주세요</h2>
          <div className="muted">어르신이 말씀하신 이유를 눌러 주세요. 여러 개 골라도 돼요. 모르면 [모르겠어요]예요.</div>
          {asks.map((a, n) => {
            const c = value.변화한_점.find((x) => x.항목 === a.항목);
            if (!c) return null;
            const update = updateChange(c);
            return (
              <div className="tagrow" key={a.항목} role="group" aria-label={`이유 묻기 ${n + 1}`}>
                <b>{n + 1}. {a.항목}</b>
                <div>{a.질문}</div>
                {a.종류 === "같나요" ? (
                  <>
                    <div className="chips">
                      <button type="button" className={`chip ${c.이유_확인 === "같아요" ? "on" : ""}`} aria-pressed={c.이유_확인 === "같아요"}
                        onClick={() => update({ ...c, 이유_확인: "같아요", 이유: a.지난_이유 ?? c.이유, 이유_원문: a.지난_이유_원문 ?? "" })}>네, 같아요</button>
                      <button type="button" className={`chip ${c.이유_확인 === "달라요" ? "on" : ""}`} aria-pressed={c.이유_확인 === "달라요"}
                        onClick={() => update({ ...c, 이유_확인: "달라요", 이유: [unknown], 이유_원문: "" })}>아니에요, 달라요</button>
                    </div>
                    {c.이유_확인 === "달라요" && reasonPicker(c, update)}
                  </>
                ) : reasonPicker(c, update)}
              </div>
            );
          })}
        </section>
      )}

      <section className="card panel">
        <Select label="누구에게 들었나요?" value={value.통화_상대} options={tags.통화_상대.값.map((d) => d.값)} onChange={(v) => set({ 통화_상대: v })} />
      </section>

      <section className="card panel">
        <h2><span className="cat meal"><i /></span> 식사량</h2>
        {tags.식사량.칸.map((f: FieldDef) => (
          <div className="tagrow" key={f.이름}>
            <TagPicker name={f.이름} defs={f.값} none={none} value={value.식사량[f.이름]}
              onChange={(next) => set({ 식사량: { ...value.식사량, [f.이름]: next } })} />
          </div>
        ))}
      </section>

      <section className="card panel">
        <h2><span className="cat state"><i /></span> 상태</h2>
        {spoken.length ? spoken.map(stateRow) : <div className="muted">메모에 상태 이야기가 없어요.</div>}
        {!!silent.length && (
          <details>
            <summary>말하지 않은 항목 {silent.length}개</summary>
            {silent.map(stateRow)}
          </details>
        )}
      </section>

      <ListSection title="변화한 점" cat="change" list={value.변화한_점} empty="달라진 점을 찾지 못했어요."
        onChange={(list) => set({ 변화한_점: list })}
        blank={(): Change => ({ 항목: itemNames(tags)[0], 방향: tags.변화한_점.방향[0].값, 지난_방문과_비교: tags.변화한_점.비교[0].값, 내용: "", 근거: "", 이유: [tags.변화한_점.이유_모를때], 이유_원문: "" })}
        render={(c, update) => (
          <>
            <div className="two">
              <Select label="항목" value={c.항목} options={itemNames(tags)} onChange={(v) => update({ ...c, 항목: v, 이유: [tags.변화한_점.이유_모를때] })} />
              <Select label="방향" value={c.방향} options={tags.변화한_점.방향.map((d) => d.값)} onChange={(v) => update({ ...c, 방향: v })} />
            </div>
            <Text label="내용" value={c.내용} onChange={(v) => update({ ...c, 내용: v })} />
            <Select label="지난 방문과 비교" value={c.지난_방문과_비교} options={tags.변화한_점.비교.map((d) => d.값)} onChange={(v) => update({ ...c, 지난_방문과_비교: v })} />
            {c.지난 && <div className="muted">지난 기록: {c.지난}</div>}
            {c.방향 === tags.변화한_점.방향[0].값 && <div className="field"><span>{asked.has(c.항목) ? "이유 (위에서 물어봐요)" : "이유"}</span>
              {reasonPicker(c, update)}
            </div>}
          </>
        )} />

      <ListSection title="체크해야 할 점" cat="check" list={value.체크해야_할_점} empty="챙길 일을 찾지 못했어요."
        onChange={(list) => set({ 체크해야_할_점: list })}
        blank={(): Check => ({ 항목: itemNames(tags)[0], 할_일: "", 누가: tags.체크해야_할_점.누가[0].값, 긴급: [], 직접_표시: [], 신호: "", 비교한_기록: "", 소식: "", 근거: "" })}
        render={(c, update) => (
          <>
            <Text label="할 일" value={c.할_일} onChange={(v) => update({ ...c, 할_일: v })} />
            <div className="two">
              <Select label="항목" value={c.항목} options={checkItems(tags)} onChange={(v) => update({ ...c, 항목: v })} />
              <Select label="누가" value={c.누가} options={c.긴급.length || c.신호 || c.소식 ? [tags.체크해야_할_점.긴급이면_누가] : tags.체크해야_할_점.누가.map((w) => w.값)} onChange={(v) => update({ ...c, 누가: v })} />
            </div>
            <label className="field"><span>긴급</span>
              <select value="" onChange={(e) => e.target.value && update({ ...c, 긴급: [...c.긴급, e.target.value], 직접_표시: [...c.직접_표시, e.target.value], 누가: tags.체크해야_할_점.긴급이면_누가 })}>
                <option value="">{c.긴급.length ? "더 붙이기" : "급하지 않음"}</option>
                {tags.체크해야_할_점.긴급.filter((u) => !c.긴급.includes(u.값)).map((u) => <option key={u.값}>{u.값}</option>)}
              </select>
            </label>
            <div className="two">
              <Select label="신호" value={c.신호} options={["", ...tags.체크해야_할_점.신호.map((d) => d.값)]}
                onChange={(v) => update({ ...c, 신호: v, 비교한_기록: v && c.비교한_기록, ...(v && { 누가: tags.체크해야_할_점.긴급이면_누가 }) })} />
              <Select label="입원·중지 소식" value={c.소식} options={["", ...tags.체크해야_할_점.소식.map((d) => d.값)]}
                onChange={(v) => update({ ...c, 소식: v, ...(v && { 항목: tags.체크해야_할_점.그밖_항목, 누가: tags.체크해야_할_점.긴급이면_누가 }) })} />
            </div>
            {c.비교한_기록 && <div className="muted">견준 지난 기록: {c.비교한_기록}</div>}
            {!!c.긴급.length && (
              <div className="chips">
                {c.긴급.map((u) => (
                  <button type="button" className="chip on attn" key={u} aria-label={`긴급 ${u} 빼기`}
                    onClick={() => update({ ...c, 긴급: c.긴급.filter((x) => x !== u), 직접_표시: c.직접_표시.filter((x) => x !== u) })}>{u}{c.직접_표시.includes(u) && " (직접 고름)"} ✕</button>
                ))}
              </div>
            )}
            {c.직접_표시.includes(ABUSE) && <div className="notice">학대가 의심되면 신고가 먼저예요 (1577-1389, 위급하면 112·119). 표시는 기록용이에요.</div>}
          </>
        )} />

      <section className="card panel">
        <label className="field"><span>업무내용 초안 (서식 제10호)</span>
          <div className="muted">맨 앞에 자동으로 붙는 말: <b>{opening}</b></div>
          <textarea value={value.업무내용} onChange={(e) => set({ 업무내용: e.target.value })} />
        </label>
      </section>
    </>
  );
}

function TagPicker({ name, defs, none, value, onChange }: { name: string; defs: ValueDef[]; none: string; value: TagValue; onChange: (v: TagValue) => void }) {
  return (
    <div className="stack" style={{ gap: 8 }} role="group" aria-label={name}>
      <div className="row between"><b>{name}</b>{value.확인필요 && <NeedsCheck />}</div>
      <div className="chips">
        {defs.map((d) => (
          <button type="button" key={d.값} title={d.뜻} aria-pressed={value.값 === d.값}
            className={`chip ${value.값 === d.값 ? `on ${d.주의 ? "attn" : ""}` : ""}`}
            onClick={() => onChange({ 값: d.값, 근거: value.근거 })}>{d.값}</button>
        ))}
        <button type="button" aria-pressed={value.값 === none} className={`chip none ${value.값 === none ? "on" : ""}`}
          onClick={() => onChange({ 값: none })}>{none}</button>
      </div>
      {value.근거 && <p className="quote">{value.근거}</p>}
    </div>
  );
}

function ListSection<T extends { 근거: string; 확인필요?: boolean }>({ title, cat, list, empty, onChange, blank, render }: {
  title: string; cat: string; list: T[]; empty: string; onChange: (list: T[]) => void; blank: () => T; render: (item: T, update: (next: T) => void) => React.ReactNode;
}) {
  return (
    <section className="card panel">
      <h2><span className={`cat ${cat}`}><i /></span> {title}</h2>
      {!list.length && <div className="muted">{empty}</div>}
      {list.map((item, i) => (
        <div className="tagrow" key={i} role="group" aria-label={`${title} ${i + 1}`}>
          {item.확인필요 && <div><NeedsCheck /></div>}
          {render(item, (next) => onChange(list.map((x, j) => (j === i ? { ...next, 확인필요: undefined } : x))))}
          {item.근거 && <p className="quote">{item.근거}</p>}
          <div><button type="button" className="ghost" onClick={() => onChange(list.filter((_, j) => j !== i))}>빼기</button></div>
        </div>
      ))}
      <div><button type="button" className="btn sm" onClick={() => onChange([...list, blank()])}>+ 더하기</button></div>
    </section>
  );
}

/** 이유는 여러 개 고를 수 있고, "모름"은 혼자만 골라져요. */
const pickReason = (now: string[], r: string, unknown: string) => {
  const next = r === unknown ? [] : now.includes(r) ? now.filter((x) => x !== r) : [...now.filter((x) => x !== unknown), r];
  return next.length ? next : [unknown];
};

const NeedsCheck = () => <span className="badge attn">확인 필요</span>;

const Select = ({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) => (
  <label className="field"><span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o || "없음"}</option>)}</select>
  </label>
);

const Text = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <label className="field"><span>{label}</span><input type="text" value={value} onChange={(e) => onChange(e.target.value)} /></label>
);
