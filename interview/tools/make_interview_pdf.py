"""interview_guide.md의 질문지(2·3절)를 그대로 읽어 쉬운 말 안내와 함께 PDF로 만든다.
사용: python -I make_interview_pdf.py <interview_guide.md> <out.pdf> [생활지원사쪽 전담쪽 기록쪽]
"""
import re
import sys

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (KeepTogether, PageBreak, Paragraph, SimpleDocTemplate,
                                Spacer, Table, TableStyle)

src, out = sys.argv[1], sys.argv[2]
PAGES = dict(zip(['PAGE_LIFE', 'PAGE_MGR', 'PAGE_END'], sys.argv[3:6] or ['2~4', '5~7', '8']))
pdfmetrics.registerFont(TTFont('Malgun', 'C:/Windows/Fonts/malgun.ttf'))
pdfmetrics.registerFont(TTFont('MalgunBd', 'C:/Windows/Fonts/malgunbd.ttf'))

INK = colors.HexColor('#1f2328')
MUTED = colors.HexColor('#5b636e')
ACCENT = colors.HexColor('#1d5fa8')
MUST_BG = colors.HexColor('#fff4d6')
MUST_INK = colors.HexColor('#8a5a00')
LINE = colors.HexColor('#d0d7de')
BOX = colors.HexColor('#f3f6f9')


def st(name, size=10.5, font='Malgun', color=INK, lead=None, before=0, after=0, left=0):
    return ParagraphStyle(name, fontName=font, fontSize=size, leading=lead or size * 1.55,
                          textColor=color, spaceBefore=before, spaceAfter=after,
                          leftIndent=left, alignment=TA_LEFT, wordWrap='CJK')


S = {
    'title': st('title', 20, 'MalgunBd', after=2),
    'sub': st('sub', 10, color=MUTED, after=10),
    'h1': st('h1', 15, 'MalgunBd', ACCENT, before=4, after=6),
    'h2': st('h2', 12, 'MalgunBd', before=10, after=4),
    'group': st('group', 9.5, 'MalgunBd', MUTED, before=6, after=2),
    'body': st('body', 10.5, after=3),
    'bullet': st('bullet', 10.5, left=12, after=2),
    'q': st('q', 11, 'MalgunBd', after=2),
    'fu': st('fu', 10, color=MUTED, left=18, after=1),
    'script': st('script', 10.5, left=8, after=4),
    'small': st('small', 9, color=MUTED),
    'cell': st('cell', 9.5, lead=14),
    'cellb': st('cellb', 9.5, 'MalgunBd', lead=14),
}


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def boxed(flowables, bg=BOX):
    t = Table([[flowables]], colWidths=[170 * mm])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), bg),
                           ('BOX', (0, 0), (-1, -1), 0.5, LINE),
                           ('LEFTPADDING', (0, 0), (-1, -1), 8), ('RIGHTPADDING', (0, 0), (-1, -1), 8),
                           ('TOPPADDING', (0, 0), (-1, -1), 6), ('BOTTOMPADDING', (0, 0), (-1, -1), 6)]))
    return t


