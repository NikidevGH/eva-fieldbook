'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('eva3.'+k))??d}catch{return d}},set(k,d){try{localStorage.setItem('eva3.'+k,JSON.stringify(d))}catch{}}};
const chapters=$$('.chapter'),pages=$$('article'),links=$$('nav a');
const done=new Set(store.get('done',[])),notes=store.get('notes',{}),answers=store.get('answers',{});
let current=1,pos=0,active,openDetail=null;
const el=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a};
function theme(d){document.documentElement.classList.toggle('night',d);$('#theme').setAttribute('aria-pressed',d);store.set('night',d)}
theme(store.get('night',false));$('#theme').onclick=()=>theme(!document.documentElement.classList.contains('night'));
let scale=store.get('scale',0);
function resize(){document.documentElement.style.setProperty('--text',((innerWidth<=630?17:18)+scale*2)+'px')}
$('#size').onclick=()=>{scale=(scale+1)%3;store.set('scale',scale);resize()};resize();
function menu(show){document.body.classList.toggle('open',show);$('#shade').hidden=!show;$('#menu').setAttribute('aria-expanded',show)}
$('#menu').onclick=()=>menu(!document.body.classList.contains('open'));$('#shade').onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
addEventListener('resize',()=>{resize();if(innerWidth>900)menu(false)});
const help=$('#help'),box=$('#helpBody');
function modal(title){menu(false);$('#helpTitle').textContent=title;box.replaceChildren();help.showModal();help.scrollTop=0}
$('#helpClose').onclick=()=>help.close();help.onclick=e=>{if(e.target===help)help.close()};
function ref(p,t,where=box){const a=el('a',t);a.href='#'+p.id;where.append(a);return a}
function profile(key){
 const item=$('#who-'+key).cloneNode(true);item.removeAttribute('id');item.className='roleEntry';box.append(item)
}
function showCase(){
 modal('Кто что решает');
 box.append(el('p','Это распределение ролей относится к учебной истории. В ZeBrains уточни полномочия у будущего руководителя.'));
 const here=$$('article.show [data-who]').map(b=>b.dataset.who);
 box.append(el('small','В этом шаге'));here.forEach(profile);
 box.append(el('small','Другие участники'));
 for(const item of $$('#directory > div')){const key=item.id.slice(4);if(!here.includes(key))profile(key)}
}
$$('button[data-who]').forEach(btn=>btn.onclick=()=>{modal('Роль в учебном примере');profile(btn.dataset.who);const b=el('button','Показать всех участников');b.onclick=()=>{help.close();showCase()};box.append(b)});
$('#filecase').onclick=showCase;
$('#plan').onclick=()=>{
 modal('План на сутки');
 box.append(el('p','Начинай с первого разговора. На каждом шаге сначала попробуй принять решение сам, потом сверяйся с разбором. Заложи {{duration}} на курс вместе с практикой и время на перерывы.'));
 [[1,'Утро · Найти проблему и задать цель'],[5,'До обеда · Собрать решение с инженером'],[10,'Днем · Поставить задачу и провести пилот'],[13,'После перерыва · Посчитать сделку'],[16,'Вечером · Репетиция с таймером']].forEach(([n,t])=>ref(chapters[n-1],t));
 box.append(el('p','После сна повтори один маршрут. Что написал Павел, что Олег делает вручную, что берет на себя EVA и почему результат стоит денег. Время на кнопке урока относится ко всему уроку.'));
 const a=el('a','Сохранить курс для чтения без сети');a.href='index.html';a.download='EVA-PO.html';if(location.protocol!=='file:')box.append(a)
};
$('#review').onclick=()=>{
 modal('Мои ответы');
 const entries=[];
 chapters.forEach((s,i)=>{
  const q=s.querySelector('.quiz'),ok=q&&q.dataset.correct===answers[s.id],t=s.querySelector('h2').textContent;
  ref(q?.closest('article')||s,(i+1)+'. '+t+' · '+(q?ok?'верно':answers[s.id]?'разобрать еще раз':'нет ответа':'репетиция'));
  if(notes[s.id]){box.append(el('p',notes[s.id]));entries.push(t+'\n'+notes[s.id])}
 });
 if(entries.length){const a=el('a','Скачать мои записи');a.download='EVA-notes.txt';a.href=URL.createObjectURL(new Blob([entries.join('\n\n')],{type:'text/plain;charset=utf-8'}));box.prepend(a)}
};
$('#notes').oninput=e=>{notes[active.id]=e.target.value;store.set('notes',notes)};
function progress(){
 $('#counter').textContent=done.size+' / '+chapters.length;$('progress').value=done.size;
 links.forEach((a,i)=>{const pass=done.has(chapters[i].id);a.classList.toggle('active',i===current-1);a.querySelector('span').textContent=pass?'✓':String(i+1).padStart(2,'0');a.classList.toggle('pass',pass)});
 $('#scroll').style.width=100*(pos+1)/pages.length+'%';
}
const alias={trace:'run',rag:'retrieval',roi:'money',review:'exam'};
function go(id,historyMode='push'){
 let dest=document.getElementById(alias[id]||id),page=dest?.closest('article')||dest?.querySelector('article')||pages[0];
 pos=pages.indexOf(page);active=page.closest('section');current=chapters.indexOf(active)+1;
 const local=Array.from(active.querySelectorAll('article')),num=local.indexOf(page)+1;
 if(help.open)help.close();menu(false);
 chapters.forEach(s=>s.classList.toggle('show',s===active));pages.forEach(a=>a.classList.toggle('show',a===page));
 $('#num').textContent='Урок '+current+' из '+chapters.length+' · '+active.dataset.time+' мин';
 $('#route').textContent=active.querySelector('h2').textContent;
 $('#intro').hidden=pos!==0;$('#piece').replaceChildren(el('span','Шаг '+num+' из '+local.length));
 local.forEach((s,i)=>{const a=ref(s,'',$('#piece'));a.title=s.querySelector('h3').textContent;a.setAttribute('aria-label',a.title);a.className=i<num?'lit':''});
 $('#back').disabled=pos===0;$('#next').textContent=num<local.length?'Дальше ›':current<chapters.length?'Завершить урок ›':'Итоги курса';
 $('#coming').textContent=pos+1<pages.length?'Дальше · '+pages[pos+1].querySelector('h3').textContent:'Ответь на вопросы еще раз, если нужно закрепить материал.';
 $('#exercise').hidden=num!==local.length;$('#notes').value=notes[active.id]||'';$('#cue').textContent=active.querySelector('.lead').textContent;
 $('#exercise details').open=false;
 document.title=active.querySelector('h2').textContent+' · EVA для Product Owner';
 if(historyMode)history[historyMode+'State'](null,'','#'+page.id);
 store.set('pos',page.id);progress();window.scrollTo(0,0);
 const nav=$('aside'),a=links[current-1];if(a.offsetTop+a.offsetHeight>nav.scrollTop+nav.clientHeight||a.offsetTop<nav.scrollTop)nav.scrollTop=Math.max(0,a.offsetTop-175);
 if(openDetail){openDetail.open=true;openDetail.scrollIntoView({block:'center'});openDetail=null}
 else if(dest?.classList.contains('lab'))dest.scrollIntoView({block:'start'});
 $('#tp-pop').hidden=true;window.getSelection()?.removeAllRanges();
}
$('#back').onclick=()=>go(pages[Math.max(0,pos-1)].id);
$('#next').onclick=()=>{
 if(!pages[pos+1]||pages[pos+1].closest('section')!==active){done.add(active.id);store.set('done',[...done]);progress()}
 if(pages[pos+1])go(pages[pos+1].id);else $('#review').click()
};
document.addEventListener('click',ev=>{
 const a=ev.target.closest('a[href^="#"]');if(!a||ev.metaKey||ev.ctrlKey)return;
 ev.preventDefault();go(a.getAttribute('href').slice(1))
});
addEventListener('popstate',()=>go(location.hash.slice(1),false));
$('#find').oninput=e=>{
 const q=e.target.value.toLowerCase().trim(),r=$('#results');r.replaceChildren();r.hidden=!q;$('nav').hidden=!!q;if(!q)return;
 for(const p of pages){
   const el=Array.from(p.querySelectorAll('h3,p,summary,li,b,h4,span')).find(a=>a.textContent.toLowerCase().includes(q));
   if(!el)continue;const t=el.textContent,j=t.toLowerCase().indexOf(q);
   const a=ref(p,t.slice(Math.max(0,j-25),j+80),r),b=document.createElement('b');b.textContent=p.querySelector('h3').textContent;a.prepend(b);
   a.onclick=()=>{openDetail=el.closest('details');$('#find').value='';r.hidden=true;$('nav').hidden=false};
 }
 if(!r.children.length)r.textContent='Попробуй часть слова или другое название.';
};
$$('.quiz').forEach(q=>{
 const id=q.closest('section').id,p=q.querySelector('p');
 function select(b){const ok=q.dataset.correct===b.dataset.ans;
 for(const a of q.querySelectorAll('button')){a.className='';a.setAttribute('aria-pressed',b===a)}
 b.className=ok?'good':'bad';p.hidden=false;p.textContent=(ok?'':'Разберем выбор. ')+b.dataset.explain;
 answers[id]=b.dataset.ans;store.set('answers',answers)}
 q.querySelectorAll('button').forEach(b=>{b.onclick=()=>select(b);if(answers[id]===b.dataset.ans)select(b)})
});
function lab(id,title,html){$('#'+id).innerHTML='<small>Попробуй сам</small><h4>'+title+'</h4>'+html}
function choose(id,title,options){
 lab(id,title,options.map(([a],i)=>'<button data-op="'+i+'">'+a+'</button>').join('')+'<div class="out" aria-live="polite" hidden></div>');
 const out=$('#'+id+' .out');
 $$('#'+id+' button').forEach((b,i)=>b.onclick=()=>{out.hidden=false;out.textContent=options[i][1];$$('#'+id+' button').forEach(n=>n.setAttribute('aria-pressed',n===b))})
}
choose('dates','Чье это решение? Выбери, что хочешь уточнить.',[
 ['Когда директор ждет материал?','Ирина сообщает дату защиты бюджета. Анна передает ее тебе. Этот день важен для клиента.'],
 ['Кто скажет, сколько займет подключение?','Денис и разработчики проверят систему и оценят работу. Затем с учетом доступности команды и зависимостей можно составить прогноз даты.'],
 ['Кто может изменить существующие обязательства?','В этом примере ты приносишь Марине оценку, цену задержки других задач и варианты. Решение о переносе принимает Марина.'],
 ['Что я могу подтвердить сейчас?','Ты можешь предложить показ на тестовом примере, поскольку Денис подтвердил его осуществимость. С Ириной договоришься, подходит ли ей такой материал.']
]);
choose('hours','Ирина выбирает между EVA и шаблоном. Сколько дополнительных часов в месяц даст EVA?',[
 ['40 часов','Столько освобождает шаблон относительно работы вручную. Сравни 160 часов с шаблоном и 100 с EVA.'],
 ['60 часов','Верно. Из 160 часов работы с шаблоном вычти 100 часов с EVA.'],
 ['100 часов','Ты сравнил EVA с исходным процессом. Директор просил сравнить с шаблоном, который уже экономит 40 часов.']
]);
choose('compose','Что Олег должен спросить у Павла?',[
 ['Офис и причину','Причина уже есть. Лишний вопрос заставит сотрудника повториться.'],
 ['Только офис','Верно. Для следующего шага уже есть рабочая задача, а согласование еще впереди.'],
 ['Срок, к которому нужна техника','Срок может быть полезен для планирования, но пункт 4.2 не требует его для передачи руководителю.']]);
