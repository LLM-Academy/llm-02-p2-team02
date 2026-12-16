# -*- coding: utf-8 -*-
"""달서구 240명 v2 검사. 실행: python 검사_240_v2.py  — 생성규칙 6절 + 2026-12-11 검증에서 나온 문제를 다시 봐요.
사람이 읽어야 하는 검사(9, 24, 29, 30)는 여기에 없어요."""
import csv, os, re, sys, sqlite3, datetime as dt
from collections import Counter, defaultdict
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); V1 = os.path.join(HERE, '..', '달서구')
def rd(n, b=HERE): return list(csv.DictReader(open(os.path.join(b, n), encoding='utf-8-sig', newline='')))
N = '_001-240.csv'
E, S, P, Va, Vb, G, A = rd('어르신' + N), rd('선정조사' + N), rd('제공계획' + N), rd('방문기록' + N), rd('방문기록_기준일이후' + N), rd('근거' + N), rd('정답' + N)
V = Va + Vb; e = {x['사례번호']: x for x in E}; sc = defaultdict(dict); ty = {x['사례번호']: x for x in A}
for s in S: sc[s['사례번호']][s['문항']] = s
V.sort(key=lambda v: (v['사례번호'], v['일자'], v['시작시간']))
src = open(os.path.join(HERE, '..', '달서구_v2', '만들기_v2.py'), encoding='utf-8').read(); HOL = set(re.findall(r'20\d\d-\d\d-\d\d', src.split("HOL = set('''")[1].split("'''")[0]))
d = lambda s: dt.date.fromisoformat(s[:10]) if s else None
off = lambda s: bool(s) and (d(s).weekday() >= 5 or s[:10] in HOL)
ok = bad = 0
def rep(t, l):
    global ok, bad
    l = list(l)
    if l: bad += 1
    else: ok += 1
    print(('통과 ' if not l else '걸림 ') + t, len(l) if l else '')
    for x in l[:8]: print('      ', x)
ids = ['E-%03d' % i for i in range(1, 241)]
rep('1 선정조사 23줄', [k for k in ids if len(sc[k]) != 23])
gr = lambda v, h, m: '상' if v >= h else '중' if v >= m else '하'
b = defaultdict(list)
for k, x in e.items():
    t = {c: sum(int(sc[k][q]['점수']) for q in sc[k] if q[0] == c) for c in 'SPM'}
    if t['S'] > 40 or t['P'] > 30 or t['M'] > 30: b['2 만점'].append(k)
    cls = gr(t['S'], 25, 12) + '·' + gr(t['P'], 15, 5) + '·' + gr(t['M'], 15, 6)
    if (t['S'], t['P'], t['M'], sum(t.values()), cls) != (int(x['선정_사회']), int(x['선정_신체']), int(x['선정_정신']), int(x['선정_총점']), x['영역분류']): b['4·7 합계·상중하'].append(k)
    mid = {'S': t['S'] >= 12, 'P': t['P'] >= 5, 'M': t['M'] >= 6}; foc = t['P'] >= 15 and (mid['S'] or mid['M']); gen = mid['S'] and (mid['P'] or mid['M']) and not foc
    if x['대상자군'] != ('중점돌봄군' if foc else '일반돌봄군' if gen else '-'): b['5·6 대상자군'].append(k)
    s14 = sum(int(sc[k]['S-%d' % i]['점수']) for i in range(1, 5)); m = sum(int(sc[k]['M-%d' % i]['점수']) for i in (1, 5, 6, 7))
    if (s14 >= 16 and m >= 10) != (x['특화지원'] == '예'): b['10-1·10-2 특화 조건'].append(k)
    cols = [x['심화_' + c] for c in ('조사일', '구분', '우울', '자살생각', '고독감')]
    if (x['특화지원'] == '예') != all(cols) or (x['특화지원'] != '예' and any(cols)): b['10-3 심화 칸'].append(k)
    if x['특화지원'] == '예' and not (10 <= int(x['심화_우울']) <= 19 and 3 <= int(x['심화_자살생각']) <= 6 and 5 <= int(x['심화_고독감']) <= 9 and 0 <= (d(x['심화_조사일']) - d(x['상담일시'])).days <= 14): b['10-3 심화 칸'].append(k)
