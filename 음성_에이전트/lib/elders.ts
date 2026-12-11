import elder001 from "../data/E-001.json" with { type: "json" };
import { hasDatabase, runSql } from "./d1.ts";

export type Elder = {
  사례번호: string; 이름: string; 생활지원사: string; 평소: string[];
  /** 상담 칸을 채울 때 AI에게 보여 주는, 이미 아는 내용 */
  상담지: Record<string, string>;
  견본_방문: { 주: number; 방문일: string; 메모: string }[];
};

// DB가 없을 때만 쓰는 견본. DB의 E-001은 다른 사람이라 같이 쓰면 기록이 섞여요
const samples: Elder[] = [elder001];

const KNOWN = ["가족사항", "사회참여", "경제상태", "주거환경", "신체_고려사항", "신체_상담기록", "정신_고려사항", "정신_상담기록", "강점및자원", "기타사항", "종합의견"];
type Row = Record<string, string | null>;

const read = async (where: string, params: string[]) => (await runSql<Row>(
  `SELECT "사례번호", "가명", "담당_생활지원사", "평소", "주요욕구1", "주요욕구2", "주요욕구3", ${KNOWN.map((k) => `"${k}"`).join(", ")}
   FROM "어르신" WHERE ${where} ORDER BY "사례번호"`, params)).map(toElder);

const toElder = (r: Row): Elder => {
  const 욕구 = [r.주요욕구1, r.주요욕구2, r.주요욕구3].filter(Boolean).join("\n");
  return {
    사례번호: r.사례번호!, 이름: `${r.가명}(가명)`, 생활지원사: r.담당_생활지원사!,
    평소: (r.평소 ?? "").split(/,\s*/).filter(Boolean),
    상담지: Object.fromEntries([...KNOWN.map((k) => [k, r[k]]), ["주요욕구", 욕구]].filter(([, v]) => v)),
    견본_방문: [],
  };
};

/** 화면에서 고를 어르신들. DB가 연결돼 있으면 DB의 어르신(종결된 분은 빼요), 아니면 견본이에요. */
export const listElders = async () => (hasDatabase() ? read(`"서비스상태" <> '종결'`, []) : samples);

export const findElder = async (id: unknown) =>
  typeof id !== "string" ? undefined : hasDatabase() ? (await read(`"사례번호" = ?1`, [id]))[0] : samples.find((e) => e.사례번호 === id);
