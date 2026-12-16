# -*- coding: utf-8 -*-
"""달서구 묶음 E-051 ~ E-240 더미데이터 만들기. 만들기_001-050.py와 같은 규칙이고, 인원·씨앗·줄거리만 달라요.
E-001 ~ E-050(이미 만든 것)은 건드리지 않아요. W-04는 앞 5명의 방문·전화 시간과 겹치지 않게 시간을 잡아요.
규칙: scenario/더미데이터_생성규칙.md / 숫자: scenario/더미데이터_구별_배분표.md
실행: python 만들기_051-240.py  (이 폴더에 CSV 5장을 만들어요. 같은 씨앗이라 결과가 늘 같아요)
모든 사람·이름·번호는 가상이에요.
"""
import csv, copy, random, os, datetime as dt
from special_051_240 import SP, CALL_NEUTRAL, FAMILY

R = random.Random(20261213)
HERE = os.path.dirname(os.path.abspath(__file__))
D = dt.date
BASE = D(2026, 12, 15)          # 기준일
W1 = D(2026, 9, 29)             # 1주차 화요일
DAYOFF = [0, 1, 2, 3, 6]        # 화 수 목 금 (다음) 월

# ---------- 1. 뼈대: 동, 생활지원사 (배분표 달서구) ----------
DONG = [('성당동', '2729051500', 12), ('두류1.2동', '2729053500', 9), ('두류3동', '2729055000', 5), ('감삼동', '2729055500', 11),
        ('죽전동', '2729056300', 7), ('장기동', '2729056800', 7), ('용산1동', '2729057100', 12), ('용산2동', '2729057200', 11),
        ('이곡1동', '2729057600', 8), ('이곡2동', '2729057700', 8), ('신당동', '2729058500', 13), ('본리동', '2729059000', 9),
        ('월성1동', '2729060100', 8), ('월성2동', '2729060200', 11), ('진천동', '2729061500', 22), ('유천동', '2729061700', 5),
        ('상인1동', '2729062400', 15), ('상인2동', '2729062500', 9), ('상인3동', '2729062600', 9), ('도원동', '2729062800', 19),
        ('송현1동', '2729063000', 11), ('송현2동', '2729064000', 12), ('본동', '2729065000', 7)]