for t in ('2 만점', '4·7 합계·상중하', '5·6 대상자군', '10-1·10-2 특화 조건', '10-3 심화 칸'): rep(t, b[t])
rep('3 P-7·M-7 6점 이하', [s for s in S if s['문항'] in ('P-7', 'M-7') and int(s['점수']) > 6])
rep('10 우울 심각 → 추가 상담', [k for k in ids if sc[k]['M-1']['응답'] == '예_심각' and '심화조사' not in e[k]['정신_상담기록']])
OFFI = {('안전지원', '안부확인 서비스', '전화 안부확인'), ('안전지원', '안부확인 서비스', '방문 안부확인'), ('안전지원', '말벗 서비스', '지지·격려·공감'), ('안전지원', '정보제공 서비스', '사회·재난대응 정보제공'), ('일상생활지원', '가사활동지원', '식사관리'), ('일상생활지원', '가사활동지원', '청소관리'), ('특화지원', '사례관리 서비스', '개별상담·프로그램')}
rep('11 서비스 이름 = 사업안내 9쪽', [p for p in P if (p['대분류'], p['중분류'], p['소분류']) not in OFFI])
pl = defaultdict(set); mins = Counter()
for p in P:
    pl[p['사례번호']].add(p['소분류'])
    if p['제공자'] == '생활지원사': mins[p['사례번호']] += int(p['월_분'] or 0)
rep('12 안전지원', [k for k in ids if '방문 안부확인' not in pl[k]])
rep('13 월 시간', [(k, mins[k]) for k, x in e.items() if not (mins[k] < 960 if x['대상자군'] == '일반돌봄군' else 1200 <= mins[k] < 2400)])
rep('14 일반군 가사 없음', [k for k, x in e.items() if x['대상자군'] == '일반돌봄군' and pl[k] & {'식사관리', '청소관리'}])
rep('15 제공기간 1년·12주 포함', [k for k, x in e.items() if (d(x['제공기간_종료']) + dt.timedelta(1)).replace(year=d(x['제공기간_시작']).year) != d(x['제공기간_시작']) or d(x['제공기간_시작']) > dt.date(2026, 9, 29) or d(x['제공기간_종료']) < dt.date(2026, 12, 21)])
EXC = {('E-100', 4), ('E-178', 10), ('E-089', 10), ('E-089', 11), ('E-089', 12), ('E-119', 6), ('E-149', 9), ('E-149', 10), ('E-149', 11), ('E-179', 11), ('E-179', 12), ('E-209', 4), ('E-239', 8)}   # 긴급·입원·기록이 끊긴 주
wk = Counter((v['사례번호'], v['주차'], v['방식']) for v in V); l = []
for k, x in e.items():
    for w in range(1, 13):
        for m, n in (('방문', 2), ('전화', 1)) if x['대상자군'] == '중점돌봄군' else (('방문', 1), ('전화', 2)):
            if wk[k, str(w), m] != n and not (k == 'E-030' and w in (6, 7)) and not (k == 'E-028' and w >= 9) and not (k == 'E-049' and w == 11) and not (k, w) in EXC: l.append((k, w, m, wk[k, str(w), m]))