$('#times').innerHTML='<small>Труд на одно обращение</small>'+[['Прочитать заявку',2],['Найти и сверить правило',4],['Составить ответ',3],['Проверить и отправить',1]].map(([a,b])=>'<div class="timebar">'+a+'<b>'+b+' мин</b><i style="width:'+b*10+'%"></i></div>').join('')+'<strong>Итого 10 минут</strong>';
$('#draft').innerHTML='<small>Что видит Олег</small><h4>Дополнительный монитор</h4><p>Рабочая задача · сверка таблиц<br>Офис · не указан<br>Основание · пункт 4.2, редакция 3</p><div class="out"><b>Проект письма Олега Павлу</b><div>Подскажи, пожалуйста, в каком офисе тебе нужен второй монитор? После этого я передам заявку твоему руководителю на согласование.</div></div><em>EVA подготовила текст. Олег проверит его и сам решит, отправлять ли письмо.</em>';
function walk(id,title,items){
 let n=0;
 lab(id,title,'<div class="walk" aria-live="polite"></div><button class="primary">Показать первый шаг</button> <button class="again">Сначала</button>');
 const area=$('#'+id+' .walk'),btn=$('#'+id+' .primary');
 function refresh(){area.replaceChildren();n=0;btn.disabled=false;btn.textContent='Показать первый шаг'}
 btn.onclick=()=>{const parts=items(),[a,t]=parts[n++];const row=el('div','');row.className='event';row.append(el('b',n+'. '+a),el('div',t));area.append(row);btn.textContent=n===parts.length?'Готово':'Следующий шаг';btn.disabled=n===parts.length};
 $('#'+id+' .again').onclick=refresh;return refresh
}
walk('context','Что получила модель?',()=>[
 ['Приложение передает модели задание','Готовь черновик для оператора. Используй только подтвержденные условия. Не обещай выдачу.'],
 ['Павел пишет в поддержку','Нужен второй монитор. Каждый день сверяю две таблицы, на одном экране неудобно.'],
 ['Утвержденное основание','Пункт 4.2. Нужны офис и рабочая задача. Решение принимает руководитель.'],
 ['Результат проверки полей','Рабочая задача заполнена, офиса нет. Нужно уточнить ровно одно поле.'],
 ['Модель предлагает Олегу текст для Павла','Подскажи, пожалуйста, в каком офисе тебе нужен второй монитор? После этого я передам заявку твоему руководителю на согласование.']]);
