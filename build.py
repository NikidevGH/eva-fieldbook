from pathlib import Path
import re,markdown,html
from bs4 import BeautifulSoup
root=Path(__file__).parent
def read(n):return (root/n).read_text('utf-8-sig')
e=html.escape
nav=body=''
chapters=re.split('^## ',read('course.md'),flags=re.M)[1:]
groups={1:'Клиент и его задача',5:'Как устроено решение',10:'Команда и пилот',13:'Покупка и стратегия',16:'Собеседование'}
minutes=steps=0
def widget(m):
    row=m[0]
    if row=='@ticket':return '<div class="paper"><small>Маяк · Заявка №417</small><p>«Нужен второй монитор. Каждый день сверяю две таблицы, на одном экране неудобно».</p><em>Назначена оператору Олегу</em></div>'
    if row=='@rule':return '<div class="paper"><small>Правило 4.2 · Редакция 3</small><p>Для дополнительного монитора укажите офис и рабочую задачу. Если есть оба поля, передайте заявку руководителю сотрудника. Выдача возможна только после его согласия.</p></div>'
    if row=='@personal':return '<div id="personal"></div>'
    if row.startswith('@'):return f'<div class="lab" id="{e(row[1:])}"></div>'
    if row.startswith('!'):
        q,a=row[1:].split('|')
        return f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>'
    q,*opts,corr=row[1:].split('|')
    assert len(opts)==6
    options=''.join(f'<button data-ans="{i+1}" data-explain="{e(opts[i*2+1])}">{e(opts[i*2])}</button>' for i in range(3))
    return f'<div class="quiz" data-correct="{corr}"><small>Твое решение</small><h4>{e(q)}</h4>{options}<p hidden aria-live="polite"></p></div>'
for n,chapter in enumerate(chapters,1):
    head,src=chapter.split('\n',1)
    title,t,lead=head.split(' | ')
    minutes+=int(t)
    if n in groups:
        group=groups[n]
        nav+=f'<small>{group}</small>'
    nav+=f'<a href="#ch{n}"><span>{n:02}</span>{e(title)}</a>'
    pages=re.split('^### ',src,flags=re.M)[1:]
    body+=f'<section id="ch{n}" class="chapter" data-time="{t}"><h2>{e(title)}</h2><p class="lead">{e(lead)}</p>'
    for i,chunk in enumerate(pages,1):
        steps+=1
        sub,content=chunk.split('\n',1)
        txt=re.sub(r'^[?!@].+$',widget,content,flags=re.M)
        doc=BeautifulSoup(markdown.markdown(txt,extensions=['sane_lists','fenced_code']),'html.parser')
        for el in doc.find_all("a"):
            el['target']="_blank"
            el["rel"]="noopener noreferrer"
        body+=f'<article id="ch{n}-{i}"><h3>{e(sub)}</h3>{doc}</article>'
    body+='</section>'
page=read("layout.html")
for token,value in dict(nav=nav,body=body,css=read('style.css'),js=read('app.js'),duration=f'{minutes//60} ч {minutes%60} мин').items():
    page=page.replace('{{'+token+'}}',value)
assert '{{' not in page
dest=root/'docs'
dest.mkdir(exist_ok=True)
(dest/'.nojekyll').touch()
(dest/'index.html').write_text(page,encoding='utf-8')
print(len(chapters),steps,minutes,len(page),len(read('course.md').split()))