dong_seq = [(n, c) for n, c, k in DONG for _ in range(k)]
assert len(dong_seq) == 240
FIRST, LAST = 51, 240; N = LAST - FIRST + 1
def worker(i): return 'W-%02d' % ((i - 1) // 15 + 1)

# 사는 곳: 카카오맵에서 찾은 실제 아파트 단지(아파트_좌표_카카오.csv)와 골목 단위 좌표(골목_좌표_카카오.csv).
# 두 파일은 좌표받기_카카오.py가 카카오 로컬 API로 만들어요 (2026-12-10 조회). 행정동은 카카오가 돌려준 값이에요.
# 아파트에 사는 어르신: 단지 이름과 단지 좌표까지만 적어요 (동·호수 없음). 어르신이 그 단지에 산다는 것은 가상이에요.
# 아파트가 아닌 집: 실제 어느 집을 가리키지 않게 약 100m 단위(소수점 3자리) 지점을 써요.
def _csv(n): return list(csv.DictReader(open(os.path.join(HERE, n), encoding='utf-8-sig')))
APT, ALLEY = {}, {}
for r in _csv('아파트_좌표_카카오.csv'): APT.setdefault(r['행정동'], []).append((r['이름'], r['위도'], r['경도']))
for r in _csv('골목_좌표_카카오.csv'): ALLEY.setdefault(r['행정동'], []).append((r['위도'], r['경도']))
RC = random.Random(20261214)     # 사는 곳 전용 씨앗 (다른 값이 바뀌지 않게 따로 씀)

# 240명 목표(배분표)에서 E-001 ~ E-050에 이미 넣은 것을 뺀 나머지예요 (직접 계산).
# 성별 여 170 - 35 = 135, 남 70 - 15 = 55 / 나이대 90·62·41·25·22 - 19·13·8·5·5 = 71·49·33·20·17
# 가구 독거 213 - 44 = 169, 동거_취약 23 - 5 = 18, 동거_일반 4 - 1 = 3
sexes = ['여'] * 135 + ['남'] * 55; R.shuffle(sexes)
ages = ([R.randint(65, 69) for _ in range(71)] + [R.randint(70, 74) for _ in range(49)] +
        [R.randint(75, 79) for _ in range(33)] + [R.randint(80, 84) for _ in range(20)] +
        [R.randint(85, 90) for _ in range(17)]); R.shuffle(ages)
# 중점돌봄군 24 - 5 = 19명 (W-04 1명 더, 홀수 W 1명, 짝수 W 2명)
FOCUS = {54, 66, 96, 126, 156, 186, 216, 81, 87, 111, 117, 141, 147, 171, 177, 201, 207, 231, 237}
FOCUS0 = set(FOCUS)                         # 처음 정한 중점돌봄군 (난수 흐름은 이 값대로 써요)
SWAP = {87: 84, 147: 139, 177: 176, 237: 226}   # 중점돌봄군을 한 유형에 몰지 않으려고 같은 생활지원사 안에서 맞바꿈 (생성규칙 5-1절). 왼쪽은 일반돌봄군이 되고 오른쪽이 중점돌봄군이 돼요
FOCUS = (FOCUS0 - set(SWAP)) | set(SWAP.values())
PAIRN = dict(list(SWAP.items()) + [(b, a) for a, b in SWAP.items()])
HABIT_FOCUS = {139: '생활지원사가 만들어 둔 반찬으로 끼니를 거르지 않음, 경로당에 주 1~2회 나감, 약을 거르지 않음, 방문하면 먼저 이야기를 꺼내심',
               226: '생활지원사가 만들어 둔 반찬으로 끼니를 거르지 않음, 노인복지관에 주 1~2회 나감, 약을 거르지 않음, 묻는 말에 차분히 대답하심'}
R2 = random.Random(20261215)                # 맞바꾼 사람의 값만 이 난수로 정해요
def with_r2(fn, *args):
    global R
    keep = R; R = R2
    try: return fn(*args)
    finally: R = keep
SPECIAL_CARE = {128}                        # 특화지원 대상 (묶음에 3명, 앞에서 2명)
REASSESS_SOON = {63, 80, 95, 110, 140, 158, 170, 190, 205, 220, 235}   # 재사정 임박 (B 예시 5)
GAP = {100: (D(2026, 10, 19), D(2026, 10, 26)), 178: (D(2026, 11, 30), D(2026, 12, 7))}   # 기록 끊김 (B 예시 3)
STEADY = 65                                 # 식사량 일정 (B 예시 2)

# 사전에 정해 둔 조건에 맞게 성별·나이를 맞바꿔요
def swap_to(idx, cond):
    if cond(idx): return
    for j in range(N):
        if j + FIRST in LOCK: continue
        if cond_at(j, idx, cond):
            sexes[idx], sexes[j] = sexes[j], sexes[idx]; ages[idx], ages[j] = ages[j], ages[idx]; return
def cond_at(j, idx, cond):
    sexes[idx], sexes[j] = sexes[j], sexes[idx]; ages[idx], ages[j] = ages[j], ages[idx]
    ok = cond(idx)
    sexes[idx], sexes[j] = sexes[j], sexes[idx]; ages[idx], ages[j] = ages[j], ages[idx]
    return ok
LOCK = set()
for eid, sp in SP.items():
    i = int(eid[2:]) - FIRST
    lo, hi = sp.get('age', (65, 90)); sx = sp.get('sex')
    swap_to(i, lambda k: lo <= ages[k] <= hi and (sx is None or sexes[k] == sx)); LOCK.add(i + FIRST)
COUPLE = [n for n in range(FIRST, LAST + 1) if ages[n - FIRST] >= 80 and n not in LOCK and n not in FOCUS0 and n not in SPECIAL_CARE][:6]   # 고령부부(둘 다 80세 이상)
others = [n for n in range(FIRST, LAST + 1) if n not in LOCK and n not in COUPLE and n not in FOCUS0 and n not in SPECIAL_CARE]
R.shuffle(others)
GRAND, DISAB, COHAB = others[:6], others[6:12], others[12:15]   # 동거_취약 18 = 고령부부 6 + 조손 6 + 장애 있는 자녀와 동거 6, 동거_일반 3
def household(n):
    if n in COUPLE or n in GRAND or n in DISAB: return '동거_취약'
    if n in COHAB: return '동거_일반'
    return '독거'

# ---------- 2. 이름 ----------
SUR = list('김이박최정강조윤장임한오서신권황안송류홍')
GF = ('영자 순자 정숙 옥순 말순 춘자 영숙 정자 명숙 순희 복순 금자 영희 정희 숙자 옥자 경자 미자 순옥 점순 분이 영순 갑순 정순 화자 봉선 귀남 순덕 옥분 필순 금순 말자 정임 순례 복희 연화 '
      '옥희 명자 순이 금례 복자 영애 정애 숙희 경숙 춘희 말숙 순남 옥련 귀순 정옥 영옥 분남 계순 덕순 월선').split()
GM = '영수 정호 상철 병철 종수 영호 성수 기태 용식 만수 덕수 창호 재식 봉수 태식 동수 종철 영식 광수 정식 상호 명수 진호 병호 수길 판술'.split()
used = {r['가명'] for r in _csv('어르신_001-050.csv')}     # 앞 50명과 이름이 겹치지 않게
def name(sex):
    while True:
        nm = R.choice(SUR) + R.choice(GF if sex == '여' else GM)
        if nm not in used: used.add(nm); return nm

# ---------- 3. 선정조사 ----------
SC = {'S-2': {'1~2회/주': 0, '1~2회/월': 1, '1~2회/분기': 2, '1~2회/년': 3, '없음': 4},
      'S-4': {'3~4회이상/주': 0, '1~2회/주': 1, '1~2회/월': 2, '없음': 4},
      'ADL': {'자립': 0, '부분도움': 2, '완전도움': 4}, 'YN': {'아니오': 0, '예_경미': 2, '예_심각': 4},
      'M-6': {'아니오': 0, '예_가끔': 2, '예_자주 또는 매일': 4}}
SC['S-3'] = SC['S-2']; SC['S-5'] = SC['S-4']
DIS = {'암': 2, '중풍(뇌혈관질환)': 2, '투석': 2, '당뇨병': 1, '혈압': 1, '심장질환': 1, '골절, 관절염': 1,
       '전립선염': 1, '이석증': 1, '안질환': 1, '위장병, 소화기능 장애': 1}
STR = {'배우자 및 자녀의 사망': 2, '친척 및 친구 사망': 1, '가족과 친구에게 소외': 1, '본인의 건강 악화': 1, '병원비나 약값 부족': 1}
WHY = {
 'S-2': {'1~2회/주': '자녀가 주 1~2회 전화한다고 함', '1~2회/월': '자녀와 한 달에 한두 번 통화한다고 함', '1~2회/분기': '가족과는 명절 전후로만 연락한다고 함', '1~2회/년': '가족과 1년에 한두 번 연락한다고 함', '없음': '연락하는 가족·친지가 없다고 함'},
 'S-3': {'1~2회/주': '이웃과 주 1~2회 오간다고 함', '1~2회/월': '이웃과 한 달에 한두 번 왕래함', '1~2회/분기': '이웃과는 가끔 인사만 한다고 함', '1~2회/년': '이웃과 거의 왕래하지 않는다고 함', '없음': '왕래하는 이웃·친구가 없다고 함'},
 'S-4': {'3~4회이상/주': '{out}에 거의 매일 나간다고 함', '1~2회/주': '{out}에 주 1~2회 나간다고 함', '1~2회/월': '{out}에 한 달에 한두 번 나간다고 함', '없음': '정기적으로 다니는 곳이 없다고 함'},
 'S-5': {'1~2회/주': '노인일자리에 주 2회 나간다고 함', '없음': '수입을 목적으로 하는 일은 하지 않음'},
 'S-6': {'자립': '식사를 스스로 준비함', '부분도움': '반찬은 받아서 먹고 밥과 국만 직접 준비함', '완전도움': '식사 준비를 스스로 하지 못함'},
 'S-7': {'아니오': '주거 상태 양호', '예_경미': '집이 오래되어 겨울에 춥고 습하다고 함', '예_심각': '난방이 잘 되지 않고 곰팡이가 심함'},
 'S-8': {'아니오': '식사를 거른 적은 없다고 함', '예_경미': '돈이 모자라 반찬을 줄인 적이 있다고 함'},
 'S-9': {'아니오': '공과금·병원 이용에 어려움이 없다고 함', '예_경미': '난방비가 걱정되어 보일러를 아껴 쓴다고 함'},
 'P-1': {'자립': '목욕과 머리감기를 스스로 함', '부분도움': '욕실에서 미끄러질까 봐 목욕 때 도움이 필요하다고 함'},
 'P-2': {'자립': '식사에 어려움 없음', '부분도움': '전보다 딱딱한 음식을 먹기 어렵다고 함'},
 'P-3': {'자립': '대소변 조절에 어려움 없음', '부분도움': '가끔 소변을 참기 어렵다고 함'},
 'P-4': {'자립': '계단을 스스로 오름', '부분도움': '난간이나 벽을 짚고 계단을 오름', '완전도움': '계단을 혼자 오르지 못함'},
 'P-5': {'자립': '청소와 세탁을 스스로 함', '부분도움': '무거운 빨래와 바닥 청소는 도움이 필요함', '완전도움': '청소와 세탁을 스스로 하지 못함'},
 'P-6': {'자립': '근거리 외출과 장보기를 스스로 함', '부분도움': '장보기나 은행 일에 도움이 필요하다고 함', '완전도움': '혼자 외출하지 못함'},
 'M-1': {'아니오': '기분이 처진다는 말은 없음', '예_경미': '가끔 기분이 가라앉는다고 함', '예_심각': '자주 울적하고 눈물이 난다고 함'},
 'M-2': {'아니오': '화기 관리에 어려움 없음', '예_경미': '가스불을 켜 두고 잊은 적이 한두 번 있다고 함'},
 'M-3': {'아니오': '대화와 기억에 어려움 없음', '예_경미': '방금 들은 이야기를 가끔 잊는다고 함'},
 'M-4': {'아니오': '간단한 계산을 함', '예_경미': '거스름돈 계산이 가끔 헷갈린다고 함'},
 'M-5': {'아니오': '해당 없음'},
 'M-6': {'아니오': '복용하는 수면제·술 없음', '예_가끔': '잠이 안 올 때 수면제를 가끔 먹는다고 함'},
}
def pick(d, w): return R.choices(list(d), weights=w)[0]
def grade(v, hi, mid): return '상' if v >= hi else '중' if v >= mid else '하'

def survey(e):
    hh, focus, spc, f = e['가구유형'], e['focus'], e['특화'], e.get('force', {})
    for _ in range(3000):
        a = {}
        a['S-1'] = hh
        a['S-2'] = pick(SC['S-2'], [3, 4, 2, 1, 1]); a['S-3'] = pick(SC['S-3'], [3, 3, 2, 1, 2])
        a['S-4'] = e['s4']; a['S-5'] = pick({'1~2회/주': 1, '없음': 4}, [1, 9] if e['나이'] < 76 and not focus else [0, 1])
        a['S-6'] = pick(SC['ADL'], [8, 2, 0] if not focus else [1, 6, 3])
        a['S-7'] = pick(SC['YN'], [7, 3, 0]); a['S-8'] = pick({'아니오': 0, '예_경미': 2}, [8, 2] if e['소득자격'] != '기초생활수급자' else [5, 5])
        a['S-9'] = pick({'아니오': 0, '예_경미': 2}, [8, 2] if e['소득자격'] != '기초생활수급자' else [5, 5])
        if focus:
            a['P-1'] = '부분도움'; a['P-2'] = pick({'자립': 0, '부분도움': 2}, [6, 4]); a['P-3'] = pick({'자립': 0, '부분도움': 2}, [6, 4])
            a['P-4'] = pick({'부분도움': 2, '완전도움': 4}, [4, 6]); a['P-5'] = pick({'부분도움': 2, '완전도움': 4}, [3, 7]); a['P-6'] = pick({'부분도움': 2, '완전도움': 4}, [5, 5])
        else:
            a['P-1'] = pick({'자립': 0, '부분도움': 2}, [9, 1]); a['P-2'] = pick({'자립': 0, '부분도움': 2}, [8, 2]); a['P-3'] = pick({'자립': 0, '부분도움': 2}, [9, 1])
            a['P-4'] = pick({'자립': 0, '부분도움': 2}, [4, 6]); a['P-5'] = pick({'자립': 0, '부분도움': 2}, [7, 3]); a['P-6'] = pick({'자립': 0, '부분도움': 2}, [5, 5])
        base = ['혈압', '골절, 관절염', '당뇨병', '심장질환', '안질환', '위장병, 소화기능 장애', '이석증'] + (['전립선염'] if e['성별'] == '남' else [])
        ds = R.sample(base, R.randint(2, 4))
        if focus and R.random() < .6: ds.append(R.choice(['중풍(뇌혈관질환)', '암']))
        a['P-7'] = ds
        a['M-1'] = pick(SC['YN'], [7, 3, 0]); a['M-2'] = pick({'아니오': 0, '예_경미': 2}, [9, 1]); a['M-3'] = pick({'아니오': 0, '예_경미': 2}, [8, 2])
        a['M-4'] = pick({'아니오': 0, '예_경미': 2}, [9, 1]); a['M-5'] = '아니오'; a['M-6'] = pick({'아니오': 0, '예_가끔': 2}, [8, 2])
        a['M-7'] = R.sample(list(STR), R.choice([0, 0, 1, 1, 2]))
        if spc:   # 특화지원 대상: S-1~S-4 ≥ 16, M-1·M-5·M-6·M-7 ≥ 10
            a.update({'S-2': R.choice(['1~2회/분기', '1~2회/년']), 'S-3': '없음', 'S-4': '없음', 'M-1': '예_심각', 'M-6': '예_가끔',
                      'M-7': ['배우자 및 자녀의 사망', '본인의 건강 악화', '가족과 친구에게 소외']})
        a.update(f)
        sc = score(a)
        S = sum(sc[k] for k in sc if k[0] == 'S'); P = sum(sc[k] for k in sc if k[0] == 'P'); M = sum(sc[k] for k in sc if k[0] == 'M')
        s14 = sum(sc['S-%d' % k] for k in (1, 2, 3, 4)); msel = sc['M-1'] + sc['M-5'] + sc['M-6'] + sc['M-7']
        if focus:
            ok = P >= 17 and S >= 14
        else:
            ok = S >= 14 and 7 <= P <= 12          # 일반돌봄군: 사회 중 이상 + 신체 중 (한 문항에 기대지 않게 여유를 둠)
        if spc: ok = ok and s14 >= 16 and msel >= 10
        else: ok = ok and not (s14 >= 16 and msel >= 10) and M <= 8
        if ok: return a, sc, S, P, M
    raise SystemExit('선정조사 조건을 못 맞춤 ' + e['id'])

def score(a):
    hhp = {'동거_일반': 0, '동거_취약': 6, '독거': 8}
    sc = {'S-1': hhp[a['S-1']]}
    for k in ('S-2', 'S-3', 'S-4', 'S-5'): sc[k] = SC[k][a[k]]
    sc['S-6'] = SC['ADL'][a['S-6']]
    for k in ('S-7', 'S-8', 'S-9', 'M-1', 'M-2', 'M-3', 'M-4', 'M-5'): sc[k] = SC['YN'][a[k]]
    for k in ('P-1', 'P-2', 'P-3', 'P-4', 'P-5', 'P-6'): sc[k] = SC['ADL'][a[k]]
    sc['P-7'] = min(6, sum(DIS[x] for x in a['P-7'])); sc['M-6'] = SC['M-6'][a['M-6']]
    sc['M-7'] = min(6, sum(STR[x] for x in a['M-7']))
    return sc

# ---------- 3-1. 한 문항에 기대어 겨우 통과하지 않게 (생성규칙 검사 9번) ----------
# S-1을 뺀 어느 한 문항이 0점이 되어도 대상자군 조건이 그대로여야 해요. 모자라면 응답을 한 단계씩 올려요.
# 따로 둔 난수를 써서 다른 값(이름, 날짜, 기록)은 바뀌지 않아요.
def _dom(sc): return (sum(v for k, v in sc.items() if k[0] == 'S'), sum(v for k, v in sc.items() if k[0] == 'P'), sum(v for k, v in sc.items() if k[0] == 'M'))
def _group_ok(e, sc):
    S, P, M = _dom(sc)
    if e['focus']: return P >= 15 and (S >= 12 or M >= 6)
    return S >= 12 and (P >= 5 or M >= 6) and P < 15
def robust(e, sc): return _group_ok(e, sc) and all(_group_ok(e, dict(sc, **{k: 0})) for k in sc if k != 'S-1' and sc[k] > 0)
_ORD = {'자립': 0, '부분도움': 1, '완전도움': 2, '아니오': 0, '예_경미': 1, '예_심각': 2}
def strengthen(e):
    rng = random.Random(606000 + e['n']); a = e['a']
    s_first = [('S-7', '예_경미'), ('S-8', '예_경미'), ('S-9', '예_경미')]; rng.shuffle(s_first)
    lv3 = list(SC['S-3']); s_steps = s_first + [('S-6', '부분도움')] + [('S-3', x) for x in lv3[lv3.index(a['S-3']) + 1:]] + [('S-7', '예_심각')]
    if e['focus']:
        p_steps = [('P-2', '부분도움'), ('P-3', '부분도움'), ('P-5', '완전도움'), ('P-6', '완전도움')] + ([] if e['out'] or e['sp'].get('weeks') else [('P-4', '완전도움')]); rng.shuffle(p_steps)
        p_steps += [('P-7', x) for x in ('심장질환', '안질환', '위장병, 소화기능 장애', '이석증')]      # 약 이름(혈압·당뇨·관절)이 바뀌지 않는 질병만
    else:
        p_steps = [('P-5', '부분도움'), ('P-6', '부분도움'), ('P-1', '부분도움'), ('P-3', '부분도움'), ('P-2', '부분도움'), ('P-4', '부분도움')]; rng.shuffle(p_steps)
    for _ in range(40):
        sc = score(a)
        if robust(e, sc): break
        S, P, M = _dom(sc); mS = max([sc[k] for k in sc if k[0] == 'S' and k != 'S-1'] or [0])
        need_s = S - mS < 12 and not (e['focus'] and M >= 6)
        steps = s_steps if need_s else p_steps
        while steps:
            k, val = steps.pop(0); b = dict(a)
            if k == 'P-7':
                if val in a['P-7']: continue
                b['P-7'] = a['P-7'] + [val]
            elif k == 'S-3':
                if SC['S-3'][val] <= SC['S-3'][a['S-3']]: continue
                b[k] = val
            else:
                if _ORD[val] <= _ORD[a[k]]: continue
                b[k] = val
            nsc = score(b); nS, nP, nM = _dom(nsc)
            if not e['focus'] and nP > 13: continue                       # 일반돌봄군은 신체가 "상"이 되면 안 돼요
            if not e['특화'] and sum(nsc['S-%d' % i] for i in (1, 2, 3, 4)) >= 16 and nsc['M-1'] + nsc['M-5'] + nsc['M-6'] + nsc['M-7'] >= 10: continue
            a.clear(); a.update(b); break
        else:
            raise SystemExit('선정조사 여유 점수를 못 맞춤 ' + e['id'])
    else:
        raise SystemExit('선정조사 여유 점수를 못 맞춤 ' + e['id'])
    e['sc'] = score(a); e['S'], e['P'], e['M'] = _dom(e['sc'])

# ---------- 4. 사람 만들기 ----------
OUT = [('경로당', '3~4회이상/주'), ('경로당', '1~2회/주'), ('노인복지관', '1~2회/주'), ('교회', '1~2회/주'), ('시장', '1~2회/월'), ('', '없음')]
INCOME = ['기초생활수급자', '차상위', '기초연금수급자']
EDU = {0: '0~3', 1: '4~6', 2: '7~12', 3: '13+'}
NORM = {  # 한지원 외(2010) 표 2~5: (평균, 평균-1.5SD), 교육 0~3 / 4~6 / 7~12 / 13년 이상
 (60, '남'): [(24.45, 19.91), (26.66, 23.83), (27.06, 24.36), (27.83, 25.54)], (60, '여'): [(23.31, 18.39), (25.86, 22.04), (27.26, 24.49), (28.09, 25.93)],
 (70, '남'): [(24.67, 20.32), (26.17, 22.60), (27.06, 24.41), (27.76, 25.51)], (70, '여'): [(22.72, 17.50), (25.41, 20.94), (27.11, 24.17), (28.0, 25.99)],
 (75, '남'): [(24.0, 19.47), (25.84, 21.84), (26.85, 24.02), (27.67, 24.97)], (75, '여'): [(22.17, 16.88), (25.26, 20.58), (26.82, 23.78), (27.89, 25.84)],
 (80, '남'): [(23.70, 17.69), (25.12, 21.12), (26.63, 23.74), (27.28, 24.12)], (80, '여'): [(21.35, 15.92), (24.80, 19.63), (26.66, 23.72), (27.50, 26.26)]}
def mmse(e, low=False):
    t = 60 if e['나이'] < 70 else 70 if e['나이'] < 75 else 75 if e['나이'] < 80 else 80
    y = e['교육연수']; i = 0 if y <= 3 else 1 if y <= 6 else 2 if y <= 12 else 3
    mean, cut = NORM[(t, e['성별'])][i]; lo = int(cut) + 1
    return lo + R.randint(0, 1) if low else max(lo, min(30, round(mean) + R.randint(-1, 2)))
def rdate(a, b): return a + dt.timedelta(days=R.randint(0, (b - a).days))
def iso(d): return d.isoformat() if d else ''

E = []
for n in range(FIRST, LAST + 1):
    eid = 'E-%03d' % n; sp = SP.get(eid, {}); sex, age = sexes[n - FIRST], ages[n - FIRST]
    e = dict(id=eid, n=n, W=worker(n), 성별=sex, 나이=age, 가명=name(sex), 행정동=dong_seq[n - 1][0], 코드=dong_seq[n - 1][1],
             가구유형=household(n), focus=n in FOCUS0, 특화=n in SPECIAL_CARE, sp=sp)
    e['유형'] = sp.get('type', '안정형'); e['줄거리'] = sp.get('story', '')
    e['소득자격'] = INCOME[(n + (n - 1) // 15) % 3] if R.random() < .7 else R.choice(INCOME)
    out, s4 = sp.get('outing') or (('', '없음') if e['focus'] or e['특화'] else R.choice(OUT[:5] if R.random() < .8 else OUT))
    e['out'], e['s4'] = out, s4
    e['교육연수'] = R.choice([6, 9, 12, 12, 9, 6, 16] if age < 75 else [0, 3, 6, 6, 9, 6])
    e['force'] = dict(sp.get('force', {}))
    if e['가구유형'] == '동거_일반': e['force'].update({'S-3': '없음', 'S-5': '없음', 'S-6': '부분도움'}); e['out'], e['s4'] = '', '없음'
    e['a'], e['sc'], e['S'], e['P'], e['M'] = survey(e)
    e['base'] = sp.get('base', '보통'); e['med'] = '혈압약' if '혈압' in e['a']['P-7'] else '당뇨약' if '당뇨병' in e['a']['P-7'] else '관절약' if '골절, 관절염' in e['a']['P-7'] else '약'
    if (n in FOCUS) != e['focus']:           # 맞바꾼 사람: 위에서 난수는 예전대로 쓰고, 값은 R2로 다시 정해요
        e['ghost'] = dict(focus=e['focus'], out=e['out'], s4=e['s4'], med=e['med'], sp=copy.deepcopy(sp)); e['s2_0'] = e['a']['S-2']
        e['focus'] = n in FOCUS
        e['out'], e['s4'] = sp.get('outing') or (('', '없음') if e['focus'] else R2.choice(OUT[:5]))
        if e['focus'] and sp.get('weeks'): e['force']['P-4'] = '부분도움'      # 줄거리에서 걸어 다니시는 분이라 계단을 "혼자 못 오름"으로 두지 않아요
        e['a'], e['sc'], e['S'], e['P'], e['M'] = with_r2(survey, e)
        e['med'] = '혈압약' if '혈압' in e['a']['P-7'] else '당뇨약' if '당뇨병' in e['a']['P-7'] else '관절약' if '골절, 관절염' in e['a']['P-7'] else '약'
    strengthen(e)
    # 날짜
    if n in REASSESS_SOON: st = rdate(D(2025, 12, 22), D(2026, 1, 12))
    else: st = rdate(D(2026, 1, 20), D(2026, 9, 14))
    e['시작'] = st; e['종료'] = D(st.year + 1, st.month, st.day) - dt.timedelta(days=1)
    e['상담일'] = st - dt.timedelta(days=R.randint(7, 12))
    yrs = R.choice([0, 0, 1, 2, 3, 4]) if n not in REASSESS_SOON else R.choice([1, 2, 3])
    e['개시'] = D(st.year - yrs, st.month, st.day) if yrs else st
    e['재사정'] = e['상담일'] if yrs else None; e['대체'] = ('예' if R.random() < .4 else '') if yrs else ''
    e['모니터링'] = rdate(max(st, D(2026, 8, 17 if e['focus'] else 6)), D(2026, 12, 10))   # 주기(안) 일반 6개월, 중점 4개월 (매뉴얼 70쪽)
    e['담당시작'] = max(D(2026, 1, 1), D(st.year, st.month, 1)).strftime('%Y-%m') if not yrs else '2026-01'
    e['phq'] = sp.get('phq', R.choices(range(0, 10), weights=[14, 14, 12, 10, 8, 4, 3, 2, 1, 1])[0])
    e['mm'] = mmse(e, low=sp.get('story') == '기억력 저하 (치매 의심)')
    e['phq일'] = rdate(D(2026, 4, 6), D(2026, 9, 25)); e['mm일'] = rdate(D(2026, 4, 6), D(2026, 9, 25)); e['낙상일'] = rdate(D(2026, 5, 4), D(2026, 11, 27))
    if e['특화']:
        e['심화'] = dict(일=e['상담일'] + dt.timedelta(days=R.randint(0, 10)), 우울=R.randint(11, 16), 자살=R.randint(3, 5), 고독=R.randint(6, 8))
        e['phq'], e['phq일'] = e['심화']['우울'], e['심화']['일']     # 심화조사의 우울 척도가 PHQ-9라서 같은 검사로 봄
    e['상태'], e['중지'] = sp.get('status', '서비스중'), sp.get('stop')
    E.append(e)

# ---------- 5. 상담지·계획서 글 ----------
def q(s): return '"%s"라고 하심' % s
def text(e):
    a, hh, sex = e['a'], e['가구유형'], e['성별']; sp = e['sp']; t = {}
    sp_w = '남편' if sex == '여' else '아내'; yrs = R.randint(3, 22)
    kid = R.choice(['아들 1명', '딸 1명', '아들과 딸', '딸 2명', '아들 2명']); where = R.choice(['서울', '부산', '경기도', '구미', '대구 북구', '울산', '창원'])
    c2 = {'1~2회/주': '%s이 %s에 살며 주 1~2회 전화함' % (kid, where), '1~2회/월': '%s이 %s에 살며 한 달에 한두 번 전화함' % (kid, where),
          '1~2회/분기': '%s이 %s에 살지만 명절 전후에만 연락함' % (kid, where), '1~2회/년': '%s이 있으나 1년에 한두 번 연락함' % kid, '없음': '연락하는 가족이 없음'}[a['S-2']]
    q2 = {'1~2회/주': '애들이 전화는 자주 한다. 멀어서 얼굴 보기는 힘들다.', '1~2회/월': '바쁜 애들한테 자꾸 전화하기도 미안하다.', '1~2회/분기': '명절에나 목소리 듣는다.',
          '1~2회/년': '자식이 있어도 남이나 한가지다.', '없음': '연락할 데가 없다.'}[a['S-2']]
    if hh == '독거': fam = '%s과 %d년 전 사별하고 혼자 살고 있음. %s. %s' % (sp_w, yrs, c2, q(q2))
    elif e['n'] in COUPLE: fam = '%s(%d세)와 둘이 살고 있음. 두 분 모두 80세가 넘어 서로 돌보기 어려움. %s. %s' % (sp_w, e['나이'] + R.choice([-2, 1, 3]) if e['나이'] + 3 >= 80 else 82, c2, q('둘 다 늙어서 누가 누굴 챙기겠나.'))
    elif e['n'] in GRAND: fam = '중학생 손자 1명과 둘이 살고 있음(조손가정). %s. %s' % (c2, q('손주 밥은 내가 해 먹여야 한다.'))
    elif e['n'] in DISAB: fam = '장애가 있는 50대 아들과 둘이 살고 있음. 아들의 일상을 어르신이 챙김. %s' % q('내가 아프면 저 아이가 걱정이다.')
    else: fam = '40대 아들과 살고 있음. 아들이 야간 근무를 해서 낮에는 혼자 지냄. 식사와 병원 동행은 아들이 챙김. %s' % q('아들이 밤일을 해서 낮에는 자니까 종일 혼자 있는 거나 같다.')
    t['가족사항'] = fam
    o = e['out']
    qs = {'경로당': '경로당 가면 점심도 주고 말동무도 있다.', '노인복지관': '복지관 가서 노래교실 듣는 게 낙이다.', '교회': '주일에 교회 가는 날이 제일 좋다.', '시장': '시장 한 바퀴 도는 게 운동이다.'}
    t['사회참여'] = ('%s. %s. %s' % (WHY['S-4'][a['S-4']].format(out=o).replace('고 함', ''), WHY['S-3'][a['S-3']].replace('고 함', ''), q(qs[o]))) if o else \
        ('정기적으로 다니는 곳이 없음. %s. %s' % (WHY['S-3'][a['S-3']].replace('고 함', ''), q('다리가 불편해서 어디 나가기가 겁난다.' if e['focus'] else '나가 봐야 아는 사람도 없다.')))
    inc = {'기초생활수급자': '기초생활수급자로 생계급여와 기초연금을 받음', '차상위': '차상위계층이며 기초연금을 받음', '기초연금수급자': '기초연금을 받고 있음'}[e['소득자격']]
    job = ' 노인일자리에 주 2회 나감.' if a['S-5'] == '1~2회/주' else ' 경제활동은 하지 않음.'
    hard = [x for x in (('돈이 모자라 반찬을 줄인 적이 있다고 함' if a['S-8'] != '아니오' else ''), ('난방비가 걱정되어 보일러를 아껴 쓴다고 함' if a['S-9'] != '아니오' else '')) if x]
    t['경제상태'] = inc + '.' + job + (' ' + '. '.join(hard) + '.' if hard else ' ' + q('많지는 않아도 혼자 쓰기에는 괜찮다.'))
    home = R.choice(['오래된 단독주택 1층 셋집. 현관에 계단 3칸과 난간이 있음', '다가구주택 2층. 바깥 계단으로 오르내림', '임대아파트 5층. 승강기가 있음', '오래된 소형 아파트 3층. 승강기가 없음', '연립주택 1층. 화장실 문턱이 높음'])
    if '아파트' in home:                      # 아파트: 실제 단지 이름과 단지 좌표
        nm, e['lat'], e['lon'] = RC.choice(APT[e['행정동']]); e['apt'] = nm
        home = '%s %d층' % (nm, RC.randint(1, 9))
    else:                                     # 그 밖: 골목 단위 좌표
        e['apt'] = ''; e['lat'], e['lon'] = RC.choice(ALLEY[e['행정동']])
    t['주거환경'] = home + '. ' + {'아니오': '채광과 난방 상태는 양호함', '예_경미': '집이 오래되어 겨울에 춥고 벽에 습기가 참', '예_심각': '난방이 잘 되지 않음'}[a['S-7']]
    con = ['만성질환'] + (['치아'] if a['P-2'] == '부분도움' else []) + (['시력'] if '안질환' in a['P-7'] else []) + (['보조기'] if e['focus'] else [])
    t['신체_고려사항'] = ';'.join(con)
    dn = {'혈압': '고혈압', '골절, 관절염': '무릎 관절염', '당뇨병': '당뇨', '심장질환': '심장질환', '안질환': '백내장', '위장병, 소화기능 장애': '위장병', '이석증': '이석증', '전립선염': '전립선염', '중풍(뇌혈관질환)': '뇌졸중 후유증', '암': '암(치료 후 추적 관찰)'}
    body = '%s으로 약을 처방받아 복용 중. ' % ', '.join(dn[x] for x in a['P-7'])
    body += {'자립': '계단은 스스로 오르내림. ', '부분도움': '계단은 난간을 잡고 오르내림. ', '완전도움': '계단을 혼자 오르지 못해 외출이 어려움. '}[a['P-4']]
    if a['P-1'] == '부분도움': body += '욕실에서 미끄러질까 봐 목욕은 혼자 하기 어렵다고 함. '
    if a['P-2'] == '부분도움': body += '치아가 좋지 않아 딱딱한 음식을 먹기 어렵다고 함. '
    if a['P-3'] == '부분도움': body += '가끔 소변을 참기 어렵다고 함. '
    if a['P-5'] != '자립': body += '무거운 빨래와 바닥 청소는 %s. ' % ('도움이 필요하다고 함' if a['P-5'] == '부분도움' else '스스로 하지 못함')
    if a['P-6'] != '자립': body += '장보기와 은행 일은 %s. ' % ('도움이 필요하다고 함' if a['P-6'] == '부분도움' else '혼자 하지 못함')
    if a['S-6'] != '자립': body += '반찬은 받아서 먹고 밥과 국만 직접 준비함. ' if a['S-6'] == '부분도움' else '식사 준비를 스스로 하지 못함. '
    _bq = ['무릎만 안 아프면 살 것 같다.', '약을 한 주먹씩 먹는다.', '병원 다니는 게 일이다.', '아직은 내 손으로 다 한다.']
    _r = None if e['n'] in FOCUS0 else R.choice(_bq)
    body += q('혼자서는 씻는 것도 겁이 난다. 넘어지면 큰일이다.' if e['focus'] else (_r or R2.choice(_bq)))
    t['신체_상담기록'] = body
    mc = (['우울·불안'] if a['M-1'] != '아니오' else []) + (['인지기능저하'] if a['M-3'] != '아니오' or a['M-2'] != '아니오' else []) + (['항정신성약물복용'] if a['M-6'] != '아니오' else [])
    t['정신_고려사항'] = ';'.join(mc)
    mb = {'아니오': '표정이 밝고 묻는 말에 또렷이 대답함. 기분이 처진다는 말은 없음. ', '예_경미': '가끔 기분이 가라앉는다고 함. ', '예_심각': '자주 울적하고 눈물이 난다고 함. '}[a['M-1']]
    if a['M-3'] != '아니오': mb += '방금 들은 이야기를 가끔 잊는다고 함. '
    if a['M-2'] != '아니오': mb += '가스불을 켜 두고 잊은 적이 한두 번 있다고 함. '
    if a['M-4'] != '아니오': mb += '거스름돈 계산이 가끔 헷갈린다고 함. '
    if a['M-6'] != '아니오': mb += '잠이 안 올 때 수면제를 가끔 먹는다고 함. '
    if a['M-7']: mb += '지난 1년 사이 겪은 일: %s. ' % ', '.join(a['M-7'])
    if e['특화']: mb += '우울감이 심하다고 응답하여 추가 상담을 하고 심화조사(선별조사)를 실시함. 심화조사를 거쳐 특화지원 대상으로 판단함. ' + q('밤에 잠이 안 오고 혼자 있으면 눈물이 난다.')
    else: mb += q(R.choice(['이 나이에 걱정은 건강뿐이다.', '혼자 있어도 심심한 줄 모른다.', '밤에 잠을 깊이 못 잔다.', '자식들한테 폐 끼칠까 봐 그게 걱정이다.']))
    t['정신_상담기록'] = mb
    t['강점및자원'] = sp.get('strength') or R.choice(['가장 의지가 되는 사람으로 %s을 꼽음. 약과 병원 일정을 스스로 관리함. ' % R.choice(['옆집 이웃', '경로당 친구', '통장님', '교회 권사님']) + q('내 일은 내가 해야 마음이 편하다.'),
        '끼니를 거르지 않으려 애쓰고, 필요한 것을 분명하게 말함. ' + q('밥은 꼭 챙겨 먹는다.'), '오래 살아 온 동네라 길과 가게를 잘 앎. 이웃이 반찬을 나눠 줌. ' + q('여기서 40년을 살았다.')])
    t['기타사항'] = sp.get('etc') or '상담에 협조적임.' + (' 거동이 불편해 낙상 위험을 살필 필요가 있음.' if e['focus'] else '')
    need = ['독거에 따른 정기적인 안부확인' if hh == '독거' else '낮 시간 안부확인']
    need.append('가사와 식사 준비 지원' if e['focus'] else '무릎 통증에 따른 외출 불편 살피기' if '골절, 관절염' in a['P-7'] else '만성질환 복약 살피기')
    need.append('우울감 완화를 위한 상담과 프로그램' if e['특화'] else ('%s 중심의 사회관계 유지' % o if o else '말벗과 정서 지지'))
    t['욕구'] = need
    meal = {'보통': '끼니를 거르지 않고 직접 차려 드심', '많음': '하루 세 끼를 든든히 드심', '소량': '원래 식사량이 적어 한 끼에 서너 숟갈만 드심'}[e['base']]
    if e['focus'] and e['base'] == '보통': meal = '생활지원사가 만들어 둔 반찬으로 끼니를 거르지 않음'
    t['평소'] = (HABIT_FOCUS.get(e['n']) if e['focus'] else None) or sp.get('habit') or '%s, %s, %s을 거르지 않음, %s' % (meal, ('%s에 %s 나감' % (o, {'3~4회이상/주': '거의 매일', '1~2회/주': '주 1~2회', '1~2회/월': '한 달에 한두 번'}[a['S-4']]) if o else '주로 집에서 지냄'), e['med'], R.choice(['방문하면 먼저 이야기를 꺼내심', '묻는 말에 차분히 대답하심', '말수가 적은 편임']))
    t['종합의견'] = ('거동이 불편하고 혼자 가사와 식사를 해결하기 어려워 방문 횟수를 늘리고 가사 지원을 함께 제공함. 낙상 위험과 건강 변화를 살핌' if e['focus'] else
                 '사회적 관계가 끊겨 있고 우울감이 커서 안부확인과 함께 특화지원(사례관리)을 제공함. 정서 상태의 변화를 살핌' if e['특화'] else
                 '일상생활은 스스로 유지하고 있어 안부확인 중심의 서비스로 현재 생활을 유지하도록 지원함. 건강과 외출의 변화를 살핌')
    return t

def plan(e):
    r = []
    def add(a, b, c, goal, det, who, cyc, cnt, mins):
        per = {'주': 4, '월': 1}[cyc]; r.append([e['id'], a, b, c, goal, det, who, cyc, cnt, mins if mins else '', cnt * per * mins if mins else ''])
    if e['focus']:
        add('안전지원', '안부확인', '방문 안부확인', '안전 확보', '가정 방문으로 안전과 건강 상태 확인', '생활지원사', '주', 2, 30)
        add('안전지원', '안부확인', '전화 안부확인', '안전 확보', '전화로 안부 확인', '생활지원사', '주', 1, 5)
        add('안전지원', '말벗', '지지, 격려, 공감', '정서적·사회적 고립감 감소', '방문 때 말벗 (방문 시간에 포함)', '생활지원사', '주', 2, 0)
        add('일상생활지원', '가사활동', '식사관리', '영양 상태 유지', '식사 준비와 반찬 정리', '생활지원사', '주', 2, 60)
        add('일상생활지원', '가사활동', '청소관리', '주거 위생 유지', '방과 부엌 청소, 빨래 정리', '생활지원사', '주', 2, 60)
    else:
        add('안전지원', '안부확인', '방문 안부확인', '안전 확보', '가정 방문으로 안전과 건강 상태 확인', '생활지원사', '주', 1, 45)
        add('안전지원', '안부확인', '전화 안부확인', '안전 확보', '전화로 안부 확인', '생활지원사', '주', 2, 5)
        add('안전지원', '말벗', '지지, 격려, 공감', '정서적·사회적 고립감 감소', '방문 때 말벗 (방문 시간에 포함)', '생활지원사', '주', 1, 0)
    add('안전지원', '정보제공', '사회·재난대응 정보제공', '위기 상황 대응능력 향상', '폭염, 한파 관련 정보 안내', '생활지원사', '월', 1, 10)
    if e['특화']: add('특화지원', '사례관리', '개별상담', '우울감 완화', '전담사회복지사의 개별상담과 개별프로그램', '전담복지사', '월', 2, 60)
    return r

# ---------- 6. 방문·전화 기록 ----------
VOICE = {
 'W-01': dict(op=['어르신 댁 다녀왔습니다.', '오늘 어르신 방문했습니다.', '어르신 평소처럼 잘 계셨습니다.'],
              meal={'보통': ['아침은 {m} 해서 드셨다고 합니다.', '식사는 {m}에 밥 한 그릇 드셨습니다.'], '많음': ['아침에 {m}에 밥 한 공기를 다 드셨다고 합니다.'], '소량': ['식사는 평소처럼 서너 숟갈 드셨습니다.']},
              act={'out': ['{o}에는 어제 다녀오셨다고 합니다.', '이번 주에도 {o}에 나가셨다고 합니다.'], 'in': ['낮에는 텔레비전을 보며 지내신다고 합니다.', '집 앞을 잠깐 걸으셨다고 합니다.']},
              med=['{d}은 챙겨 드신 것을 확인했습니다.', '{d}은 거르지 않고 드셨다고 합니다.'], cl=['특별한 것은 없었습니다.', '', '평소와 같으셨습니다.'],
              short=['어르신 평소와 같으셨습니다. 특이사항 없습니다.'], call=['전화드렸습니다. 잘 계신다고 하십니다. 점심은 드셨다고 합니다.', '전화로 안부 여쭸습니다. 별일 없다고 하십니다.', '통화했습니다. 목소리는 평소와 같으셨고 식사도 하셨다고 합니다.'],
              house='반찬 두 가지 만들어 냉장고에 넣어 드리고 방 청소했습니다.'),
 'W-02': dict(op=['어르신 다녀왔어요.', '오늘 방문했어요.', '잘 계세요.'],
              meal={'보통': ['아침은 {m} 드셨대요.', '{m}에 밥 드셨어요.'], '많음': ['{m}에 밥 한 공기 다 드셨대요.'], '소량': ['식사는 평소처럼 조금만 드셨어요.']},
              act={'out': ['{o} 다녀오셨대요.', '{o}에 나가셨어요.'], 'in': ['집에서 텔레비전 보고 계셨어요.', '낮에 잠깐 걸으셨대요.']},
              med=['{d} 드셨어요.', '{d} 잘 챙기세요.'], cl=['별일 없어요.', '', '평소랑 같아요.'],
              short=['평소랑 같아요. 별일 없었어요.'], call=['전화했어요. 잘 계신대요. 식사하셨대요.', '통화했어요. 별일 없으시대요.', '전화드렸어요. 목소리 좋으세요. 점심 드셨대요.'],
              house='반찬 만들어 드리고 청소했어요.'),
 'W-03': dict(op=['어르신 댁 갔다 왔는데요.', '오늘 가 보니까 잘 계시더라고요.', '어르신 방문했어요.'],
              meal={'보통': ['아침에 {m} 해서 드셨더라고요.', '{m}에 밥 드셨다고 하시더라고요.'], '많음': ['{m}에 밥을 한 공기 다 비우셨더라고요.'], '소량': ['식사는 늘 그렇듯 몇 숟갈만 드셨더라고요.']},
              act={'out': ['어제 {o} 갔다 오셨대요.', '{o}는 이번 주에도 나가셨더라고요.'], 'in': ['집에서 텔레비전 보고 계셨어요.', '마당에 잠깐 나와 계셨더라고요.']},
              med=['{d}도 드셨고요.', '{d}은 잘 챙겨 드시더라고요.'], cl=['별다른 건 없었어요.', '', '평소랑 똑같으세요.'],
              short=['어르신 평소랑 똑같으세요. 별일 없었어요.'], call=['전화드렸는데 잘 계신다고 하시더라고요. 점심도 드셨대요.', '통화했는데 별일 없다고 하세요.', '전화해 보니 목소리 괜찮으시더라고요. 식사하셨대요.'],
              house='반찬 두어 가지 해 드리고 방이랑 부엌 치워 드렸어요.'),
 'W-04': dict(op=['방문함.', '어르신 방문.', '방문 완료.'],
              meal={'보통': ['아침 {m} 드심.', '{m}에 밥 한 그릇 드심.'], '많음': ['{m}에 밥 한 공기 다 드심.'], '소량': ['식사는 평소처럼 소량.']},
              act={'out': ['{o} 다녀오심.', '이번 주 {o} 나가심.'], 'in': ['집에서 텔레비전 보심.', '집 앞 산책하심.']},
              med=['{d} 복용 확인.', '{d} 드심.'], cl=['특이사항 없음.', '', '평소와 같음.'],
              short=['평소와 같음. 특이사항 없음.'], call=['전화함. 잘 계심. 식사하심.', '통화함. 별일 없다고 하심.', '전화 안부 확인. 목소리 평소와 같음. 점심 드심.'],
              house='반찬 만들고 방 청소함.')}
VOICE = {w: VOICE[f] for w, f in FAMILY.items()}      # 말투 틀 네 가지를 돌려 써요
MENU = ['된장찌개', '미역국', '김치찌개', '계란찜', '시래깃국', '두부조림', '콩나물국', '고등어구이', '나물 반찬', '소고기뭇국']
MD = {'보통': '식사 양호', '많음': '식사 양호(한 공기)', '소량': '식사 소량(평소와 같음)'}

def pool_visit(e):
    v = VOICE[e['W']]; tag = e['base']
    if R.random() < .15:                        # 짧은 메모 (어르신마다 12주 중 2번 안팎)
        return '', R.choice(v['short']), '안부 확인. 특이사항 없음.'
    if tag == '보통' and R.random() < .08 and e['n'] != STEADY and e['유형'] == '안정형': tag = '많음'
    parts = [R.choice(v['op']), R.choice(v['meal'][tag]).format(m=R.choice(MENU))]; dr = ['안부 확인', MD[tag]]
    if R.random() < .75:
        if e['out']: parts.append(R.choice(v['act']['out']).format(o=e['out'])); dr.append('%s 이용' % e['out'])
        else: parts.append(R.choice(v['act']['in']))
    if R.random() < .6: parts.append(R.choice(v['med']).format(d=e['med'])); dr.append('복약 확인')
    if e['focus']: parts.append(v['house']); dr.append('식사관리·청소관리 제공')
    c = R.choice(v['cl'])
    if c: parts.append(c)
    return tag, ' '.join(parts), '. '.join(dr) + '.'

BUSY, OLDLOAD = {}, {d: 0 for d in DAYOFF}      # W-04 앞 5명(E-046 ~ E-050)의 기록
for r in _csv('방문기록_001-050.csv'):
    if r['기록자'] != 'W-04': continue
    a = dt.datetime.fromisoformat(r['일자'] + 'T' + r['시작시간']); b = dt.datetime.fromisoformat(r['일자'] + 'T' + r['종료시간'])
    BUSY.setdefault(a.date(), []).append((a, b))
    if r['방식'] == '방문' and r['주차'] == '1': OLDLOAD[(a.date() - W1).days] += int(r['소요분'])
def slot(W, t, dur, gap):
    # W-04만: 앞 5명의 기록과 겹치지 않는 가장 이른 시각 (방문은 앞뒤 gap분을 띄움)
    if W != 'W-04': return t
    moved = True
    while moved:
        moved = False
        for a, b in BUSY.get(t.date(), []):
            if t < b + dt.timedelta(minutes=gap) and a - dt.timedelta(minutes=gap) < t + dt.timedelta(minutes=dur): t = b + dt.timedelta(minutes=gap); moved = True
    return t
def records():
    # 생활지원사별 요일 배정: 일반 방문 1번(50분으로 셈), 중점 방문 2번(150분)
    out = []
    for W in sorted({e['W'] for e in E}):
        mine = [e for e in E if e['W'] == W]; load = dict(OLDLOAD) if W == 'W-04' else {d: 0 for d in DAYOFF}; vday = {}
        for e in [x for x in mine if x['n'] in FOCUS0]:
            ds = sorted(DAYOFF, key=lambda d: load[d])[:2]; vday[e['id']] = sorted(ds)
            for d in ds: load[d] += 150
        for e in [x for x in mine if x['n'] not in FOCUS0]:
            d = min(DAYOFF, key=lambda d: load[d]); vday[e['id']] = [d]; load[d] += 50
        cday = {}
        for e in mine:
            free = [d for d in DAYOFF if d not in vday[e['id']]]; R.shuffle(free)
            cday[e['id']] = sorted(free[:1 if e['n'] in FOCUS0 else 2])
        for wk in range(1, 13):
            for d in DAYOFF:
                date = W1 + dt.timedelta(days=7 * (wk - 1) + d)
                t = dt.datetime.combine(date, dt.time(9, 0))
                for e in mine:                                            # 전화 (09:00부터 5분씩)
                    if d in cday[e['id']]:
                        t = slot(W, t, 5, 0)
                        out.append(dict(e=e, wk=wk, date=date, kind='전화', st=t, en=t + dt.timedelta(minutes=5))); t += dt.timedelta(minutes=5)
                t = dt.datetime.combine(date, dt.time(10, 0))
                todays = [e for e in mine if d in vday[e['id']]]
                for e in sorted(todays, key=lambda x: x['n'] in FOCUS0):       # 방문 (10:00부터, 사이 15분)
                    dur = 150 if e['n'] in FOCUS0 else R.choice([40, 45, 45, 50])
                    t = slot(W, t, dur, 15)
                    out.append(dict(e=e, wk=wk, date=date, kind='방문', st=t, en=t + dt.timedelta(minutes=dur), first=d == vday[e['id']][0]))
                    t += dt.timedelta(minutes=dur + 15)
    def one(r, e):
        sp, wk = e['sp'], r['wk']; eid = e['id']; v = VOICE[e['W']]
        if e['n'] in GAP and GAP[e['n']][0] <= r['date'] <= GAP[e['n']][1]: return None
        if e['중지'] and r['date'] >= e['중지']['시작']: return None
        tag = memo = draft = ''; urgent = ''
        wkd = sp.get('weeks', {}).get(wk)
        if r['kind'] == '방문':
            if wkd and (r.get('first', True)):
                if wkd == 'SKIP': return None
                tag, memo, draft = wkd[:3]; urgent = wkd[3] if len(wkd) > 3 else ''
                if e['focus']: memo = memo + ' ' + v['house']; draft = draft + ' 식사관리·청소관리 제공.'
            elif e['focus'] and sp.get('weeks') and (wkd or (sp.get('from') and wk >= sp['from'])):    # 달라지는 주의 두 번째 방문: 평소 메모를 쓰지 않아요
                tag, memo, draft = '', v['op'][1] + ' ' + v['house'], '안부 확인. 식사관리·청소관리 제공.'
            else: tag, memo, draft = pool_visit(e)
            svc = '안전지원(방문 안부확인, 말벗), 일상생활지원(식사관리, 청소관리)' if e['focus'] else '안전지원(방문 안부확인, 말벗)'
        else:
            cw = sp.get('calls', {}).get(wk)
            if cw:
                if cw == 'SKIP': return None
                c = cw.pop(0) if isinstance(cw, list) and cw else None
                if c is None: memo, draft = R.choice(CALL_NEUTRAL[e['W']]), '전화 안부 확인.'
                else: tag, memo, draft = c
            elif sp.get('from') and wk >= sp['from']: memo, draft = R.choice(CALL_NEUTRAL[e['W']]), '전화 안부 확인.'
            else:
                memo = R.choice(v['call']); draft = '전화 안부 확인. 특이사항 없음.'
                tag = e['base'] if ('식사' in memo or '점심' in memo) else ''
                if e['base'] == '소량' and tag: memo = memo.replace('식사하셨', '식사는 평소처럼 조금 하셨').replace('점심은 드셨', '점심은 평소처럼 조금 드셨').replace('점심도 드셨', '점심은 평소처럼 조금 드셨').replace('점심 드', '점심은 조금 드').replace('식사하심', '식사는 평소처럼 소량').replace('식사도 하셨', '식사는 평소처럼 조금 하셨')
            svc = '안전지원(전화 안부확인)'
        return ([eid, e['W'], wk, r['date'].isoformat(), r['kind'], svc, r['st'].strftime('%H:%M'), r['en'].strftime('%H:%M'),
                     int((r['en'] - r['st']).total_seconds() // 60), memo, draft, tag, '', '', '', urgent])
    rows = []; byn = {x['n']: x for x in E}
    for r in out:
        e = r['e']
        if e['n'] in PAIRN:                      # 맞바꾼 자리: 난수는 예전 사람 몫만큼 쓰고(버림), 새 사람의 기록은 R2로 만들어요
            g = dict(e); g.update(e['ghost']); one(r, g)
            row = with_r2(one, r, byn[PAIRN[e['n']]])
        else: row = one(r, e)
        if row: rows.append(row)
    for eid, sp in SP.items():                     # 계획에 없던 전화와 긴급 방문
        for x in sp.get('extra', []):
            e = next(k for k in E if k['id'] == eid); st = dt.datetime.fromisoformat(x['st']); en = st + dt.timedelta(minutes=x['min'])
            rows.append([eid, e['W'], (st.date() - W1).days // 7 + 1, st.date().isoformat(), x.get('kind', '방문'), '안전지원(전화 안부확인)' if x.get('kind') == '전화' else '안전지원(방문 안부확인, 말벗)', st.strftime('%H:%M'), en.strftime('%H:%M'), x['min'], x['memo'], x['draft'], x.get('tag', ''), '', '', '', x.get('urgent', '예')])
    rows.sort(key=lambda r: (r[0], r[3], r[6]))
    return rows

# ---------- 7. 쓰기 ----------
def write(fn, head, rows):
    with open(os.path.join(HERE, fn), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(head); w.writerows(rows)

H_E = '사례번호 담당_생활지원사 담당_전담복지사 가명 성별 출생연도 나이 교육연수 시군구 행정동 행정기관코드 위도 경도 아파트명 가구유형 소득자격 대상자군 줄거리유형 줄거리 상담일시 상담장소 상담자 가족사항 사회참여 경제상태 주거환경 신체_고려사항 신체_상담기록 정신_고려사항 정신_상담기록 강점및자원 기타사항 주요욕구1 주요욕구2 주요욕구3 평소 특화지원 심화_조사일 심화_구분 심화_우울 심화_자살생각 심화_고독감 선정_총점 선정_사회 선정_신체 선정_정신 영역분류 종합의견 제공기간_시작 제공기간_종료 타서비스연계 담당_시작월 비상연락처_관계 비상연락처_번호 서비스_개시일 직전_재사정일 재사정_대체 마지막_모니터링일 서비스상태 중지_시작일 중지_예정기간 중지_사유 종결일 종결_사유 PHQ9_점수 PHQ9_검사일 MMSEDS_점수 MMSEDS_검사일 낙상진단_점수 낙상진단_검사일'.split()
re_, rs, rp, rg = [], [], [], []
for e in E:
    t = text(e); a, sc = e['a'], e['sc']; sm = e.get('심화'); st = e['중지'] or {}
    _rels = ['딸', '아들', '조카', '동생', '이웃']
    _r = None if e['n'] in GRAND or e['n'] in COHAB or e['n'] in DISAB or e.get('s2_0', a['S-2']) == '없음' else R.choice(_rels)     # 난수는 예전대로
    rel = '손자' if e['n'] in GRAND else '아들' if e['n'] in COHAB or e['n'] in DISAB else (_r or R2.choice(_rels)) if a['S-2'] != '없음' else '이웃'
    cls = '·'.join([grade(e['S'], 25, 12), grade(e['P'], 15, 5), grade(e['M'], 15, 6)])
    re_.append([e['id'], e['W'], 'S-01', e['가명'], e['성별'], 2026 - e['나이'], e['나이'], e['교육연수'], '달서구', e['행정동'], e['코드'], e['lat'], e['lon'], e['apt'], e['가구유형'], e['소득자격'],
                '중점돌봄군' if e['focus'] else '일반돌봄군', e['유형'], e['줄거리'], e['상담일'].isoformat() + ' ' + R.choice(['10:00', '11:00', '14:00', '15:00']), '어르신 댁', 'S-01',
                t['가족사항'], t['사회참여'], t['경제상태'], t['주거환경'], t['신체_고려사항'], t['신체_상담기록'], t['정신_고려사항'], t['정신_상담기록'], t['강점및자원'], t['기타사항'],
                t['욕구'][0], t['욕구'][1], t['욕구'][2], t['평소'], '예' if e['특화'] else '', iso(sm['일']) if sm else '', '사전' if sm else '', sm['우울'] if sm else '', sm['자살'] if sm else '', sm['고독'] if sm else '',
                e['S'] + e['P'] + e['M'], e['S'], e['P'], e['M'], cls, t['종합의견'], iso(e['시작']), iso(e['종료']), '의뢰 불필요 (계획 수립 시점 기준)', e['담당시작'], rel, '010-0000-%04d' % e['n'],
                iso(e['개시']), iso(e['재사정']), e['대체'], iso(e['모니터링']), e['상태'], iso(st.get('시작')), st.get('기간', ''), st.get('사유', ''), '', '',
                e['phq'], iso(e['phq일']), e['mm'], iso(e['mm일']), '', iso(e['낙상일'])])
    for k in ['S-%d' % i for i in range(1, 10)] + ['P-%d' % i for i in range(1, 8)] + ['M-%d' % i for i in range(1, 8)]:
        if k == 'S-1': ans, why = a[k], {'독거': '혼자 살고 있음', '동거_취약': '동거 가족이 있으나 부양을 기대하기 어려움 (취약 기준에 해당)', '동거_일반': '아들과 함께 살며 식사와 병원 동행을 아들이 챙김'}[a[k]]
        elif k == 'P-7': ans, why = ';'.join(a[k]), '정기적으로 치료받는 질병'
        elif k == 'M-7': ans, why = ';'.join(a[k]), '지난 1년간 겪은 일' if a[k] else '해당 없음'
        else: ans = a[k]; why = WHY[k].get(ans, '').format(out=e['out'] or '경로당')
        rs.append([e['id'], k, ans, sc[k], why])
    rp += plan(e)
    sp = e['sp']
    if sp.get('ev'): rg.append([e['id'], '어르신.줄거리', sp['ev'][1], sp['ev'][2], sp['ev'][0]])
    if e['특화']: rg.append([e['id'], '어르신.심화_우울/심화_자살생각/심화_고독감', '[가정]', '없음', '값의 범위는 생성규칙 5-6절 ③. 실제 점수 분포 자료 없음'])
    if e['n'] in GAP: rg.append([e['id'], '방문기록 2026-11-09 ~ 11-16 없음', '[설계]', '없음', 'B 요청 예시 3 (기록이 며칠 끊긴 분), 생성규칙 5-7절'])
    if e['n'] in REASSESS_SOON: rg.append([e['id'], '어르신.제공기간_종료', '[설계]', '없음', 'B 요청 예시 5 (재사정 임박), 생성규칙 5-7절'])
    rg.append([e['id'], '어르신.위도/경도/아파트명', '[가정]', '약함', ('실제 있는 아파트 단지의 이름과 좌표 (카카오맵·카카오 로컬 API, 2026-12-10 조회). 이 어르신이 그 단지에 산다는 것은 가상' if e['apt'] else '아파트가 아닌 집이라 약 100m 단위 지점만 적음 (카카오 API로 행정동 확인). 실제 집 위치가 아님')])
    if e['n'] == STEADY: rg.append([e['id'], '방문기록.식사량', '[설계]', '없음', 'B 요청 예시 2 (식사량이 계속 일정한 분), 생성규칙 5-7절'])
rr = records()
write('어르신_051-240.csv', H_E, re_)
write('선정조사_051-240.csv', ['사례번호', '문항', '응답', '점수', '이유'], rs)
write('제공계획_051-240.csv', ['사례번호', '대분류', '중분류', '소분류', '서비스목표', '상세내용', '제공자', '주기', '횟수', '1회_분', '월_분'], rp)
write('방문기록_051-240.csv', ['사례번호', '기록자', '주차', '일자', '방식', '서비스명', '시작시간', '종료시간', '소요분', '메모', '업무내용_초안', '식사량', '상태', '변화한점', '체크해야할점', '긴급'], rr)
write('근거_051-240.csv', ['사례번호', '항목', '꼬리표', '강도', '근거'], rg)
print('어르신', len(re_), '선정조사', len(rs), '제공계획', len(rp), '방문기록', len(rr), '근거', len(rg))
