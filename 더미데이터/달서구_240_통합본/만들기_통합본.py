# -*- coding: utf-8 -*-
"""달서구 더미데이터 240명 통합본 = 우리 v3 + 팀원이 새로 준 자료(팀원자료/).
1. 팀원이 바꾼 조사 응답·점수·대상자군을 그대로 받아들여요.
2. 글(방문·전화 기록, 소개)은 v3를 쓰되, 팀원이 바꾼 값과 맞지 않는 곳만 고쳐요.
3. 중점돌봄군·일반돌봄군이 바뀐 8명은 요일과 방문 횟수가 달라져서 v2·v3 만들기를 다시 돌려 새로 만들어요.
옆 폴더 달서구, 달서구_v2, 달서구_240_v2, 달서구_240_v3 가 있어야 해요(읽기만 함). 실행: python 만들기_통합본.py
"""
import csv, glob, json, os, re, runpy, shutil, subprocess, sys, tempfile
sys.stdout.reconfigure(encoding='utf-8'); sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); UP = os.path.join(HERE, '..'); N = '_001-240.csv'
NEW8 = runpy.run_path(os.path.join(HERE, '재료', '바뀐_8명.py')); FIX = runpy.run_path(os.path.join(HERE, '재료', '글_손질.py')); PAIR = NEW8['PAIR']; FOC = set(PAIR); EIGHT = FOC | set(PAIR.values()); PART = {**PAIR, **{b: a for a, b in PAIR.items()}}
TABLES = ('어르신', '선정조사', '제공계획', '방문기록', '방문기록_기준일이후', '근거', '정답')
def rd(*p): return list(csv.DictReader(open(os.path.join(*p), encoding='utf-8-sig', newline='')))
def wr(rows, head, *p):
    with open(os.path.join(*p), 'w', encoding='utf-8-sig', newline='') as f: w = csv.DictWriter(f, head); w.writeheader(); w.writerows(rows)
def load(d): return {n: rd(d, n + N) for n in TABLES}
by = lambda rows: {r['사례번호']: r for r in rows}
V2, V3 = load(os.path.join(UP, '달서구_240_v2')), load(os.path.join(UP, '달서구_240_v3')); HEAD = {n: list(V3[n][0]) for n in TABLES}
TEAM = {n: rd(HERE, '팀원자료', n + N) for n in ('어르신', '선정조사', '제공계획', '방문기록', '근거')}; BASE = {n: rd(UP, '달서구', n + N) for n in TEAM}
tE, bE, oE = by(TEAM['어르신']), by(BASE['어르신']), by(V3['어르신'])
tS = {(s['사례번호'], s['문항']): s for s in TEAM['선정조사']}

# ---------- 1. 바뀐 8명: v2 → v3 만들기를 임시 폴더에서 다시 돌림 ----------
def run(d, f):
    r = subprocess.run([sys.executable, f], cwd=d, capture_output=True, text=True, encoding='utf-8', env={**os.environ, 'PYTHONUTF8': '1', 'PYTHONDONTWRITEBYTECODE': '1'})
    if r.returncode: raise SystemExit(f + ' 실패\n' + r.stderr[-2000:])
    return r.stdout
