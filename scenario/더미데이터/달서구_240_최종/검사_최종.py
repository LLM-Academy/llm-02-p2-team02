# -*- coding: utf-8 -*-
"""달서구 240명 최종본 검사.  실행: python 검사_최종.py   (먼저 python 고치기.py 를 돌려요)

다섯 가지를 봐요.
  가. 규칙 검사   — 재훈의 검사 프로그램(빌린_검사/, 고치지 않음)에서 규칙을 보는 부분을 최종본에 돌려요.
                    걸린 것이 아래 "예외"에 적힌 것과 똑같으면 '예외(일부러)'로, 아니면 '진짜 걸림'으로 봐요.
  나. 차이 검사   — 받은 통합본과 비교해서, 고치기로 한 어르신 말고는 한 글자도 안 바뀌었는지 봐요.
  다. 원문 대조   — 사업안내 112쪽 MMSE-DS 의뢰 점수 표와 240명 점수를 맞춰 봐요.
  라. 중지 뒤 기록 — 중지 시작일 뒤의 기록이 정말 보호자·병원 통화인지, 메모의 가족이 어르신 표와 맞는지 봐요.
결과는 화면과 검사결과.md 에 남겨요. 모든 사람과 이야기는 가상이에요.
"""
import csv, io, os, re, shutil, subprocess, sys, tempfile
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '받은_통합본'); LEND = os.path.join(HERE, '빌린_검사')
V1 = os.path.join(HERE, '..', '달서구')          # 해나의 1차 자료 (아파트·골목 좌표 목록을 여기서 읽어요)
N = '_001-240.csv'
NAMES = ['어르신', '선정조사', '제공계획', '방문기록', '방문기록_기준일이후', '정답', '근거']

