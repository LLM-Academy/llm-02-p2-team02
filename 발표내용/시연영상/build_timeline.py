# 대본 → 문장별 음성(mp3) + 영상 시간표(timeline.json)를 만들어요.
# 사용: python build_timeline.py
# 화면 구간은 녹화할 때 적어 둔 단계 시각(public/rec/*_events.json)에서 찾아요.
# 그래서 내일 실제 사이트로 다시 녹화해도 이 파일은 그대로 쓸 수 있어요.
import asyncio, json, hashlib, os, sys
import edge_tts

sys.stdout.reconfigure(encoding="utf-8")
VOICE = "ko-KR-SunHiNeural"
RATE = "+4%"
FPS = 30
os.makedirs("public/voice", exist_ok=True)

def ev(kind):
    d = json.load(open(f"public/rec/{kind}_events.json", encoding="utf-8"))
    def t(page, label):
        for e in d["events"]:
            if e["page"] == page and e["label"].startswith(label):
                return e["t"]
        raise KeyError(f"{kind} {page} {label}")
    return d, t

N, n = ev("normal")
U, u = ev("urgent")

# kind: intro/agents/title/screen/compare/outro
# screen 장면: side = 움직이는 쪽(cg=생활지원사, sw=전담복지사), a~b = 녹화본 구간(초), step = 위쪽 단계 줄 (0 기록, 1 AI 정리, 2 전달, 3 확인·처리)
SCENES = [
  dict(id="intro1", kind="intro", view="visit", say=[
    "생활지원사는 어르신 댁을 방문한 뒤, 그날 보고 들은 것을 기록으로 남깁니다.",
    "한 사람이 맡는 어르신은 평균 열다섯 명쯤입니다."]),
  dict(id="intro2", kind="intro", view="burden", say=[
    "대구의 한 기관 생활지원사는, 서너 분 기록에 이삼십 분이 걸린다고 답했습니다.",
    "점심시간 차 안이나, 퇴근 뒤 집에서 적는다고 했습니다.",
    "같은 기관 전담사회복지사는, 전화로 들은 내용을 그대로 다시 적는 일이 가장 번거롭다고 했습니다."]),
  dict(id="intro3", kind="intro", view="idea", say=[
    "연심은, 방문 뒤 짧은 메모 하나로 기록과 전달이 함께 끝나도록 돕습니다.",
    "어르신은 AI를 만나지 않습니다. 판단과 결정은 사람이 합니다."]),
  dict(id="agents", kind="agents", say=[
    "AI 비서는 셋입니다.",
    "첫째는 메모를 정리해 태그를 붙이고, 업무일지 초안을 씁니다. 메모에 있는 말만 쓰고, 짐작하지 않습니다.",
    "둘째는 먼저 챙길 어르신을 순서대로 보여 줍니다. 순서는 정해진 규칙으로 계산하고, 근거를 함께 보여 줍니다.",
    "셋째는 어르신께 맞는 지역 기관을 후보로 추천합니다. 채택은 전담사회복지사가 합니다."]),

  dict(id="t_normal", kind="title", tone="normal", title="평소와 조금 다른 날", sub="일반 기록 · 황귀남 어르신 (가상)", say=[
    "먼저, 평소와 조금 다른 날입니다."]),
  dict(id="n1", kind="screen", rec="normal", side="cg", a=n("cg", "홈") - 1.0, b=n("cg", "메모 칸") + 1.0, step=0, say=[
    "생활지원사가 황귀남 어르신 댁 방문을 마쳤습니다.",
    "방문 기록에서 어르신을 고릅니다."]),
  dict(id="n2", kind="screen", rec="normal", side="cg", a=n("cg", "메모 칸") + 1.0, b=n("cg", "메모 완료 누름") - 0.6, step=0, say=[
    "오늘 본 것을 말하거나 적습니다.",
    "점심을 반 공기만 드셨고, 입맛이 없다고 하셨습니다."]),
  dict(id="n3", kind="screen", rec="normal", side="cg", a=n("cg", "메모 완료 누름") - 0.6, b=n("cg", "저장 전 확인") + 0.3, step=1, say=[
    "AI 비서가 메모를 정리하고, 빠진 것을 되묻습니다.",
    "식사량이 줄어든 이유를 버튼으로 고릅니다."]),
  dict(id="n4", kind="screen", rec="normal", side="cg", a=n("cg", "저장 전 확인") + 0.3, b=n("cg", "저장 누름") - 1.2, step=1, say=[
    "정리된 결과입니다. 식사량은 소량, 변화는 나빠짐으로 붙었습니다.",
    "근거는 메모 원문 그대로입니다. 틀린 곳은 사람이 고칩니다."]),
  dict(id="n5", kind="screen", rec="normal", side="cg", a=n("cg", "저장 누름") - 1.2, b=n("cg", "업무일지 확인") + 1.2, step=2, say=[
    "저장하면 업무일지 초안까지 함께 만들어집니다."]),
  dict(id="n6", kind="screen", rec="normal", side="sw", a=n("sw", "다시 읽기") - 0.5, b=n("sw", "어르신별 변화 펼침") + 1.6, step=2, handoff=True, say=[
    "같은 기록이 전담사회복지사 화면으로 이어집니다.",
    "AI 비서 칸에 황귀남 어르신이 새로 들어왔습니다."]),
  dict(id="n7", kind="screen", rec="normal", side="sw", a=n("sw", "어르신별 변화 펼침") + 1.6, b=n("sw", "끝"), step=3, say=[
    "오늘의 목록에 올라온 이유와 근거 메모가 함께 보입니다.",
    "확인 전화를 다시 하지 않아도 상황을 알 수 있습니다."]),

  dict(id="t_urgent", kind="title", tone="urgent", title="급한 일이 생긴 날", sub="긴급 기록 · 윤동수 어르신 (가상)", say=[
    "이번에는, 급한 일이 생긴 날입니다."]),
  dict(id="u1", kind="screen", rec="urgent", side="cg", a=u("cg", "홈") - 1.0, b=u("cg", "메모 칸") + 1.0, step=0, say=[
    "생활지원사가 윤동수 어르신 댁에 방문했습니다."]),
  dict(id="u2", kind="screen", rec="urgent", side="cg", a=u("cg", "메모 칸") + 1.0, b=u("cg", "메모 완료 누름") - 0.6, step=0, say=[
    "화장실 앞에 넘어져 계셨고, 119를 불러 입원하셨습니다.",
    "메모는 같은 방법으로 남깁니다."]),
  dict(id="u3", kind="screen", rec="urgent", side="cg", a=u("cg", "메모 완료 누름") - 0.6, b=u("cg", "저장 누름") - 1.2, step=1, say=[
    "AI 비서가 긴급으로 분류했습니다. 사고, 부상과 입원입니다.",
    "신고와 유선 보고는 사람이 직접 합니다. AI는 표시만 합니다."]),
  dict(id="u4", kind="screen", rec="urgent", side="cg", a=u("cg", "저장 누름") - 1.2, b=u("cg", "업무일지 확인") + 1.0, step=2, say=[
    "저장합니다."]),
  dict(id="u5", kind="screen", rec="urgent", side="sw", a=u("sw", "다시 읽기") - 0.5, b=u("sw", "긴급 페이지") - 0.3, step=2, handoff=True, say=[
    "전담사회복지사 화면 맨 위에 바로 뜹니다.",
    "긴급은 순서를 기다리지 않습니다."]),
  dict(id="u6", kind="screen", rec="urgent", side="sw", a=u("sw", "긴급 페이지") - 0.3, b=u("sw", "입원·사고 처리함 누름") - 0.9, step=3, say=[
    "긴급 카드에는 메모 원문과 보고 기한, 신고 순서가 있습니다."]),
  dict(id="u7", kind="screen", rec="urgent", side="sw", a=u("sw", "입원·사고 처리함 누름") - 0.9, b=u("sw", "끝"), step=3, say=[
    "입원 사고로 처리하면, 특이사항 보고 서식 초안이 만들어집니다.",
    "확인과 제출은 사람이 합니다."]),

  dict(id="compare", kind="compare", say=[
    "같은 메모 한 번입니다.",
    "평소와 다른 변화는 오늘의 목록에 근거와 함께 쌓이고,",
    "급한 일은 바로 맨 위로 올라갑니다."]),
  dict(id="outro", kind="outro", say=[
    "기록은 AI가 돕고, 판단은 사람이 합니다.",
    "두 사람의 관심이 한 어르신에게 이어지도록. 연심입니다."]),
]

