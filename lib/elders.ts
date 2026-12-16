import elder001 from "../data/E-001.json" with { type: "json" };
import { hasDatabase, runSql } from "./d1.ts";

export type Elder = {
  사례번호: string; 이름: string; 생활지원사: string; 평소: string[];
  견본_방문: { 주: number; 방문일: string; 메모: string }[];
  돌봄군?: string | null; // 일반돌봄군 / 중점돌봄군 (견본에는 없어요)
  성별?: string | null; 나이?: number | null; 구?: string | null; 동?: string | null; // 업무일지 서식 머리 칸 (견본에는 없어요)
};

// DB가 없을 때만 쓰는 견본. DB의 E-001은 다른 사람이라 같이 쓰면 기록이 섞여요
const samples: Elder[] = [elder001];

type Row = Record<string, string | null>;

const read = async (where: string, params: string[]) => (await runSql<Row>(
  `SELECT "사례번호", "가명", "담당_생활지원사", "평소", "대상자군", "성별", "나이", "시군구", "행정동"
   FROM "어르신" WHERE ${where} ORDER BY "사례번호"`, params)).map(toElder);

const toElder = (r: Row): Elder => ({
  사례번호: r.사례번호!, 이름: `${r.가명}(가명)`, 생활지원사: r.담당_생활지원사!,
  평소: (r.평소 ?? "").split(/,\s*/).filter(Boolean),
  견본_방문: [],
  돌봄군: r.대상자군,
  성별: r.성별, 나이: Number(r.나이) || null, 구: r.시군구, 동: r.행정동,
});

/** 화면에서 고를 어르신들. DB가 연결돼 있으면 DB의 어르신(종결된 분은 빼요), 아니면 견본이에요. */
export const listElders = async () => (hasDatabase() ? read(`"서비스상태" <> '종결'`, []) : samples);

export const findElder = async (id: unknown) =>
  typeof id !== "string" ? undefined : hasDatabase() ? (await read(`"사례번호" = ?1`, [id]))[0] : samples.find((e) => e.사례번호 === id);