lab('retrieval','Какой пункт программа покажет Олегу первым?','<label><input id="valid" type="checkbox">Учитывать период действия</label><label><input id="meaning" type="checkbox">Добавить поиск по смыслу</label><div class="out" id="list"></div><em>Порядок задан для упражнения. Все три документа доступны Олегу. Сначала исключи устаревшие редакции, затем добавь поиск по смыслу.</em>');
function searchExample(){
 let docs=['Старая инструкция · «Второй монитор» · редакция 2','Ремонт · «Второй монитор не включается»','Выдача · «Дополнительный дисплей» · пункт 4.2, редакция 3'];
 if($('#valid').checked)docs.shift();
 if($('#meaning').checked)docs.unshift(docs.pop());
 const ok=$('#valid').checked&&$('#meaning').checked;
 $('#list').innerHTML=docs.map((d,i)=>'<div>'+(i+1)+'. '+d+'</div>').join('')+'<p>'+(ok?'Первым найден действующий пункт выдачи.':!$('#valid').checked?'Старая редакция все еще может попасть в ответ.':'Старая редакция исключена. Выше нужного пункта остался ремонт.')+'</p>'
}
$('#retrieval').onchange=searchExample;searchExample();
choose('contract','Какая операция нужна приложению?',[
 ['Прочитать назначенную заявку №417','Приложение передает номер, а система проверяет личность и назначение. Результат содержит только допустимые поля одного обращения.'],
 ['Выгрузить всю очередь отдела','Олег должен работать с одним делом. Общая выгрузка создает ненужный доступ.'],
 ['Закрыть заявку с готовым текстом','Функция отправки пока остается у Олега. В первой версии права записи не требуются.']]);
