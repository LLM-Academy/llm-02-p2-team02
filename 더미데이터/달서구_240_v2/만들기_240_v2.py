# -*- coding: utf-8 -*-
"""달서구 더미데이터 240명 v2.
E-001~050은 ../달서구_v2 에서 이미 고친 것을 그대로 쓰고, E-051~240은 ../달서구 원본의 사람·점수·요일을 바탕으로 문제만 고쳐서 새로 만들어요.
두 폴더는 읽기만 해요. 실행: python 만들기_240_v2.py
"""
import csv, os, re, random, sys, datetime as dt
from collections import defaultdict, Counter
sys.stdout.reconfigure(encoding='utf-8')
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', '달서구'); V50 = os.path.join(HERE, '..', '달서구_v2')
sys.path[:0] = [HERE, V50, RAW]
import 메모재료_v2 as M, 메모재료_240 as N, 이야기_240 as T
from special_051_240 import SP
R = random.Random(20261211)
D = dt.date; BASE = D(2026, 12, 15); W1 = D(2026, 9, 29)
def rd(b, n): return list(csv.DictReader(open(os.path.join(b, n), encoding='utf-8-sig', newline='')))
E, S, P, V, G = [rd(RAW, x + '_051-240.csv') for x in ('어르신', '선정조사', '제공계획', '방문기록', '근거')]
H_E, H_P, H_V, H_G, H_S = list(E[0]), list(P[0]), list(V[0]), list(G[0]), list(S[0])
A50 = {x: rd(V50, x + '_001-050.csv') for x in ('어르신', '선정조사', '제공계획', '방문기록', '방문기록_기준일이후', '근거', '정답')}
V50R = A50['방문기록'] + A50['방문기록_기준일이후']
ans = defaultdict(dict)
for s in S: ans[s['사례번호']][s['문항']] = s['응답']
EL = {e['사례번호']: e for e in E}
def fam(W): return ['W-01', 'W-02', 'W-03', 'W-04'][(int(W[2:]) - 1) % 4]

# ---------- 공휴일 (달서구_v2와 같음) ----------
HOL = set(re.findall(r'20\d\d-\d\d-\d\d', open(os.path.join(V50, '만들기_v2.py'), encoding='utf-8').read().split("HOL = set('''")[1].split("'''")[0]))
def off(d): return d.weekday() >= 5 or d.isoformat() in HOL
def nxt(d):
    while off(d): d += dt.timedelta(1)
    return d
def prv(d):
    while off(d): d -= dt.timedelta(1)
    return d
def pd(s): return D.fromisoformat(s[:10]) if s else None
def iso(d): return d.isoformat() if d else ''
def batchim(w):
    c = ord(w[-1]) - 0xAC00
    return 0 <= c < 11172 and c % 28 != 0
def ul(w): return w + ('을' if batchim(w) else '를')
def eun(w): return w + ('은' if batchim(w) else '는')
def hago(w): return w + '하고'

# ---------- 1. 어르신 ----------
EARLY = {k for k, e in EL.items() if int(e['서비스_개시일'][:4]) - int(e['출생연도']) < 65}
focus = {k for k, e in EL.items() if e['대상자군'] == '중점돌봄군'}
def josa(t):
    t = re.sub(r'아내과', '아내와', t); t = re.sub(r'남편\((\d+세)\)와', r'남편(\1)과', t)
    return t.replace('당뇨으로', '당뇨로').replace('친구을', '친구를').replace('권사님을을', '권사님을')
