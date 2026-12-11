# -*- coding: utf-8 -*-
"""달서구 더미데이터 240명 v3: v2의 글을 더 자세하게 다시 쓴 것.
../달서구_240_v2 의 표를 읽어서 글(방문기록의 메모·업무내용_초안, 어르신 소개)만 바꿔요. 날짜·시간·식사량·긴급·점수·정답은 v2와 같아요.
재료/ 안의 이야기(ep_*), 나빠지는 분 기록(story_*), 소개(person_*)를 써요. 모두 가상의 이야기예요. 실행: python 만들기_240_v3.py
"""
import csv, glob, json, os, random, re, sys, datetime as dt
from collections import Counter, defaultdict
sys.stdout.reconfigure(encoding='utf-8'); sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); V2 = os.path.join(HERE, '..', '달서구_240_v2'); MAT = os.path.join(HERE, '재료')
R = random.Random(20261211); D = dt.date.fromisoformat
def rd(n): return list(csv.DictReader(open(os.path.join(V2, n + '_001-240.csv'), encoding='utf-8-sig', newline='')))
def js(p): return [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(MAT, p)))]
T = {n: rd(n) for n in ('어르신', '선정조사', '제공계획', '방문기록', '방문기록_기준일이후', '근거', '정답')}
HEAD = {n: list(x[0]) for n, x in T.items()}
E = {e['사례번호']: e for e in T['어르신']}; A = {a['사례번호']: a for a in T['정답']}
ans = defaultdict(dict)
for s in T['선정조사']: ans[s['사례번호']][s['문항']] = s['응답']
EP = [x for f in js('ep_*.json') for x in f]; STORY = {k: v for f in js('story_*.json') for k, v in f.items()}; PERSON = {k: v for f in js('person_*.json') for k, v in f.items()}; JONG = {k: v for f in js('jong*.json') for k, v in f.items()}
SEASON = [('새해|덕담|연하장', [9, 12]), ('동지', [12, 12]), ('새 ?달력|내년 달력', [10, 12]), ('김장', [8, 11]), ('메주', [8, 12]), ('잎이 거의|잎이 다 (졌|떨어)|앙상', [8, 12]), ('단풍|은행나무|물들', [5, 8]), ('야구', [1, 5]), ('홍시|곶감|감말랭이', [4, 9]), ('군고구마|호떡|붕어빵|귤', [5, 12]), ('독감|예방접종', [1, 6]), ('추석|송편', [1, 1]), ('크리스마스|성탄', [10, 12])]
TOPIC = re.compile('독감|예방접종|돋보기|리모컨|교통카드|은행나무|단풍|엽서|퍼즐|낱말|목도리|조끼|매트|문풍지|전기장판|가습기|검진|기초연금|바우처|안약|분리배출|라디오|달력|김장|메주|고양이|제라늄|선인장|화분|바둑|장기|붓글씨|서예|사진|일기|종이접기|종이학|영상통화|수세미|시계|알람|야구|씨름|퀴즈|연속극|트로트|노래|체조|족욕|지팡이|틀니|혈압|파스|보일러|전구|전등|수도|택배|우산|열쇠|지갑|장갑|양말|내복|신발|단추|이불|방석|반짇고리|메모|편지|결혼식|돌잔치|버스|공원|벤치|가로등|화재감지기|가스|된장|고추장|장아찌|나물|청국장|떡|차를|보리차|생강|모과|유자|감기약|물리치료|한의원|안과|치과|미용|이발|염색|스마트폰|휴대폰|윷|화투|그림|색칠')
def tidy(x):
    t = json.dumps(x, ensure_ascii=False)
    FIX = {'D-파스': [('파스를 한 장 붙여 드렸다', '파스 붙이시는 것을 거들어 드렸다'), ('파스를 한 장 대신 붙여 드렸다', '파스 붙이시는 것을 거들어 드렸다'), ('무릎에 파스를 붙여 드렸다', '파스 봉지를 뜯어 드렸다'), ('허리 뒤쪽에 파스를 붙여 드림', '파스 붙이시는 것을 거들어 드림'), ('무릎에도 파스를 붙여 드림', '파스 봉지를 뜯어 드림')],
           'D-전등': [('방 전등이 요즘 전보다 어둡다', '방 전등 갓에 먼지가 앉았다'), ('방 전등이 전보다 어둡다', '방 전등 갓을 닦은 지 오래됐다')], 'D-낱전화-수도': [('물이 시원하게 잘 나온다', '물이 시원하게 잘 내려간다')], 'E-경로당노래': [('교실에 다니기 시작하심', '교실 이야기를 들려주심')],
           'E-윷놀이': [('경로당에서 사탕을 받아 오심', '경로당 윷놀이 사탕 이야기를 하심'), ('이긴 편에서 내가', '우리 편에서 내가'), ('이긴 팀에서 내가', '우리 편에서 내가')], 'E-전화이웃방문': [('같이 하고 돌아갔다', '나누고 돌아갔다')], 'K-밤삶기': [('<한 되|두 되|세 되>', '<한 줌|두 줌|한 되>')],
           'K-손목시계': [('<줄이|유리가|버클이>', '<줄이|가죽줄이|버클이>')], 'K-낱전-도토리묵': [('<양념간장|김가루|참기름>에 찍어', '<양념간장|초간장|참기름장>에 찍어')], 'K-낱전-배': [('과일은 껍질째가 좋다', '밥 먹고 과일이 있어야 개운하다'), ('과일은 껍질째 먹는 게 좋다', '밥 먹고 과일이 있어야 개운하다')],
           'L-전화돌잔치초대': [('초대를 <', '소식을 <'), ('초대를 받으심', '소식을 들으심')], 'L-전화자녀안부': [('<주말에|명절에|다음 달에>', '<조만간|틈나는 대로|일이 끝나는 대로>')], 'M-감지기건전지': [('감지기가 제 할 일을 하는 것 같다', '이제 집이 조용하다')],
           'M-같이만들표': [('표에 넣을 것을 같이 정하기로 함', '표에 넣을 것을 생각해 두셨다고 하심'), ('같이 표를 만들어 벽에 붙이기로 함', '같이 표를 만들어 드림')], 'M-낱전화02-어깨돌리기': [('뒤로도 돌려 본다', '뒤로도 같이 돌린다')],
           'K-곶감': [('껍질을 깎아 접시에 담아 드렸다', '무른 것이 있는지 같이 골라 드렸다'), ('과일을 깎아 접시에 올려 드렸다', '무른 것이 있는지 하나씩 살펴 드렸다'), ('단감', '대봉'), ('달아서 하나씩 아껴 먹는다', '익으면 하나씩 아껴 먹을 거다'), ('맛이 달아서 잘 보냈다', '해마다 잊지 않고 보낸다')],
           'L-버스노선': [('버스 정류장 위치가 <한 정거장|두 정거장|세 정거장>만큼 달라졌다', '이제 바뀐 노선이 눈에 익었다'), ('정류장이 <한 정거장|두 정거장|세 정거장> 거리만큼 옮겨졌다', '이제 바뀐 버스도 탈 만하다')],
           'K-손맛자랑': [('이 내 <', '이 어르신의 <'), ('이 내가 하는 <', '이 어르신이 하시는 <')], 'L-전화시장소식': [('새로 단장했다고 들으셨다', '새로 단장한 것을 보고 오셨다'), ('새로 꾸몄다고 들으셨다', '새로 꾸민 것을 보고 오셨다')],
           'K-낱방-주전자': [('<주전자|전기포트|보온병>', '<주전자|큰 주전자|찻주전자>')], 'L-옛간식': [('얘기를 다시 하셨다', '얘기를 들려주셨다'), ('이야기를 또 하셨다', '이야기를 들려주셨다'), ('누룽지', '찐빵')], 'L-옛장날': [('얘기를 다시 하셨다', '얘기를 들려주셨다'), ('이야기를 또 하셨다', '이야기를 들려주셨다')],
           'K-낱전-호박엿': [('호박엿', '유자청')], 'K-낱방-도마': [('나무 도마가 칼에 좋다', '이 도마도 정이 들었다'), ('나무 도마가 칼에 낫다', '이 도마도 정이 들었다')], 'K-양말': [('세 켤레|네 켤레|다섯 켤레', '세 짝|네 짝|다섯 짝')], 'L-봉사단선물': [('켤레씩', '개씩')],
           'M-낱전화32-알람시계': [('<머리맡|탁자|서랍장> 위에', '<침대 옆|탁자 위|서랍장 위>에')], 'K-낱전-식혜': [('삭이는', '삭히는')], 'M-안약': [('<동네 안과|걸어서 가는 안과|버스 타는 안과>', '<동네 안과|시장 옆 안과|큰길 안과>')], 'M-낱방문01-발목번갈아': [('<오른발|왼발|두 발>을 번갈아', '발목을 <열 번|스무 번|서른 번>씩 번갈아')],
           'L-전화손자사진': [('<휴대전화|액자|냉장고> 앞에서', '<휴대전화로 보며|액자째 들고|꺼내 놓고>')], 'L-계단화분': [('아랫집', '옆집')], 'E-볕좋은창가': [('이 자리에서 하루를 보낸다', '이 자리가 제일 좋다'), ('이 자리에서 하루가 간다', '이 자리가 참 좋다')], 'D-교통카드': [('I카드 잔액을', 'I교통카드 잔액을')], 'D-건강검진': [('검진 받을 곳에 전화를 걸어 보셨다', '검진 예약을 전화로 하셨다'), ('검진 받을 곳에 직접 전화해 보셨다', '검진 예약을 직접 전화로 하셨다'), ('I카드 잔액을', 'I교통카드 잔액을')]}
    for a, b in FIX.get(x['이름'], []):
        if x['이름'] != 'L-옛간식' and a not in t: print('!! 재료에 없는 말', x['이름'], a)
        t = t.replace(a, b)
    for a, b in (('침 맞은 <무릎이|어깨가|허리가>', '침 맞은 <무릎이|오른쪽 무릎이|왼쪽 무릎이>'), ('<무릎|어깨|허리>', '<무릎|오른쪽 무릎|왼쪽 무릎>'), ('문풍지로|테이프로|수건으로', '문풍지로|테이프로|두꺼운 테이프로'), ('새 먹이 접시를 새로 채워 드림', '새 모이를 다시 담아 드림'), ('뭐가 어디 있는지 모르겠다', '정리를 한번 하고 싶었다'), ('챙겨 오셨다', '받아 두셨다'), ('달빛이 마당까지', '달빛이 방까지'), ('이웃에도 나눠 줘야겠다', '다음에 또 사야겠다'), ('이웃에 나눠 줘야겠다', '나눠 먹어도 되겠다'), ('<풍물패|노래자랑|윷놀이>', '<풍물패|노래패|악단>'), ('<성가대|바자회|찬양 모임>', '<바자회|성가대|찬양 모임>'), ('전과 같은 <종류|봉투|색깔>이다', '<종류가|봉투가|색깔이> 전과 같다'), ('치우기 귀찮다', '치우는 것도 일이다'), ('<전화로|엽서로|인편으로>', '<엽서로|전화로|인편으로>'), ('<전화로|엽서로|쪽지로>', '<엽서로|전화로|쪽지로>'), ('다음에 또 오라고 했다', '다음에 또 보자고 했다'), ('<채널이|소리가|버튼이>', '<채널이|음량이|버튼이>'), ('잘 말을 듣는다', '말을 잘 듣는다'), ('입에 물으니', '입에 넣으니'), ('잘 하셨다고', '잘하셨다고'), ('잘 하고 계신', '잘하고 계신'), ('이웃과 잠깐 나누고 가셨다고 함', '이웃이 잠깐 들렀다 갔다고 하심'), ('버튼이 작아서 어느 걸 눌러야 할지 모르겠다', '버튼이 작아서 눌러 달라고 하려 했다'), ('무릎에도 한 장 붙이고 싶다', '하던 대로 무릎에 한 장 붙이려 한다'), ('{자녀}와 ', '{자녀}과 '), ('물 넣기가 귀찮아도', '물 넣는 게 일이어도'), ('안내문이', '안내지가'), ('안내문을', '안내지를'), ('안내문은', '안내지는'), ('안내문으로', '안내지로'), ('안내문과', '안내지와'), ('안내문', '안내지'), ('점수 차가 벌어지니 재미가 없다', '점수 차가 벌어지니 김이 샌다'), ('절반 넘게', '절반쯤'), ('침이 넘어갔다', '군침이 돌았다'), ('끊고 나니 목이 아프다', '끊고 나니 귀가 뜨끈하다'), ('그때가 그립긴 하다', '그때 얘기는 밤새 한다'), ('팀이 못 하니 답답하다', '팀이 못 하니 속이 탄다'), ('손에 힘이 안 들어간다', '뚜껑이 야무지게도 닫혔다'), ('안경이 자꾸 어디 갔는지 찾는다', '안경 놓을 자리를 정해 두고 싶다'), ('어디에 뭐가 있는지 모르겠다', '언제 한번 정리하고 싶었다'), ('나머지 한 짝이 어디 갔나 싶다', '한 짝만 남아도 못 버린다'), ('글씨가 흐리게 보인다', '안경부터 닦아야겠다'), ('이제 놓치지 않는다', '보기 편하다'), ('자식들 오면 싸 보내야 한다', '오래 묵힐수록 맛있다'), ('시간을 몰라서 답답했다', '소리가 안 나니 이상하다')): t = t.replace(a, b)
    x = json.loads(t); txt = json.dumps(x['장면'], ensure_ascii=False); lo, hi = x.get('주') or [1, 12]
    for r, (a, b) in SEASON:
        if re.search(r, txt): lo, hi = max(lo, a), min(hi, b)
    if x['이름'] == 'K-반짇고리': x['조건'] = {**(x.get('조건') or {}), '성별': '여'}
    if x['이름'] in ('K-낱전-두부', 'K-대추차', 'K-생강청', 'K-감말랭이', 'K-낱전-보리차', 'K-낱전-배'): x['조건'] = {**(x.get('조건') or {}), '요리': True}
    if x['이름'] in ('D-안약', 'D-청소기', 'L-계단화분'): x['중점군'] = False
    if x['이름'] == 'E-전화길고양이': x['조건'] = {**(x.get('조건') or {}), '집': ['단독', '다가구', '연립']}
    x['주'] = [lo, hi]; x['화제'] = set(TOPIC.findall(x['이름'])) or set(TOPIC.findall(' '.join(' '.join(q['A']) for q in x['장면'][:1])))
    return x