with tempfile.TemporaryDirectory() as tmp:
    t = lambda *p: os.path.join(tmp, *p); ig = shutil.ignore_patterns('__pycache__')
    for d in ('달서구', '달서구_v2', '달서구_240_v2', '달서구_240_v3'): shutil.copytree(os.path.join(UP, d), t(d), ignore=ig)
    for n, rows in TEAM.items(): wr([r for r in rows if int(r['사례번호'][2:]) > 50], list(rows[0]), t('달서구'), n + '_051-240.csv')
    run(t('달서구_240_v2'), '만들기_240_v2.py'); X2 = load(t('달서구_240_v2'))
    # v2 표에서 8명만 갈아 끼움: 소개·계획은 새 값, 기록은 짝이 쓰던 요일과 시간으로
    xE, o2 = by(X2['어르신']), by(V2['어르신']); KEEP = {'PHQ9_검사일', 'MMSEDS_검사일', '낙상진단_검사일', '상담일시', '제공기간_시작', '제공기간_종료', '서비스_개시일', '직전_재사정일', '담당_시작월', '가명'}
    T = {n: [dict(r) for r in rows] for n, rows in V2.items()}
    for e in T['어르신']:
        k = e['사례번호']
        if k in EIGHT: e.update({h: x for h, x in xE[k].items() if not (h in KEEP and tE[k][h] == bE[k][h])})
        if k == 'E-084': e['주거환경'] = '오래된 단독주택 1층 셋집. 현관에 계단 3칸과 난간이 있음. 채광과 난방 상태는 양호함'      # 이야기에 계단이 나옴
        if k == 'E-139': e['정신_상담기록'] = e['정신_상담기록'].replace('(지금은 괜찮다고 함)', '')                              # 치과 비용을 걱정하는 이야기
    T['제공계획'] = sorted([p for p in T['제공계획'] if p['사례번호'] not in EIGHT] + [p for p in X2['제공계획'] if p['사례번호'] in EIGHT], key=lambda p: p['사례번호'])
    T['선정조사'] = [dict(s) for s in TEAM['선정조사']]
    for s in T['선정조사']:
        if s['문항'] == 'P-6' and s['이유'] == '혼자 외출하지 못함' and not tE[s['사례번호']]['사회참여'].startswith('정기적으로 다니는 곳이 없'): s['이유'] = '장보기와 은행 일을 혼자 하지 못함'      # 경로당·복지관에는 다니시는 분
    for a in T['정답']: a['달라지기_시작한_날'] = NEW8['ANSDAY'].get(a['사례번호'], a['달라지기_시작한_날'])
    allv = lambda d: d['방문기록'] + d['방문기록_기준일이후']; order = lambda r: (r['일자'], r['시작시간'])
    recs = [dict(r) for r in allv(V2) if r['사례번호'] not in EIGHT]
    for k in sorted(EIGHT):
        for m in ('방문', '전화'):
            a = sorted((r for r in allv(X2) if r['사례번호'] == k and r['방식'] == m), key=order); b = sorted((r for r in allv(V2) if r['사례번호'] == PART[k] and r['방식'] == m), key=order); assert len(a) == len(b), (k, m)
            recs += [{**x, **{h: y[h] for h in ('주차', '일자', '시작시간', '종료시간', '소요분')}} for x, y in zip(a, b)]
    recs.sort(key=lambda r: (r['사례번호'],) + order(r)); ST = NEW8['STORY']; SVC = re.compile('끓이고|안내문을 (드|읽)|특이사항'); DSVC = re.compile('식사관리|사회·재난'); story = {}; left = set(ST)
    for r in recs:
        k = r['사례번호'] + '|' + r['일자']; kk = k + '|' + r['시작시간']
        if k in ST: r['식사량'] = ST[k][0]; story[kk] = list(ST[k][1:]); left.discard(k)
        elif r['사례번호'] == 'E-176' and r['일자'][5:] in NEW8['QUIET']:
            a, b = NEW8['QUIET'][r['일자'][5:]]; L = re.findall(r'[^.]+\.', r['메모']); i = next((j for j, x in enumerate(L) if SVC.search(x)), len(L)); D = re.findall(r'[^.]+\.', r['업무내용_초안']); j = next((q for q, x in enumerate(D) if DSVC.search(x)), len(D))
            story[kk] = [' '.join(x.strip() for x in L[:i] + [a] + L[i:]), ' '.join(x.strip() for x in D[:j] + [b + '.'] + D[j:])]
    assert not left, left
    T['방문기록'] = [r for r in recs if r['일자'] <= '2026-12-15']; T['방문기록_기준일이후'] = [r for r in recs if r['일자'] > '2026-12-15']
    for n in TABLES: wr(T[n], HEAD[n], t('달서구_240_v2'), n + N)
    mat = t('달서구_240_v3', '재료'); dump = lambda x, n: json.dump(x, open(os.path.join(mat, n), 'w', encoding='utf-8'), ensure_ascii=False)
    for f in glob.glob(os.path.join(mat, 'story_*.json')): d = json.load(open(f, encoding='utf-8')); dump({k: v for k, v in d.items() if k[:5] not in EIGHT}, os.path.basename(f))
    dump(story, 'story_통합.json'); dump(NEW8['PERSON'], 'person_통합.json'); dump(NEW8['JONG'], 'jong_통합.json')
    f = t('달서구_240_v3', '손질_240_v3.py'); ns = runpy.run_path(f); open(f, 'w', encoding='utf-8').write('HANDFIX = ' + repr([h for h in ns['HANDFIX'] if h[0] not in EIGHT]))
    run(t('달서구_240_v3'), '만들기_240_v3.py'); X3 = load(t('달서구_240_v3'))

