"""해나 님 달서구 240명 더미데이터(zip)를 화면 시연용 lib/demoData.json 으로 바꿔요.

실행: python scripts/make_demo_data.py  (저장소 맨 위 폴더에서)
- 읽는 것: data/달서구_최종본_2026-12-14.zip (해나 최종본, 241명) 의 어르신·방문기록·선정조사 표
  (정답_·근거_ 표는 읽지 않아요. 답이 적혀 있어서 화면 계산에 쓰면 안 돼요)
- 기준일: 2026-12-15 (화). 데이터의 방문기록이 이 날까지 있어요. 그 뒤 기록(기준일이후 표)은 쓰지 않아요.
- 오늘의 목록은 화면(lib/mock.ts)이 기록으로 직접 계산해요 (B 요구사항 버전 2: 기록이 들어올 때마다 다시 계산)
- 경로당은 공개 데이터(data/경로당_20260630)에서 주소의 법정동이 같은 곳을 골라요 (B의 동 매칭 파일을 받으면 바꿔요)
"""
import csv, io, json, re, sys, zipfile, collections
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZIP = ROOT / "data" / "달서구_최종본_2026-12-14.zip"  # 해나 최종본 (241명 · 12/14). 예전: 달서구_더미데이터_240명_통합본_2026-12-11.zip
# zip 이 없으면(다른 컴퓨터) 저장소에 올라 있는 같은 최종본 폴더를 읽어요. 두 곳의 파일 9개는 똑같아요 (12/14 직접 비교)
DIR = ROOT / "scenario" / "더미데이터" / "달서구_240_최종"
OUT = ROOT / "lib" / "demoData.json"
TODAY = date(2026, 12, 15)
KEEP = 16  # 어르신마다 화면에 넣는 최근 기록 수 (4주 비교가 되게 · 브라우저 저장 공간 때문에)
WD = "월화수목금토일"

def read_zip_csv(z, name):
    for i in z.infolist():
        n = i.filename if i.flag_bits & 0x800 else i.filename.encode("cp437").decode("utf-8")
        if n.split("/")[-1] == name:  # 최종본은 폴더 없이, 통합본은 "달서구_240_통합본/" 안에 있어요
            return list(csv.DictReader(io.StringIO(z.read(i).decode("utf-8-sig"))))
    raise SystemExit(f"zip 안에 {name} 이 없어요")

