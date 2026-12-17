# 해설 음성을 준비하고 길이를 재서 src/v3/해설.json 에 적어요.   쓰는 법: python v3_voice.py
# public/voice_clova/s1_1.mp3 (1장면 첫 문장) 처럼 클로바 파일이 있으면 그것을 쓰고, 없으면 Edge TTS 음성을 만들어 써요.
import asyncio, hashlib, json, os, subprocess
VOICE, RATE = "ko-KR-SunHiNeural", "+0%"
LINES = {
 "s1": ["생활지원사는 하루 다섯 시간 일해요.", "대구의 한 생활지원사는 하루 평균 네 집을 다닌다고 해요.", "방문이 끝나면, 그날 본 것을 기록으로 남겨요.",
        "같은 내용을 전화로 다시 전하고, 전담복지사는 그 말을 또 받아 적어요.", "그렇게 전담복지사 한 명이 챙기는 어르신은 약 이백사십 명이에요."],
 "s1b": ["생활지원사가 말하면, 전담복지사에게 먼저 챙길 일을 알려 줘요.", "생활지원사는 말하고, 전담사회복지사는 판단하는 돌봄 AI 서비스, 아우리입니다."],
 "s2": ["오늘 생활지원사는 배끝분 어르신 댁을 다녀왔어요.", "요즘 어르신 식사량이 조금씩 줄고 있어요."],
 "s3": ["방문을 마치고, 휴대폰에 삼십 초 동안 말해요.", "AI가 메모를 정리하고, 빠진 이유가 있으면 한 번 더 물어요.",
        "정리한 내용마다, 근거가 된 말을 함께 보여 줘요.", "확인하고 저장하면, 업무일지 초안이 만들어져요."],
 "s4": ["저장하는 순간, 전담복지사 화면에 바로 도착해요.", "전화로 다시 전하지 않아도 돼요."],
 "s5": ["넘어졌다는 메모는 규칙에 따라 긴급으로 맨 위에 올라와요.", "보고 기한과 특이사항 보고서 초안도 함께 준비돼요.", "신고와 전화는 사람이 먼저 해요."],
 "s6": ["기록이 쌓이면 변화가 보여요.", "배끝분 어르신은 최근 사 주 중 삼 주, 식사량이 나빠졌어요.",
        "근거와 함께 연계할 기관이나 정책을 제안하고,", "결정은 전담복지사가 해요."],
 "s7": ["이제 생활지원사는 방문 뒤 말하고 확인만 하면 돼요.", "전담복지사는 다시 적지 않고, 쌓인 변화를 근거와 함께 봐요.",
        "나빠지는 신호를 더 일찍 알아차려, 먼저 챙겨 드릴 수 있어요.", "담당자가 바뀌어도 쌓인 기록이 이어져, 인수인계도 한결 쉬워져요."],
 "s8": ["기록은 가볍게, 돌봄은 깊게."],
}

def dur(path):
    r = subprocess.run(f'npx remotion ffprobe -v error -show_entries format=duration -of csv=p=0 "{path}"', shell=True, capture_output=True, text=True, encoding="utf-8")
    nums = [x for x in r.stdout.split() if x.replace(".", "", 1).isdigit()]
    if not nums: raise SystemExit(f"길이를 못 쟀어요: {path}\n{r.stderr}")
    return round(float(nums[-1]), 2)

async def edge(text):
    import edge_tts
    path = f"public/voice/{hashlib.md5((VOICE + RATE + text).encode()).hexdigest()[:12]}.mp3"
    if not os.path.exists(path): await edge_tts.Communicate(text, VOICE, rate=RATE).save(path)
    return path

async def main():
    out, clova, total = {}, 0, 0
    for sid, texts in LINES.items():
        out[sid] = []
        for i, t in enumerate(texts, 1):
            c = f"public/voice_clova/{sid}_{i}.mp3"
            p = c if os.path.exists(c) else await edge(t)
            clova += p == c
            d = dur(p); total += d
            out[sid].append({"text": t, "audio": p.replace("public/", "", 1), "dur": d})
    json.dump(out, open("src/v3/해설.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    n = sum(map(len, LINES.values()))
    print(f"문장 {n}개 (클로바 {clova}개, Edge TTS {n - clova}개), 읽는 시간 {total:.1f}초")
asyncio.run(main())