SKIP = {'M-쌀나눔', 'M-김치나눔', 'M-응급안전기기', 'M-낱전화21-응급기기점검', 'M-낱방문09-응급기기자리', 'M-낱전화24-쌀포대', 'M-낱전화25-김치나눔', 'K-낱방-바지고무줄', 'E-연립이웃', 'E-단풍사진', 'E-종이접기', 'E-손주그림', 'E-전화손주목소리', 'L-손주자랑', 'L-방문손주선물', 'M-손자스트레칭'}      # 서비스 계획에 없는 나눔·기기
EP = [tidy(x) for x in EP if x['이름'] not in SKIP]
fam = lambda W: ['W-01', 'W-02', 'W-03', 'W-04'][(int(W[2:]) - 1) % 4]
QUIET = {a['사례번호'] for a in A.values() if a['줄거리'] == '원래 그런 분'}; BLUE = {k for k in E if ans[k]['M-1'] == '예_심각'}

# ---------- 말투 ----------
def batchim(w):
    c = ord(w[-1]) - 0xAC00
    return 0 <= c < 11172 and c % 28 != 0
def ida(t): return t.endswith('이다') and len(t) > 2 and batchim(t[:-2])          # '맛이다'처럼 이름씨+이다
from 입말_240 import spoken
def polite(k):                             # 손으로 쓴 기록 속 말씀이 있으면 그 말투를, 없으면 어르신마다 하나를 골라 늘 같게
    q = [x for kk, v in STORY.items() if kk.startswith(k + '|') for x in re.findall(r'"([^"]+)"', v[0])]
    y = [bool(re.search('(요|니다|까|세요|네요)[.?!]?$', x)) for x in q]
    import zlib
    return sum(y) * 2 >= len(y) if y else zlib.crc32(('말씀' + k).encode()) % 5 < 3
