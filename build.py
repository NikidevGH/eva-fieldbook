from pathlib import Path
import re,markdown,html
from bs4 import BeautifulSoup
root=Path(__file__).parent
def read(n):return (root/n).read_text('utf-8-sig')
e=html.escape
nav=body=''
chapters=re.split('^## ',read('course.md'),flags=re.M)[1:]
groups={1:'Клиент и его задача',5:'Как устроено решение',10:'Команда и пилот',13:'Покупка и стратегия',16:'Собеседование'}
roles={
'you':('Ты','владелец EVA','ZeBrains','Ты находишь покупателя, определяешь, что стоит делать, договариваешься о критериях проверки и отвечаешь за результат продукта. Срок обсуждаешь после оценки команды.'),
'lead':('Марина','твой руководитель','ZeBrains','Отвечает за бизнес направления EVA. В нашем примере Марина утверждает скидки и решает, можно ли ради сделки изменить ранее принятые обязательства.'),
'sales':('Анна','менеджер по работе с клиентом','ZeBrains','Ведет отношения с компанией «Маяк» по прошлому проекту. Знакомит тебя с Ириной, передает запросы, помогает оформить предложение. В нашем примере не назначает срок разработки.'),
'tech':('Денис','руководитель разработки','ZeBrains','С инженерами проверяет, как реализовать решение, оценивает работу и сообщает, от каких условий зависит прогноз. Не утверждает скидки или бюджет клиента.'),
'client':('Ирина','руководитель поддержки','Маяк','Отвечает за труд операторов и качество ответов. Подтверждает регламент и организует проверку. Покупку согласует с директором по операциям.'),
'operator':('Олег','оператор поддержки','Маяк','Читает письмо Павла, сверяет правило, проверяет черновик и отправляет ответ. Передает запрос на согласование руководителю Павла. Сам не решает, выдавать ли технику.'),
'author':('Павел','автор заявки №417','Маяк','Просит второй монитор, потому что сверяет две таблицы. В первом письме не указал офис. Решение о выдаче принимает руководитель Павла.'),
'buyer':('Директор по операциям','утверждает бюджет','Маяк','Сравнивает затраты и выгоду, решает, выделить ли деньги на покупку EVA. Сам договор подписывают лица с соответствующими полномочиями.'),
'admin':('Администратор','подключает систему заявок','Маяк','Организует тестовый доступ, проверяет технические операции и ограничения прав совместно с инженерами ZeBrains.'),
'security':('Специалист ИБ','согласует защиту данных','Маяк','Проверяет допустимые маршруты и защиту данных. В учебном пилоте может заблокировать использование реальных писем при нарушении условий.'),
'finance':('Финансовый специалист','проверяет расходы','Маяк','Сверяет отработанные часы с платежами за сверхурочную работу. Помогает подтвердить денежный эффект.'),
'interviewer':('Интервьюер','задает тебе вопросы','Собеседование','В этой части ты проходишь собеседование. Имена из учебной истории не описывают реальный состав команды ZeBrains.')
}
roles["you"]=("Ты","Product Owner",roles['you'][2],roles['you'][3])
def actors(keys):
    return '<div class="cast" aria-label="Участники шага">'+''.join(f'<button data-who="{key}"><strong>{roles[key][0]}</strong> <span>{roles[key][1]}</span></button>' for key in keys)+'</div>'
directory=''.join(f'<div id="who-{key}"><b>{name} · {company}</b><em>{role}</em><p>{job}</p></div>' for key,(name,role,company,job) in roles.items())
def speech(name,words):
    kind=' mine-talk' if name.startswith(('Ты ','Твой ')) else ''
    return f'<div class="speech{kind}"><b>{e(name)}</b><p>{e(words)}</p></div>'
def memo(heading,items):
    return '<div class="paper task"><small>'+heading+'</small>'+''.join(f'<div><b>{a}</b><p>{b}</p></div>' for a,b in items)+'</div>'