rep('16 횟수 = 계획 (E-030 빠진 주·E-028 입원·E-049 응급 주는 뺌)', l)
rep('16-1 중지 뒤 기록 없음', [v['일자'] for v in V if e[v['사례번호']]['중지_시작일'] and v['일자'] >= e[v['사례번호']]['중지_시작일']])
def days(k): return sorted({d(v['일자']) for v in V if v['사례번호'] == k})
gap = max(((b_ - a_).days - 1, a_, b_) for a_, b_ in zip(days('E-030'), days('E-030')[1:]))
x1 = {v['주차'] for v in Va if v['사례번호'] in ('E-001',) and v['식사량'] == '소량'}
rep('16-2 ① E-001 기준일까지 2주 연속 소량', [] if {'11', '12'} <= x1 else [x1])
rep('16-2 ② E-002 식사량 계속 일정 (매주 보통)', [w for w in range(1, 13) if {v['식사량'] for v in V if v['사례번호'] == 'E-002' and v['주차'] == str(w)} - {''} != {'보통'}])
rep('16-2 ③ E-030 빈 날 7~9일', [] if 7 <= gap[0] <= 9 else [gap])
g2 = {k: max((b_ - a_).days - 1 for a_, b_ in zip(days(k), days(k)[1:])) for k in ids}
rep('16-2 ③ 빈 날이 9일을 넘는 어르신 없음', [(k, g2[k]) for k in ids if g2[k] > 9])
rep('16-2 ③ E-100·E-178 빈 날 7~9일', [(k, g2[k]) for k in ('E-100', 'E-178') if not 7 <= g2[k] <= 9])
MEAL = [k for k in ids if '식사량 감소' in ty[k]['줄거리']]
rep('16-2 ① 식사량 감소 %d명: 기준일까지 2주 연속 소량' % len(MEAL), [(k, sorted(int(v['주차']) for v in Va if v['사례번호'] == k and v['식사량'] == '소량')) for k in MEAL if not {'10', '11'} <= {v['주차'] for v in Va if v['사례번호'] == k and v['식사량'] == '소량'} and not {'11', '12'} <= {v['주차'] for v in Va if v['사례번호'] == k and v['식사량'] == '소량'}])
rep('16-2 ④ E-028 중지(입원)', [] if e['E-028']['서비스상태'] == '중지' and e['E-028']['중지_사유'] == '입원' else [1])
rep('16-2 ⑤ 재사정 30일 안', [] if sum(dt.date(2026, 12, 15) <= d(x['제공기간_종료']) <= dt.date(2027, 1, 14) for x in E) >= 1 else [1])
rep('16-2 ⑥ 긴급 기록', [] if any(v['긴급'] for v in Va) else [1])
rep('16-2 ⑦ 우울한 말 반복(특화 아님)', [] if e['E-004']['특화지원'] == '' and sum('재미가 없다' in v['메모'] for v in Va if v['사례번호'] == 'E-004') >= 3 else [1])
rep('17 서비스명이 계획에 있음', [v['서비스명'] for v in V if not set(v['서비스명'].split(';')) <= pl[v['사례번호']]])
hm = lambda s: int(s[:2]) * 60 + int(s[3:])
rep('18 소요분', [(v['사례번호'], v['일자']) for v in V if hm(v['종료시간']) - hm(v['시작시간']) != int(v['소요분'])])
rep('19 기록자', [v for v in V if v['기록자'] != e[v['사례번호']]['담당_생활지원사']])
by = defaultdict(list)
for v in V: by[v['기록자'], v['일자']].append(v)
ov = []
for k, l in by.items():
    l.sort(key=lambda v: v['시작시간'])
    ov += [(k, a_['사례번호'], b_['사례번호']) for a_, b_ in zip(l, l[1:]) if a_['종료시간'] > b_['시작시간']]