YO = [True]
def say(F, s, i):
    k, t = s[0], s[1:].strip().rstrip('.')
    if k == 'S' and not re.search('통화|전화로', t) and re.search('(들려주셨다|(이야기|얘기)를 (신나게 )?(해 주|하)셨다|고 하셨다|말씀하셨다|보여 주셨다|불러 주셨다|건네셨다|중이었다|고 계셨다|보이셨다|웃으셨다)$', t): k = 'O'
    if k == 'Q':
        q = '"%s"' % spoken(t, YO[0])
        return q + {'W-01': ['라고 하십니다.', '라고 하셨습니다.', ' 하십니다.'][i % 3], 'W-02': ['라고 하세요.', '라고 하셨어요.', ' 하세요.'][i % 3], 'W-03': ['라고 하시더라고요.', '라고 하세요.', ' 하시더라고요.'][i % 3], 'W-04': ['라고 하심.', ' 하심.'][i % 2]}[F]
    if k == 'S':
        if F == 'W-01': return (t[:-1] + '라' if ida(t) else t) + ['고 하십니다.', '고 합니다.'][i % 2]
        if F == 'W-02': return t[:-2] + '이래요.' if ida(t) else t[:-1] + '대요.'
        if F == 'W-03': return (t[:-1] + '라고 하세요.') if ida(t) else [t + '고 하시더라고요.', t[:-1] + '대요.', t + '고 하세요.'][i % 3]
        return (t[:-1] + '라' if ida(t) else t) + '고 하심.'
    if F == 'W-01': return t[:-1] + '습니다.' if batchim(t[:-1]) and not t.endswith('이다') else t[:-2] + chr(ord(t[-2]) + 17) + '니다.'
    if F in ('W-02', 'W-03'):
        if F == 'W-03' and k == 'O':
            if t.endswith('셨다'): return t[:-2] + '시더라고요.'
            if t.endswith('있었다'): return t[:-2] + '더라고요.'
            if t.endswith('했다'): return t[:-2] + '하더라고요.'
            return t[:-1] + '더라고요.'
        return t[:-1] + '어요.'
    if t.endswith('셨다'): return t[:-2] + '심.'
    if t.endswith('드렸다'): return t[:-3] + '드림.'
    if t.endswith('했다'): return t[:-2] + '함.'
    if t.endswith('었다') and (t.endswith('있었다') or t.endswith('없었다')): return t[:-2] + '음.'
    return t[:-1] + '음.'
