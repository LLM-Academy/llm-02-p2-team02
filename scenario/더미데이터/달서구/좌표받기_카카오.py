# -*- coding: utf-8 -*-
"""아파트_후보_카카오맵.csv의 주소를 카카오 로컬 API로 좌표(WGS84)와 행정동으로 바꿔요.
결과: 아파트_좌표_카카오.csv, 골목_좌표_카카오.csv (같은 폴더)
골목 좌표 = 아파트가 아닌 집(단독·다가구·연립)에 쓰는 약 100m 단위 지점. 그 동의 아파트 근처에 무작위로 찍고,
          카카오 API로 행정동이 맞는지 확인한 것만 남겨요. 실제 어느 집을 가리키지 않게 소수점 3자리로 반올림해요.

키: 카카오 REST API 키를 저장소 밖 파일에 한 줄로 넣어 두세요.
    기본 위치는 사용자 홈 폴더의 kakao_rest_key.txt 이고, 환경변수 KAKAO_REST_KEY가 있으면 그걸 먼저 써요.
    키를 이 저장소 안에 두거나 커밋하지 마세요 (공개 저장소예요).
실행: python 좌표받기_카카오.py
"""
import csv, json, os, random, sys, time, urllib.parse, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
KEYFILE = os.path.join(os.path.expanduser('~'), 'kakao_rest_key.txt')
API = 'https://dapi.kakao.com/v2/local/'

def key():
    k = os.environ.get('KAKAO_REST_KEY', '').strip()
    if not k and os.path.exists(KEYFILE):
        k = open(KEYFILE, encoding='utf-8-sig').read().strip()
    if not k:
        sys.exit('키가 없어요. ' + KEYFILE + ' 파일에 REST API 키를 한 줄로 넣어 주세요.')
    return k

def call(path, k, **params):
    req = urllib.request.Request(API + path + '?' + urllib.parse.urlencode(params), headers={'Authorization': 'KakaoAK ' + k})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit('카카오 API 오류 %s: %s' % (e.code, e.read().decode('utf-8', 'replace')[:300]))

def main():
    k = key()
    rows = list(csv.DictReader(open(os.path.join(HERE, '아파트_후보_카카오맵.csv'), encoding='utf-8-sig')))
    out = []
    for r in rows:
        how, x, y = '', '', ''
        for q in (r['도로명주소'], '대구 달서구 ' + r['지번']):          # 도로명주소 → 지번 순서로 주소 검색
            if not q.strip(): continue
            d = call('search/address.json', k, query=q).get('documents', [])
            if d: x, y, how = d[0]['x'], d[0]['y'], '주소 검색: ' + q; break
        if not x:                                                        # 주소로 안 나오면 이름으로 장소 검색
            d = call('search/keyword.json', k, query='대구 달서구 ' + r['이름']).get('documents', [])
            if d: x, y, how = d[0]['x'], d[0]['y'], '장소 검색: %s (%s)' % (d[0].get('place_name', ''), d[0].get('address_name', ''))
        hdong = hcode = ''
        if x:                                                            # 좌표 → 행정동 (region_type H)
            for g in call('geo/coord2regioncode.json', k, x=x, y=y).get('documents', []):
                if g.get('region_type') == 'H': hdong, hcode = g.get('region_3depth_name', ''), g.get('code', '')
        out.append([r['검색한_동'], r['이름'], r['도로명주소'], r['지번'], '%.6f' % float(y) if y else '', '%.6f' % float(x) if x else '', hdong, hcode, how or '못 찾음'])
        print(r['이름'], out[-1][4], out[-1][5], hdong, '|', how or '못 찾음')
        time.sleep(0.2)
    with open(os.path.join(HERE, '아파트_좌표_카카오.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(['검색한_동', '이름', '도로명주소', '지번', '위도', '경도', '행정동', '행정기관코드', '찾은_방법']); w.writerows(out)
    print('모두', len(out), '곳 / 못 찾은 곳', sum(1 for o in out if not o[4]))
    # 골목 단위 좌표: 동마다 12곳
    R = random.Random(20261212); alley = []
    for dong in sorted({o[6] for o in out if o[6]}):
        base = [(float(o[4]), float(o[5])) for o in out if o[6] == dong]; got = set(); tries = 0
        while len(got) < 12 and tries < 150:
            tries += 1; la, lo = R.choice(base)
            y, x = round(la + R.uniform(-.002, .002), 3), round(lo + R.uniform(-.002, .002), 3)
            if (y, x) in got: continue
            h = [g for g in call('geo/coord2regioncode.json', k, x=x, y=y).get('documents', []) if g.get('region_type') == 'H']
            time.sleep(0.1)
            if h and h[0].get('region_3depth_name') == dong: got.add((y, x)); alley.append([dong, '%.3f' % y, '%.3f' % x])
        print(dong, '골목 좌표', len(got), '곳 (시도', tries, '번)')
    with open(os.path.join(HERE, '골목_좌표_카카오.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(['행정동', '위도', '경도']); w.writerows(alley)

if __name__ == '__main__':
    main()