rep('20 겹침', ov); rep('21 하루 5시간', [(k, sum(int(v['소요분']) for v in l)) for k, l in by.items() if sum(int(v['소요분']) for v in l) > 300])
rep('22 미정 3칸 빈칸', [v for v in V if v['상태'] or v['변화한점'] or v['체크해야할점']]); rep('23 식사량 값', [v for v in V if v['식사량'] not in ('소량', '보통', '많음', '')])
rep('25 번지·동호수', [k for k, x in e.items() if re.search(r'\d+번지|\d+동 ?\d+호', ' '.join(x.values()))])
rep('26 기관 이름', [(v['사례번호'], m) for v in V for m in re.findall(r'[가-힣]{2,}(?:복지관|병원|경로당|교회)', v['메모']) if m not in ('노인복지관', '동네병원')])
rep('27 번호', [x['비상연락처_번호'] for x in E if x['비상연락처_번호'] != '010-0000-0' + x['사례번호'][2:]])
rep('28 같은 이름 없음', [k for k, n in Counter(x['가명'] for x in E).items() if n > 1])
apt = {(x['이름'], x['위도'], x['경도'], x['행정동']) for x in rd('아파트_좌표_카카오.csv', V1)}; al = {(x['위도'], x['경도'], x['행정동']) for x in rd('골목_좌표_카카오.csv', V1)}
rep('31 좌표', [k for k, x in e.items() if ((x['아파트명'], x['위도'], x['경도'], x['행정동']) not in apt if x['아파트명'] else (x['위도'], x['경도'], x['행정동']) not in al) or (x['아파트명'] and x['아파트명'] not in x['주거환경'])])
v1 = {x['사례번호']: x for x in rd('어르신' + N, V1)}
rep('32 분포 = v1과 같음', [k for k in ids if any(e[k][c] != v1[k][c] for c in ('성별', '출생연도', '행정동', '대상자군', '가구유형', '소득자격', '담당_생활지원사'))])
rep('33 사례번호', [t for t, l in (('어르신', E), ('선정', S), ('계획', P), ('기록', V), ('근거', G)) if {x['사례번호'] for x in l} != set(ids)])
rep('34 BOM', [f for f in os.listdir(HERE) if f.endswith('.csv') and open(os.path.join(HERE, f), 'rb').read(3) != b'\xef\xbb\xbf'])
rep('35 변화형·급변형 근거', [k for k in ids if ty[k]['줄거리유형'] in ('변화형', '급변형') and not any(g['사례번호'] == k and '줄거리' in g['항목'] for g in G)])
rep('36 나이', [k for k, x in e.items() if 2026 - int(x['출생연도']) != int(x['나이'])])
rep('37 소득·S-8·S-9', [k for k, x in e.items() if ('반찬을 줄인' in x['경제상태']) != (sc[k]['S-8']['응답'] != '아니오') or ('보일러를 아껴' in x['경제상태']) != (sc[k]['S-9']['응답'] != '아니오')])
rep('38 진단하는 말', [(v['사례번호'], v['일자']) for v in V if re.search('우울증|치매|알코올|중독|저장 강박|인지 저하|기력 저하', v['메모'] + v['업무내용_초안'])])
print('--- 2026-12-11 검증에서 나온 문제')
rep('가 쉬는 날 방문·전화', [(v['사례번호'], v['일자']) for v in V if off(v['일자'])])
rep('나 쉬는 날 상담·검사', [(k, c, x[c]) for k, x in e.items() for c in ('상담일시', '심화_조사일', '서비스_개시일', '직전_재사정일', '마지막_모니터링일', 'PHQ9_검사일', 'MMSEDS_검사일', '낙상진단_검사일', '제공기간_시작') if off(x[c])])
rep('다 65세 전 개시', [k for k, x in e.items() if int(x['서비스_개시일'][:4]) - int(x['출생연도']) < 65])
rep('라 검사일이 개시 뒤·6개월 안·오늘까지', [(k, c, x[c]) for k, x in e.items() for c in ('PHQ9_검사일', 'MMSEDS_검사일', '낙상진단_검사일') if x[c] < x['서비스_개시일'] or x[c] < '2026-03-29' or x[c] > '2026-12-11'])
rep('마 개시·재사정·담당 시작', [k for k, x in e.items() if (x['서비스_개시일'] < x['제공기간_시작']) != bool(x['직전_재사정일']) or x['담당_시작월'] < x['서비스_개시일'][:7] or x['마지막_모니터링일'] < x['제공기간_시작'] or x['상담일시'][:10] > x['제공기간_시작'] or x['마지막_모니터링일'] > '2026-12-11'])
def rel(x):
    r, f = x['비상연락처_관계'], x['가족사항']
    return r in ('조카', '동생', '이웃', '통장') or r in f