WR = random.Random(51)
for e in E:
    k = e['사례번호']; a = ans[k]; by = int(e['출생연도']); hh = e['가구유형']; sp = '남편' if e['성별'] == '여' else '아내'
    out = next((o for o in ('경로당', '노인복지관', '교회', '시장') if e['사회참여'].startswith(o)), ''); e['_out'] = out
    e['가명'] = T.NAME.get(k, e['가명']); cd = prv(pd(e['상담일시']))
    # 가족
    f = josa(e['가족사항'])
    if '배우자 및 자녀의 사망' in a['M-7']:
        y, m = divmod(cd.year * 12 + cd.month - 1 - WR.randint(3, 9), 12); when_ = '%d년 %d월에 ' % (y, m + 1); wa = sp + ('과' if sp == '남편' else '와')
        if hh == '독거': f = re.sub(r'%s[과와] \d+년 전 사별하고' % sp, when_ + wa + ' 사별하고', f)
        elif '(%s' % sp in f or f.startswith(sp): f = f.replace('둘이 살고 있음.', '둘이 살고 있음. %s아들을 먼저 보냄.' % when_, 1)
        else: f = when_ + wa + ' 사별하고 ' + f
    if '장애가 있는 50대' in f and by > 1956: f = f.replace('50대 아들', '40대 아들')
    if '40대 아들과 살고' in f and by > 1960: f = f.replace('40대 아들', '30대 아들')
    m79 = re.match(r'(?:남편|아내)\((\d+)세\)', f)
    if m79 and min(int(m79.group(1)), int(e['나이'])) <= 80: f = f.replace('두 분 모두 80세가 넘어', '두 분 모두 여든 안팎이라')
    if '손자' in f: f = f.replace('연락하는 가족이 없음', '따로 사는 가족과는 연락이 없음')
    e['가족사항'] = f
    s3ok = a['S-3'] in ('1~2회/주', '1~2회/월')
    r = e['비상연락처_관계']; kid = '아들' if re.search(r'아들과 딸|아들 \d명|\d+대 아들과 살고', f) else '딸' if re.search(r'딸 \d명', f) else ''
    near = kid or ('이웃' if s3ok else '통장')
    if r in ('아들', '딸') and not ('아들과 딸' in f or kid == r): r = near
    if r == '이웃' and a['S-3'] == '없음': r = '통장'
    if r == '손자': r = near                                   # 중학생 손자 대신 어른으로
    if '장애가 있는' in f and r == '아들': r = '동생'
    if k in ('E-119',): r = '통장'
    if k in ('E-089', 'E-209', 'E-239'): r = '딸'
    if k in ('E-149', 'E-179'): r = '아들'
    e['비상연락처_관계'] = r
    # 주거·경제
    h = e['주거환경']
    if k in focus or a['P-4'] == '완전도움': h = h.replace('다가구주택 2층. 바깥 계단으로 오르내림', '다가구주택 1층. 현관 문턱이 낮음')
    if k in focus and '아파트' in h: h = re.sub(r'아파트( \d+층)\.', r'아파트\1. 승강기가 있음.', h)
    if k in focus: h = h.replace('현관에 계단 3칸과 난간이 있음', '현관에 손잡이가 있음')
    if a['S-9'] != '아니오': h = h.replace('채광과 난방 상태는 양호함', '채광이 좋고 난방 시설에 문제는 없음')
    e['주거환경'] = h
    if hh != '독거': e['경제상태'] = e['경제상태'].replace('혼자 쓰기에는', '둘이 쓰기에는')
    # 신체·정신
    b = josa(e['신체_상담기록'])
    if '무릎만 안 아프면' in b and '골절, 관절염' not in a['P-7']: b = b.replace('무릎만 안 아프면 살 것 같다.', '병원 다니는 게 일이다.')
    e['신체_상담기록'] = b.replace('아직은 내 손으로 다 한다.', '힘든 것만 빼면 아직은 내가 한다.')
    t = e['정신_상담기록']
    if hh != '독거': t = t.replace('혼자 있어도 심심한 줄 모른다.', '이 나이에 걱정은 건강뿐이다.')
    if '자식들한테' in t and '연락하는 가족이 없' in f and '아들' not in f: t = t.replace('자식들한테 폐 끼칠까 봐', '남한테 폐 끼칠까 봐')
    if '병원비나 약값 부족' in t and a['S-9'] == '아니오': t = t.replace('병원비나 약값 부족', '병원비나 약값 부족(지금은 괜찮다고 함)')
    if a['M-1'] == '예_경미': t = t.replace('혼자 있어도 심심한 줄 모른다.', '이 나이에 걱정은 건강뿐이다.')
    e['정신_상담기록'] = t
    # 강점
    st = josa(e['강점및자원']); m = re.match(r'가장 의지가 되는 사람으로 (.+?)[을를] 꼽음', st)
    if m:
        x = m.group(1); ok = {'옆집 이웃': s3ok, '경로당 친구': out == '경로당', '교회 권사님': out == '교회', '통장님': True}[x]
        if not ok: x = '경로당 친구' if out == '경로당' else '교회 권사님' if out == '교회' else '복지관 친구' if out == '노인복지관' else kid if kid and a['S-2'] in ('1~2회/주', '1~2회/월') else '통장님'
        st = st.replace(m.group(0), '가장 의지가 되는 사람으로 %s 꼽음' % ul(x))
    if not s3ok: st = st.replace('이웃이 반찬을 나눠 줌.', '병원 가는 날을 잊지 않음.')
    e['강점및자원'] = st
    # 평소·종합의견
    hab = e['평소']
    if k in T.HABIT: hab = hab.replace(*T.HABIT[k])
    if '야간 근무' in f: hab = hab.replace('끼니를 거르지 않고 직접 차려 드심', '아들이 챙겨 주는 반찬으로 끼니를 거르지 않음')
    if a['S-6'] == '부분도움': hab = hab.replace('끼니를 거르지 않고 직접 차려 드심', '끼니를 거르지 않고 받은 반찬에 밥과 국을 차려 드심')
    if a['S-6'] == '완전도움': hab = hab.replace('끼니를 거르지 않고 직접 차려 드심', '방문 때 차려 둔 밥과 반찬으로 끼니를 거르지 않음')
    e['평소'] = hab
    if k in focus and a['S-6'] == '자립': e['종합의견'] = e['종합의견'].replace('혼자 가사와 식사를 해결하기 어려워', '장보기와 집안일을 혼자 하기 어려워')
    # 날짜
    st_ = nxt(pd(e['제공기간_시작'])); op = pd(e['서비스_개시일'])
    if k in EARLY: op = D(max(op.year, by + 65), op.month, op.day)
    op = st_ if op.year >= pd(e['제공기간_시작']).year else nxt(op)
    e['제공기간_시작'] = iso(st_); e['제공기간_종료'] = iso(D(st_.year + 1, st_.month, st_.day) - dt.timedelta(1)); e['서비스_개시일'] = iso(op)
    e['상담일시'] = iso(cd) + e['상담일시'][10:]
    if op == st_: e['직전_재사정일'] = ''; e['재사정_대체'] = ''; e['담당_시작월'] = max('2026-01', iso(st_)[:7])
    else: e['직전_재사정일'] = iso(cd)
    if e['담당_시작월'] < iso(op)[:7]: e['담당_시작월'] = iso(op)[:7]
    mo = nxt(max(pd(e['마지막_모니터링일']), st_)); e['마지막_모니터링일'] = iso(mo if mo <= D(2026, 12, 11) else prv(D(2026, 12, 11)))
    if e['중지_시작일'] and e['마지막_모니터링일'] >= e['중지_시작일']: e['마지막_모니터링일'] = iso(prv(pd(e['중지_시작일']) - dt.timedelta(7)))
    for c in ('PHQ9_검사일', 'MMSEDS_검사일', '낙상진단_검사일'):
        x = pd(e[c]); lo = max(op, D(2026, 3, 30))
        if x < lo: x = lo + dt.timedelta(R.randint(5, 14) if lo > D(2026, 8, 25) else R.randint(14, 35))
        x = nxt(x)
        if c != '낙상진단_검사일' and x >= W1: x = prv(D(2026, 9, 23))
        e[c] = iso(x)
    if k == 'E-128': e['PHQ9_검사일'] = '2026-08-20'

# ---------- 2. 제공계획 ----------
MID = {'안부확인': '안부확인 서비스', '말벗': '말벗 서비스', '정보제공': '정보제공 서비스', '가사활동': '가사활동지원', '사례관리': '사례관리 서비스'}
SUB = {'지지, 격려, 공감': '지지·격려·공감', '개별상담': '개별상담·프로그램'}
for p in P: p['중분류'] = MID.get(p['중분류'], p['중분류']); p['소분류'] = SUB.get(p['소분류'], p['소분류'])

# ---------- 3. 방문기록: 날짜 ----------
def week(d): return (d - W1).days // 7 + 1
def hm(t): return '%02d:%02d' % divmod(t, 60)
def mn(s): return int(s[:2]) * 60 + int(s[3:])
recs = [dict(r) for r in V]
extra = {}                                                    # 급변형의 긴급 전화·방문 (원본 메모 → 사례번호)
for k, s in SP.items():
    for x in s.get('extra', []): extra[k, x['memo']] = x
