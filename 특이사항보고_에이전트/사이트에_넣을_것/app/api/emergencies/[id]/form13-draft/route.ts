import { Form13Error, makeForm13 } from "../../../../../lib/form13";

// 긴급 카드의 서식 제13호 초안을 만들어요. 이미 있으면 그대로 돌려줘요. 제출 기능은 만들지 않아요.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return Response.json(await makeForm13(id));
  } catch (e) {
    if (e instanceof Form13Error) return Response.json({ message: e.message }, { status: e.status });
    console.error("제13호 초안 오류", e instanceof Error ? e.name : "");
    return Response.json({ message: "알 수 없는 문제가 생겼어요. 다시 해 보세요." }, { status: 500 });
  }
}
