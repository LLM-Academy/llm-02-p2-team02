# -*- coding: utf-8 -*-
"""예시 대시보드 두 개(칠판_대시보드.html, 대구_3D지도.html)를 만드는 스크립트.

쓰는 방법 (이 폴더에서):  python 만들기.py
  - 달서구 더미데이터 CSV와 대구 행정동 경계를 읽어서, 틀 파일(_틀_*.html) 안에 넣어요.
  - 경계 파일을 새로 받고 싶으면:  python 만들기.py <전국 경계 geojson 경로>
    (출처: GitHub vuski/admdongkor, ver20261001/HangJeongDong_ver20261001.geojson)

모든 어르신 정보는 가상의 더미데이터예요. 비상연락처 번호는 넣지 않아요.
"""
import csv, json, sys, datetime, collections
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE.parent / "더미데이터" / "달서구"
GEO = HERE / "대구_행정동_경계.json"


def make_geo(path):
    g = json.load(open(path, encoding="utf-8"))
    out = []
    for f in g["features"]:
        p = f["properties"]
        if not p.get("sidonm", "").startswith("대구"):
            continue
        polys = [[[round(x, 5), round(y, 5)] for x, y in poly[0]] for poly in f["geometry"]["coordinates"]]
        out.append({"cd": p["adm_cd2"], "nm": p["adm_nm"].split()[-1], "sgg": p["sggnm"], "polys": polys})
    GEO.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("경계 저장:", len(out), "개 동")


def read(name):
    return list(csv.DictReader(open(SRC / name, encoding="utf-8-sig")))


def main():
    if len(sys.argv) > 1:
        make_geo(sys.argv[1])
    geo = json.loads(GEO.read_text(encoding="utf-8"))
    elders = read("어르신_001-240.csv")
    visits = read("방문기록_001-240.csv")
    asof = max(v["일자"] for v in visits)  # 기준일 = 더미데이터 마지막 날
    d0 = datetime.date.fromisoformat(asof) - datetime.timedelta(days=27)
    by = collections.defaultdict(list)
    for v in visits:
        by[v["사례번호"]].append(v)

    rows = []
    for e in elders:
        vs = sorted(by[e["사례번호"]], key=lambda v: (v["일자"], v["시작시간"]))
        rows.append({
            "id": e["사례번호"], "nm": e["가명"], "sex": e["성별"], "age": int(e["나이"]),
            "dong": e["행정동"], "cd": e["행정기관코드"], "lat": float(e["위도"]), "lng": float(e["경도"]),
            "apt": e["아파트명"], "house": e["가구유형"], "grp": e["대상자군"], "status": e["서비스상태"],
            "worker": e["담당_생활지원사"], "lastMon": e["마지막_모니터링일"], "end": e["제공기간_종료"],
            "phq": e["PHQ9_점수"], "need": e["주요욕구1"],
            "urg": [{"d": v["일자"], "memo": v["메모"]} for v in vs if v["긴급"] == "예"],
            "low4": sum(1 for v in vs if v["식사량"] == "소량" and v["일자"] >= d0.isoformat()),
            "recent": [{"d": v["일자"], "how": v["방식"], "memo": v["메모"], "meal": v["식사량"]} for v in vs[-4:]][::-1],
        })

    base = {"asof": asof, "elders": rows}
    for tpl, out, extra in [("_틀_지도.html", "대구_3D지도.html", {"geo": geo}),
                            ("_틀_칠판.html", "칠판_대시보드.html", {})]:
        data = json.dumps({**base, **extra}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        html = (HERE / tpl).read_text(encoding="utf-8").replace('"__DATA__"', data)
        # 3D 도구(Three.js r160, MIT 라이선스, lib 폴더)를 파일 안에 넣어서 인터넷 없이도 열리게 해요.
        html = html.replace("__THREE__", (HERE / "lib" / "three.module.min.js").read_text(encoding="utf-8"))
        html = html.replace("__ORBIT__", (HERE / "lib" / "OrbitControls.js").read_text(encoding="utf-8"))
        (HERE / out).write_text(html, encoding="utf-8")
        print("만듦:", out, round(len(html.encode("utf-8")) / 1024), "KB")


if __name__ == "__main__":
    main()
