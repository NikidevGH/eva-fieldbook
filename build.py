from pathlib import Path
import re,markdown,html
from bs4 import BeautifulSoup
root=Path(__file__).parent
def read(n):return (root/n).read_text('utf-8-sig')
e=html.escape
nav=body=''
chapters=re.split('^## ',read('course.md'),flags=re.M)[1:]
groups={1:'Основы',4:'Сборка агента',7:'Защита и контроль',10:'Работа PO',13:'Репетиция'}
minutes=0
for n,chapter in enumerate(chapters,1):
    head,src=chapter.split('\n',1)
    title,t,lead=head.split(' | ')
    minutes+=int(t)
    if n in groups:nav+=f'<small>{groups[n]}</small>'
    nav+=f'<a href="#ch{n}"><span>{n:02}</span>{e(title)}</a>'
    def widget(m):
        row=m[0]
        if row.startswith('@'):return f'<div class="lab" id="{e(row[1:])}"></div>'
        if row.startswith('!'):
            q,a=row[1:].split('|')
            return f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>'
        q,*opts,corr,reason=row[1:].split('|')
        assert len(opts)==3
        options=''.join(f'<button data-ans="{i}">{e(v)}</button>' for i,v in enumerate(opts,1))
        return f'<div class="quiz" data-correct="{corr}"><small>Проверка</small><h4>{e(q)}</h4>{options}<p hidden aria-live="polite">{e(reason)}</p></div>'
    src=re.sub(r'^[?!@].+$',widget,src,flags=re.M)
    doc=BeautifulSoup(markdown.markdown(src,extensions=['tables','sane_lists','fenced_code']),'html.parser')
    for el in doc.find_all("table"):el.wrap(doc.new_tag("div",attrs={"class":"table","tabindex":"0"}))
    for el in doc.find_all("a"):
        el['target']="_blank";el["rel"]="noopener noreferrer"
    nextlink=f'<a href="#ch{n+1}">Следующая глава ›</a>' if n<len(chapters) else '<a href="#start">К началу ↑</a>'
    body+=f"""<section id="ch{n}" class="chapter"><small>Глава {n:02} / {len(chapters)} &nbsp; · &nbsp; {t} мин</small>
<h2>{e(title)}</h2><p class="lead">{e(lead)}</p>{doc}
<footer><button class="done" aria-pressed="false">Отметить пройденной</button>{nextlink}</footer></section>"""
page=read("layout.html")
for token,value in dict(nav=nav,body=body,css=read('style.css'),js=read('app.js'),duration=f'{minutes//60} ч {minutes%60} мин').items():
    page=page.replace('{{'+token+'}}',value)
assert '{{' not in page
dest=root/'docs'
dest.mkdir(exist_ok=True)
(dest/'.nojekyll').touch()
(dest/'index.html').write_text(page,encoding='utf-8')
print(len(chapters),minutes,len(page),len(read('course.md').split()))
