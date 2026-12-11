# -*- coding: utf-8 -*-
"""달서구 240명 통합본 검사. 실행: python 검사_통합본.py
v2·v3 검사를 통합본 표에 그대로 돌리고, 합치면서 어긋나기 쉬운 곳을 더 봐요. 비교 기준은 팀원자료/ 와 달서구_240_v3 예요."""
import os, re, csv, sys, runpy
HERE = os.path.dirname(os.path.abspath(__file__)); V3D = os.path.join(HERE, '..', '달서구_240_v3'); TD = os.path.join(HERE, '팀원자료')
_8 = runpy.run_path(os.path.join(HERE, '재료', '바뀐_8명.py')); PAIR = _8['PAIR']; EIGHT = set(PAIR) | set(PAIR.values())
s2 = open(os.path.join(HERE, '..', '달서구_240_v2', '검사_240_v2.py'), encoding='utf-8').read(); s3 = open(os.path.join(V3D, '검사_240_v3.py'), encoding='utf-8').read()
def swap(s, a, b): assert a in s, a; return s.replace(a, b)
s2 = swap(s2, "v1 = {x['사례번호']: x for x in rd('어르신' + N, V1)}", "v1 = {x['사례번호']: x for x in rd('어르신' + N, TD)}"); s2 = swap(s2, '32 분포 = v1과 같음', '32 성별·나이·동·대상자군·담당 = 팀원 새 자료와 같음')
pre, post = s3.split("exec(compile(src2"); post = post.split('\n', 1)[1]
pre = pre.replace("src2 = open(os.path.join(V2, '검사_240_v2.py'), encoding='utf-8').read()", 'src2 = s2').replace('HERE = os.path', 'HERE = HERE or os.path', 1)
exec(pre); exec(compile(src2, '검사_240_v2.py', 'exec'))
head, rest = post.split('K = lambda v:', 1); tail = 'K = lambda v:' + rest            # head = v2와 글자까지 같은지(통합본에는 안 맞음) → 아래에서 다시 봄
print('--- v3 검사 (바뀐 8명은 v3에 짝이 없어서, 전후 비교는 232명만)')
FREE = {'어르신': {'가족사항', '사회참여', '경제상태', '신체_상담기록', '정신_상담기록', '강점및자원', '기타사항', '종합의견'}}
rd2 = lambda n: rd(n + N, V3D)
ALL = V; tail = swap(tail, "old = {K(v): v for v in rd2('방문기록') + rd2('방문기록_기준일이후')}", "old = {K(v): v for v in rd2('방문기록') + rd2('방문기록_기준일이후') if v['사례번호'] not in EIGHT}; old.update({K(v): v for v in V if v['사례번호'] in EIGHT})")
tail = tail.split("print('\\n--- 자세함")[0]
exec(compile(tail, '검사_240_v3.py', 'exec'))

print('--- 통합본: 팀원 자료와 v3가 제대로 합쳐졌는지')
T = lambda n: rd(n + N, TD); tE = {x['사례번호']: x for x in T('어르신')}; oE = {x['사례번호']: x for x in rd2('어르신')}; [runpy.run_path(os.path.join(HERE, '재료', '글_손질.py'))['fix_elder'](x) for x in oE.values()]; bE = {x['사례번호']: x for x in rd('어르신' + N, os.path.join(HERE, '..', '달서구'))}
rep('통-1 선정조사 응답·점수 = 팀원', [(a['사례번호'], a['문항'], c) for a, b_ in zip(T('선정조사'), S) for c in a if c != '이유' and a[c] != b_.get(c)] + [len(S)] * (len(S) != 5520))
rep('통-2 점수·등급 칸 = 팀원', [(k, c, e[k][c], tE[k][c]) for k in ids for c in ('대상자군', '선정_총점', '선정_사회', '선정_신체', '선정_정신', '영역분류') if e[k][c] != tE[k][c]])
def cls(k, drop=None):
    t = {c: sum(0 if q == drop else int(sc[k][q]['점수']) for q in sc[k] if q[0] == c) for c in 'SPM'}; s, p, m = t['S'] >= 12, t['P'], t['M'] >= 6
    return '중점돌봄군' if p >= 15 and (s or m) else '일반돌봄군' if s and (p >= 5 or m) else '-'