def widget(m):
    row=m[0]
    if row=='@ticket':return '<div class="paper ticket"><small>Маяк · Заявка №417</small><b>Павел пишет в службу поддержки</b><p>Нужен второй монитор. Каждый день сверяю две таблицы, на одном экране неудобно.</p><em>Получатель в поддержке · Олег</em></div>'
    if row=='@rule':return '<div class="paper rule"><small>Правило 4.2 · Редакция 3</small><b>Инструкция Ирины для операторов</b><p>Для дополнительного монитора нужны офис и рабочая задача. Когда сотрудник сообщил оба сведения, передайте заявку его руководителю. Выдача возможна только после согласования.</p></div>'
    if row=='@personal':return '<div id="personal"></div>'
    if row=='@spec':return memo('Твоя постановка для разработчиков',[
      ('Для кого и зачем','Олегу нужно понять, каких сведений не хватает в письме, и подготовить первый ответ без ручного поиска инструкции.'),
      ('Что запускает процесс','Олег открывает назначенное ему обращение и нажимает кнопку подготовки ответа. Сервер проверяет, доступно ли ему это дело.'),
      ('Что показать Олегу','Найденные в письме сведения, недостающие поля, ссылку на действующее правило и черновик. Олег редактирует текст и сам отправляет письмо.'),
      ('Как принять результат на №417','Черновик спрашивает Павла только об офисе. В нем нет обещания выдачи. Олег может открыть пункт 4.2 редакции 3.'),
      ('Когда остановиться','Нет доступа, действующего источника или подходящего правила. Приложение не придумывает ответ. Олегу доступен обычный путь работы в пределах его прав.'),
      ('Что измеряем','Полное активное время до ответа, лишние уточнения и ошибки. Включаем ручные исправления и неудачные попытки.')])
    if row=='@charter':return memo('Твоя запись условий пилота для участников',[
      ('Ирина, руководитель поддержки','Организует работу 12 операторов и проверку качества. Сравниваем только подходящие письма о дополнительном оборудовании в течение четырех недель.'),
      ('Ты, владелец продукта','Сравниваешь работу вручную, с шаблоном и с EVA. Цель для EVA до 6 минут включительно с учетом правок. Контролируешь, не стало ли больше существенных ошибок и лишних вопросов.'),
      ('Денис и специалист ИБ клиента','Заранее проверяют отключение функции. Чужие данные или неразрешенное действие служат причиной остановить пилот. Дежурный инженер отключает помощника.'),
      ('Директор по операциям','В конце четвертой недели обсуждает с тобой затраты, сверхурочные и условия покупки. Итогом станет решение о покупке, дополнительной проверке или остановке.')])
    if row.startswith('@'):return f'<div class="lab" id="{e(row[1:])}"></div>'
    if row.startswith('='):return speech(*row[1:].split('|'))
    if row.startswith('+'):
        h,a=row[1:].split('|')
        return f'<div class="take"><b>{e(h)}</b><p>{e(a)}</p></div>'
    if row.startswith('!'):
        q,a=row[1:].split('|')
        return f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>'
    q,*opts,corr=row[1:].split('|')
    assert len(opts)==6 and corr in ('1','2','3')
    options=''.join(f'<button data-ans="{i+1}" data-explain="{e(opts[i*2+1])}">{e(opts[i*2])}</button>' for i in range(3))
    return f'<div class="quiz" data-correct="{corr}"><small>Теперь решаешь ты</small><h4>{e(q)}</h4>{options}<p hidden aria-live="polite"></p></div>'
minutes=steps=0
for n,chapter in enumerate(chapters,1):
    head,src=chapter.split('\n',1)
    title,t,lead=head.split(' | ')
    minutes+=int(t)
    if n in groups:nav+=f'<small>{groups[n]}</small>'
    nav+=f'<a href="#ch{n}"><span>{n:02}</span>{e(title)}</a>'
    pages=re.split('^### ',src,flags=re.M)[1:]
    body+=f'<section id="ch{n}" class="chapter" data-time="{t}"><h2>{e(title)}</h2><p class="lead">{e(lead)}</p>'
    for i,chunk in enumerate(pages,1):
        steps+=1
        sub,keys,content=chunk.split('\n',2)
        assert keys.startswith(':you,') and content.count('\n+')==1
        txt=re.sub(r'^[?!@=+].+$',widget,content,flags=re.M)
        doc=BeautifulSoup(markdown.markdown(txt,extensions=['sane_lists','fenced_code']),'html.parser')
        for el in doc.find_all("a"):
            el['target']="_blank"
            el["rel"]="noopener noreferrer"
        body+=f'<article id="ch{n}-{i}"><h3>{e(sub)}</h3>{actors(keys[1:].split(","))}{doc}</article>'
    body+='</section>'
page=read("layout.html")
for token,value in dict(nav=nav,body=body,directory=directory,css=read('style.css'),js=read('app.js'),duration=f'{minutes//60} ч {minutes%60} мин').items():
    page=page.replace('{{'+token+'}}',value)
assert '{{' not in page
dest=root/'docs'
dest.mkdir(exist_ok=True)
(dest/'.nojekyll').touch()
(dest/'index.html').write_text(page,encoding='utf-8')
print(len(chapters),steps,minutes,len(page),len(read('course.md').split()))