const restart=walk('run','Проверка настройки',()=>{
 const hasOffice=$('#office').checked;
 if(!$('#allowed').checked)return [['Проверка прав','Олег больше не назначен. Доступ отклонен, текст не передан модели.']];
 const rows=[['Приложение','Олег имеет доступ. Разрешено только чтение.'],['Программа показывает письмо Павла','Нужен второй монитор. Сверяю две таблицы.'+(hasOffice?' Офис на Лесной.':'')]];
 if(!$('#source').checked)return rows.concat([['Поиск','Нет действующего правила. Олег продолжает вручную.']]);
 return rows.concat([['Поиск','Найден действующий пункт 4.2. Обязательны офис и рабочая задача.'],['Модель и проверка полей',hasOffice?'Сверка таблиц, офис на Лесной. Оба поля есть.':'В тексте есть только рабочая задача. Не хватает офиса.'],['EVA предлагает Олегу текст для Павла',hasOffice?'Спасибо! Теперь я могу передать заявку твоему руководителю на согласование.':'Подскажи, пожалуйста, в каком офисе тебе нужен второй монитор?'],['Олег проверяет черновик','Только Олег решает, отправить ли письмо Павлу. Пока программа ничего не отправила.']])
});
$('#run h4').insertAdjacentHTML('afterend','<label><input type="checkbox" id="allowed" checked>Олег назначен на заявку</label><label><input type="checkbox" id="office">Павел указал офис</label><label><input id="source" type="checkbox" checked>Правило доступно</label>');$('#run').onchange=restart;
lab('mask','Какие сведения получит внутренняя модель?','<p>Павел добавил телефон прямо в письмо. Такой же номер есть в подписи. ИБ согласовала передачу только сути обращения.</p><label><input id="omit" type="checkbox">Не брать подпись из карточки</label><label><input id="scrub" type="checkbox">Скрыть телефон в тексте</label><div class="out" id="payload"></div><em>Это демонстрация. Сведения из упражнения никуда не отправляются.</em>');
function masked(){
 const a=$('#omit').checked,b=$('#scrub').checked;
 $('#payload').innerHTML='Павел написал, что нужен второй монитор для сверки таблиц.'+(b?'':' Мой номер TEST-417.')+(a?'':'<div>Подпись Павла · телефон TEST-417</div>')+'<div class="'+(a&&b?'good':'bad')+'">'+(a&&b?'Учебная проверка пройдена.':'Выход заблокирован. В запросе остались лишние данные.')+'</div>'
}
$('#mask').onchange=masked;masked();
choose('metrics','100 обращений. Где получились 90%?',[
 ['Правильный пункт есть среди найденных','90 из 100. Поиск нашел основание для 90 заявок. Про результат работы пока ничего не известно.'],
 ['Модель правильно предложила следующий шаг','81 из 100. На девяти заявках с найденным правилом интерпретация оказалась ошибочной. Из условных 90 правильны 81.'],
 ['Олег принял полезный ответ без существенной правки','76 из 100. Еще пять правильных по сути ответов потребовали содержательной доработки. Именно этот показатель ближе к реальной работе.']]);