def good(s): return s and s[0] in 'SOIQ' and s.rstrip('.').endswith('다')

# ---------- 어르신마다 맞는 조건 ----------
def kids(e, n):
    m = re.search(r'(아들과 딸|아들 \d명|딸 \d명)이 ([가-힣]+)(?: [가-힣]+)?에 (?:살며|살지만) (주 1~2회|한 달)', e['가족사항'])
    if not m: return ''
    who, wh, _ = m.groups(); wh = '북구' if '대구 북구' in e['가족사항'] else wh
    L = {'아들과 딸': ['아드님', '따님'], '아들 1명': ['아드님'], '딸 1명': ['따님'], '아들 2명': ['큰아드님', '작은아드님'], '딸 2명': ['큰따님', '작은따님']}.get(who)
    return '%s %s' % (wh, L[n % len(L)]) if L else ''
FE = {}
for k, e in E.items():
    a = ans[k]; f = e['가족사항']; n = int(k[2:]); out = next((o for o in ('경로당', '노인복지관', '교회', '시장') if e['사회참여'].startswith(o)), ''); h = e['주거환경']; fo = e['대상자군'] == '중점돌봄군'
    fa = set()
    if kids(e, n): fa.add('자녀')
    if '아내(' in f or '남편(' in f: fa.add('배우자')
    if '손자' in f: fa.add('손자')
    if '장애가 있는' in f: fa.add('장애아들')
    if '야간 근무' in f: fa.add('아들동거')
    FE[k] = {'병': [x for x in re.split('[;+]', a['P-7'])], '치아': a['P-2'] != '자립', '외출처': out, '외출': bool(out) and not fo, '가족': fa, '이웃': a['S-3'] in ('1~2회/주', '1~2회/월'),
             '집': '아파트' if e['아파트명'] else '연립' if h.startswith('연립') else '다가구' if h.startswith('다가구') else '단독', '난방': a['S-9'] != '아니오', '성별': e['성별'], '요리': a['S-6'] == '자립' and not fo, '독거': e['가구유형'] == '독거', '중점': fo,
             'kid': kids(e, n), 'sp': '남편분' if e['성별'] == '여' else '아내분'}
