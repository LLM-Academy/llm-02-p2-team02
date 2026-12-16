/** 사용자에게 그대로 보여 줘도 되는 안내 */
export class UserError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

/** 서버 기능에서 생긴 오류를 화면에 보낼 답으로 바꿔요. 모르는 오류의 속내용은 보내지 않아요. */
export function errorResponse(e: unknown) {
  if (e instanceof UserError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "알 수 없는 문제가 생겼어요. 다시 해 보세요." }, { status: 500 });
}

const BUSY_WAITS = [2000, 5000]; // 붐빌 때 다시 시도하기 전에 기다리는 시간

/** 바깥 서비스를 불러요. 붐비면 다시 시도하고, 실패는 알아볼 수 있는 안내로 바꿔요. onSend는 보낼 때마다(다시 시도할 때도) 불려요. */
export async function callService(name: string, url: string, init: RequestInit, timeoutMs = 30_000, onSend?: () => void) {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    onSend?.();
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      if (e instanceof Error && e.name === "TimeoutError") throw new UserError(`${name} 응답이 너무 늦어요. 다시 해 보세요.`, 504);
      throw new UserError(`${name}에 연결하지 못했어요. 인터넷을 확인해 주세요.`);
    }
    if (res.ok) return res;
    console.error(`${name} ${res.status}: ${(await res.text()).slice(0, 500)}`);
    if (res.status === 503 && attempt < BUSY_WAITS.length) {
      await new Promise((done) => setTimeout(done, BUSY_WAITS[attempt]));
      continue;
    }
    if (res.status === 503) throw new UserError(`지금 ${name} 서버가 붐벼요. 1분쯤 뒤에 다시 해 보세요.`, 503);
    if (res.status === 401 || res.status === 403) throw new UserError(`${name} 키가 맞지 않거나 권한이 없어요. .env.local을 확인해 주세요.`);
    if (res.status === 402) throw new UserError(`${name} 크레딧이 떨어졌어요.`);
    if (res.status === 429) throw new UserError(`${name} 사용 한도를 넘었어요. 잠시 뒤에 다시 해 보세요.`, 429);
    throw new UserError(`${name}에서 오류가 났어요 (${res.status}). 다시 해 보세요.`);
  }
}