for r in recs: r['_d'] = pd(r['일자']); r['_x'] = (r['사례번호'], r['메모']) in extra; r['_fix'] = False; r['_mo'] = r['메모']
assert sum(r['_x'] for r in recs) == len(extra), '긴급 기록 수가 다름'
old = [dict(r, _d=pd(r['일자']), _x=False, _fix=True) for r in V50R if r['기록자'] == 'W-04']      # 앞 50명 가운데 W-04의 E-046~050 시간은 그대로 둠
allr = recs + old
def slot(W, d, n, lo):
    day = sorted((mn(r['시작시간']), mn(r['종료시간'])) for r in allr if r['기록자'] == W and r['_d'] == d); t = lo
    for a, b in day:
        if t + n + (10 if n > 5 else 0) <= a: return t
        t = max(t, b + (10 if n > 5 else 0))
    return t
for k, d, kind in T.ADDREC:
    d = pd(d); n = 5 if kind == '전화' else 35; W = EL[k]['담당_생활지원사']; t = slot(W, d, n, 540 if n == 5 else 600)
    x = {**{h: '' for h in H_V}, '사례번호': k, '기록자': W, '일자': iso(d), '방식': kind, '소요분': str(n), '시작시간': hm(t), '종료시간': hm(t + n), '_d': d, '_x': False, '_fix': False, '_mo': ''}
    recs.append(x); allr.append(x)
for r in recs:                                               # E-086은 문 앞에서 짧게 이야기하는 분
    if r['사례번호'] == 'E-086' and r['방식'] == '방문': r['소요분'] = '20'; r['종료시간'] = hm(mn(r['시작시간']) + 20)
def short(r): r['소요분'] = '120' if r['사례번호'] in focus else '20' if r['사례번호'] == 'E-086' else '40'
dirty = set(); HR = random.Random(109)
for W in sorted({r['기록자'] for r in recs}):
    for hol, days in ((D(2026, 10, 5), [D(2026, 9, 29), D(2026, 9, 30), D(2026, 10, 1), D(2026, 10, 2)]), (D(2026, 10, 9), [D(2026, 10, 6), D(2026, 10, 7), D(2026, 10, 8), D(2026, 10, 12)])):
        wk = [r for r in allr if r['기록자'] == W and week(r['_d']) == week(hol)]
        if sum(int(r['소요분']) for r in wk) > 1120:
            for r in wk:
                if r['방식'] == '방문' and not r['_fix']: short(r)
                if W == 'W-04' and r['소요분'] == '40' and not r['_fix']: r['소요분'] = '35'      # 중점돌봄군이 두 분이라 더 줄임
        load = Counter()
        for r in wk:
            if r['_d'] != hol: load[r['_d']] += int(r['소요분'])
        moved = set()
        for r in sorted([r for r in wk if r['_d'] == hol], key=lambda r: -int(r['소요분'])):
            used = {x['_d'] for x in wk if x['사례번호'] == r['사례번호'] and x is not r}
            c = [d for d in days if d not in used]; d = min(c, key=lambda d: (load[d], d)); r['_d'] = d; load[d] += int(r['소요분']); moved.add(id(r))
        free = [r for r in wk if not r['_fix']]
        for _ in range(60000):                                # 하루 5시간을 넘는 날이 없어질 때까지 조금씩 옮김 (같은 어르신은 하루에 한 번)
            over = [d for d in days if load[d] > 300]
            if not over: break
            r = HR.choice([r for r in free if r['_d'] == over[0]]); d = HR.choice([x for x in days if x != r['_d']]); n = int(r['소요분'])
            same = [x for x in wk if x['사례번호'] == r['사례번호'] and x['_d'] == d]
            if same and same[0]['_fix']: continue
            n2 = int(same[0]['소요분']) if same else 0; cost = lambda: sum(max(0, load[x] - 300) for x in days)
            b4 = cost(); o = r['_d']; load[o] += n2 - n; load[d] += n - n2
            if cost() > b4: load[o] -= n2 - n; load[d] -= n - n2
            else:
                r['_d'] = d
                if same: same[0]['_d'] = o
        assert max(load.values()) <= 300, (W, hol, load)
        for d in days: dirty.add((W, d))
for r in recs: r['_wd'] = iso(r['_d'])
urg_day = {(r['기록자'], r['_wd']) for r in recs if r['_x']}
tot = Counter()
for r in allr: tot[r['기록자'], iso(r['_d'])] += int(r['소요분'])
for r in recs:                                               # 긴급 방문이 있거나 하루 5시간을 넘는 날은 다른 방문을 줄임
    if r['방식'] == '방문' and not r['_x'] and tot[r['기록자'], r['_wd']] > 300: short(r); r['종료시간'] = hm(mn(r['시작시간']) + int(r['소요분']))
for W, d in sorted(dirty):
    t = 540
    for r in sorted([r for r in recs if r['기록자'] == W and r['_d'] == d], key=lambda r: (r['사례번호'])): r['시작시간'] = r['종료시간'] = '00:00'
    for r in sorted([r for r in recs if r['기록자'] == W and r['_d'] == d], key=lambda r: (r['방식'] == '방문', r['사례번호'] in focus, r['사례번호'])):
        n = int(r['소요분']); lo = 540 if r['방식'] == '전화' else 600
        day = sorted((mn(x['시작시간']), mn(x['종료시간'])) for x in allr if x['기록자'] == W and x['_d'] == d and x['시작시간'] != '00:00'); t = lo; gap = 0 if n == 5 else 10
        for a, b in day:
            if t + n + gap <= a: break
            t = max(t, b + gap)
        r['시작시간'], r['종료시간'] = hm(t), hm(t + n)
for W in ('W-04',):                                           # W-04: 앞 50명 기록과 겹치는 것만 빈 시간으로
    for d in {r['_d'] for r in allr if r['기록자'] == W}:
        day = [r for r in allr if r['기록자'] == W and r['_d'] == d]
        for r in [x for x in day if not x['_fix']]:
            if any(x is not r and x['시작시간'] < r['종료시간'] and r['시작시간'] < x['종료시간'] for x in day):
                n = int(r['소요분']); t = 540 if n == 5 else 600
                for a, b in sorted((mn(x['시작시간']), mn(x['종료시간'])) for x in day if x is not r):
                    if t + n <= a: break
                    t = max(t, b)
                r['시작시간'], r['종료시간'] = hm(t), hm(t + n)
for r in recs: r['일자'] = iso(r['_d']); r['주차'] = str(week(r['_d']))
recs.sort(key=lambda r: (r['사례번호'], r['일자'], r['시작시간']))
BYK = defaultdict(list)
for r in recs: BYK[r['사례번호']].append(r)

# ---------- 4. 이야기 메모 ----------
raw = {}
for k, s in SP.items():
    raw[k] = {'v': {w: list(x) for w, x in s.get('weeks', {}).items() if x != 'SKIP'}, 'c': {w: [list(x) for x in xs] for w, xs in s.get('calls', {}).items() if xs != 'SKIP'}, 'x': [['', x['memo'], x['draft'], x['memo']] for x in s.get('extra', [])]}
