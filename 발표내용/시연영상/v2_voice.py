# 새 시연영상(2분 50초, 캐릭터판)의 해설 음성과 시간표를 만들어요.
# 사용: python v2_voice.py   → public/voice/*.mp3 + src/v2/timeline.json
# 해설 문장은 해설_초안.md 와 같아요. 장면을 하나씩 늘려 가요.
import asyncio, json, hashlib, os, sys
import edge_tts

sys.stdout.reconfigure(encoding="utf-8")
VOICE = "ko-KR-SunHiNeural"
RATE = "+0%"
FPS = 30
GAP, LEAD, TAIL = 0.45, 0.6, 0.9

SCENES = [
  dict(id="s1_asis", say=[
    "생활지원사는 하루 다섯 시간 일하며, 평균 네 집을 다닌다고 해요.",
    "방문이 끝나면, 그날 본 것을 기록으로 남겨요.",
    "같은 내용을 전화로 다시 전하고, 전담복지사는 그 말을 또 받아 적어요.",
    "그렇게 전담복지사 한 명이 챙기는 어르신은 약 이백사십 명이에요."]),
  dict(id="s2_today", say=[
    "오늘 생활지원사는 배끝분 어르신 댁을 다녀왔어요.",
    "요즘 어르신 식사량이 조금씩 줄고 있어요."]),
  # 앱 화면 장면: seg = 녹화본(초) 구간. 문장 하나가 구간 하나를 덮어요 (녹화원본/v2_s3/events.json)
  dict(id="s3_memo", video="rec/v2_s3_cg.mp4", spots="녹화원본/v2_s3/events.json", maxrate=1.35, say=[
    ("방문을 마치고, 휴대폰에 삼십 초 동안 말해요.", (10.2, 26.5)),
    ("AI가 메모를 정리하고, 빠진 이유가 있으면 한 번 더 물어요.", (26.5, 41.8)),
    ("정리한 내용마다, 근거가 된 말을 함께 보여 줘요.", (41.8, 49.8)),
    ("확인하고 저장하면, 업무일지 초안이 만들어져요.", (49.8, 56.9))]),
  # 4장면: 창 두 개를 같은 시각으로 틀어요 (녹화원본/v2_s4/events.json · 저장 누름 16.2초)
  dict(id="s4_arrive", video="rec/v2_s4_cg.mp4", video2="rec/v2_s4_sw.mp4", spots="녹화원본/v2_s4/events.json", maxrate=1.6, lag={"cg": 0.15, "sw": 0.45}, say=[
    ("저장하는 순간, 전담복지사 화면에 바로 도착해요.", (13.6, 18.9)),
    ("전화로 다시 전하지 않아도 돼요.", (18.9, 23.4))]),
  # 5장면: 권순옥 어르신 넘어짐 → 긴급 (녹화원본/v2_s5/events.json)
  dict(id="s5_urgent", video="rec/v2_s5_cg.mp4", video2="rec/v2_s5_sw.mp4", spots="녹화원본/v2_s5/events.json", maxrate=2.2, vlead=2.8, lag={"cg": 0.0, "sw": 0.55}, tail=3.6, say=[
    ("넘어졌다는 메모는 규칙에 따라 긴급으로 맨 위에 올라와요.", (5.8, 28.6)),
    ("보고 기한과 특이사항 보고서 초안도 함께 준비돼요.", (28.6, 37.6)),
    ("신고와 전화는 사람이 먼저 해요.", (37.6, 41.5))]),
  # 6장면: 배끝분 어르신 · 쌓인 변화 → 기관·정책 연계 제안 → 채택 (녹화원본/v2_s6/events.json, 한 화면이라 시각 차이 없음)
  dict(id="s6_link", video="rec/v2_s6_sw.mp4", spots="녹화원본/v2_s6/events.json", maxrate=1.8, vlead=2.0, lag={"sw":0.3}, tail=1.6, say=[
    ("기록이 쌓이면 변화가 보여요.", (4.4, 7.3)),
    ("배끝분 어르신은 식사량이 사 주째 나빠졌어요.", (7.3, 11.6)),
    ("근거와 함께 연계할 기관이나 정책을 제안하고,", (11.6, 21.6)),
    ("결정은 전담복지사가 해요.", (21.6, 28.4))]),
  dict(id="s7_tobe", say=[
    "이제 생활지원사는 방문 뒤 말하고 확인만 하면 돼요.",
    "전담복지사는 다시 적지 않고, 쌓인 변화를 근거와 함께 봐요.",
    "나빠지는 신호를 더 일찍 알아차려, 먼저 챙겨 드릴 수 있어요.",
    "담당자가 바뀌어도 쌓인 기록이 이어져, 인수인계도 한결 쉬워져요."]),
  dict(id="s8_end", tail=2.4, say=["기록은 가볍게, 돌봄은 깊게."]),
]
MAXRATE = 2.6

async def tts(text):
    key = hashlib.md5((VOICE + RATE + text).encode()).hexdigest()[:12]
    path = f"public/voice/{key}.mp3"
    meta = path + ".json"
    if os.path.exists(path) and os.path.exists(meta):
        return key, json.load(open(meta, encoding="utf-8"))["dur"]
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