# ------------------------------------------------------------------ 예외와 허락 목록
# 가. 규칙 검사에서 "일부러 한 것"이라 걸려도 되는 것. (검사 이름의 앞부분, 걸린 항목 그대로, 까닭)
예외 = [
    ('16-1 중지 뒤 기록 없음', ['2026-12-11'],
     'E-028 보호자(아들) 통화 1건. 어르신 방문이 아니라 보호자 통화라서 둘 수 있어요 (사업안내 53~54쪽 중지기간 모니터링, 생성규칙 검사 16-1 예외, B 요청 H-7-2)'),
    ('16-2 ③ 빈 날이 9일을 넘는 어르신 없음', ["('E-028', 15)"],
     'E-028은 11-25 입원 뒤 12-11 보호자 통화까지 기록이 없어요. 입원 중이라 생긴 빈 날이에요 (H-7-2)'),
    ('라 검사일이 개시 뒤·6개월 안·오늘까지', ["('E-019', 'MMSEDS_검사일', '2026-12-14')", "('E-241', 'PHQ9_검사일', '')", "('E-241', 'MMSEDS_검사일', '')", "('E-241', '낙상진단_검사일', '')"],
     '빌린 검사는 "오늘"을 통합본을 만든 날(2026-12-11)로 적어 두었어요. E-019 하반기 검사일 12-14는 그보다 늦지만 기준일(2026-12-15) 앞이고 방문 기록이 있는 날이에요 (H-7-6). E-241은 시작 직후라 검사 칸 세 개가 빈칸이에요 (채은 답 2026-12-14: 비워도 됨)'),
    ('16 횟수 = 계획', ["('E-140', 12, '방문', 0)", "('E-140', 12, '전화', 1)"]
        + [repr(('E-241', w, m, 0)) for w in range(1, 11) for m in ('방문', '전화')] + ["('E-241', 11, '전화', 0)", "('E-241', 12, '방문', 0)", "('E-241', 12, '전화', 0)"],
     'E-140은 12-11에 종결되어 12주차에는 계획된 방문·전화가 없어요. 전화 1건은 사후관리 안부 전화예요 (H-7-3). '
     'E-241은 12-14(11주차 마지막 날)에 서비스를 시작해서 그 앞 주에는 기록이 없고, 채은 요청대로 첫 기록 1건(12-14 방문)만 있어요 (H-7-4)'),
    ('15 제공기간 1년·12주 포함', ['E-241'], 'E-241은 12-14에 시작한 새 어르신이라 제공기간이 12주(9-29~)를 다 덮지 않아요. 1년 길이는 맞아요 (2026-12-14 ~ 2027-12-13) (H-7-4)'),
    ('33 사례번호', ['어르신', '선정', '계획', '기록', '근거'], '빌린 검사는 번호가 E-001~E-240인지 봐요. E-241을 더해서 다섯 표가 모두 걸려요 (H-7-4, 재훈 답: E-241로 넣기)'),
    ('마 개시·재사정·담당 시작', ['E-241'], 'E-241은 시작한 지 이틀이라 마지막_모니터링일이 빈칸이에요. 개시일·제공기간·담당 시작월·상담일의 앞뒤는 맞아요 (H-7-4)'),
    ('타 안정형에 나빠지는 말', [repr(('E-140', '2026-12-15', '종결 뒤 안부 전화 했어요. 요즘은 복지관에 안 나가신대요. "나가기가 귀찮아요" 하세요. 밥도 하루 한 끼만 드신대요.'))],
     '채은 요청 H-7-3: 안정형 1명을 사후관리로 바꾸고, 종결 뒤 안부 전화는 "평소와 달라진 이야기"로. 정답 표의 유형(안정형)은 종결 전 12주의 줄거리라 그대로 둬요'),
]
# 나. 받은 통합본과 달라도 되는 어르신 (표마다). 여기에 없는 어르신의 줄이 달라지면 걸려요.
바꿔도_되는_분 = {
    '어르신': {'E-019', 'E-140', 'E-241'},  # H-7-6 기억력검사 점수·검사일 / H-7-3 사후관리
    '근거': {'E-019', 'E-140', 'E-241'},    # H-7-6, H-7-3 근거 한 줄씩
    '방문기록': {'E-028', 'E-169', 'E-140', 'E-241'},  # H-7-2 보호자 통화 1건 / E-169 12-15 초안에 한 문장 / H-7-3 12-15 전화의 메모·초안
    '선정조사': {'E-241'}, '제공계획': {'E-241'}, '정답': {'E-241'},   # H-7-4 새 어르신
    '방문기록_기준일이후': {'E-140'},  # H-7-3 종결 뒤 기록 2건 지움 (이 파일은 DB·화면에 없음)
}
# 다. MMSE-DS 점수가 의뢰 점수 "미만"이어도 되는 분
MMSE_미만 = {'E-019'}            # H-7-6
# 사업안내 112쪽 "MMSE-DS 진단검사 의뢰 점수" (교육 0~3년, 4~6년, 7~12년, 13년 이상). 이 점수 미만이면 진단검사 의뢰.
CUT = {'60': {'남': [20, 24, 25, 26], '여': [19, 23, 25, 26]}, '70': {'남': [20, 23, 25, 26], '여': [18, 21, 25, 26]},
       '75': {'남': [20, 22, 25, 25], '여': [17, 21, 24, 26]}, '80': {'남': [18, 22, 24, 25], '여': [16, 20, 24, 26]}}

OUT = []
def say(*a):
    s = ' '.join(str(x) for x in a); print(s); OUT.append(s)
def rows(folder, name):
    txt = open(os.path.join(folder, name + N), 'rb').read().decode('utf-8-sig')
    r = list(csv.reader(io.StringIO(txt, newline='')))
    return r[0], r[1:]
real_bad = 0

