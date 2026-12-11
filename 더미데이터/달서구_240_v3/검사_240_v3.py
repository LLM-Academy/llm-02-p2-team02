# -*- coding: utf-8 -*-
"""달서구 240명 v3 검사. 실행: python 검사_240_v3.py
앞부분은 v2 검사(69개)를 v3 표에 그대로 돌리고, 뒷부분은 글을 다시 쓰면서 바뀌면 안 되는 것과 새 글의 자세함을 봐요."""
import os, re, csv, sys
HERE = os.path.dirname(os.path.abspath(__file__)); V2 = os.path.join(HERE, '..', '달서구_240_v2')
src2 = open(os.path.join(V2, '검사_240_v2.py'), encoding='utf-8').read()
src2 = src2.replace("'점심' in v['메모'] and", "re.search('점심(?!(은|에는| 때는) ?(챙|거르|뭘|따뜻|일어))', v['메모']) and").replace("'재미가 없다' in v['메모']", "bool(re.search('재미(가|도)? ?없|재미있는 게 하나도 없', v['메모']))").replace('몇 숟갈|거의 그대로|반 넘게', '몇 숟갈|거의 그대로|(?<!절)반 넘게')
exec(compile(src2, '검사_240_v2.py', 'exec'))        # __file__ 이 v3 폴더라서 v3 표를 읽어요
print('--- v3: v2에서 바뀌면 안 되는 것')
rd2 = lambda n: rd(n + N, V2)
FREE = {'방문기록': {'메모', '업무내용_초안'}, '방문기록_기준일이후': {'메모', '업무내용_초안'}, '어르신': {'가족사항', '사회참여', '경제상태', '신체_상담기록', '정신_상담기록', '강점및자원', '기타사항', '종합의견'}}
for n in ('어르신', '선정조사', '제공계획', '방문기록', '방문기록_기준일이후', '근거', '정답'):
    a, b_ = rd2(n), rd(n + N); free = FREE.get(n, set())
    rep('v3-1 %s: 글 말고는 v2와 같음' % n, ['줄 수 %d/%d' % (len(a), len(b_))] * (len(a) != len(b_)) + [(x['사례번호'], c, x[c], y[c]) for x, y in zip(a, b_) for c in x if c not in free and x[c] != y[c]])
K = lambda v: (v['사례번호'], v['일자'], v['시작시간'])
old = {K(v): v for v in rd2('방문기록') + rd2('방문기록_기준일이후')}
MEALW = re.compile(r'(안 드|소량|거의 (안|못) 드|국물만|우유만|미음|숟갈|반 (그릇|공기)|(?<!따뜻)한 (그릇|공기)(?!가 모)|두 (그릇|공기))')
rep('v3-2 식사 낱말이 v2와 같음', [(K(v), sorted(set(m[0] for m in MEALW.findall(old[K(v)]['메모']))), sorted(set(m[0] for m in MEALW.findall(v['메모']))), v['메모']) for v in V if {m[0] for m in MEALW.findall(old[K(v)]['메모'])} != {m[0] for m in MEALW.findall(v['메모'])}])
URG = re.compile(r'넘어지|넘어져|넘어질|골절|입원|응급실|119|구급차|쓰러|의식이|숨을 못|숨이 차|숨쉬기|마비|가슴이 아프|일어나지도 못|오지 말라|방문을 거부|서비스를 거부|욕설|폭언|성희롱|위협|죽고 싶|살기 싫|사라지고')
rep('v3-3 위험한 말이 새로 들어감', [(K(v), URG.search(v['메모']).group(), v['메모']) for v in V if URG.search(v['메모']) and not URG.search(old[K(v)]['메모'])])
rep('v3-3 위험한 말이 빠짐', [(K(v), URG.search(old[K(v)]['메모']).group(), v['메모']) for v in V if URG.search(old[K(v)]['메모']) and not URG.search(v['메모'])])
rep('v3-4 안내문 문장이 그대로', [K(v) for v in V if v['방식'] == '방문' and ('안내문' in old[K(v)]['메모']) != ('안내문' in v['메모'])])
DRK = re.compile('식사관리|청소관리|정보제공|정보 안내')
rep('v3-5 초안의 서비스 이름이 그대로', [(K(v), old[K(v)]['업무내용_초안'], v['업무내용_초안']) for v in V if set(DRK.findall(old[K(v)]['업무내용_초안'])) - set(DRK.findall(v['업무내용_초안']))])
names = {x['가명'] for x in E}
rep('v3-6 이름·전화번호', [(K(v), v['메모']) for v in V if re.search(r'01\d-?\d{3,4}-?\d{4}', v['메모']) or any(len(n) >= 3 and n in v['메모'] for n in names)])
JOSA = re.compile(r'\{|\}|따옴표|(?<![가-힣])[SOIQ][가-힣]|따님가|아드님가|분가 |분와 |님와 |다다|다고고|이다고 하|[가-힣]+이다고|\.\.|  |"\s*"|다대요|다래요다|니다대|요요|다고대')
rep('v3-7 자리표시·조사·말투 변환 오류', [(K(v), JOSA.search(v['메모'] + ' ' + v['업무내용_초안']).group(), v['메모'], v['업무내용_초안']) for v in V if JOSA.search(v['메모'] + ' ' + v['업무내용_초안'])])
rep('v3-8 따옴표 짝', [(K(v), v['메모']) for v in V if v['메모'].count('"') % 2])
FM = lambda W: ['가', '나', '다', '라'][(int(W[2:]) - 1) % 4]
def wrong(v):
    f = FM(v['기록자']); t = re.sub('"[^"]*"', '""', v['메모']); L = [x.strip() for x in re.findall(r'[^.]+', t) if x.strip()]
    if f == '가': return [x for x in L if not re.search(r'(니다|습니까)$', x)]
    if f in '나다': return [x for x in L if not re.search(r'(요|지요|죠)$', x)]
    return [x for x in L if re.search(r'(니다|어요|아요|해요|대요|세요|더라고요)$', x)]