def fits(ep, k, w):
    f = FE[k]; c = ep.get('조건') or {}
    if f['중점'] and not ep.get('중점군'): return False
    lo, hi = ep.get('주') or [1, 12]
    if not lo <= w <= hi: return False
    for q, v in c.items():
        x = f.get(q); vs = v if isinstance(v, list) else [v]
        if q == '병':
            if not any(y in ans[k]['P-7'] for y in vs): return False
        elif q == '가족':
            if not any(y in x for y in vs): return False
        elif x not in vs: return False
    t = json.dumps(ep['장면'], ensure_ascii=False)
    if '시장에' in t and market[k]: return False
    if E[k]['교육연수'] == '0' and re.search('신문|낱말|십자말|책을|책이|책 |큰글씨|시집|소설|수필|일기|편지|엽서|붓글씨|서예|글귀|덕담|수첩|공책에', t): return False      # 학교를 안 다니신 분
    if '{자녀}' in t and not f['kid'] or '{배우자}' in t and '배우자' not in f['가족']: return False
    if k in BLUE and re.search('재미|웃|신이 나|즐겁', t): return False
    if (ans[k]['M-6'] != '아니오' or '잠을 깊이' in E[k]['정신_상담기록']) and re.search('잠을 잘|잘 주무|푹', t): return False
    if re.search('묻는 말|말수가 적', E[k]['평소']) and re.search('한참 이야기|농담|수다|웃으', t): return False
    return True