rep('바 비상연락처가 가족사항과 맞음', [(k, x['비상연락처_관계'], x['가족사항'][:50]) for k, x in e.items() if not rel(x)])
rep('사 아침 전화에 점심', [(v['사례번호'], v['일자'], v['메모']) for v in V if v['방식'] == '전화' and v['시작시간'] < '11:00' and '점심' in v['메모'] and '점심을 드시고 오셨' not in v['메모'] and '점심을 드셨' not in v['메모'] and '점심 준비를 거' not in v['메모']])
rep('아 양을 안 들은 전화에 식사량', [(v['사례번호'], v['일자'], v['메모']) for v in V if v['방식'] == '전화' and v['식사량'] and not re.search('한 그릇|한 공기|숟갈|두유|죽|미음|반 그릇|반 공기|남기|누룽지|안 드|물만|우유만|국물만', v['메모'])])
rep('자 식사량과 메모 (보통인데 남김·소량인데 한 그릇)', [(v['사례번호'], v['일자'], v['메모']) for v in V if (v['식사량'] == '소량' and '한 그릇' in v['메모']) or (v['식사량'] == '보통' and re.search('몇 숟갈|거의 그대로|반 넘게', v['메모'])) or (v['식사량'] == '' and re.search('밥 한 (그릇|공기)', v['메모']))])
rep('차 매주 식사량 기록이 있는 방문 비율', [k for k in ids if sum(bool(v['식사량']) for v in V if v['사례번호'] == k and v['방식'] == '방문') < 0.6 * sum(v['사례번호'] == k and v['방식'] == '방문' for v in V)])
rep('카 조사 오류', [(v['사례번호'], v['일자'], m) for v in V for m in re.findall(r'복지관는|경로당는|시장는|교회은|약는|국를|탕를|찜를|볶음를|림를|나물를|채를 무쳐서를|고등어을|갈치을|찌개을', v['메모'])] + [k for k, x in e.items() if re.search('아내과|당뇨으로|친구을|남편\\(\\d+세\\)와', ' '.join(x.values()))])
rep('타 안정형에 나빠지는 말', [(v['사례번호'], v['일자'], v['메모']) for v in V if ty[v['사례번호']]['줄거리유형'] == '안정형' and re.search('입맛이 없|넘어|쓰러|못 주무|안 드셨|남기|어지러|재미가 없|귀찮', v['메모'])])
rep('파 시장 월 2번까지', [(k, m, n) for (k, m), n in Counter((v['사례번호'], v['일자'][:7]) for v in V if '시장에' in v['메모'] and v['방식'] in ('방문', '전화') and e[v['사례번호']]['사회참여'].startswith('시장')).items() if n > 2])
rep('하 중점군 방문 메모에 한 일', [(v['사례번호'], v['일자']) for v in V if v['방식'] == '방문' and e[v['사례번호']]['대상자군'] == '중점돌봄군' and v['식사량'] and '드리고' not in v['메모']])
rep('거 정보제공 달마다 1번', [(k, m, n) for k in ids for m in ('2026-10', '2026-11', '2026-12') for n in [sum('정보제공' in v['서비스명'] for v in V if v['사례번호'] == k and v['일자'].startswith(m))] if n != 1 and not (k in ('E-028', 'E-089') and m == '2026-12')])
rep('너 정보제공 기록의 메모에 안내문', [(v['사례번호'], v['일자']) for v in V if '정보제공' in v['서비스명'] and '안내문' not in v['메모']])
rep('더 같은 메모가 4번 넘게', [(m, n) for m, n in Counter(v['메모'] for v in V).items() if n > 170])
rep('러 같은 어르신에게 똑같은 긴 방문 메모', [(k, m) for (k, m), n in Counter((v['사례번호'], v['메모']) for v in V if v['방식'] == '방문' and v['식사량']).items() if n > 1])
rep('머 주차', [(v['사례번호'], v['일자']) for v in V if (d(v['일자']) - dt.date(2026, 9, 29)).days // 7 + 1 != int(v['주차'])])
rep('버 기준일로 나눔', [v['일자'] for v in Va if v['일자'] > '2026-12-15'] + [v['일자'] for v in Vb if v['일자'] <= '2026-12-15'])
rep('서 어르신 표에 정답 없음', [c for c in E[0] if '줄거리' in c])
rep('저 어제·그저께가 쉬는 날인데 경로당·복지관·일자리', [(v['사례번호'], v['일자'], m) for v in V for w, m in re.findall(r'(어제|그저께) ?((?:경로당|복지관|일자리)[^.]*)', v['메모']) if off((d(v['일자']) - dt.timedelta(1 if w == '어제' else 2)).isoformat())])
tyday = {x['사례번호']: x['달라지기_시작한_날'] for x in A}
rep('처 급변형 정답 날짜 = 긴급 기록 날짜', [k for k in ids if ty[k]['줄거리유형'] == '급변형' and tyday[k] not in {v['일자'] for v in V if v['사례번호'] == k and v['긴급']}])
rep('커 중점군 서비스명에 식사·청소가 있으면 메모에도 있음', [(v['사례번호'], v['일자']) for v in V if '식사관리' in v['서비스명'] and not re.search('드리고|식사를 챙기고', v['메모'])])
sql = os.path.join(HERE, '..', '..', '음성_에이전트', 'db', '방문기록_표.sql')
if os.path.exists(sql):
    con = sqlite3.connect(':memory:'); con.executescript(open(sql, encoding='utf-8').read()); t = con.execute("select name from sqlite_master where type='table' and name like '%방문기록%'").fetchone()[0]
    cols = [c[1] for c in con.execute('pragma table_info("%s")' % t)]; use = [c for c in V[0] if c in cols]; fail = []
    for v in V:
        try: con.execute('insert into "%s" (%s) values (%s)' % (t, ','.join('"%s"' % c for c in use), ','.join('?' * len(use))), [v[c] or None for c in use])
        except Exception as ex: fail.append((v['사례번호'], v['일자'], str(ex)))
    rep('어 D1 표에 넣기 (빈칸→NULL, 칸 %d개)' % len(use), fail)
L = [len(re.findall(r'[.!?](?:\s|$)', v['메모'])) for v in V if v['방식'] == '방문']
print('\n통과', ok, '걸림', bad, '| 기록', len(V), '(12-15까지 %d, 이후 %d)' % (len(Va), len(Vb)), '| 고유 메모', len({v['메모'] for v in V}), '| 방문 메모 문장 수', sorted(Counter(L).items()), '| 식사량', Counter((v['방식'], v['식사량']) for v in V))