# ---------- 2. 나머지 232명: v3 + 팀원이 바꾼 값 ----------
def facts(s): return re.sub(r'\s*"[^"]*"라고 하심', '', s).strip()
def says(s): return ''.join(re.findall(r'\s*"[^"]*"라고 하심', s)).strip()
def josa(s): return s.replace('당뇨으로', '당뇨로').replace('아내과', '아내와')
SAY = {'E-143': '난방비가 겁나서 보일러는 아껴. 반찬은 이웃이 나눠 줘서 보태.', 'E-003': '약값은 이제 괜찮은데 반찬값은 아껴 써요.', 'E-016': '연금으로 아쉬운 대로 살아. 보일러는 아껴 틀어.', 'E-090': '병원비가 힘들던 때는 지났어. 그래도 반찬값은 아껴.', 'E-095': '연금 받아서 써요. 겨울 난방비가 제일 걱정이에요.',
       'E-185': '연금 하나로 써요. 빠듯한 달엔 반찬을 줄여요.', 'E-212': '약값은 숨통이 트였는데 이제 난방비가 걱정이에요.', 'E-221': '약값은 한시름 놓았는데 반찬값은 아껴요. 차상위 지원도 있어요.', 'E-224': '약값은 형편이 풀렸는데 보일러는 아껴 켜요.', 'E-225': '나라에서 주는 생계비로 살아요. 보일러는 추울 때만 켜요.'}
OUT = {n: [dict(r) for r in V3[n]] for n in TABLES}; OUT['선정조사'], OUT['제공계획'], OUT['정답'] = T['선정조사'], T['제공계획'], T['정답']; x3E = by(X3['어르신']); CHANGED = []
for i, e in enumerate(OUT['어르신']):
    k = e['사례번호']
    if k in EIGHT: OUT['어르신'][i] = x3E[k]; continue
    poor = tS[k, 'S-9']['응답'] != '아니오'
    for h in e:
        a, b = bE[k][h], tE[k][h]
        if a == b: continue
        CHANGED.append((k, h))
        if h in ('신체_상담기록', '경제상태'): e[h] = (josa(facts(b)) + ' ' + ('"%s"라고 하심' % SAY[k] if h == '경제상태' and k in SAY else says(e[h]))).strip()
        else: e[h] = b
    if poor: e['주거환경'] = e['주거환경'].replace('채광과 난방 상태는 양호함', '채광이 좋고 난방 시설에 문제는 없음')