rep('v3-9 말투가 어르신 담당과 맞음', [(K(v), FM(v['기록자']), wrong(v)) for v in V if wrong(v)])
rep('v3-10 판단하는 말', [(K(v), v['메모']) for v in V if re.search('우울해 보|외로워 보|치매|의심됨|의심돼|인지가 떨어|기력이 떨어져 보|우울증', v['메모'])])
REL = [('남편', '남편'), ('아내', '아내')]
rep('v3-11 소개: 남편·아내', [(k, x['가족사항'][:60]) for k, x in e.items() if ('남편' in ' '.join(x[c] for c in FREE['어르신'])) and x['성별'] == '남' or ('아내' in ' '.join(x[c] for c in FREE['어르신']) and x['성별'] == '여')])
rep('v3-12 소개: 120자 이상 같은 말', [(c, m, n) for c in FREE['어르신'] for m, n in Counter(q for x in E for q in re.findall(r'"([^"]+)"', x[c])).items() if n > 1])
rep('v3-13 초안이 있음', [K(v) for v in V if not v['업무내용_초안'].strip() or not v['메모'].strip()])
rep('v3-14 기록 하나에 같은 문장 두 번', [(K(v), v['메모']) for v in V if (lambda L: len(L) != len(set(L)))([x.strip() for x in v['메모'].split('.') if len(x.strip()) > 8])])
print('\n--- 자세함 (v2 → v3)')
for m in ('방문', '전화'):
    a = [len(v['메모']) for v in old.values() if v['방식'] == m]; b_ = [len(v['메모']) for v in V if v['방식'] == m]
    print(m, '평균', round(sum(a) / len(a)), '→', round(sum(b_) / len(b_)), '| 40자 미만', sum(x < 40 for x in a), '→', sum(x < 40 for x in b_), '| 가장 긴', max(b_))
print('인용이 있는 기록', sum('"' in v['메모'] for v in old.values()), '→', sum('"' in v['메모'] for v in V), '| 다른 메모', len({v['메모'] for v in old.values()}), '→', len({v['메모'] for v in V}), '/', len(V))
c = Counter(x.strip() for v in V for x in re.findall(r'[^.]+\.', v['메모']) if len(x.strip()) > 18); print('가장 많이 되풀이된 문장', c.most_common(12))
print('\n모두 통과', ok, '걸림', bad)