# ------------------------------------------------------------------ 가. 규칙 검사
say('## 가. 규칙 검사 (재훈의 검사 프로그램을 최종본에 돌림)'); say('')
tmp = tempfile.mkdtemp(prefix='chk_')
try:
    root = os.path.join(tmp, '더미데이터'); shutil.copytree(os.path.join(LEND), tmp, dirs_exist_ok=True)
    os.makedirs(root, exist_ok=True)
    for d in ('달서구_240_v2', '달서구_240_v3', '달서구_240_통합본', '달서구_v2'): shutil.move(os.path.join(tmp, d), os.path.join(root, d))
    os.makedirs(os.path.join(root, '달서구'))
    for f in ('아파트_좌표_카카오.csv', '골목_좌표_카카오.csv'): shutil.copy(os.path.join(V1, f), os.path.join(root, '달서구', f))
    work = os.path.join(root, '달서구_240_통합본')
    for n in NAMES: shutil.copy(os.path.join(HERE, n + N), work)
    full = open(os.path.join(work, '검사_통합본.py'), encoding='utf-8').read()
    cut = "print('--- v3 검사"; assert cut in full
    open(os.path.join(work, '검사_규칙만.py'), 'w', encoding='utf-8').write(full.split(cut)[0])   # v3·합치기 전 자료와 "같은지" 보는 뒷부분은 뺌
    # 빌린 검사는 걸린 항목을 8개까지만 보여 줘요. 예외와 하나하나 맞춰 보려면 다 보여야 해서, 임시 사본에서만 "8개까지"를 풀어요 (검사 내용은 그대로).
    for dp, _, fs in os.walk(root):
        for f in fs:
            if f.endswith('.py'):
                fp = os.path.join(dp, f); t = open(fp, encoding='utf-8').read()
                if 'for x in l[:8]' in t: open(fp, 'w', encoding='utf-8').write(t.replace('for x in l[:8]', 'for x in l'))
    p = subprocess.run([sys.executable, '검사_규칙만.py'], cwd=work, capture_output=True, text=True, encoding='utf-8', env={**os.environ, 'PYTHONUTF8': '1'})
finally:
    shutil.rmtree(tmp, ignore_errors=True)
if p.returncode != 0:
    say('!! 재훈의 검사 프로그램이 끝까지 돌지 못했어요:'); say(p.stderr[-800:]); real_bad += 1
res = []                                    # (통과/걸림, 이름, 개수, [항목])
for line in p.stdout.split('\n'):
    m = re.match(r'^(통과|걸림) (.*?)\s*(\d*)$', line)
    if m and not line.startswith('통과 ' + '%d' % 0) and '| 기록' not in line: res.append([m.group(1), m.group(2), int(m.group(3) or 0), []])
    elif line.startswith('       ') and res: res[-1][3].append(line.strip())
n_pass = sum(1 for r in res if r[0] == '통과'); n_exc = 0
for st, name, cnt, items in res:
    if st != '걸림': continue
    ex = next((e for e in 예외 if name.startswith(e[0])), None)
    if ex and cnt == len(ex[1]) and sorted(items) == sorted(ex[1]):
        n_exc += 1; say('- 예외(일부러): **%s** — %s' % (name, ', '.join(items))); say('  - 까닭: ' + ex[2])
    else:
        real_bad += 1; say('- !! 진짜 걸림: **%s** %d건' % (name, cnt))
        for x in items: say('  - ' + x)
        if ex: say('  - (예외에 적힌 것과 달라요. 예외: %s)' % ex[1])
for e in 예외:
    if not any(r[0] == '걸림' and r[1].startswith(e[0]) for r in res): say('- 참고: 예외 "%s"는 이번에 걸리지 않았어요. 예외 목록에서 지워도 돼요.' % e[0])
say(''); say('검사 %d개: 통과 %d, 예외(일부러) %d, 진짜 걸림 %d' % (len(res), n_pass, n_exc, len(res) - n_pass - n_exc)); say('')