# "딱딱한 음식이 어렵다"고 하신 분(팀원이 조사를 고쳐 28명 늘어남): 딱딱한 음식을 부드러운 것으로
TEETH = {k for k in oE if tS[k, 'P-2']['응답'] != '자립'}
SOFT = [('마늘종 장아찌', '깻잎 장아찌'), ('마늘종을 볶아', '호박을 볶아'), ('마늘종볶음', '호박볶음'), ('멸치를 볶아', '버섯을 볶아'), ('멸치볶음', '버섯볶음'), ('장조림', '두부조림'), ('오이를 무쳐', '가지를 무쳐'), ('오이무침', '가지나물'), ('진미채를 무쳐', '시금치를 무쳐'), ('진미채무침', '시금치나물'), ('진미채', '두부조림'), ('무생채를 무쳐', '시금치나물을 무쳐'), ('무생채하고', '시금치나물하고'), ('깻잎지', '계란찜'), ('콩자반', '두부조림'), ('도라지나물', '호박나물'), ('연근조림', '감자조림'), ('우엉조림', '감자조림'), ('오징어채볶음', '버섯볶음'),
        ('밤을 한 되 삶아', '고구마를 한 솥 삶아'), ('밤 껍질', '고구마 껍질'), ('남은 밤', '남은 고구마'), ('삶은 밤을 까 드심', '삶은 고구마를 드심'), ('까먹는 재미가 있어요', '삶아 놓으면 든든해요'), ('까는 재미로 먹어요', '달아서 자꾸 손이 가요'), ('손톱 밑이 누렇게 됐어요', '껍질을 얇게 벗겼어요'), ('손톱 밑이 노래요', '껍질이 술술 벗겨져요'), ('군밤', '고구마'), ('밤을 한 줌 삶아', '고구마를 한 솥 삶아'), ('칼집을 내야 잘 까져', '껍질이 술술 벗겨져'), ('두고두고 까먹으면', '두고두고 먹으면'), ('칼집을 내야 안 터져', '식으면 더 달아'), ('칼집을 내야 터지지 않아', '식으면 더 달아'), ('구웠더니 껍질이 톡 터졌', '구웠더니 껍질이 술술 벗겨졌'), ('고구마은 ', '고구마는 '), ('고구마을 ', '고구마를 '), ('구우니 껍질이 톡 갈라졌다', '구우니 껍질이 술술 벗겨졌다'), ('호박나물을 무쳐서', '호박나물을 볶아서'),
        ('배를 껍질을 벗겨', '귤을 까서'), ('배를 깎아 드심', '귤을 드심'), ('사과를 깎아 드심', '귤을 드심'), ('배를 깎아', '귤을 까서'), ('사과를 깎아', '귤을 까서'), ('무를 작게 썰어 깍두기', '무를 얇게 썰어 나박김치'), ('무를 도톰하게 썰어 깍두기', '무를 얇게 썰어 나박김치'), ('깍두기', '나박김치'), ('하나 맛보니 아삭해', '국물을 맛보니 시원해'), ('하나 집어 먹으니 아삭해', '국물을 떠먹으니 시원해'),
        ('알이 단단하대요', '국물이 맑대요'), ('알이 단단하다고', '국물이 맑다고'), ('알이 야무지대요', '국물이 맑대요'), ('알이 야무지다고', '국물이 맑다고'), ('익으면 꼬들꼬들해', '익으면 더 시원해'), ('한 입에 넣으면 시원해', '국물부터 마시면 시원해'), ('한 입 베면 시원해', '국물부터 마시면 시원해'), ('알타리는 아삭한 게 제맛', '겨울엔 물김치가 제맛'), ('알타리는 아삭해야 맛', '물김치는 국물이 맑아야 맛'), ('총각김치를 담그심', '물김치를 담그심'), *((x + n + ' 단 ' + y, '물김치를 한 통 ') for x, y in (('총각김치를 ', ''), ('총각무를 ', '김치로 ')) for n in '한두세'), ('엿을 사 와', '술빵을 사 와'), ('시장 엿 간식', '시장 술빵 간식'), ('시장에서 사과를', '시장에서 귤을'), ('시장에서 배를', '시장에서 귤을')]
X3V = [r for r in allv(X3) if r['사례번호'] in EIGHT]; PATCHED = []
rows = [dict(r) for r in allv(V3) if r['사례번호'] not in EIGHT] + X3V
for r in rows:
    if r['사례번호'] in TEETH:
        o = r['메모'] + r['업무내용_초안']
        for a, b in SOFT:
            if r['사례번호'] == 'E-031' and '깍두기' in a: continue      # 이가 시려 깍두기를 못 드셨다는 이야기
            r['메모'] = r['메모'].replace(a, b); r['업무내용_초안'] = r['업무내용_초안'].replace(a, b)
        if o != r['메모'] + r['업무내용_초안']: PATCHED.append(r['사례번호'])
for r in rows: FIX['fix'](r)
for e in OUT['어르신']: FIX['fix_elder'](e)
rows.sort(key=lambda r: (r['사례번호'], r['일자'], r['시작시간']))
OUT['방문기록'] = [r for r in rows if r['일자'] <= '2026-12-15']; OUT['방문기록_기준일이후'] = [r for r in rows if r['일자'] > '2026-12-15']
for n in TABLES: wr(OUT[n], HEAD[n], HERE, n + N)
print({n: len(OUT[n]) for n in TABLES}); print('팀원 값으로 바뀐 사람', len({k for k, _ in CHANGED}) + len(EIGHT), '칸', len(CHANGED), '| 새로 쓴 기록(8명)', len(X3V), '| 음식을 바꾼 기록', len(PATCHED))
