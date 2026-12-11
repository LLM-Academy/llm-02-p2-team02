// 생활지원사 화면용 어르신 목록 (재훈 음성 에이전트의 listElders · recentHistory → 화면 모양 lib/types.ts Elder)
// DB(Cloudflare D1) 설정이 있으면 DB의 어르신, 없으면 견본 E-001 한 분이에요. 모두 가상이에요.
import { connection } from "next/server";
import { listElders } from "@/lib/elders.ts";
import { errorResponse } from "@/lib/errors.ts";
import { recentHistory } from "@/lib/records.ts";
import type { Elder, Meal } from "@/lib/types";

const MEALS: Meal[] = ["소량", "보통", "많음"];
const md = (iso: string) => { const [, m, d] = iso.split("-"); return `${+m}/${+d}`; };

export async function GET() {
  try {
    await connection(); // 열 때마다 새로 읽어요
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10); // 오늘 기록까지 넣으려고 "내일보다 앞"
    const elders = await listElders();
    const out: Elder[] = [];
    // DB에 한꺼번에 많이 보내지 않게 6분씩 읽어요
    for (let i = 0; i < elders.length; i += 6) {
      out.push(...await Promise.all(elders.slice(i, i + 6).map(async (e): Promise<Elder> => {
        const { history } = await recentHistory(e, tomorrow, 8);
        return {
          id: e.사례번호,
          name: e.이름,
          worker: e.생활지원사,
          group: "일반", // 화면에 보이지 않는 칸이라 자리만 채워요 (DB의 대상자군은 아직 안 읽어요)
          dong: "",
          records: history.map((h) => {
            const 양 = (h.태그 as { 식사량?: Record<string, { 값?: string }> } | undefined)?.식사량?.양?.값;
            return { date: md(h.방문일), meal: MEALS.includes(양 as Meal) ? (양 as Meal) : null, text: h.메모 };
          }),
          lastNote: "",
          cause: null,
          yesterdayRank: null,
          samples: e.견본_방문.map((v) => ({ label: `견본 ${v.주}주 (${v.방문일})`, text: v.메모 })),
        };
      })));
    }
    return Response.json(out);
  } catch (e) {
    return errorResponse(e);
  }
}