# ------------------------------------------------------------------ 나. 차이 검사
say('## 나. 차이 검사 (받은 통합본과 비교)'); say('')
for n in NAMES:
    h0, r0 = rows(SRC, n); h1, r1 = rows(HERE, n)
    if h0 != h1: real_bad += 1; say('- !! %s: 칸 이름이 달라졌어요' % n); continue
    c0, c1 = {}, {}
    for r in r0: c0[tuple(r)] = c0.get(tuple(r), 0) + 1
    for r in r1: c1[tuple(r)] = c1.get(tuple(r), 0) + 1
    gone = [k for k in c0 if c0[k] > c1.get(k, 0)]; new = [k for k in c1 if c1[k] > c0.get(k, 0)]
    who = sorted({k[0] for k in gone + new}); ok = set(who) <= 바꿔도_되는_분.get(n, set())
    # 그대로 남은 줄의 차례가 안 바뀌었는지
    keep0 = [tuple(r) for r in r0 if tuple(r) not in gone]; keep1 = [tuple(r) for r in r1 if tuple(r) not in new]
    order = keep0 == keep1
    if not ok or not order: real_bad += 1
    say('- %s%s: 받은 것 %d줄 → 최종 %d줄. 없어지거나 바뀐 줄 %d, 새 줄 %d%s%s' % ('' if ok and order else '!! ', n, len(r0), len(r1), len(gone), len(new),
        (' (' + ', '.join(who) + ')') if who else ' (한 글자도 같음)' if order else '', '' if ok else ' ← 허락 목록에 없는 어르신이 바뀜', ) + ('' if order else ' ← 남은 줄의 차례가 바뀜'))
    if n.startswith('방문기록'):       # 재훈 요청(2026-12-14): 이미 있는 기록의 날짜·시작시간은 그대로
        i = {c: h0.index(c) for c in ('사례번호', '일자', '시작시간')}; key = lambda r: (r[i['사례번호']], r[i['일자']], r[i['시작시간']])
        k0 = {key(r) for r in r0}; k1 = {key(r) for r in r1}; moved = [k for k in gone if key(k) in k1]
        say('  - 이미 있던 기록 가운데 지워진 것 %d건, 새로 생긴 것 %d건, 날짜·시작시간은 같은데 내용이 바뀐 것 %d건' % (len(k0 - k1), len(k1 - k0), len(moved)))
say('')

# ------------------------------------------------------------------ 다. 원문 대조
say('## 다. 원문 대조 (사업안내 112쪽 MMSE-DS 진단검사 의뢰 점수 표)'); say('')
h, r = rows(HERE, '어르신'); E = [dict(zip(h, x)) for x in r]; lo, eq, hi = [], [], []
검사_빈칸_되는_분 = {'E-241'}      # H-7-4 새로 시작한 분. 시작 직후라 검사를 아직 안 함 (채은 답 2026-12-14)
빈 = [e['사례번호'] for e in E if not e['MMSEDS_점수']]
for e in E:
    if not e['MMSEDS_점수']: continue
    a = int(e['나이']); y = int(e['교육연수']); c = CUT['60' if a < 70 else '70' if a < 75 else '75' if a < 80 else '80'][e['성별']][0 if y <= 3 else 1 if y <= 6 else 2 if y <= 12 else 3]
    s = int(e['MMSEDS_점수']); (lo if s < c else eq if s == c else hi).append('%s(%d점, 기준 %d점)' % (e['사례번호'], s, c))
okm = {x.split('(')[0] for x in lo} == MMSE_미만 and set(빈) == 검사_빈칸_되는_분
if not okm: real_bad += 1
say('- 표보다 높음 %d명, 표와 같음 %d명, 표 미만 %d명' % (len(hi), len(eq), len(lo)))
say('- %s미만인 분: %s (미만이어도 되는 분: %s)' % ('' if okm else '!! ', ', '.join(lo) or '없음', ', '.join(sorted(MMSE_미만))))
say('- 같은 분: ' + ', '.join(eq))
say('- %s점수가 빈칸인 분: %s (빈칸이어도 되는 분: %s)' % ('' if set(빈) == 검사_빈칸_되는_분 else '!! ', ', '.join(빈) or '없음', ', '.join(sorted(검사_빈칸_되는_분)))); say('')

# ------------------------------------------------------------------ 라. 중지 뒤 기록 검사
# 가.의 예외(16-1)는 날짜만 보고 통과시켜요. 그래서 그 기록이 정말 "보호자·병원과의 통화"인지 여기서 따로 봐요.
# (2026-12-14 검사를 시험하다 찾은 구멍: 그 기록을 "방문"으로 바꿔도, 가족을 틀리게 적어도 통과했어요)
say('## 라. 중지 뒤 기록 검사 (생성규칙 16-1 예외: 보호자·병원 통화만 둘 수 있음, 사업안내 53~54쪽)'); say('')
h, r = rows(HERE, '방문기록'); VV = [dict(zip(h, x)) for x in r]; EE = {e['사례번호']: e for e in E}
REL = {'아드님': '아들', '아들': '아들', '따님': '딸', '딸': '딸', '며느리': '며느리', '사위': '사위', '손자': '손자', '손녀': '손녀'}
late = [v for v in VV if EE[v['사례번호']]['중지_시작일'] and v['일자'] >= EE[v['사례번호']]['중지_시작일']]
badl = []
for v in late:
    e = EE[v['사례번호']]; why = []
    if v['방식'] != '전화': why.append('방식이 전화가 아님(%s)' % v['방식'])
    if '방문' in v['서비스명']: why.append('서비스명에 방문이 있음')
    said = {REL[w] for w in REL if w in v['메모']}
    if not said and not re.search('보호자|병원|간호사|의사', v['메모']): why.append('메모에 누구와 통화했는지 없음')
    wrong = [x for x in said if x not in e['가족사항'] and x != e['비상연락처_관계']]
    if wrong: why.append('메모의 가족(%s)이 가족사항·비상연락처(%s)에 없음' % (', '.join(wrong), e['비상연락처_관계']))
    if v['식사량'] or v['긴급']: why.append('식사량·긴급 칸이 채워져 있음')
    if why: badl.append('%s %s: %s' % (v['사례번호'], v['일자'], '; '.join(why)))