TOP = {x['이름']: i for i, x in enumerate(EP)}

# ---------- v2 메모를 조각으로 ----------
sys.path.insert(0, os.path.join(HERE, '..', '달서구_v2'))
import 메모재료_v2 as M
OPENS = {s for x in M.OPEN.values() for s in x} | {'어르신 댁에 다녀왔어요.'}; CLOSES = {s for x in M.CLOSE.values() for s in x if s}; SHORTS = {s for x in M.SHORT.values() for s in x}; CALLS = {s for x in M.CALLOPEN.values() for s in x}
MEAL = re.compile(r'그릇|공기|숟갈|드시던 만큼|죽을 데워'); MED = re.compile(r'약(은|도|을)? (거르지|챙겨|드셨)'); SVC = re.compile(r'식사를 챙기고|(국|찌개|죽|닭국|탕)(을|를) 끓이고.*드리고'); INFO = re.compile('안내문'); NOANS = re.compile('받지 않|안 받')
def cut(m): return re.findall(r'[^.]+\.', m.replace('방금 다녀왔는데요, 잘', '방금 다녀왔는데요, 잘'))
def parts(m):
    p = defaultdict(list)
    for i, s in enumerate(x.strip() for x in cut(m)):
        c = 'open' if i == 0 and (s in OPENS or s in CALLS) else 'info' if INFO.search(s) else 'svc' if SVC.search(s) else 'meal' if MEAL.search(s) else 'med' if MED.search(s) else 'close' if s in CLOSES else 'topic'
        p[c].append(s)
    return p
def dparts(d): return [x.strip() for x in re.split(r'\.\s*', d) if x.strip()]
KEEPD = re.compile(r'식사함|식사량|약.{0,8} 드셨다고 하심|복약 확인|제공$|정보 안내|정보제공')

# ---------- 기록 ----------
recs = T['방문기록'] + T['방문기록_기준일이후']; OLD = {id(r): (r['메모'], r['업무내용_초안']) for r in recs}
BYK = defaultdict(list)
for r in recs: BYK[r['사례번호']].append(r)
key = lambda r: '|'.join([r['사례번호'], r['일자'], r['시작시간']])
def window(k):
    a = A[k]; s = a['달라지기_시작한_날']
    if not s: return None
    s = D(s); t = a['줄거리유형']
    return s, D('2026-12-21') if t in ('변화형', '급변형') else s + dt.timedelta(28 if t == '회복형' else 27 if '태그' in a['줄거리'] else 6)
used = Counter(); seen = Counter(); mine = defaultdict(Counter); market = defaultdict(bool); topics = defaultdict(set); lastuse = defaultdict(dict); stat = Counter(); MISS = []
def slots(ep): return max([len(x.split('|')) for x in re.findall(r'<([^<>]+)>', json.dumps(ep['장면'], ensure_ascii=False))] or [1])
import zlib
def fill(s, k, name=''):
    h = zlib.crc32((k + name).encode())                       # 같은 어르신·같은 이야기면 늘 같은 순서의 것을 써요
    JO = {'이': '이가', '가': '이가', '을': '을를', '를': '을를', '은': '은는', '는': '은는', '과': '과와', '와': '과와', '로': '로', '으로': '로'}
    def one(m):
        L = m.group(1).split('|'); w = L[h % len(L)]; j = m.group(2) or ''
        if j and '가' <= w[-1] <= '힣' and not w.endswith('다'): j = ('으로' if batchim(w) and (ord(w[-1]) - 0xAC00) % 28 != 8 else '로') if JO[j] == '로' else JO[j][0 if batchim(w) else 1]
        return w + j
    s = re.sub(r'<([^<>]+)>(?:([이가을를은는과와]|으로|로)(?=[ ,]))?', one, s)
    return s.replace('{자녀}', FE[k]['kid']).replace('{배우자}', FE[k]['sp'])
def pick_text(ep, b, F, k):
    sc = ep['장면'][b]; c = [v for v in ('A', 'B') if sc.get(v)]
    v = min(c, key=lambda v: (used[ep['이름'], b, v, F], R.random())); used[ep['이름'], b, v, F] += 1
    return [fill(x, k, ep['이름']) for x in sc[v]], fill(sc['초안'], k, ep['이름'])