def d(s): return date.fromisoformat(s)
def md(x): return f"{x.month}/{x.day}"
def month_end(x): return (x.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
def add_months(x, n):
    y, m = divmod(x.month - 1 + n, 12)
    first = date(x.year + y, m + 1, 1)
    return first.replace(day=min(x.day, month_end(first).day))
def last_week(x):  # 그 달 마지막 날이 들어 있는 주(월~일)인지
    end = month_end(x)
    return end - timedelta(days=end.weekday()) <= x
# 연락된 것으로 세지 않는 기록 (채은 12/14) + 지금 더미 메모의 "받지 않" 표현
NO_REACH = r"전화 안 받음|방문했는데 안 계심|장기부재|받지 않"

def read_dir_csv(_, name):
    return list(csv.DictReader(open(DIR / name, encoding="utf-8-sig")))
if ZIP.exists():
    z, read_csv = zipfile.ZipFile(ZIP), read_zip_csv
else:
    z, read_csv = None, read_dir_csv
E = read_csv(z, "어르신_001-240.csv")
V = read_csv(z, "방문기록_001-240.csv")
S = read_csv(z, "선정조사_001-240.csv")
P = read_csv(z, "제공계획_001-240.csv")
# 주마다 안부확인 횟수 (제공계획 "안부확인 서비스", 주기=주): 생활지원사 첫 화면 "이번 주" 세기 (혜림 12/14)
# 사업안내 40~41쪽 제공빈도 예시 "안부확인 주 3회" · 더미는 일반 방문1+전화2 / 중점 방문2+전화1
week_plan = collections.defaultdict(dict)
for p in P:
    if p["중분류"] == "안부확인 서비스" and p["주기"] == "주":
        week_plan[p["사례번호"]]["방문" if p["소분류"].startswith("방문") else "전화"] = int(p["횟수"] or 0)

recs = collections.defaultdict(list)
for r in V:
    if d(r["일자"]) <= TODAY:
        recs[r["사례번호"]].append(r)
for k in recs:
    recs[k].sort(key=lambda r: (r["일자"], r["시작시간"]))
m5 = {s["사례번호"]: s["응답"] for s in S if s["문항"] == "M-5"}
# 선정조사 23문항 (작년 결과) — 재사정 초안에 "작년 답"으로 보여 줘요 (B 요구사항 버전 3 G). 순서는 lib/mock.ts SURVEY_Q 와 같아요
Q_ORDER = [f"S-{i}" for i in range(1, 10)] + [f"P-{i}" for i in range(1, 8)] + [f"M-{i}" for i in range(1, 8)]
survey = collections.defaultdict(dict)
for s_ in S:
    survey[s_["사례번호"]][s_["문항"]] = s_["응답"]

def short(t, n=70): return t if len(t) <= n else t[:n].rstrip() + "…"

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
        "cause": None, "yesterdayRank": None,
        "usual": e["평소"], "social": e["사회참여"],
        # 한 장 정리 (B 요구사항 버전 3 D-0): 가족·욕구 / 비상연락 · 재사정 초안 기준 기간의 첫 기록일
        "fam": e["가족사항"].split(". ")[0].rstrip("."), "needs": [x for x in (e["주요욕구1"], e["주요욕구2"], e["주요욕구3"]) if x],
        "sos": f'{e["비상연락처_관계"]} {e["비상연락처_번호"]}'.strip(),
        "first": md(d(rs[0]["일자"])) if rs else None, "firstYear": d(rs[0]["일자"]).year if rs else None,
        "survey": [survey[eid].get(q, "") for q in Q_ORDER],
        # 사례 일정 맨 아래 "하반기 검사 안 한 분" (채은 12/14): 마지막 검사일 (우울 PHQ-9 / 기억력 MMSE-DS / 낙상 진단)
        "tests": {"우울": e["PHQ9_검사일"], "기억력": e["MMSEDS_검사일"], "낙상": e["낙상진단_검사일"]},
        # 지도로 보기 (12/14): 더미데이터의 가짜 위치 (위도·경도). 실제 주소가 아니에요
        "weekPlan": week_plan.get(eid) or None,
        "lat": float(e["위도"]) if e["위도"] else None, "lng": float(e["경도"]) if e["경도"] else None,
    }
    if e["재사정_대체"] == "예":
        el["replaced"] = True  # 지난번 재사정을 모니터링으로 대신함 → 연속 대체 불가 (채은 문서, 매뉴얼 70쪽)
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
        if (end - TODAY).days <= 7:  # 중지 만료 알림은 7일 전부터 (B 요구사항 버전 2 G절, 기관 설정값)
            cases.append({"kind": "서비스 중지 만료", "elderId": eid, "iso": end.isoformat(), "date": md(end), "todo": f'중지({e["중지_사유"]}) 기간이 끝나요', **({"overdue": True} if end < TODAY else {})})
    # 사례 일정 기한 세는 법 (채은 12/14). 사후관리인 분은 재사정·모니터링 알림에서 빼요
    after_care = e["서비스상태"] == "사후관리"
    if after_care:
        el["svc"] = "사후관리"
    soon = TODAY + timedelta(days=30)  # 30일 전부터 알림, 지났으면 "기한 지남" (B 요구사항 버전 2 G절)
    def due_case(kind, due, todo, **more):
        cases.append({"kind": kind, "elderId": eid, "iso": due.isoformat(), "date": md(due), "todo": todo, **more, **({"overdue": True} if due < TODAY else {})})
    # ① 재사정: 제공기간_종료 날짜 (채은 12/14 · 예전 "상담일시 + 1년"에서 바꿈)
    if not after_care and e["제공기간_종료"]:
        due = d(e["제공기간_종료"])
        if due <= soon:
            note = {"note": "지난번에 대체해서 이번에는 대체할 수 없어요 (업무매뉴얼 p.70)"} if e["재사정_대체"] == "예" else {}  # 채은 12/14 문구
            due_case("재사정 도래", due, "재사정 (제공기간 종료일 기준)", draft=True, **note)
    # ② 모니터링: 마지막_모니터링일 + 일반 6개월 / 중점 4개월. 빈칸이면 알림 없음 (새 어르신)
    if not after_care and e["마지막_모니터링일"]:
        due = add_months(d(e["마지막_모니터링일"]), 4 if e["대상자군"] == "중점돌봄군" else 6)
        if due <= soon:
            due_case("모니터링 도래", due, f'정기 모니터링 ({"중점 4개월" if e["대상자군"] == "중점돌봄군" else "일반 6개월"}마다)')
    # ③ 사후관리: 종결일 + 6개월
    if e["종결일"]:
        due = add_months(d(e["종결일"]), 6)
        if due <= soon:
            due_case("사후관리 도래", due, "종결 6개월 뒤 사후관리")
    # ④ 연락 확인: 사후관리인 분 중 이번 달에 연락된 기록이 없는 분. 매달 마지막 주(그 달 마지막 날이 있는 월~일)에만
    if after_care and last_week(TODAY):
        month = [r for r in rs if d(r["일자"]).year == TODAY.year and d(r["일자"]).month == TODAY.month]
        if not any(not re.search(NO_REACH, r["메모"]) for r in month):
            end = month_end(TODAY)
            cases.append({"kind": "연락 확인", "elderId": eid, "iso": end.isoformat(), "date": md(end), "todo": "이번 달 연락된 기록이 없어요 (사후관리)"})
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
    "meta": {"source": "달서구_최종본_2026-12-14.zip", "iso": TODAY.isoformat(), "md": md(TODAY), "label": f"{TODAY.month}월 {TODAY.day}일 ({WD[TODAY.weekday()]})", "gu": "달서구",
             "count": len(elders), "records": sum(len(recs[e["사례번호"]]) for e in E)},
    "elders": elders, "emergencies": emergencies, "noContact": no_contact, "news": news, "cases": cases,
    "orgs": orgs, "welfare": welfare,
}
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{OUT.name}: 어르신 {len(elders)}명, 긴급 {len(emergencies)}건, 연락 안 됨 {len(no_contact)}건, 소식 {len(news)}건, 일정 {len(cases)}건, 경로당 있는 동 {sum(1 for v in orgs.values() if v)}/{len(orgs)}, 복지관 {len(welfare)}곳, {OUT.stat().st_size // 1024}KB")