say('- 중지 뒤 기록 %d건: %s' % (len(late), ', '.join('%s %s %s' % (v['사례번호'], v['일자'], v['방식']) for v in late) or '없음'))
if badl:
    real_bad += 1
    for x in badl: say('- !! ' + x)
else: say('- 모두 보호자·병원 통화이고, 메모의 가족이 어르신 표와 맞아요')
say('')

# ------------------------------------------------------------------ 마. 서비스상태와 종결 뒤 기록
# 빌린 검사에는 서비스상태 값과 "종결 뒤 기록"을 보는 검사가 없어요 (16-1은 중지만 봄). 그래서 여기서 봐요.
say('## 마. 서비스상태와 사후관리 (채은 답 2026-12-14: 값은 "사후관리" 글자 그대로. 사업안내 59~60쪽)'); say('')
badm = []
for e in E:
    k = e['사례번호']; st = e['서비스상태']
    if st not in ('서비스중', '중지', '사후관리'): badm.append('%s 서비스상태 값이 낯설어요: "%s"' % (k, st))
    if (st == '사후관리') != bool(e['종결일']) or (st == '사후관리') != bool(e['종결_사유']): badm.append('%s 사후관리인데 종결일·사유가 없거나, 사후관리가 아닌데 있어요' % k)
    if st == '사후관리':
        if not ('2026-06-15' <= e['종결일'] <= '2026-12-15'): badm.append('%s 종결일이 기준일 전 6개월 밖이에요 (%s)' % (k, e['종결일']))
        post = [v for v in VV if v['사례번호'] == k and v['일자'] > e['종결일']]
        if len(post) != 1: badm.append('%s 종결 뒤 기록이 1건이 아니에요 (%d건)' % (k, len(post)))
        for v in post:
            if v['방식'] != '전화' or not v['업무내용_초안'].startswith('사후관리') or '종결' not in v['메모']: badm.append('%s %s 종결 뒤 기록이 사후관리 안부 전화로 읽히지 않아요' % (k, v['일자']))
        h2, r2 = rows(HERE, '방문기록_기준일이후'); n2 = sum(1 for x in r2 if x[h2.index('사례번호')] == k)
        if n2: badm.append('%s 기준일 뒤 파일에 정기 기록이 %d건 남아 있어요' % (k, n2))
sh = [e['사례번호'] for e in E if e['서비스상태'] == '사후관리']
say('- 사후관리인 분: %s' % (', '.join(sh) or '없음'))
if badm:
    real_bad += 1
    for x in badm: say('- !! ' + x)
else: say('- 서비스상태 값, 종결일·사유, 종결 뒤 기록(전화 1건)이 모두 맞아요')
say('')

say('## 결론'); say('')
say('**%s**' % ('진짜 걸린 것이 없어요.' if real_bad == 0 else '진짜 걸린 것이 %d가지 있어요. 위의 "!!" 줄을 보세요.' % real_bad))
open(os.path.join(HERE, '검사결과.md'), 'w', encoding='utf-8').write('# 최종본 검사 결과\n\n`검사_최종.py`가 만들어요. 손으로 고치지 마세요.\n\n' + '\n'.join(OUT) + '\n')
sys.exit(1 if real_bad else 0)