def choose(k, w, kind, multi, left):
    pool = [x for x in EP if x['장면'][0]['방식'] == kind and (len(x['장면']) > 1) == multi and fits(x, k, w) and mine[k][x['이름']] < 1 and not (x['화제'] & topics[k])] or [x for x in EP if x['장면'][0]['방식'] == kind and (len(x['장면']) > 1) == multi and fits(x, k, w) and mine[k][x['이름']] < (1 if multi else 2) and D('2026-09-29') + dt.timedelta(7 * w) > lastuse[k].get(x['이름'], D('2026-09-01')) + dt.timedelta(42) and not multi]
    if not pool: return None
    few = min(mine[k][x['이름']] for x in pool); pool = [x for x in pool if mine[k][x['이름']] == few]
    ws = [(3 if x.get('조건') else 1) / (1 + used['ep', x['이름'], fam(E[k]['담당_생활지원사'])]) ** 1.6 for x in pool]
    return R.choices(pool, weights=ws)[0]
def build(r, k, F, beat):
    visit = r['방식'] == '방문'; m, d = OLD[id(r)]; p = parts(m); body, dr = beat; i0 = R.randrange(6)
    tx = [say(F, s, i0 + i) for i, s in enumerate(body)]
    out = p['open'] + p['meal'] + tx + p['med'] + p['svc'] + p['info']
    if visit and p['close'] and sum(map(len, out)) < 110 and R.random() < .4: out += p['close'][:1]
    dp = dparts(d); keep = [x for x in dp[1:] if KEEPD.search(x)]; first = [x for x in keep if re.search('식사함|식사량', x)]; rest = [x for x in keep if x not in first]
    return ' '.join(out), '. '.join([dp[0]] + first + [dr.rstrip('.')] + rest) + '.'
order = list(E); R.shuffle(order)
for k in order:
    YO[0] = polite(k)          # 어르신마다 높임말(~해요) / 반말(~해) 하나로
    xs = sorted(BYK[k], key=lambda r: (r['일자'], r['시작시간'])); W = window(k); F = fam(E[k]['담당_생활지원사']); act = None; lastday = None; nshort = 0
    for r in xs:
        day = D(r['일자']); w = int(r['주차']); market[k] = sum('시장에' in q['메모'] for q in xs if q['일자'][:7] == r['일자'][:7] and (q is not r) and (q['일자'] < r['일자'] or key(q) in STORY)) + sum('시장에' in STORY[key(q)][0] for q in xs if key(q) in STORY and q['일자'][:7] == r['일자'][:7] and q['일자'] > r['일자']) >= 2; m, d = OLD[id(r)]; visit = r['방식'] == '방문'
        if key(r) in STORY:
            r['메모'], r['업무내용_초안'] = STORY[key(r)]; stat['이야기'] += 1; act = None; continue
        if r['긴급'] or (not visit and NOANS.search(m)): stat['그대로(긴급·부재중)'] += 1; act = None; continue
        if W and W[0] <= day <= W[1]: stat['그대로(이야기)'] += 1; MISS.append(key(r)); act = None; continue
        if k in QUIET: stat['그대로(원래 그런 분)'] += 1; continue
        if k == 'E-100' and r['일자'] == '2026-10-19' or k in ('E-030', 'E-178') and re.search('집을 비우|집에 오셨|댁에', m) or re.search('입원|퇴원|보호자', m): stat['그대로(다른 이야기)'] += 1; act = None; continue
        if act and (day - act[2]).days > 13: act = None
        short = m in SHORTS
        if not visit and len(m) < 45 and not act and not (E[k]['교육연수'] == '0' and re.search('일기|신문', m)) and not ('시장에' in m and market[k]) and R.random() < .16: stat['짧은 전화'] += 1; continue
        if short and (nshort == 0 or R.random() < .35): nshort += 1; stat['짧은 기록'] += 1; r['메모'] = m; continue
        beat = None; kind = r['방식']
        if act:
            ep, b, _ = act; n = next((j for j in range(b, len(ep['장면'])) if ep['장면'][j]['방식'] == kind), None)
            if n is not None and (kind == '방문' or n == b) and fits(ep, k, min(w, (ep.get('주') or [1, 12])[1])):
                beat = pick_text(ep, n, F, k); act = (ep, n + 1, day) if n + 1 < len(ep['장면']) else None; stat['이어지는 장면'] += 1
        if beat is None and visit:
            act = None; ep = choose(k, w, kind, R.random() < .86, 0) or choose(k, w, kind, False, 0) or choose(k, w, kind, True, 0)
            if ep:
                mine[k][ep['이름']] += 1; topics[k] |= ep['화제']; lastuse[k][ep['이름']] = day; used['ep', ep['이름'], F] += 1; beat = pick_text(ep, 0, F, k); stat['새 이야기'] += 1
                if len(ep['장면']) > 1: act = (ep, 1, day)
        if beat is None and not visit:
            ep = choose(k, w, kind, False, 0)
            if ep: mine[k][ep['이름']] += 1; topics[k] |= ep['화제']; lastuse[k][ep['이름']] = day; used['ep', ep['이름'], F] += 1; beat = pick_text(ep, 0, F, k); stat['낱개 전화'] += 1
        if beat is None: stat['v2 그대로'] += 1; continue
        if short: r['메모'], r['업무내용_초안'] = ' '.join([R.choice(sorted(x for x in M.OPEN[F] if x != '어르신 다녀왔어요.'))] + [say(F, s, i) for i, s in enumerate(beat[0])] + ([say(F, 'I식사를 챙기고 청소해 드렸다', 0)] if '식사를 챙기고' in m else [])), '안부 확인. ' + beat[1].rstrip('.') + '.' + (' 식사관리·청소관리 제공.' if '식사관리' in d else '')
        else: r['메모'], r['업무내용_초안'] = build(r, k, F, beat)