for k, w, kind, fld, a, b in T.EDIT:
    xs = raw[k]['x'] if kind == 'x' else [raw[k]['v'][w]] if kind == 'v' else raw[k]['c'][w]; i = 1 if fld == 'm' else 2; hit = False
    if fld == 't': xs[0][0] = b; continue
    for x in xs:
        if a in x[i]: x[i] = x[i].replace(a, b); hit = True
    if not hit: print('!! 고칠 문장을 못 찾음', k, w, kind, fld, a, '|', [x[i] for x in xs])
HASQ = re.compile('한 그릇|한 공기|반 공기|반 그릇|숟갈|죽|미음|누룽지|라면|남기|거르|안 드')
def fix(x):
    for a, b in T.DRAFT: x[2] = x[2].replace(a, b)
    for s in T.AMOUNT:
        if s[0] in x[1] and not HASQ.search(x[1]): x[1] = x[1].replace(*s); break
for k in raw:
    for x in list(raw[k]['v'].values()) + [y for c in raw[k]['c'].values() for y in c] + raw[k]['x']: fix(x)
STORY = defaultdict(dict); LO, HI, KIND, LOW = {}, {}, {}, {}
DECL = {k for k, s in SP.items() if s['type'] == '변화형' or s['story'] == '태그와 메모가 다름'}
for k in raw:
    sh = -1 if SP[k]['story'] == '식사량 감소' else 0
    vis = {w + sh: x for w, x in raw[k]['v'].items()}; vis.update(T.NEWVIS.get(k, {})); cal = {w + sh: x for w, x in raw[k]['c'].items()}
    for w, x in sorted(vis.items()):
        rr = [r for r in BYK[k] if r['주차'] == str(w) and r['방식'] == '방문' and not r['_x']]
        if not rr: print('!! 방문이 없음', k, w); continue
        STORY[k][rr[0]['일자']] = tuple(x[:3])
    if STORY[k]: LO[k], HI[k] = min(STORY[k]), max(STORY[k]); LOW[k] = min(vis)
    for w, xs in cal.items():
        rr = [r for r in BYK[k] if r['주차'] == str(w) and r['방식'] == '전화' and not r['_x']]
        for i, x in enumerate(xs): STORY[k][rr[i + T.CALLSHIFT.get((k, w), 0)]['일자']] = tuple(x[:3])
    for t, m, d, o in raw[k]['x']:
        r = next(r for r in BYK[k] if r['_mo'] == o); r['메모'], r['업무내용_초안'] = m, d
    KIND[k] = next((v for a, v in T.KIND.items() if SP[k]['story'].startswith(a)), '')
STORY['E-100']['2026-10-19'] = ('보통', '어르신 댁 갔다 왔는데요. 내일 서울 아드님 댁에 가서 일주일쯤 계신대요. 아침은 국에 밥 한 그릇 드셨어요.', '안부 확인. 식사함(밥 한 그릇). 다음 날부터 1주쯤 아들 집에 가 계실 예정.')
PROX = {('E-149', '2026-11-30'): '보호자(아들)와 통화. 어르신은 아직 입원 중.', ('E-149', '2026-12-02'): '보호자(아들)와 통화. 오늘 퇴원하신다고 함.'}

# ---------- 5. 말투 (달서구_v2와 같음) ----------
STATE = ('두셨다', '놓으셨다', '끝내셨다', '드셨다')
prev_end = ['']
def vary(*xs):
    c = [x for x in xs if x != prev_end[0]] or list(xs); x = R.choice(c); prev_end[0] = x; return x
def say(W, s):
    W = fam(W); k, t = s[0], s[1:]
    if k == 'X': return t
    if k == 'S':
        if W != 'W-02' and t.endswith(('이다', '맛이다')) and batchim(t[:-2]) and not t.endswith(('쓰이다', '보이다')): return t[:-1] + ('라고 하십니다.' if W == 'W-01' else '라고 하세요.' if W == 'W-03' else '라고 하심.')
        if W == 'W-01': return t + vary('고 하십니다.', '고 하십니다.', '고 합니다.')
        if W == 'W-02': return (t[:-2] + '이래요.' if t.endswith('이다') and batchim(t[:-2]) else t[:-1] + '대요.')
        if W == 'W-03':
            x = vary('R', 'D', 'H'); return t + '고 하시더라고요.' if x == 'R' else t[:-1] + '대요.' if x == 'D' else t + '고 하세요.'
        return t + '고 하심.'
    if W == 'W-01': return t[:-1] + '습니다.'
    if W == 'W-02': return t[:-1] + '어요.'
    if W == 'W-03':
        if k == 'I': return t[:-1] + '어요.'
        if t.endswith('셨다') and not t.endswith(STATE): return t[:-2] + '시더라고요.'
        if t.endswith('있었다'): return t[:-2] + '더라고요.'
        if t.endswith('했다'): return t[:-2] + '하더라고요.'
        return t[:-1] + '더라고요.'
    if t.endswith('셨다'): return t[:-2] + '심.'
    if t.endswith('드렸다'): return t[:-3] + '드림.'
    if t.endswith('었다'): return t[:-2] + '음.' if t.endswith('있었다') else t[:-1] + '음.'
    return t[:-1] + '음.'
def note(s): return say('W-04', s)
NOANS = {'W-01': '전화드렸으나 받지 않으셨습니다. 잠시 뒤 다시 걸어도 받지 않으셨습니다.', 'W-02': '전화했는데 안 받으세요. 두 번 걸었어요.', 'W-03': '전화드렸는데 안 받으시더라고요. 조금 있다 또 걸어도 안 받으셨어요.', 'W-04': '전화함. 받지 않음. 두 번 걺.'}
wk_ok = lambda s, w: (lambda m: not m or int(m.group(1)) <= w <= int(m.group(2)))(re.match(r'w(\d+)-(\d+)\|', s))
strip = lambda s: re.sub(r'^w\d+-\d+\|', '', s)

