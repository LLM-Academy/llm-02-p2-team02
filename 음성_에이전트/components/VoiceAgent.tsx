import fieldsJson from "@/config/fields.json";
import tagsJson from "@/config/tags.json";
import { connection } from "next/server";
import { listElders, type Elder } from "@/lib/elders.ts";
import { UserError } from "@/lib/errors.ts";
import type { FieldConfig } from "@/lib/fields.ts";
import type { TagConfig } from "@/lib/tags.ts";
import VoiceRecord from "./VoiceRecord.tsx";
import "./voice.css";

/** 음성 기록 에이전트 전체예요. 어느 페이지든 <VoiceAgent /> 한 줄을 넣으면 돼요. */
export default async function VoiceAgent() {
  await connection(); // 어르신 목록을 화면을 열 때마다 새로 읽어요
  let elders: Elder[] = [];
  let problem = "";
  try {
    elders = await listElders();
    if (!elders.length) problem = "DB에 어르신이 없어요.";
  } catch (e) {
    console.error("어르신 목록을 읽지 못했어요.", e);
    problem = e instanceof UserError ? e.message : "어르신 목록을 읽지 못했어요.";
  }
  if (problem) return <div className="voice-agent stack"><div className="error" role="alert">{problem}</div></div>;

  const people = elders.map((e) => ({
    id: e.사례번호,
    name: `${e.이름} · ${e.사례번호}`,
    samples: e.견본_방문.map((v) => ({ week: v.주, date: v.방문일, memo: v.메모 })),
  }));
  return (
    <div className="voice-agent stack">
      <VoiceRecord people={people} tags={tagsJson as TagConfig} fieldConfig={fieldsJson as FieldConfig} />
    </div>
  );
}
