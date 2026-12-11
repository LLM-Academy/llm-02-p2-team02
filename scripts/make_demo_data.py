"""해나 님 달서구 240명 더미데이터(zip)를 화면 시연용 lib/demoData.json 으로 바꿔요.

실행: python scripts/make_demo_data.py  (저장소 맨 위 폴더에서)
- 읽는 것: data/달서구_더미데이터_240명_통합본_2026-12-11.zip 의 어르신·방문기록·선정조사 표
  (정답_·근거_ 표는 읽지 않아요. 답이 적혀 있어서 화면 계산에 쓰면 안 돼요)
- 기준일: 2026-12-15 (화). 데이터의 방문기록이 이 날까지 있어요. 그 뒤 기록(기준일이후 표)은 쓰지 않아요.
- 오늘의 목록은 기준일 아침 8시에 만든 것으로 쳐요 (기준일 전날까지의 기록만 봐요). 순서는 시연용 임시 규칙이에요: 최근 식사량 "소량"이 몇 번 이어졌는지 (진짜 규칙은 채은 님 Agent 02)
- 경로당은 공개 데이터(data/경로당_20260630)에서 주소의 법정동이 같은 곳을 골라요 (B의 동 매칭 파일을 받으면 바꿔요)
"""
import csv, io, json, re, sys, zipfile, collections
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZIP = ROOT / "data" / "달서구_더미데이터_240명_통합본_2026-12-11.zip"
OUT = ROOT / "lib" / "demoData.json"
TODAY = date(2026, 12, 15)
KEEP = 12  # 어르신마다 화면에 넣는 최근 기록 수 (브라우저 저장 공간 때문에)
WD = "월화수목금토일"

def read_zip_csv(z, name):
    for i in z.infolist():
        n = i.filename if i.flag_bits & 0x800 else i.filename.encode("cp437").decode("utf-8")
        if n == f"달서구_240_통합본/{name}":
            return list(csv.DictReader(io.StringIO(z.read(i).decode("utf-8-sig"))))
    raise SystemExit(f"zip 안에 {name} 이 없어요")

def d(s): return date.fromisoformat(s)
def md(x): return f"{x.month}/{x.day}"

z = zipfile.ZipFile(ZIP)
E = read_zip_csv(z, "어르신_001-240.csv")
V = read_zip_csv(z, "방문기록_001-240.csv")
S = read_zip_csv(z, "선정조사_001-240.csv")

recs = collections.defaultdict(list)
for r in V:
    if d(r["일자"]) <= TODAY:
        recs[r["사례번호"]].append(r)
for k in recs:
    recs[k].sort(key=lambda r: (r["일자"], r["시작시간"]))
m5 = {s["사례번호"]: s["응답"] for s in S if s["문항"] == "M-5"}

def streak(rs):
    n = 0
    for r in reversed(rs):
        if not r["식사량"]:
            continue  # 전화처럼 식사량이 없는 기록은 건너뛰어요
        if r["식사량"] != "소량":
            break
        n += 1
    return n

def usual(rs):
    c = collections.Counter(r["식사량"] for r in rs if r["식사량"] and r["식사량"] != "소량")
    return c.most_common(1)[0][0] if c else None

def build_today(day):
    rows = []
    for e in E:
        if e["서비스상태"] != "서비스중":
            continue
        rs = [r for r in recs[e["사례번호"]] if d(r["일자"]) < day]  # 아침 8시에 만들어요 → 그날 기록은 안 들어가요
        s = streak(rs)
        if s >= 1:
            rows.append((s, e["사례번호"], rs))
    rows.sort(key=lambda x: (-x[0], x[1]))
    return rows

def short(t, n=70): return t if len(t) <= n else t[:n].rstrip() + "…"

y_rank = {eid: i + 1 for i, (_, eid, _) in enumerate(build_today(TODAY - timedelta(days=1)))}
today = []
for i, (s, eid, rs) in enumerate(build_today(TODAY)):
    u = usual(rs)
    last_low = next(r for r in reversed(rs) if r["식사량"] == "소량")
    today.append({
        "elderId": eid, "rank": i + 1, "score": None, "yesterdayRank": y_rank.get(eid),
        "reason": (f'식사량 {s}번 연속 "소량"' if s >= 2 else '최근 식사량 "소량"') + (f" (평소: {u})" if u else ""),
        "evidence": f'{md(d(last_low["일자"]))} {last_low["방식"]}: "{short(last_low["메모"], 60)}"',
    })

def avatar(e):
    n = int(e["사례번호"][2:])
    return f"grandma-{(n - 1) % 10 + 1:02d}" if e["성별"] == "여" else f"grandpa-{(n - 1) % 20 + 1:02d}"