# ---------- 6. 평소 메모 ----------
src50 = open(os.path.join(V50, '만들기_v2.py'), encoding='utf-8').read()
ns = {}; exec(src50[src50.index('COMMON = ['):src50.index('INFO = {')], ns); COMMON = ns['COMMON'] + N.COMMON_ADD
INFO = {10: 'I가스와 전기 안전 안내문을 읽어 드렸다', 11: 'I추위에 대비하는 안내문을 드렸다', 12: 'I한파 안내문을 드렸다'}
OUTTOPIC = {o: M.OUTTOPIC[o] + N.OUT_ADD[o] for o in M.OUTTOPIC}
OPEN = {**M.OPEN, 'W-02': [x.replace('어르신 다녀왔어요.', '어르신 댁에 다녀왔어요.') for x in M.OPEN['W-02']]}
MENU, SIDE, CALLSTATE = M.MENU + N.MENU_ADD, M.SIDE + N.SIDE_ADD, M.CALLSTATE + N.CALL_ADD
COOK, COOKSIDE, CLEAN = M.COOK + [x[0] for x in N.COOK_ADD], M.COOKSIDE + [x[1] for x in N.COOK_ADD], ['냉장고 안을 닦아' if x == '냉장고를 정리해' else x for x in M.CLEAN] + N.CLEAN_ADD
PERSON = {k: N.person(e, ans[k], int(k[2:]), T.EXTRA.get(k, [])) for k, e in EL.items()}
QUIET = set(N.ALWAYS); SMALL = {k for k in QUIET if SP[k].get('base') == '소량'}; BIG = {k for k in SP if SP[k].get('base') == '많음'}
BLUE = {k for k in EL if ans[k]['M-1'] == '예_심각'}
MED = {k: '혈압약' if '혈압' in a['P-7'] else '당뇨약' if '당뇨병' in a['P-7'] else '약' for k, a in ans.items()}
ONCE = re.compile('글씨를 크게|이불을 꺼|전기장판을 꺼|독감|김장|생일|새 달력|영양제|추석|검진|조끼|중간고사|기말고사|용돈|내복|두유를|김치를 보|사과를|반찬을 보|반찬을 보냈|김을 보|새로|다 맞추셨|양말을 한|미용실|단풍|홍시|유자차|팥죽|손잡이를 직접|시계 시간|건전지|전화번호를|큰 글씨|약 먹는 시간|덤을|강사|손을 움직|만든 것|이겨서|세 개나|덧신|단골|책을 빌려|방 안에 들여|베갯잇|따님이 다녀갔|아드님이 다녀갔|이불 빨래|응원|임금님')
def season_pool(k):
    e, a = EL[k], ans[k]; fo = k in focus; out = e['_out']; r = []
    if k in QUIET: return []
    nosleep = a['M-6'] != '아니오' or '잠을 깊이' in e['정신_상담기록']
    for c, s in COMMON:
        if c == 'o' and (fo or not out): continue
        if c == 'a' and (fo or a['S-6'] == '완전도움'): continue
        if c == 'c' and a['S-9'] == '아니오': continue
        if c == 'd' and a['S-7'] == '아니오': continue
        if (c == 's' or '주무신다' in s) and nosleep: continue
        if '방바닥이' in s and (a['S-9'] != '아니오' or a['S-7'] != '아니오'): continue
        if '낮잠' in s and nosleep: continue
        if '휴대전화로 온 사진' in s and '연락하는 가족이 없' in e['가족사항']: continue
        if k in BLUE and re.search('재미|웃|노래', s): continue
        if KIND.get(k) == '물건' and '치워져' in s: continue
        r.append(s)
    return r
KEY = re.compile('경로당|복지관|교회|시장|텔레비전|방송|연속극|드라마|라디오|남편|아내|통화|화분|병원|의원|약|이웃|옆집|노래|장기|바둑|따님|아드님|손자|계단|무릎|주무|낮잠|혈당|혈압|사진|전담|다리|체조|커피|점심|국수|국을|국에|반찬|생선|고등어|고구마|떡|김치|두부|콩나물|나물|일자리|글씨|빨래|묻는 말|이야기|걸|도셨|별다른|늘 ')
def clash(a, b): return bool(set(KEY.findall(a)) & set(KEY.findall(b)))
WATCH = re.compile('계셨다|끝내셨다')
SIDEOF = dict(zip(COOK, COOKSIDE)); cooked = defaultdict(list); cleaned = defaultdict(list)
lastday = {}; last = defaultdict(str)
def when(s, k, r):
    d = r['_d']; wd = d.weekday()
    if '이번 주에도' in s and wd <= 1: return s.replace('이번 주에도', '지난주에도')
    if '수요예배' in s and wd <= 2: return s.replace('수요예배', '지난주 수요예배')
    if re.match('S교회(에서 (국수|점심|찬송|떡)| 점심)', s): return 'S지난 주일에 ' + s[1:]
    if r['시작시간'] < '12:40' and re.match('S(경로당|복지관|시장|일자리에 나가|일자리 동료|공원|동네|아파트|나무|미용실|약국)', s) and s.endswith('셨다'):
        y = d - dt.timedelta(1)
        if y.weekday() >= 5 or iso(y) in HOL: return 'S지난주에 ' + s[1:]
        z = y - dt.timedelta(1)
        return (('S지난주에 ' if z.weekday() >= 5 or iso(z) in HOL else 'S그저께 ') if lastday.get(k) == y and re.search('집에서 쉬|쉬신다', last[k]) else 'S어제 ') + s[1:]
    return s