async def main():
    os.makedirs("public/voice", exist_ok=True)
    os.makedirs("src/v2", exist_ok=True)
    frame, out = 0, []
    for s in SCENES:
        lines, t = [], LEAD
        for item in s["say"]:
            text, seg = (item, None) if isinstance(item, str) else item
            key, dur = await tts(text)
            if seg:   # 화면 구간: 문장보다 화면이 길면 늘리고, 화면 속도는 구간에 맞춰요
                slot = max(dur + GAP + 0.3, (seg[1] - seg[0]) / s.get("maxrate", MAXRATE))
                lines.append(dict(text=text, audio=f"voice/{key}.mp3", start=round(t + 0.25, 3), dur=dur,
                                  slot=round(t, 3), slotDur=round(slot, 3), seg=seg, rate=round((seg[1] - seg[0]) / slot, 4)))
                t += slot
            else:
                lines.append(dict(text=text, audio=f"voice/{key}.mp3", start=round(t, 3), dur=dur))
                t += dur + GAP
        if s.get("vlead"):   # 앞에 그림이 먼저 나오면, 앱 화면은 그 뒤부터 틀어요 (소리는 그대로)
            l0 = lines[0]; sh = s["vlead"] - l0["slot"]
            l0.update(slot=s["vlead"], slotDur=round(l0["slotDur"] - sh, 3)); l0["rate"] = round((l0["seg"][1] - l0["seg"][0]) / l0["slotDur"], 4)
        extra = {k: s[k] for k in ("video", "video2") if k in s}
        if "spots" in s:   # 강조할 칸 위치 (녹화 시각 t, 화면 좌표 box)
            NAME = {"정책 후보 · 받을 수 있는지는 사람이 확인": "정책 후보 · 출처 함께", "방문 뒤 30초, 말로 남겨요": "여기에 말해요", "AI가 빠진 이유를 물어요": "AI 질문", "골라서 답해요": "답 고르기",
                    "지난번 이유와 같은지 확인": "지난번과 같아요", "바뀐 점마다 근거(어르신 말씀)를 붙여요": "근거 = 어르신 말씀",
                    "확인하고 저장": "저장", "업무일지 초안 · 서식 제10호": "서식 제10호", "AI가 쓴 업무내용 · 고칠 수 있어요": "AI가 쓴 칸 · 고칠 수 있어요",
                    "새 기록 알림 · Agent 01": "새 기록 알림",
                    "긴급 · 맨 먼저 떠요": "정해 둔 규칙 → 긴급", "보고 기한": "보고 기한 · 자동 계산", "특이사항 보고 초안 · 서식 제13호": "서식 제13호 초안"}
            raw = json.load(open(s["spots"], encoding="utf-8"))["spots"]
            if s["id"] == "s5_urgent":   # 보고 기한은 두 칸(유선·서류)을 함께, 제출 안내 띠를 덧붙여요
                for x in raw:
                    if x.get("label") == "보고 기한" and x.get("box"): x["box"] = dict(x["box"], w=252)
                raw = [x for x in raw if not (37.6 <= x["t"] < 40.3)]
                raw += [dict(t=round(37.6 + i * 0.066, 2), pg="sw", label="제출·신고는 사람이 직접", box=dict(x=772, y=82, w=652, h=62)) for i in range(40)]
                raw.sort(key=lambda x: x["t"])
            m0 = next((x["t"] for x in raw if x.get("label") == "방문 뒤 30초, 말로 남겨요"), None)
            # 메모 칸은 누르면 화면이 위로 올라가요: 올라간 뒤부터 강조해요
            raw = [x for x in raw if not (m0 is not None and x.get("label") == "방문 뒤 30초, 말로 남겨요" and x["t"] < m0 + 1.3)]
            # 누르는 버튼 강조는 누르는 순간(덩어리 끝 0.7초 전 = 누른 뒤 기다림 0.5초 + 여유)에 꺼요: 누른 뒤 앱이 화면을 옮겨서 테두리가 빈 곳을 가리키지 않게
            TAPS = {"연계 추천", "결정은 전담복지사", "채택", "지금 확인하기", "입원·사고 처리함", "메모 완료", "골라서 답해요", "지난번 이유와 같은지 확인", "다 골랐어요", "확인하고 저장", "저장"}
            runs, cur = [], []
            for x in raw:
                p0 = cur[-1] if cur else None
                same = p0 and x.get("label") == p0.get("label") and x.get("box") and p0.get("box") and abs(x["box"]["y"] - p0["box"]["y"]) <= 6
                if cur and not same: runs.append(cur); cur = []
                cur.append(x)
            runs.append(cur)
            raw = []
            for r in runs:
                end = r[-1]["t"]
                raw += [dict(x, box=None) if x.get("label") in TAPS and x["t"] > end - 0.95 else x for x in r]
            # 두 화면을 함께 녹화하면 영상이 기록 시각보다 조금 늦게 시작해요: 화면별로 재서 당겨요 (녹화원본 영상의 화면 바뀜 시각과 비교)
            lag = s.get("lag", {})
            pg0, moved = None, []
            for x in raw:   # 강조가 꺼진 칸은 바로 앞 화면의 시각 차이를 따라가요
                pg0 = x.get("pg") or pg0
                moved.append(dict(x, t=round(x["t"] - lag.get(pg0, 0), 2)))
            raw = sorted(moved, key=lambda x: x["t"])
            extra["spots"] = [dict(x, label=NAME.get(x.get("label"), x.get("label"))) for x in raw]
        s = dict(id=s["id"], lines=lines, **{"from": frame}, frames=round((t - GAP + s.get("tail", TAIL)) * FPS), **extra)
        frame += s["frames"]
        out.append(s)
        print(f'{s["id"]:10s} {s["frames"]/FPS:5.1f}초  ' + " / ".join(f'{l["dur"]:.1f}' for l in lines))
    json.dump(dict(fps=FPS, total=frame, scenes=out), open("src/v2/timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"전체 {frame/FPS:.1f}초")

asyncio.run(main())
