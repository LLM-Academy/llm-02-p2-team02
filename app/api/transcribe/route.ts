import tagsJson from "@/config/tags.json";
import { transcribe } from "@/lib/deepgram.ts";
import { errorResponse, UserError } from "@/lib/errors.ts";

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const type = request.headers.get("content-type") ?? "";
    if (!type.startsWith("audio/")) throw new UserError("녹음 파일이 아니에요.", 415);
    const audio = await request.arrayBuffer();
    if (audio.byteLength > MAX_BYTES) throw new UserError("녹음이 너무 커요. 짧게 나눠서 녹음해 주세요.", 413);
    return Response.json(await transcribe(audio, type, {
      key: process.env.DEEPGRAM_API_KEY,
      terms: tagsJson.음성인식_낱말,
      baseUrl: process.env.DEEPGRAM_BASE_URL,
    }));
  } catch (e) {
    return errorResponse(e);
  }
}