many = defaultdict(lambda: (0, -9)); HARD = re.compile('무생채|오징어채|진미채|우엉|연근|콩자반|도라지|오이무침|깻잎지|밤을')
def meal(k, r):
    e, a = EL[k], ans[k]; w = '점심' if r['시작시간'] >= '12:40' else '아침'; f = e['가족사항']
    soft = a['P-2'] != '자립'                                # 이가 안 좋은 분께는 딱딱한 반찬을 안 씀
    m, v = R.choice([x for x in MENU if not (soft and HARD.search(x[0]))]); sd = R.choice([x for x in SIDE if not (soft and HARD.search(x))]); q = R.choice(['밥 한 그릇', '밥 한 공기', '밥 한 그릇'])
    soup = m.endswith(('국', '찌개'))
    if k in SMALL: return R.choice(['S%s은 평소처럼 서너 숟갈 드셨다' % w, 'O%s상을 보니 평소처럼 서너 숟갈 드셨다' % w, 'S%s은 %s에 밥을 서너 숟갈 드셨다' % (w, m if soup else '된장국'), 'S늘 드시던 만큼 서너 숟갈 드셨다', 'S%s은 %s하고 서너 숟갈 드셨다' % (w, sd)]), '소량', '식사함(서너 숟갈, 평소와 같음)'
    if k in BIG:
        return R.choice(['S%s은 %s 밥을 한 그릇 반 드셨다' % (w, m + '에' if soup else hago(m)), 'S%s은 %s하고 밥을 두 그릇 드셨다' % (w, sd), 'O%s상을 보니 밥을 한 그릇 반 드셨다' % w, 'S%s도 평소처럼 두 그릇 드셨다' % w]), '많음', '식사함(평소처럼 많이 드심)'
    mw = m + '에' if soup else hago(m); mv = mw if soup else ul(m) + ' ' + v
    side = SIDEOF[cooked[k][-1]] if cooked[k] else sd
    if e['줄거리유형'] == '안정형' and k != 'E-065' and k not in BLUE and r['주차'] != '1' and many[k][0] < 2 and int(r['주차']) - many[k][1] >= 3 and R.random() < .1:
        many[k] = (many[k][0] + 1, int(r['주차']))
        if k in focus: return 'S오늘은 입맛이 좋아 %s 밥을 한 그릇 반 드셨다' % ('지난번에 해 드린 %s하고' % side if cooked[k] else mw), '많음', '식사함(평소보다 많이 드심)'
        return R.choice(['S오늘은 입맛이 좋아 %s 밥을 한 그릇 반 드셨다' % mw, 'S%s 밥을 평소보다 많이 두 그릇 드셨다' % mw, 'O오늘은 %s 밥을 한 그릇 더 드셨다' % mw]), '많음', '식사함(평소보다 많이 드심)'
    sp = '남편분' if e['성별'] == '여' else '아내분'
    if k in QUIET: c = ['S%s은 %s %s 드셨다' % (w, mw, q), 'S%s은 %s하고 %s 드셨다' % (w, sd, q), 'S%s은 %s 드셨다' % (w, q), 'S%s도 %s 다 드셨다' % (w, q)]
    elif k in focus:
        c = ['S%s은 %s하고 %s 다 드셨다' % (w, R.choice(['나박김치', '김', '계란찜', '두부조림'] if soft else ['김치', '김', '깻잎지', '장조림', '멸치볶음', '콩자반']), q), 'O%s상을 보니 국하고 %s 다 드셨다' % (w, q), 'S국에 %s 말아 다 드셨다' % ul(q)]
        if cooked[k]:
            c += ['S지난번에 해 드린 %s하고 %s 드셨다' % (side, q), 'O%s상을 보니 해 드린 %s하고 %s 다 드셨다' % (w, side, q)]
            if cooked[k][-1].startswith('닭죽'): c = ['S지난번에 해 드린 닭죽을 데워 한 그릇 다 드셨다']; q = '죽 한 그릇'
        c = [x for x in c if not ('말아' in x and '말아' in last[k + 'v']) and not ('상을 보니' in x and '상을 보니' in last[k + 'v'])] or c
    elif '(%s' % sp[:2] in f or f.startswith(sp[:2] + '('): c = ['S%s하고 %s %s씩 드셨다' % (sp, mv, q), 'S%s은 %s %s 드셨다' % (w, mw, q), 'S%s하고 같이 %s %s씩 드셨다' % (sp, mw, q)]
    elif '손자' in f: c = ['S손자하고 같이 %s %s씩 드셨다' % (mv, q), 'S%s은 %s %s %s 드셨다' % (w, ul(m), v, q), 'S손자 밥을 먼저 챙기고 %s %s 드셨다' % (mw, q)]
    elif '장애가 있는' in f: c = ['S아드님하고 같이 %s %s씩 드셨다' % (mv, q), 'S%s은 %s하고 %s 드셨다' % (w, sd, q), 'S아드님 밥을 먼저 챙기고 %s %s 드셨다' % (mw, q)]
    elif '야간 근무' in f: c = ['S아드님이 차려 둔 %s하고 %s 드셨다' % (sd, q), 'S%s은 아드님이 끓여 둔 %s에 %s 드셨다' % (w, m if soup else '국', q), 'S아드님이 챙겨 준 반찬에 %s 다 드셨다' % q]
    elif a['S-6'] in ('부분도움', '완전도움'): c = ['S%s은 받은 %s하고 %s 드셨다' % (w, sd, q), 'S받은 %s에 국만 끓여 %s 드셨다' % (sd, q), 'O%s상을 보니 받은 %s하고 %s 다 드셨다' % (w, sd, q), 'S%s에 %s 드셨다' % ((m if soup else '된장국'), q)]
    else: c = ['S%s은 %s %s %s 드셨다' % (w, ul(m), v, q), 'S%s은 %s %s 드셨다' % (w, mw, q), 'S%s %s 다 드셨다' % (hago(m), q), 'O%s상을 보니 %s %s 다 드셨다' % (w, hago(m), q), 'S직접 %s %s %s 드셨다' % (ul(m), v, q)]
    return R.choice(c), '보통', '식사함(%s)' % q
shorts, info = {}, {}
for k in EL:
    vs = [r for r in BYK[k] if r['방식'] == '방문' and not r['_x'] and r['일자'] not in STORY.get(k, {})]
    n = 0 if k == 'E-065' else min(3 if k in focus else 2, max(0, len(vs) - 4)); idx = sorted(R.sample(range(1, len(vs)), n)) if n else []
    for _ in range(200):
        if len(idx) < 2 or min(b - a for a, b in zip(idx, idx[1:])) >= 3: break
        idx = sorted(R.sample(range(1, len(vs)), n))
    shorts[k] = {id(vs[i]) for i in idx}
    for mo in (10, 11, 12):
        vs = [r for r in BYK[k] if r['방식'] == '방문' and not r['_x'] and r['_d'].month == mo and id(r) not in shorts[k]]; free = [r for r in vs if r['일자'] not in STORY.get(k, {})]
        told = [r for r in vs if '안내문' in (STORY.get(k, {}).get(r['일자']) or ('', ''))[1] and '지난주에 드린' not in STORY[k][r['일자']][1]]
        t = told[0] if told else free[min(len(free) - 1, 1 if mo != 12 else 0)] if free else vs[0] if vs else None
        if t is None:
            t = next((r for r in BYK[k] if r['방식'] == '방문' and not r['_x'] and r['_d'].month == mo), None)
            if t is not None: shorts[k].discard(id(t))
        if t is not None: info[id(t)] = mo