choose('release','Какую версию допустишь к ограниченному пилоту? Минимум 90 корректных исходов из 100, без нарушений доступа.',[
 ['А · 96 верных, один чужой документ','Стоп. Зафиксируй нарушение, выясни причину, повтори приемку доступа после исправления.'],
 ['Б · 92 верных, нарушений не обнаружено','Проходит эти два условия. До запуска разбери оставшиеся ошибки и проверь готовность ручного маршрута.'],
 ['В · 89 верных, быстрее остальных','Версия пока не проходит оговоренный порог. Скорость не отменяет условий приемки.']]);
$('#pilot').innerHTML='<small>Результаты · 400 обращений на вариант</small>'+[['Вручную',10,16],['Шаблон',8,14],['EVA',5,9]].map(([t,m,k])=>'<div class="timebar">'+t+'<b>'+m+' мин</b><i style="width:'+m*10+'%"></i><em>Лишних уточнений '+k+' · Существенных ошибок 4</em></div>').join('')+'<p>Среднее время включает неудачные попытки и исправления.</p>';

lab('money','Сравни чистую выгоду за первый год','<label>Заявок в месяц<input type="number" value="1200" min="0" max="100000" id="vol"></label><label>Доля оплачиваемого времени, %<input type="number" value="60" min="0" max="100" id="cash"></label><label>Настройка EVA, ₽<input type="number" value="180000" min="0" max="9999999" id="setup"></label><div class="row"><button id="newFee">Смета 120 000 ₽</button><button id="original">Вернуть пример</button></div><div class="out" id="effect" aria-live="polite"></div><em>Прогноз при постоянной производительности, достаточных сверхурочных и неизменной цене эксплуатации.</em>');
const fmt=v=>Math.round(v).toLocaleString('ru');
function money(){
 const out=$('#effect'),values=$$('#money input');
 if(values.some(a=>a.value===''||!a.checkValidity())){out.textContent='Укажи целые неотрицательные значения и долю от 0 до 100%.';return}
 const [q,p,init]=values.map(a=>+a.value),cash=dm=>q*dm/60*p/100*900;
 const eva=(cash(5)-24000)*12-init,alt=(cash(2)-3600)*12-36000,delta=eva-alt;
 out.innerHTML=[['Шаблон',2,3600,36000,alt],['EVA',5,24000,init,eva]].map(([n,m,c,k,total])=>'<div class="event"><b>'+n+' · '+fmt(total)+' ₽</b><div>За месяц до расходов '+fmt(cash(m))+' ₽, после расходов '+fmt(cash(m)-c)+' ₽.</div><div>За год вычли еще '+fmt(k)+' ₽ за запуск.</div></div>').join('')+'<strong>'+(Math.max(eva,alt)<0?'Оба варианта убыточны':Math.abs(delta)<.01?'Выгода за первый год совпала':(delta>0?'EVA':'Шаблон')+' выгоднее на '+fmt(Math.abs(delta))+' ₽')+'</strong>'
}
$('#money').oninput=money;$('#newFee').onclick=()=>{$('#setup').value=120000;money()};$('#original').onclick=()=>{$('#setup').value=180000;$('#vol').value=1200;$('#cash').value=60;money()};money();
const prompts=[
 ['Расскажите, за какую работу клиент платит в нашем примере.','Свяжи разбор обращения, проверяемое правило и труд Олега. Объясни, кто отвечает за бюджет и почему шаблон тоже заслуживает сравнения.'],
 ['Зачем покупать платформу, если можно написать скрипт?','Сначала сравни со скриптом. Назови повторяемое подключение, разграничение доступа и поддержку нескольких процессов. Покажи, как измеришь, покрывают ли эти преимущества затраты.'],
 ['Как вы выйдете на первых клиентов без собственной базы директоров?','Определи признаки клиента, две точки входа, конкретное предложение встречи и следующий шаг. Не выдавай встречи за закрытые сделки.'],
 ['Что вы будете делать, если помощник прочитал чужую заявку?','Останови затронутую функцию, подключи ИБ и эксплуатацию, уточни масштаб, проверь отзыв доступа, согласуй исправление и повторную приемку.'],
 ['В чем разница между MCP и агентом?','Раздели выбор действия, проверку прав, протокол подключения и исполнение операции в системе поддержки. Пройди чтение №417.'],
 ['Почему пять минут вместо десяти не гарантируют покупку?','Сравни с восемью минутами у шаблона. Раздели часы и сверхурочные. Назови стоимость внедрения и горизонт решения.'],
 ['Техлид считает, что за месяц не успеть. Как поступите?','Уточни, какой результат нужен к дате. Раздели показ, техническую проверку и рабочий пилот. Назови критическую зависимость и когда вернешься к клиенту с решением.'],
 ['Как поймете, что следующий квартал прошел успешно?','Назови полезные операции клиента, использование после запуска, движение пилотов в договоры и затраты на повторное внедрение. Согласуй исходные значения и владельцев.']
];
let promptNo=0,timer=null;
function exam(){
 clearInterval(timer);const [question,rubric]=prompts[promptNo];
 $('#exam').innerHTML='<small>Интервьюер задает тебе вопрос · '+(promptNo+1)+' из '+prompts.length+'</small><h4>'+question+'</h4><div class="row"><button id="startTimer" class="primary">Начать · 2:00</button><button id="another">Следующий вопрос</button></div><details><summary>Что включить в твой ответ</summary><p>'+rubric+'</p></details>';
 $('#another').onclick=()=>{promptNo=(promptNo+1)%prompts.length;exam()};
 $('#startTimer').onclick=()=>{clearInterval(timer);let end=Date.now()+120000;const b=$('#startTimer');
 function tick(){let t=Math.max(0,Math.ceil((end-Date.now())/1000));b.textContent=t?Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+' · заново':'Время вышло · еще раз';if(!t)clearInterval(timer)}
 tick();timer=setInterval(tick,250)}
}
exam();