elders, news, cases, emergencies, no_contact = [], [], [], [], []
for e in E:
    eid, rs = e["사례번호"], recs[e["사례번호"]]
    visits = [r for r in rs if r["방식"] == "방문"]
    el = {
        "id": eid, "name": e["가명"], "sex": e["성별"], "age": int(e["나이"]), "avatar": avatar(e),
        "worker": e["담당_생활지원사"], "group": "중점" if e["대상자군"] == "중점돌봄군" else "일반",
        "gu": e["시군구"], "dong": e["행정동"],
        "records": [{"date": md(d(r["일자"])), "time": r["시작시간"], "way": r["방식"], "meal": r["식사량"] or None, "text": r["메모"]} for r in rs[-KEEP:]],
        "lastNote": f'지난번 {short(visits[-1]["업무내용_초안"], 40)}' if visits else "지난 방문 기록이 없어요",
        "cause": None, "yesterdayRank": y_rank.get(eid),
        "usual": e["평소"],
    }
    if e["특화지원"] == "예":
        el["special"] = True
    if eid in m5:
        el["m5"] = f'{m5[eid]} ({e["상담일시"][:10]})'
    if e["서비스상태"] == "중지":
        start = d(e["중지_시작일"]); days = int(re.sub(r"\D", "", e["중지_예정기간"]) or 0); end = start + timedelta(days=days)
        el["svc"] = "서비스 중지"; el["svcNote"] = f'{e["중지_사유"]}, ~{md(end)}'
        last = rs[-1] if rs else None
        todo = bool(last and "퇴원" in last["메모"]) or (end - TODAY).days <= 14
        news.append({"id": f"nw-{eid}", "elderId": eid, "kind": "할 일 있음" if todo else "확인만",
                     "text": (f'{md(d(last["일자"]))} {short(last["메모"], 50)}' if last else "새 소식 없음") + (" → 재개 준비" if todo else ""),
                     "date": md(d(last["일자"])) if last else md(start), **({"due": md(end)} if (end - TODAY).days <= 14 else {})})
        cases.append({"kind": "서비스 중지 만료", "elderId": eid, "iso": end.isoformat(), "date": md(end), "todo": f'중지({e["중지_사유"]}) 기간이 끝나요'})
    # 재사정: 직전 상담(사정)일에서 1년 (사업안내 55쪽 연 1회). 앞으로 30일 안인 분만
    due = d(e["상담일시"][:10]).replace(year=d(e["상담일시"][:10]).year + 1)
    if TODAY <= due <= TODAY + timedelta(days=30):
        cases.append({"kind": "재사정 도래", "elderId": eid, "iso": due.isoformat(), "date": md(due), "todo": "연 1회 재사정 (사업안내 55쪽)", "draft": True})
    elders.append(el)

    # 긴급: 기준일 7일 안에 "긴급=예"인 기록 (분류는 메모 낱말로 어림한 시연값)
    for r in rs:
        if r["긴급"] == "예" and (TODAY - d(r["일자"])).days <= 7:
            t = r["메모"]
            kind = "사고(부상·입원)" if re.search(r"넘어|미끄러|다쳐|부어", t) else "급격한 건강악화" if re.search(r"어지러|어눌|가슴|식은땀|못 드세요", t) else "사고(부상·입원)"
            emergencies.append({"id": f"em-{eid}-{r['일자']}", "elderId": eid, "type": kind, "at": f'{md(d(r["일자"]))} {r["시작시간"]}', "text": t,
                                "status": "서비스 중지" if e["서비스상태"] == "중지" else "입원·사고 처리함", "decidedAt": md(d(r["일자"])),
                                "form13": None, "checked": False, "isNew": False, "assumed": False})
    # 연락 안 됨: 어제·오늘 "받지 않"은 기록이 있고, 그 뒤로 연락된 기록이 없는 분
    miss = [r for r in rs if (TODAY - d(r["일자"])).days <= 1 and "받지 않" in r["메모"]]
    if miss:
        last_miss = miss[-1]
        after = [r for r in rs if (r["일자"], r["시작시간"]) > (last_miss["일자"], last_miss["시작시간"]) and "받지 않" not in r["메모"]]
        tries = [f'{md(d(r["일자"]))} {r["시작시간"]}' for r in miss]
        if len(tries) == 1 and re.search(r"다시|두 번|잠시 뒤", last_miss["메모"]):
            h, m_ = map(int, last_miss["시작시간"].split(":"))
            tries.append(f'{md(d(last_miss["일자"]))} {h + 1:02d}:{m_:02d}')
        nc = {"elderId": eid, "tries": tries}
        if after:
            nc["done"] = f'연락됨 · {md(d(after[0]["일자"]))} {after[0]["시작시간"]}'
        no_contact.append(nc)

# 같은 법정동 경로당 (공개 데이터) · 같은 구 복지관
raw = (ROOT / "data" / "경로당_20260630" / "대구광역시_경로당_2606.csv").read_bytes().decode("cp949")
halls = [r for r in csv.DictReader(io.StringIO(raw)) if r["시군구"] == "달서구"]
orgs = {}
for dong in sorted({e["dong"] for e in elders}):
    stem = re.sub(r"[\d.]+동$", "동", dong)
    hit = [h for h in halls if f"({stem}" in h["시설 주소"] or f" {stem} " in h["시설 주소"]]
    orgs[dong] = [{"name": h["시설명칭"], "address": h["시설 주소"], "kind": "경로당"} for h in sorted(hit, key=lambda h: h["시설명칭"])[:3]]
welfare = [{"name": r["기관명"], "address": "대구 " + r["주소"], "kind": "복지관"} for r in csv.DictReader(open(ROOT / "data" / "노인복지관_목록_대구시.csv", encoding="utf-8-sig")) if r["주소"].startswith("달서구")]

cases.sort(key=lambda c: c["iso"])
out = {
    "meta": {"source": ZIP.name, "iso": TODAY.isoformat(), "md": md(TODAY), "label": f"{TODAY.month}월 {TODAY.day}일 ({WD[TODAY.weekday()]})", "gu": "달서구",
             "count": len(elders), "records": sum(len(recs[e["사례번호"]]) for e in E)},
    "elders": elders, "today": today, "emergencies": emergencies, "noContact": no_contact, "news": news, "cases": cases,
    "orgs": orgs, "welfare": welfare,
}
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{OUT.name}: 어르신 {len(elders)}명, 오늘의 목록 {len(today)}명, 긴급 {len(emergencies)}건, 연락 안 됨 {len(no_contact)}건, 소식 {len(news)}건, 일정 {len(cases)}건, 경로당 있는 동 {sum(1 for v in orgs.values() if v)}/{len(orgs)}, 복지관 {len(welfare)}곳, {OUT.stat().st_size // 1024}KB")