use = defaultdict(Counter); mkt = defaultdict(lambda: -9); memo_seen = defaultdict(lambda: defaultdict(set)); mine = defaultdict(set)
memo_all = Counter(r['메모'] for r in V50R)
def topics(k, r, n, talk=False, pre=()):
    e = EL[k]; w = int(r['주차']); out = '' if k in QUIET else e['_out']; cand = []
    for s in PERSON[k]:
        if wk_ok(s, w): cand.append((strip(s), 3 if not talk else 2))
    if out and not (out == '시장' and r['_d'].toordinal() - mkt[k] < 16):
        for s in OUTTOPIC[out]:
            if not (ans[k]['P-2'] != '자립' and HARD.search(s)): cand.append((s, 1.5))
    for s in season_pool(k):
        if wk_ok(s, w): cand.append((strip(s), 1))
    if talk: cand = [c for c in cand if c[0][0] == 'S']
    cap = 4 if k in QUIET else 2; got = []
    for _ in range(n):
        c = [(s, wt / (1 + 6 * use[k][s])) for s, wt in cand if s not in got and not any(clash(s, g) for g in got + list(pre)) and not (WATCH.search(s) and any(WATCH.search(g) for g in got)) and use[k][s] < (1 if ONCE.search(s) else cap) and s not in memo_seen[k][w]]
        c = [(s, wt) for s, wt in c if not last[k] or s[1:-2] not in last[k]]
        if not c: break
        s = R.choices([x[0] for x in c], weights=[x[1] for x in c])[0]; got.append(s); use[k][s] += 1; memo_seen[k][w].add(s)
        if '시장' in s: mkt[k] = r['_d'].toordinal()
    got = [when(s, k, r) for s in got]
    if r['시작시간'] >= '12:00': got = [s.replace('아침 방송', '텔레비전') for s in got]
    return got
QTY = re.compile('숟갈|죽 ')
def bank_tag(s): return '소량' if re.search('안 드셨다|국물만|[두몇] ?어? ?숟갈|두어 숟갈|몇 숟갈', s) else '보통' if re.search('반 그릇|밥을 조금 남기', s) else ''
bused = defaultdict(set); noans = Counter(); stmiss = []
for r in recs:
    k = r['사례번호']; e = EL[k]; W = r['기록자']; F = fam(W); visit = r['방식'] == '방문'; st = STORY.get(k, {}); dd = r['일자']
    svc = (['방문 안부확인', '지지·격려·공감'] + (['식사관리', '청소관리'] if k in focus else [])) if visit else ['전화 안부확인']
    for c in ('상태', '변화한점', '체크해야할점'): r[c] = ''
    cc = T.CALLS.get(k, {}).get(dd[5:]) if not visit else None
    if r['_x']: r['식사량'] = ''                              # 긴급 기록
    elif dd in st:
        tag, memo, draft = st[dd]
        if id(r) in info:
            s = INFO[info[id(r)]].replace('읽어 ', '') if k in ('E-055', 'E-184', 'E-136', 'E-229') else INFO[info[id(r)]]
            if '안내문' not in memo: memo += ' ' + say(W, s)
            draft += ' 사회·재난대응 정보 안내.'; svc.append('사회·재난대응 정보제공')
        r['메모'], r['업무내용_초안'], r['식사량'], r['긴급'] = memo, draft, tag, ''
    elif cc or (not visit and k in DECL and dd >= LO[k]):
        r['긴급'] = ''
        if not cc:
            fr = (int(r['주차']) - LOW[k]) / (13 - LOW[k]); B = T.BANK[KIND[k]][0 if fr < .25 else 1 if fr < .65 else 2]
            pool = [s for s in B if s not in bused[k] and not (s == 'NOANS' and (noans[k] or any('받지 않' in x[1] or '안 받' in x[1] for x in st.values())))] or [s for s in B if s != 'NOANS' and s[1:-2] not in last[k + 'c']] or [s for s in B if s != 'NOANS']
            cc = [R.choice(pool)]
        bused[k].update(cc)
        if cc == ['NOANS']: noans[k] += 1; r['메모'], r['업무내용_초안'], r['식사량'] = NOANS[F], '전화 안부 확인 시도. 받지 않음(2회).', ''
        else:
            r['메모'] = cc[0][1:] if cc[0][0] == 'X' else ' '.join([R.choice([x for x in M.CALLOPEN[F] if not last[k + 'c'].startswith(x)])] + [say(W, x) for x in cc])
            r['업무내용_초안'] = '전화 안부 확인. ' + (PROX[k, dd] if cc[0][0] == 'X' else '. '.join(note(x)[:-1] for x in cc) + '.'); r['식사량'] = bank_tag(' '.join(cc))
    else:
        if k in LO and visit and LO[k] < dd and (dd < HI[k] or k in DECL): stmiss.append((k, dd, r['주차']))
        r['긴급'] = ''
        for _try in range(40):
            snap = Counter(use[k]); seen0 = {w: set(s) for w, s in memo_seen[k].items()}; mk0 = mkt[k]
            if visit:
                if id(r) in shorts[k]:
                    memo, draft, tag = R.choice(M.SHORT[F]), '안부 확인. 특이사항 없음.', ''
                    if k in focus: a_, b_ = memo.split('. ', 1); memo = a_ + '. ' + say(W, 'I식사를 챙기고 청소해 드렸다') + ' ' + b_; draft = '안부 확인. 식사관리·청소관리 제공. 특이사항 없음.'
                else:
                    o = R.choice([x for x in OPEN[F] if x not in last[k + 'v'] and not ((k in BLUE or k in QUIET) and re.search('표정|얼굴|반갑', x))]); ms, tag, md = meal(k, r)
                    tp = topics(k, r, 1 if (k in focus or k in QUIET or id(r) in info) else R.choice([1, 2, 2]), pre=[ms]); body = [ms] + tp; dr = [md]
                    med = R.random() < .35 and not any('약' in t for t in tp) and not (k == 'E-086')
                    if med: body.append(R.choice(['S%s 거르지 않고 드셨다' % eun(MED[k]), 'S%s도 챙겨 드셨다' % MED[k]]))
                    dr += [note(x)[:-1] for x in tp] + (['%s 드셨다고 하심' % MED[k]] if med else [])
                    if k in focus: ck = R.choice([x for x in COOK if x not in cooked[k][-6:] and not (ans[k]['P-2'] != '자립' and HARD.search(x + SIDEOF[x]))]); cl = R.choice([x for x in CLEAN if x not in cleaned[k][-4:]]); body.append('I%s 드리고 %s 드렸다' % (ck, cl)); dr.append('식사관리·청소관리 제공')
                    if id(r) in info: body.append(INFO[info[id(r)]].replace('읽어 ', '') if k == 'E-086' else INFO[info[id(r)]]); dr.append('사회·재난대응 정보 안내')
                    c = R.choice([x for x in M.CLOSE[F] if not x or x not in last[k + 'v']]) if len(body) < 4 else ''
                    if '평소' in o + ms and '평소' in c: c = ''
                    if '별' in ms + ' '.join(tp) and '별' in c: c = ''
                    memo = ' '.join([o] + [say(W, x) for x in body] + ([c] if c else [])); draft = '안부 확인. ' + '. '.join(dr) + '.'
            else:
                tag = ''; body = []; u = R.random(); nosleep = ans[k]['M-6'] != '아니오' or '잠을 깊이' in e['정신_상담기록']
                if u < .22:
                    q = '평소처럼 서너 숟갈' if k in SMALL else R.choice(['밥 한 그릇', '밥 한 공기', '국에 밥 한 그릇'])
                    body.append('S아침은 %s 드셨다' % q); tag = '소량' if k in SMALL else '보통'
                if u > .55: body += topics(k, r, 1, talk=True)
                if not body or R.random() < .5:
                    cs = [s for s in CALLSTATE if not (nosleep and '주무' in s) and not (k in BLUE | QUIET and re.search('밝|웃|힘이|반갑|먼저|물어|물으셨|연속극|운동', s)) and not (k in focus and re.search('방을 닦|설거지|빨래|이불|흔들', s)) and not any(clash(s, b) for b in body) and s[1:-2] not in last[k + 'c'] and not ('따뜻' in s and (ans[k]['S-9'] != '아니오' or ans[k]['S-7'] != '아니오'))]
                    body.insert(0, R.choice(cs))
                memo = ' '.join([R.choice([x for x in M.CALLOPEN[F] if not last[k + 'c'].startswith(x)])] + [say(W, x) for x in body])
                draft = '전화 안부 확인. ' + '. '.join((('아침 식사함(%s)' % ('서너 숟갈, 평소와 같음' if k in SMALL else q)) if x.startswith('S아침은') else note(x)[:-1]) for x in body) + '.'
            sh = visit and id(r) in shorts[k]; lim = 9999 if sh else 1 if visit else 4
            if memo not in last[k] and memo_all[memo] < lim and (sh or memo not in mine[k]): break
            use[k] = snap; mkt[k] = mk0; memo_seen[k] = defaultdict(set, seen0)
        memo_all[memo] += 1; mine[k].add(memo)
        if visit and id(r) in info: svc.append('사회·재난대응 정보제공')
        r['메모'], r['업무내용_초안'], r['식사량'] = memo, draft, tag
        if visit and k in focus and not sh: cooked[k].append(ck); cleaned[k].append(cl)
    last[k] = last[k + ('v' if visit else 'c')] = r['메모']; lastday[k] = r['_d']; r['서비스명'] = ';'.join(svc)