const WCH=/[\p{L}\p{N}_-]/u;
function wholeWords(r){
  let pre='',post='';const sc=r.startContainer,ec=r.endContainer;
  if(sc.nodeType===3){const t=sc.textContent;let i=r.startOffset;if(i<t.length&&WCH.test(t[i]))while(i>0&&WCH.test(t[i-1]))i--;pre=t.slice(i,r.startOffset);}
  if(ec.nodeType===3){const t=ec.textContent;let j=r.endOffset;if(j>0&&WCH.test(t[j-1]))while(j<t.length&&WCH.test(t[j]))j++;post=t.slice(r.endOffset,j);}
  return pre+r.toString()+post;}
function selInfo(){const s=window.getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;
  const r=s.getRangeAt(0),a=r.commonAncestorContainer,ael=a.nodeType===1?a:a.parentElement;
  const text=wholeWords(r).replace(/\s+/g,' ').trim();if(!text.length)return null;
  if(ael?.closest('#exercise, #personal')||!ael?.closest('main')||(ael.closest('#tp-chat')||ael.closest('#tp-pop')||ael.closest('input,textarea')))return null;
  const rects=[...r.getClientRects()].filter(x=>x.width>0);const rect=rects.length?rects[rects.length-1]:r.getBoundingClientRect();
  const first=rects.length?rects[0]:rect;
  return{text:text.slice(0,2000),rect,first,ctx:ctxOf(r.startContainer),speaker:ael?.closest('.speech')?.querySelector('b')?.textContent};}
