import io
b=io.open('base.css',encoding='utf-8').read()
t=io.open('문제정의_틀.html',encoding='utf-8').read()
io.open('문제정의.html','w',encoding='utf-8').write(t.replace('/*BASE*/',b))
print('ok')