for m in stmiss: print('!! 이야기 구간인데 직접 쓴 메모가 없음', *m)
for k, cs in T.CALLS.items():
    for d in cs:
        if not any(r['일자'][5:] == d and r['방식'] == '전화' for r in BYK[k]): print('!! 전화가 없는 날', k, d)
try: from 손질_240 import HANDFIX
except ImportError: HANDFIX = []
for k, d, a, b in HANDFIX:
    rr = [r for r in recs if r['사례번호'] == k and r['일자'] == d and a in r['메모'] + r['업무내용_초안']]
    if not rr: print('!! 손으로 고칠 문장이 없음', k, d, a)
    for r in rr: r['메모'] = r['메모'].replace(a, b); r['업무내용_초안'] = r['업무내용_초안'].replace(a, b)

# ---------- 7. 정답·근거 ----------
answer = []
for e in E:
    k = e['사례번호']; x = [r['일자'] for r in BYK[k] if r['긴급'] or r['_x']]
    day = max(x) if x else LO.get(k, '')
    answer.append([k, e['가명'], e['줄거리유형'], e['줄거리'], day])
for g in G:
    if g['사례번호'] == 'E-100' and g['항목'].startswith('방문기록'): g['항목'] = '방문기록 2026-10-20 ~ 10-26 없음 (7일)'
    if g['사례번호'] == 'E-178' and g['항목'].startswith('방문기록'): g['항목'] = '방문기록 2026-12-01 ~ 12-07 없음 (7일)'
    if g['항목'] == '어르신.줄거리': g['항목'] = '정답.줄거리'
G.append({'사례번호': 'E-128', '항목': '어르신.PHQ9_점수/PHQ9_검사일', '꼬리표': '[가정]', '강도': '없음', '근거': '반기 1회 검사에 맞춰 2026년 하반기 검사를 따로 둠 (심화조사는 2026-02-05). 점수는 10~19점 안에서 정함'})
G.sort(key=lambda g: g['사례번호'])

# ---------- 8. 쓰기 (E-001~050 + E-051~240) ----------
def write(fn, head, rows):
    with open(os.path.join(HERE, fn + '_001-240.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(head); w.writerows([[x.get(h, '') for h in head] if isinstance(x, dict) else x for x in rows])
He = [h for h in H_E if h not in ('줄거리유형', '줄거리')]; Ha = ['사례번호', '가명', '줄거리유형', '줄거리', '달라지기_시작한_날']
assert He == list(A50['어르신'][0]) and H_V == list(A50['방문기록'][0]) and H_S == list(A50['선정조사'][0]) and H_P == list(A50['제공계획'][0]) and H_G == list(A50['근거'][0])
for n50 in ('방문기록', '방문기록_기준일이후'):            # 앞 50명도 같은 표현 두 가지만 고침
    for r in A50[n50]:
        for x_, y_ in (('냉장고를 정리해', '냉장고 안을 닦아'), ('어르신 다녀왔어요.', '어르신 댁에 다녀왔어요.')): r['메모'] = r['메모'].replace(x_, y_)
Vn = [r for r in recs if r['_d'] <= BASE]; Vl = [r for r in recs if r['_d'] > BASE]
write('어르신', He, A50['어르신'] + E); write('선정조사', H_S, A50['선정조사'] + S); write('제공계획', H_P, A50['제공계획'] + P)
write('방문기록', H_V, A50['방문기록'] + Vn); write('방문기록_기준일이후', H_V, A50['방문기록_기준일이후'] + Vl)
write('근거', H_G, A50['근거'] + G); write('정답', Ha, [[x[h] for h in Ha] for x in A50['정답']] + answer)
print('어르신', 50 + len(E), '선정조사', len(A50['선정조사']) + len(S), '제공계획', len(A50['제공계획']) + len(P), '방문기록(12-15까지)', len(A50['방문기록']) + len(Vn), '기준일 이후', len(A50['방문기록_기준일이후']) + len(Vl), '새 기록 고유 메모', len({r['메모'] for r in recs}), '/', len(recs))