# ---------- 어르신 소개 ----------
def quote(t, q): return re.sub(r'\s*"[^"]*"라고 하심', '', t).strip() + (' "%s"라고 하심' % q.strip().strip('"') if q else '')
for k, e in E.items():
    p = PERSON.get(k)
    if not p: continue
    yo = polite(k)
    p = {a: ' '.join(spoken(x, yo) + '.' if x.rstrip('.').endswith('다') else x for x in re.split(r'(?<=[.?!]) ', b)) if a.endswith('말') else b for a, b in p.items()}
    for h, c in (('가족사항', '가족말'), ('사회참여', '사회말'), ('경제상태', '경제말'), ('신체_상담기록', '신체말'), ('정신_상담기록', '정신말')): e[h] = quote(e[h], p[c])
    st = quote(e['강점및자원'], '').rstrip('.') + '. ' + p['강점'].rstrip('.') + '.'; e['강점및자원'] = quote(st, p['강점말'])
    b = e['기타사항'].rstrip('.'); b = b.replace('상담에 협조적임', '상담에 협조적임. ' + p['기타'].rstrip('.'), 1); e['기타사항'] = b + '.'
    e['종합의견'] = e['종합의견'].rstrip('.') + '. ' + JONG.get(k, p['종합']).rstrip('.')

INFO = {'가스와 전기 안전 안내문을 읽어 드': ['가스와 전기 안전 안내문을 같이 읽어 드', '가스와 전기 안전 안내문을 소리 내어 읽어 드', '가스와 전기 안전 안내문을 짚어 가며 읽어 드'], '추위에 대비하는 안내문을 드': ['추위에 대비하는 안내문을 현관에 붙여 드', '추위에 대비하는 안내문을 한 장 드', '추위에 대비하는 안내문을 읽어 드'], '한파 안내문을 드': ['한파 안내문을 같이 읽어 드', '한파 안내문을 한 장 드', '한파 안내문을 냉장고 옆에 붙여 드']}
for r in recs:
    for a, L in INFO.items():
        h = zlib.crc32((r['사례번호'] + r['일자']).encode()) % 4
        if h and key(r) not in STORY: r['메모'] = re.sub(a + '(?=림|렸)', L[h - 1], r['메모'])
try: from 손질_240_v3 import HANDFIX
except ImportError: HANDFIX = []
for k, d, a, b in HANDFIX:
    rr = [r for r in BYK[k] if r['일자'] == d and a in r['메모'] + r['업무내용_초안']]
    if not rr: print('!! 손으로 고칠 문장이 없음', k, d, a)
    for r in rr: r['메모'] = r['메모'].replace(a, b); r['업무내용_초안'] = r['업무내용_초안'].replace(a, b)
for n, rows in T.items():
    with open(os.path.join(HERE, n + '_001-240.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, HEAD[n]); w.writeheader(); w.writerows(rows)
L = {m: [len(r['메모']) for r in recs if r['방식'] == m] for m in ('방문', '전화')}
print(dict(stat)); print('고유 메모', len({r['메모'] for r in recs}), '/', len(recs), {m: round(sum(x) / len(x)) for m, x in L.items()}, '안 쓴 이야기', [x['이름'] for x in EP if not any(used['ep', x['이름'], f] for f in ('W-01', 'W-02', 'W-03', 'W-04'))][:20], '재료 없는 이야기 기록', len(MISS))
