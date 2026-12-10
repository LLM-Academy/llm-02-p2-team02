import fieldsJson from "@/config/fields.json";
import tagsJson from "@/config/tags.json";
import { elders } from "@/lib/elders.ts";
import type { FieldConfig } from "@/lib/fields.ts";
import type { TagConfig } from "@/lib/tags.ts";
import VoiceRecord from "./VoiceRecord.tsx";
import "./voice.css";

/** 음성 기록 에이전트 전체예요. 어느 페이지든 <VoiceAgent /> 한 줄을 넣으면 돼요. */
export default function VoiceAgent() {
  const people = elders.map((e) => ({
    id: e.사례번호,
    name: e.이름,
    samples: e.견본_방문.map((v) => ({ week: v.주, date: v.방문일, memo: v.메모 })),
  }));
  return (
    <div className="voice-agent stack">
      <VoiceRecord people={people} tags={tagsJson as TagConfig} fieldConfig={fieldsJson as FieldConfig} />
    </div>
  );
}