async def tts(text):
    key = hashlib.md5((VOICE + RATE + text).encode()).hexdigest()[:12]
    path = f"public/voice/{key}.mp3"
    meta = path + ".json"
    if os.path.exists(path) and os.path.exists(meta):
        return key, json.load(open(meta))["dur"]
    com = edge_tts.Communicate(text, VOICE, rate=RATE)
    end = 0.0
    with open(path, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] in ("WordBoundary", "SentenceBoundary"):
                end = max(end, (ch["offset"] + ch["duration"]) / 1e7)
    dur = round(end + 0.12, 3)
    json.dump({"dur": dur, "text": text}, open(meta, "w", encoding="utf-8"), ensure_ascii=False)
    return key, dur

GAP = 0.32      # 문장 사이 쉼
LEAD, TAIL = 0.45, 0.55

async def main():
    frame = 0
    out = []
    for s in SCENES:
        lines, t = [], LEAD
        for text in s["say"]:
            key, dur = await tts(text)
            lines.append(dict(text=text, audio=f"voice/{key}.mp3", start=round(t, 3), dur=dur))
            t += dur + GAP
        narr = t - GAP + TAIL
        dur = narr
        if s["kind"] == "screen":
            length = s["b"] - s["a"]
            dur = max(narr, length / 2.3)          # 화면이 너무 빨리 지나가지 않게
            s["rate"] = round(length / dur, 4)     # 1보다 작으면 천천히, 크면 빠르게
        if s["kind"] == "title":
            dur = max(dur, 2.6)
        s["lines"] = lines
        s["from"] = frame
        s["frames"] = round(dur * FPS)
        frame += s["frames"]
        del s["say"]
        out.append(s)
        print(f'{s["id"]:9s} {s["frames"]/FPS:5.1f}초' + (f'  화면 {s["a"]:.1f}~{s["b"]:.1f} x{s["rate"]:.2f}' if s["kind"] == "screen" else ""))
    json.dump(dict(fps=FPS, total=frame, scenes=out,
                   lastFrame=dict(normal_cg=n("cg", "업무일지 확인") + 1.0, urgent_cg=u("cg", "업무일지 확인") + 1.0)),
              open("src/timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"전체 {frame/FPS:.1f}초")

os.makedirs("src", exist_ok=True)
asyncio.run(main())
