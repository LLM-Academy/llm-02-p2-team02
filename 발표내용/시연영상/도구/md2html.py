import re,sys,html
src,dst=sys.argv[1],sys.argv[2]
L=open(src,encoding='utf-8').read().split('\n')
def inl(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'`([^`]+)`',r'<code>\1</code>',t)
    t=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',t)
    return t.replace('⚠','<span class="warn">⚠</span>')
out=[];i=0;title='문서'
while i<len(L):
    s=L[i]
    if not s.strip(): i+=1; continue
    m=re.match(r'(#{1,4}) (.*)',s)
    if m:
        n=len(m.group(1)); 
        if n==1: title=m.group(2)
        out.append(f'<h{n}>{inl(m.group(2))}</h{n}>'); i+=1; continue
    if s.startswith('|'):
        rows=[]
        while i<len(L) and L[i].startswith('|'): rows.append(L[i]); i+=1
        cells=lambda r:[c.strip() for c in r.strip().strip('|').split('|')]
        h=cells(rows[0]); body=[cells(r) for r in rows[2:]]
        out.append('<div class="tw"><table><thead><tr>'+''.join(f'<th>{inl(c)}</th>' for c in h)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{inl(c)}</td>' for c in r)+'</tr>' for r in body)+'</tbody></table></div>'); continue
    if s.startswith('>'):
        b=[]
        while i<len(L) and L[i].startswith('>'): b.append(L[i][1:].strip()); i+=1
        items=[];ol=[]
        for x in b:
            mm=re.match(r'(\d+)\. (.*)',x)
            if mm: ol.append(inl(mm.group(2)))
            elif x: items.append(inl(x))
        cls='note warnbox' if any('⚠' in x for x in b) else 'note'
        out.append(f'<div class="{cls}">'+''.join(f'<p>{x}</p>' for x in items)+(('<ol>'+''.join(f'<li>{x}</li>' for x in ol)+'</ol>') if ol else '')+'</div>'); continue
    if re.match(r'\s*(- |\d+\. )',s):
        tag='ol' if re.match(r'\s*\d+\. ',s) else 'ul'; items=[]
        while i<len(L) and re.match(r'\s*(- |\d+\. )',L[i]):
            x=L[i]; sub=x.startswith('  ')
            t=re.sub(r'^\s*(- \[ \] |- |\d+\. )','',x); chk=x.strip().startswith('- [ ]')
            t=('☐ ' if chk else '')+t
            if sub and items: items[-1]+= '<ul><li>'+inl(t)+'</li></ul>'
            else: items.append(inl(t))
            i+=1
        out.append(f'<{tag}>'+''.join(f'<li>{x}</li>' for x in items).replace('</ul><ul>','')+f'</{tag}>'); continue
    out.append(f'<p>{inl(s)}</p>'); i+=1
css='''body{font-family:'Pretendard','Malgun Gothic',sans-serif;background:#FBF7F3;color:#2A2236;margin:0;line-height:1.65}
main{max-width:1100px;margin:0 auto;padding:40px 28px 80px}
h1{font-size:30px;margin:0 0 18px}h2{font-size:23px;margin:40px 0 12px;padding-bottom:6px;border-bottom:3px solid #E9D9CC}
h3{font-size:19px;margin:28px 0 10px;color:#7B4FB8}
.tw{overflow-x:auto;margin:12px 0}table{border-collapse:collapse;width:100%;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(80,40,20,.06);font-size:15px}
th{background:#F3E9F9;text-align:left;padding:9px 12px;white-space:nowrap}td{padding:9px 12px;border-top:1px solid #F0E6DE;vertical-align:top}
code{background:#F2ECE6;padding:1px 6px;border-radius:5px;font-size:.92em}
.note{background:#fff;border-left:5px solid #D9662A;border-radius:10px;padding:10px 16px;margin:12px 0}.note p{margin:4px 0}
.warnbox{background:#FFF4EC}.warn{color:#C8344D;font-weight:800}
ul,ol{padding-left:24px}li{margin:3px 0}'''
open(dst,'w',encoding='utf-8').write(f'<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(title)}</title><style>{css}</style></head><body><main>'+'\n'.join(out)+'</main></body></html>')
print('ok')