def table(rows, widths, head=True):
    rows = [[re.sub('PAGE_[A-Z]+', lambda m: PAGES[m.group(0)], c) for c in r] for r in rows]
    data = [[Paragraph(esc(c), S['cellb'] if (head and i == 0) else S['cell']) for c in r]
            for i, r in enumerate(rows)]
    t = Table(data, colWidths=[w * mm for w in widths], repeatRows=1 if head else 0)
    style = [('GRID', (0, 0), (-1, -1), 0.5, LINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
             ('LEFTPADDING', (0, 0), (-1, -1), 5), ('RIGHTPADDING', (0, 0), (-1, -1), 5)]
    if head:
        style.append(('BACKGROUND', (0, 0), (-1, 0), BOX))
    t.setStyle(TableStyle(style))
    return t


def bullets(items):
    return [Paragraph('• ' + esc(x), S['bullet']) for x in items]


def must_badge():
    return '<font name="MalgunBd" color="#8a5a00" backColor="#fff4d6"> 꼭 </font> '


# ---------- 질문지 파싱 (문구는 md 그대로) ----------
md = open(src, encoding='utf-8').read()


def section(start, end):
    a = md.index(start)
    b = md.index(end, a)
    return md[a:b]


def parse_sheet(text):
    """### 구간 / *소제목* / > 멘트 / **(★ )Xn.** 질문 / - ↳ 꼬리 / - (예시) / 일반 문장"""
    blocks = []
    for line in text.splitlines():
        line = line.rstrip()
        if line.startswith('### '):
            blocks.append(('h2', line[4:]))
        elif re.fullmatch(r'\*[^*].*\*', line):
            blocks.append(('group', line.strip('*')))
        elif line.startswith('>'):
            if line[1:].strip():
                if blocks and blocks[-1][0] == 'script':
                    blocks[-1][1].append(line[2:])
                else:
                    blocks.append(('script', [line[2:]]))
        elif m := re.match(r'^\*\*(★ )?([SM])(\d+)\.\*\* (.+)$', line):
            blocks.append(('q', (bool(m.group(1)), int(m.group(3)), m.group(4))))
        elif line.startswith('- ↳ '):
            blocks.append(('fu', line[4:]))
        elif line.startswith('- ※') and blocks and blocks[-1][0] == 'script':
            blocks[-1][1].append(('memo', line[2:]))  # 멘트 상자 안에 붙는 메모
        elif line.startswith(('- (', '- ※')):
            blocks.append(('note', line[2:]))
        elif line and not line.startswith(('|', '## ', '---')):
            blocks.append(('body', line))
    return blocks


def render_sheet(title, minutes, blocks, flow_rows):
    f = [Paragraph(esc(title), S['h1']),
         Paragraph(f'전체 {minutes}분 · 위에서부터 순서대로 읽어요', S['sub']),
         *([table([['구간', '시간', '무엇을 묻나']] + flow_rows, [45, 18, 107])] if flow_rows else []),
         Spacer(1, 4)]
    cur = []

    def flush():
        if cur:
            f.append(KeepTogether(list(cur)))
            cur.clear()

    for kind, val in blocks:
        if kind == 'h2':
            flush()
            name, _, t = val.partition(' · ')
            f.append(Paragraph(f'{esc(name)} <font color="#5b636e" size="10">· {esc(t)}</font>', S['h2']))
        elif kind == 'group':
            flush()
            f.append(Paragraph(esc(val), S['group']))
        elif kind == 'script':
            flush()
            label = [Paragraph('<font name="MalgunBd">이렇게 말해요</font>', S['small'])] if len(val) > 2 else []
            f.append(boxed(label
                           + [Paragraph(esc(x[1]), S['fu']) if isinstance(x, tuple) else
                              Paragraph(re.sub(r'\*\*(.+?)\*\*', r'<font name="MalgunBd">\1</font>', esc(x)),
                                        S['script']) for x in val]))
        elif kind == 'q':
            flush()
            must, n, text = val
            cur.append(Paragraph(f'{n}. ' + (must_badge() if must else '') + esc(text), S['q']))
        elif kind == 'fu':
            cur.append(Paragraph('└ 더 물어보기: ' + esc(val), S['fu']))
        elif kind == 'note':
            cur.append(Paragraph(esc(re.sub(r'(?<![A-Za-z])[SM](\d+)', lambda m: m.group(1) + '번', val)), S['fu']))
        elif kind == 'body':
            flush()
            f.append(Paragraph(esc(val), S['small']))
    flush()
    return f


SHORT = md.lstrip().startswith('# 15분')  # interview/interview_short_15min.md
if SHORT:
    life = parse_sheet(section('## 생활지원사 (15분)', '## 전담사회복지사 (15분)').split('\n', 1)[1])
    mgr = parse_sheet(md[md.index('## 전담사회복지사 (15분)'):].split('\n', 1)[1])
else:
    life = parse_sheet(section('### ① 도입·동의 · 3분', '## 3. 전담사회복지사 질문지'))
    mgr = parse_sheet(section('## 3. 전담사회복지사 질문지', '## 4. 인터뷰 뒤 기록').split('\n', 1)[1])

# ---------- 앞쪽 안내 (쉬운 말) ----------
story = [
    Paragraph('현장 인터뷰 질문지 (전화용)', S['title']),
    Paragraph('2026-12-09 · 인터뷰 담당 이재훈 · 노인맞춤돌봄 생활지원사 / 전담사회복지사', S['sub']),

    Paragraph('질문지 읽는 법', S['h2']),
    table([
        ['표시', '뜻'],
        ['꼭', '반드시 하는 질문이에요. 이것만 해도 시간이 맞아요.'],
        ['표시 없음', '시간이 남을 때 해요.'],
        ['└ 더 물어보기', '상대가 그 이야기를 했을 때만 이어서 물어요. 안 했으면 건너뛰어요.'],
        ['※ 회색 줄', '나만 보는 메모예요. 소리 내 읽지 않아요.'],
        ['이렇게 말해요', '소리 내 말하는 멘트예요. 구간이 바뀔 때 하는 "넘어가며" 한마디와 "끝맺음"도 이 상자에 있어요.'],
    ], [35, 135]),

    Paragraph('전화 순서', S['h2']),
    table([
        ['순서', '할 일'],
        ['통화 전', '조용한 곳, 이어폰, 이 질문지와 메모장 준비. 상대 직군 확인: 생활지원사면 PAGE_LIFE쪽, 전담사회복지사면 PAGE_MGR쪽. 끝나고 적을 것은 PAGE_END쪽.'],
        ['첫마디', '"지금 40분쯤 통화 괜찮으세요?" (전담사회복지사는 45분쯤) 짧다고 하시면 [꼭] 질문만 해요.'],
        ['도입', '질문지의 "이렇게 말해요"를 읽어요. 녹음 동의를 받은 뒤에 녹음을 시작하고 "지금부터 녹음할게요"라고 말해요.'],
        ['질문', '위에서부터 순서대로. 답이 없으면 3초 기다렸다가 "천천히 생각하셔도 돼요".'],
        ['끝', '질문지 맨 끝의 "끝맺음" 멘트를 말해요.'],
    ], [25, 145]),

    Paragraph('하지 말 것', S['h2']),
    *bullets([
        '우리 서비스, AI, 앱 아이디어 말하기 (끝난 뒤 물어보시면 그때 짧게만)',
        '"불편하셨겠네요"처럼 평가하는 맞장구 (맞장구는 "네", "그러셨군요" 정도로)',
        '상대가 말하지 않은 일을 있었다고 치고 묻기',
        '계약·근태 질문에서 기관이나 동료를 평가하게 하기 (사실만 물어요)',
        '"원래 지침은 ~ 아닌가요?" 하고 따지기',
        '서류나 화면을 사진으로 보내 달라고 하기 (개인정보가 섞여요)',
        '어르신 실명·주소·연락처·건강정보 받아 적기 (나오면 "○○ 어르신"으로)',
    ]),
    PageBreak(),
]

story += render_sheet('생활지원사 질문지', 40, life, [
    ['① 도입·동의', '3분', '인사, 녹음 동의'],
    ['② 워밍업', '2분', '경력, 맡은 어르신 수'],
    ['③ 하루 흐름', '17분', '어제 하루를 따라가며: 기록 방법 → 쓰는 앱 → 불편한 점'],
    ['④ 보고와 다른 서비스', '9분', '전담 선생님께 보고하는 방법 → 지역마다 다른 앱·정보'],
    ['⑤ 사람과 계약', '6분', '인수인계 → 사람이 빠질 때 (민감해서 뒤쪽)'],
    ['⑥ 마무리', '3분', '더 알아야 할 것, 다른 분 소개'],
])
story.append(PageBreak())
story += render_sheet('전담사회복지사 질문지', 45, mgr, [
    ['① 도입·동의', '3분', '인사, 녹음 동의'],
    ['② 워밍업', '2분', '경력, 함께 일하는 생활지원사 수'],
    ['③ 한 주 흐름', '18분', '지난주를 따라가며: 보고 받는 방법 → 기록 모으기 → 쓰는 앱'],
    ['④ 여러 곳의 정보', '7분', '다른 돌봄 서비스, 지역마다 다른 앱·DB'],
    ['⑤ 사람과 공백', '8분', '인수인계 → 사람이 빠질 때'],
    ['⑥ 불편한 점', '4분', '가장 오래 걸린 일'],
    ['⑦ 마무리', '3분', '더 알아야 할 것, 다른 분 소개'],
])
story.append(PageBreak())
story += [
    Paragraph('통화 끝나고 30분 안에 적을 것', S['h1']),
    table([
        ['칸', '적을 내용'],
        ['대상', '생활지원사 / 전담사회복지사, 경력, 지역(구 단위까지)'],
        ['주제별 핵심 발언', '주제마다 그대로 옮긴 말 1~2개'],
        ['숫자', '기록에 걸린 시간, 맡은 인원, 사람이 빠졌을 때 공백 일수 등'],
        ['따로 하는 방법', '시스템 밖에서 따로 하는 일 (메모, 엑셀, 메신저 등)'],
        ['예상과 다른 점', '팀이 짐작한 것과 다르게 나온 것'],
        ['시나리오에 쓸 사례', '시나리오 담당(지해나)에게 넘길 사례'],
    ], [40, 130]),
    Spacer(1, 6),
    Paragraph('적는 규칙', S['h2']),
    table([
        ['표시', '언제 쓰나'],
        ['"따옴표"', '그대로 받아 적었거나 녹음에서 옮긴 말'],
        ['[기억]', '끝나고 기억으로 보충한 말 (따옴표 없이)'],
        ['[해석]', '내 생각'],
    ], [35, 135]),
    Spacer(1, 6),
    Paragraph('녹음 파일', S['h2']),
    *bullets([
        '이재훈 기기에만 두고, 단톡방이나 공유 드라이브에 올리지 않아요.',
        '정리할 때 이름·주소·연락처·건강정보는 "○○"로 바꾸고, 팀에는 정리본만 공유해요.',
        '정리가 끝나면 원본을 지워요. 늦어도 12/17까지.',
    ]),
]

if SHORT:
    note = ('"40분은 어렵다"고 하실 때 쓰는 버전 · 질문 문구와 번호는 본 질문지와 같아요 · '
            '본 질문 4개(1개당 약 3분), 꼬리 질문은 1~2개만 · 마지막 소개 부탁은 꼭')
    story = [Paragraph('15분 짧은 질문지 · 생활지원사', S['title']), Paragraph(note, S['sub'])]
    story += render_sheet('', 15, life, None)[2:]
    story.append(PageBreak())
    story += [Paragraph('15분 짧은 질문지 · 전담사회복지사', S['title']), Paragraph(note, S['sub'])]
    story += render_sheet('', 15, mgr, None)[2:]


def footer(c, d):
    c.saveState()
    c.setFont('Malgun', 8)
    c.setFillColor(MUTED)
    c.drawString(20 * mm, 10 * mm, '현장 인터뷰 질문지 (전화용) · 내부용, 개인정보 적지 않기')
    c.drawRightString(190 * mm, 10 * mm, f'{d.page}쪽')
    c.restoreState()


doc = SimpleDocTemplate(out, pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm,
                        topMargin=16 * mm, bottomMargin=18 * mm,
                        title='현장 인터뷰 질문지 (전화용)', author='이재훈')
doc.build(story, onFirstPage=footer, onLaterPages=footer)
qs = sum(1 for k, _ in life + mgr if k == 'q')
fus = sum(1 for k, _ in life + mgr if k == 'fu')
print('questions', qs, 'followups', fus, '->', out)