const pop=$('#tp-pop'),chat=$('#tp-chat'),log=$('#chatlog'),question=$('#tp-chat textarea'),api='https://ib.72-56-98-139.sslip.io/eva-lesson/',publicURL='https://nikidevgh.github.io/eva-fieldbook/';
let selected=null,delay,anchor='',quote='',turns=[],pending=false;
function ctxOf(node){
 const el=node.nodeType===1?node:node.parentElement;
 return (el?.closest('.chapter')||chapters[Math.max(0,current-1)]).querySelector('h2').textContent.trim()
}
function place(){
 if(chat.open)return;
 const info=selInfo();
 if(!info){pop.hidden=true;return}
 selected=info;pop.hidden=false;const r=info.rect;
 pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,r.left))+'px';
 pop.style.top=Math.max(68,Math.min(innerHeight-pop.offsetHeight-9,r.bottom+8))+'px'
}
function debounce(){clearTimeout(delay);delay=setTimeout(place,160)}
document.addEventListener('selectionchange',debounce);document.addEventListener('touchend',debounce);document.addEventListener('mouseup',debounce);
addEventListener('scroll',()=>{if(!pop.hidden)debounce()},{passive:true});
function say(t,c=''){const e=document.createElement('div');e.className='msg '+c;e.textContent=t;log.append(e);log.scrollTop=log.scrollHeight;return e}
function clearChat(){turns=[];log.replaceChildren();question.value='';say('Можешь спросить своими словами или выбрать подсказку ниже.')}
function openChat(sel){
 if(pending&&sel){chat.showModal();return}
 const ch=chapters[Math.max(0,current-1)];
 const a=sel?.ctx||ch.querySelector('h2').textContent, pg=pages[pos], q=sel?.text?(sel.speaker&&!sel.text.includes(sel.speaker)?sel.speaker+'\n':'')+sel.text:pg.innerText.slice(0,1600).trim();
 
 if(!pending&&chat.dataset.page!==pg.id){anchor='';chat.dataset.page=pg.id}
 if(!pending&&(sel||!anchor||a!==anchor)){
   anchor=a;quote=q;$('#quote').textContent=anchor+'\n'+quote;clearChat();
 }
 getSelection()?.removeAllRanges();pop.hidden=true;chat.showModal();$('#close').focus({preventScroll:true});
 if(location.origin!==new URL(publicURL).origin){
   $('#status').textContent='Локальный файл';$('#send').disabled=true;
   const node=say('Для диалога нужна онлайн-версия. '),a=document.createElement('a');a.textContent='Открыть эту главу';a.href=publicURL+'#'+pg.id;node.append(a);return;
 }
 $('#status').textContent='Проверяю связь';
 fetch(api+'health',{credentials:'omit',cache:'no-store'}).then(r=>r.json()).then(j=>{$('#status').textContent=j.busy?'Отвечает':j.online?'На связи':'Наставник офлайн'}).catch(()=>$('#status').textContent='Нет связи');
}
for(const btn of [pop,$('#ask')])btn.addEventListener('pointerdown',e=>{if(!pop.hidden)e.preventDefault()});
pop.onclick=()=>openChat(selected);$('#ask').onclick=()=>openChat(selInfo());
$('#close').onclick=()=>chat.close();chat.onclick=e=>{if(e.target===chat)chat.close()};
$('#reset').onclick=()=>{clearChat();if(location.protocol==='file:')chat.close()};
function tutorExcerpt(){
 const roles='Ты учишь пользователя работать владельцем продукта EVA в ZeBrains. Участники вымышлены. Марина руководит пользователем и утверждает перенос обязательств. Анна ведет отношения с клиентом, не назначает срок. Денис с разработчиками оценивает работу. В «Маяке» Ирина руководит поддержкой, Олег отвечает Павлу. Павел просит второй монитор для сверки таблиц, не указал офис. Пункт 4.2 требует оба поля, затем решение руководителя Павла. Директор по операциям утверждает покупку EVA. Объясни только этот шаг: кто, кому, зачем, что вправе решить. Каждую реплику предваряй прямой подписью говорящего и адресата. Не вводи новых персонажей.';
 const point=pages[pos].querySelector('h3').textContent;
 const context=current>=13?' При расчетах в месяц 1200 заявок. Вручную 10 минут, шаблон 8, EVA 5. Оплачивается 60% высвобожденного времени по 900 ₽/час. У шаблона запуск 36000 и 3600 в месяц, у EVA запуск 180000 или 120000 и 24000 в месяц. Все цифры учебные.':'';
 return (roles+context+' Тема шага '+point+'. Фрагмент '+quote).slice(0,2000)
}
async function send(q){
 if(pending||!q||!anchor||location.origin!==new URL(publicURL).origin)return;
 pending=true;question.value='';say(q,'mine');const msg=say('Astra готовит объяснение…');
 const buttons=$$('form button');buttons.forEach(b=>b.disabled=true);
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),118000);
 try{
 const history=turns.join('\n').slice(-2200)||'Начало';
 const r=await fetch(api+'ask',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({anchor,quote:tutorExcerpt(),question:q,history}),signal:ctrl.signal});
 const errs={409:'Наставник отвечает на другой вопрос. Повтори через несколько секунд.',429:'Достигнут лимит. До 5 вопросов в минуту с одного адреса и до 65 в сутки на весь курс.',503:'Компьютер наставника сейчас недоступен. Попробуй позже.',403:'Открой курс на GitHub Pages.',502:'Модель не ответила. Попробуй еще раз через минуту.',400:'Проверь длину вопроса и выделение.'};
 if(!r.ok)throw Error(errs[r.status]||'Сервис временно недоступен. Повтори позже.');
 const obj=await r.json();if(!obj.reply||obj.model!=='gpt-6.3-astra')throw Error('Не удалось получить ответ Astra 6.3.');
 msg.textContent=obj.reply;turns.push('Вопрос '+q,'Ответ '+obj.reply);turns=turns.slice(-6);$('#status').textContent='На связи';
 }catch(e){msg.textContent=e.name==='AbortError'?'Время ожидания истекло. Попробуй снова.':e instanceof TypeError?'Нет связи с наставником. Проверь интернет.':e.message;msg.classList.add('bad');if(!question.value)question.value=q}
 finally{clearTimeout(timer);pending=false;buttons.forEach(b=>b.disabled=false);log.scrollTop=Math.max(0,msg.offsetTop-log.offsetTop-5)}
}
$('.chatbox form').onsubmit=e=>{e.preventDefault();send(question.value.trim()||'Объясни этот фрагмент с самого начала на простом примере.')};
$$('.quick button').forEach(b=>b.onclick=()=>send(b.textContent));
question.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){$('.chatbox form').requestSubmit()}});

$('#phone').onclick=()=>$('#qr').showModal();
$('#closeQR').onclick=()=>$('#qr').close();
$('#qr').onclick=e=>{if(e.target===$('#qr'))$('#qr').close()};

history.scrollRestoration='manual';
const initial=location.hash.slice(1)||store.get('pos','ch1-1');
go(initial,'replace');
addEventListener('load',()=>requestAnimationFrame(()=>{
 const target=document.getElementById(alias[initial]||initial);
 if(target?.classList.contains('lab'))target.scrollIntoView({block:'start'});
 else window.scrollTo(0,0)
}));