rep('통-3 팀원 규칙: S-1을 뺀 어느 한 문항이 0점이어도 돌봄군 유지', [(k, q, cls(k, q)) for k in ids for q in sc[k] if q != 'S-1' and cls(k, q) != e[k]['대상자군']])
was = {k: sum(0 for _ in ()) for k in ids}; bsc = defaultdict(dict)
for s in rd('선정조사' + N, os.path.join(HERE, '..', '달서구')): bsc[s['사례번호']][s['문항']] = s
cur = sc; sc = bsc; n_old = len({k for k in ids for q in bsc[k] if q != 'S-1' and cls(k, q) != bE[k]['대상자군']}); sc = cur
print('       (참고: 예전 팀원 자료·우리 v3에서는 이 규칙에 걸리는 어르신이 %d명)' % n_old)
rep('통-4 중점돌봄군·일반돌봄군 수 = 팀원', [] if Counter(x['대상자군'] for x in E) == Counter(x['대상자군'] for x in tE.values()) else [Counter(x['대상자군'] for x in E)])
FX = runpy.run_path(os.path.join(HERE, '재료', '글_손질.py'))['fix']; pv = {K(v): v for v in rd2('방문기록') + rd2('방문기록_기준일이후')}; nv = {K(v): v for v in V}
for v in pv.values(): FX(v)      # 알고 고친 글은 빼고 비교
rep('통-5 232명 기록: 시간·서비스·식사량 = v3', [(q, c) for q, v in pv.items() if q[0] not in EIGHT for c in v if c not in ('메모', '업무내용_초안') and (q not in nv or nv[q][c] != v[c])] + [q for q in nv if q[0] not in EIGHT and q not in pv])
teeth = {k for k in ids if sc[k]['P-2']['응답'] != '자립'}; new_t = {k for k in teeth if bsc[k]['P-2']['응답'] == '자립'}
rep('통-6 치아가 불편한 %d명(새로 %d명): 딱딱한 음식을 드심' % (len(teeth), len(new_t)), [(K(v), m.group(), v['메모']) for v in V if v['사례번호'] in teeth for m in [re.search('깍두기(?! 접시|는 안)|멸치(를 볶|볶음)|마늘종|장조림|총각무|알타리|오이무침|오이를 무|총각김치|무생채|오징어|진미채|우엉|연근|콩자반|도라지|깻잎지|밤 껍질|군밤|남은 밤|[^가-힣]밤을 |[^가-힣]엿을|꼬들|칼집|사과를 (한|깎)|[^가-힣]배를 (깎|껍|한)', v['메모'] + ' ' + v['업무내용_초안'])] if m])
rep('통-7 232명 중 글이 바뀐 기록은 치아가 불편한 어르신뿐 (재료/글_손질.py에 적은 것 빼고)', [q for q, v in pv.items() if q[0] not in EIGHT and (v['메모'], v['업무내용_초안']) != (nv[q]['메모'], nv[q]['업무내용_초안']) and q[0] not in teeth])
# 8명
rep('통-8 8명 날짜·시간 = 짝이 쓰던 자리', [(k, m) for a, b_ in PAIR.items() for k, p in ((a, b_), (b_, a)) for m in ('방문', '전화') if sorted((v['일자'], v['시작시간'], v['종료시간']) for v in V if v['사례번호'] == k and v['방식'] == m) != sorted((v['일자'], v['시작시간'], v['종료시간']) for v in pv.values() if v['사례번호'] == p and v['방식'] == m)])
rep('통-9 8명 제공계획 = 팀원 (서비스 이름만 우리 것)', [(k, sorted(p['소분류'] for p in P if p['사례번호'] == k), sum(p['사례번호'] == k for p in T('제공계획'))) for k in EIGHT if sum(p['사례번호'] == k for p in P) != sum(p['사례번호'] == k for p in T('제공계획'))])
rep('통-10 가사 서비스는 중점돌봄군 기록에만', [(K(v), v['서비스명']) for v in V if re.search('식사관리|청소관리', v['서비스명'] + v['업무내용_초안']) and e[v['사례번호']]['대상자군'] != '중점돌봄군'] + [K(v) for v in V if e[v['사례번호']]['대상자군'] == '일반돌봄군' and re.search('끓이고 .*드리고|청소해 드', v['메모'])])
DAY = {'E-084': '2026-11-12', 'E-139': '2026-11-19', 'E-226': '2026-11-26'}
rep('통-11 정답 날짜에 기록이 있음', [k for k in DAY if ty[k]['달라지기_시작한_날'] != DAY[k] or not any(v['사례번호'] == k and v['일자'] == DAY[k] for v in V)])
rep('통-12 새 이야기를 시작하기 전에는 나빠지는 말이 없음', [(K(v), v['메모']) for v in V if v['사례번호'] in DAY and v['일자'] < DAY[v['사례번호']] and re.search('발목|접질|틀니|어지|벤치|부딪|조금 남기|귀찮', v['메모'])])
rep('통-13 일반돌봄군이 된 4명에 중점돌봄군 때 이야기가 없음', [(K(v), v['메모']) for v in V if v['사례번호'] in PAIR.values() and re.search('지난번에 해 드린|어제 해 드린|끓여 드린', v['메모'])])
# 조사와 소개 글
def has(k, q): return sc[k][q]['응답'] not in ('아니오', '자립')
txt = {k: {c: e[k][c] for c in FREE['어르신'] | {'주거환경', '신체_고려사항'}} for k in ids}
rep('통-14 치아가 괜찮은데 소개에 딱딱한 음식이 어렵다고 함', [(k, e[k]['신체_상담기록']) for k in ids if not has(k, 'P-2') and re.search('딱딱한 음식을 먹기 어렵|이가 (약|시원찮)', txt[k]['신체_상담기록'])])
rep('통-15 소변 도움인데 소개에 없음', [(k, sc[k]['P-3']['응답'], e[k]['신체_상담기록']) for k in ids if has(k, 'P-3') and '소변' not in txt[k]['신체_상담기록']])
rep('통-16 소변이 괜찮은데 소개에 있음', [(k, e[k]['신체_상담기록']) for k in ids if not has(k, 'P-3') and re.search('소변을 참기 어|소변 때문', txt[k]['신체_상담기록'])])
rep('통-17 목욕', [(k, sc[k]['P-1']['응답'], e[k]['신체_상담기록'][:90]) for k in ids if has(k, 'P-1') != bool(re.search('목욕|씻', facts_ := re.sub('"[^"]*"', '', txt[k]['신체_상담기록'])))])
rep('통-18 추운 집(S-7) ↔ 주거환경', [(k, sc[k]['S-7']['응답'], e[k]['주거환경']) for k in ids if has(k, 'S-7') != bool(re.search('춥고|습기|습하', e[k]['주거환경']))])
rep('통-19 난방비(S-9)인데 주거환경에 난방이 양호', [(k, e[k]['주거환경']) for k in ids if has(k, 'S-9') and '난방 상태는 양호' in e[k]['주거환경']])
rep('통-20 232명 소개: 팀원이 안 바꾼 칸은 v3 그대로', [(k, c, oE[k][c][:60], e[k][c][:60]) for k in ids if k not in EIGHT for c in e[k] if tE[k][c] == bE[k][c] and e[k][c] != oE[k][c] and c not in ('주거환경', '정신_상담기록')])
rep('통-21 232명 소개: 팀원이 바꾼 칸의 사실이 들어감', [(k, c, tE[k][c], e[k][c]) for k in ids if k not in EIGHT for c in e[k] if tE[k][c] != bE[k][c] and c in ('신체_상담기록', '경제상태') and not set(re.findall('[가-힣]{2,}', re.sub('"[^"]*"', '', tE[k][c]).replace('당뇨으로', '당뇨로'))) <= set(re.findall('[가-힣]{2,}', re.sub('"[^"]*"', '', e[k][c])))])
rep('통-22 근거 표에 없는 사례번호·빠진 사람 없음', [k for k in EIGHT if not any(g['사례번호'] == k for g in G)])
print('\n8명 기록에서 위험한 말(사람이 확인):')
for v in V:
    if v['사례번호'] in EIGHT and URG.search(v['메모']): print('      ', K(v), URG.search(v['메모']).group(), '|', v['메모'])
print('\n--- 자세함 (v3 → 통합본)')
for m in ('방문', '전화'):
    a = [len(v['메모']) for v in pv.values() if v['방식'] == m]; b_ = [len(v['메모']) for v in V if v['방식'] == m]
    print(m, '평균', round(sum(a) / len(a)), '→', round(sum(b_) / len(b_)))
x8 = [v for v in V if v['사례번호'] in EIGHT]; print('8명 기록', len(x8), '평균 글자', round(sum(len(v['메모']) for v in x8) / len(x8)))
print('\n모두 통과', ok, '걸림', bad)
