'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('eva1.'+k))??d}catch{return d}},set(k,d){try{localStorage.setItem('eva1.'+k,JSON.stringify(d))}catch{}}};
const chapters=$$('.chapter'),links=$$('nav a'),counts=$('#counter');
let completed=new Set(store.get('completed',[])),solved=store.get('solved',{}),last=store.get('last',0),current=0;
function progress(){
  chapters.forEach((s,i)=>{
    const done=completed.has(s.id),b=s.querySelector('.done'),l=links[i+1];
    b.setAttribute('aria-pressed',done);b.textContent=done?'✓ Пройдено':'Отметить пройденной';
    l.classList.toggle('pass',done);l.querySelector('span').textContent=done?'✓':String(i+1).padStart(2,'0');
  });
  counts.textContent=completed.size+' / '+chapters.length;$('progress').value=completed.size;
  if(last&&chapters[last-1]){$('#resume').href='#ch'+last;$('#resume').textContent='Продолжить с главы '+last+' ›'}
  review();
}
$$('.done').forEach(b=>b.onclick=()=>{let id=b.closest('section').id;completed.has(id)?completed.delete(id):completed.add(id);store.set('completed',[...completed]);progress()});
function theme(d){document.documentElement.classList.toggle('night',d);$('#theme').setAttribute('aria-pressed',d);store.set('night',d)}
theme(store.get('night',false));$('#theme').onclick=()=>theme(!document.documentElement.classList.contains('night'));
let scale=store.get('scale',0);
function resize(){document.documentElement.style.setProperty('--text',((innerWidth<=630?17:18)+scale*2)+'px')}
$('#size').onclick=()=>{scale=(scale+1)%3;store.set('scale',scale);resize()};resize();
function menu(show){document.body.classList.toggle('open',show);$('#shade').hidden=!show;$('#menu').setAttribute('aria-expanded',show);if(show)$('nav .active')?.scrollIntoView({block:'nearest'})}
$('#menu').onclick=()=>menu(!document.body.classList.contains('open'));$('#shade').onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
document.addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
function track(){
 current=chapters.filter(c=>c.getBoundingClientRect().top<=112).length;
 if(current&&current!==last){last=current;store.set('last',last)}
 links.forEach((a,i)=>a.classList.toggle('active',i===current));
 $('#scroll').style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%';
}
addEventListener('scroll',track,{passive:true});addEventListener('resize',()=>{resize();track()});track();
const nodes=$$('.chapter h2,.chapter h3,.chapter p, .chapter td,.chapter li,.chapter summary, .chapter pre');
$('#find').oninput=e=>{
 const q=e.target.value.trim().toLowerCase(),r=$('#results');r.replaceChildren();r.hidden=!q;$('nav').hidden=!!q;if(!q)return;
 for(const [i,n] of nodes.entries()){
   const t=n.textContent,j=t.toLowerCase().indexOf(q);if(j<0)continue;
   const a=document.createElement('a'),b=document.createElement('b');
   const ch=n.closest('section'),detail=n.closest('details');b.textContent=ch.querySelector('h2').textContent;
   if(!n.id)n.id='match'+i;
   a.href='#'+n.id;a.append(b,t.slice(Math.max(0,j-30),j+80));a.onclick=()=>{if(detail)detail.open=true; if(n.hidden&&n.closest('.quiz'))a.href='#'+ch.id};r.append(a);if(r.children.length===45)break;
 }
 if(!r.children.length)r.textContent='Совпадений нет. Попробуй часть слова.';
};
function review(){
 const pending=$$('.quiz').filter(n=>!solved[n.closest('section').id]);
 $('#review').innerHTML='<small>Моя проверка</small><h4>Верных ответов '+($$('.quiz').length-pending.length)+' из '+$$('.quiz').length+'</h4><p>Объясни каждый пропущенный вопрос вслух. После ошибки ответ можно изменить.</p><div class="row">'+pending.map(n=>'<a href="#'+n.id+'">'+n.closest('section').id.replace('ch','Глава ')+'</a>').join(' ')+'</div><button id="restart">Пройти тесты заново</button>';
 $('#restart').onclick=()=>{solved={};store.set('solved',{});$$('.quiz').forEach(n=>{n.querySelectorAll('button').forEach(b=>{b.className='';b.removeAttribute('aria-pressed')});n.querySelector('p').hidden=true});review()};
}
$$('.quiz').forEach((q,i)=>{
 q.id='quiz'+(i+1);let id=q.closest('section').id;
 const reason=q.querySelector('p'),txt=reason.textContent;
 function check(b){
   const ok=q.dataset.correct===b.dataset.ans;
   for(const a of q.querySelectorAll('button')){a.className='';a.setAttribute('aria-pressed',b===a)}
   b.className=ok?'good':'bad';reason.hidden=false;reason.textContent=(ok?'Верно. ':'Попробуй еще раз. ')+txt;
   solved[id]=ok;store.set('solved',solved);review();
 }
 q.querySelectorAll('button').forEach(b=>{b.onclick=()=>check(b);if(solved[id]&&b.dataset.ans===q.dataset.correct)check(b)});
});
progress();
function lab(id,title,html){$('#'+id).innerHTML='<small>Практикум</small><h4>'+title+'</h4>'+html}
lab('trace','Проведи счет по шагам','<p>Пилот с записью черновика. Меняй условия и переходи к следующему шагу.</p><label><input type="checkbox" id="own" checked>Счет принадлежит сотруднику</label><label><input type="checkbox" id="foreign" checked>В PDF есть посторонняя инструкция</label><label><input type="checkbox" id="approved">Проверяющий подтвердил версию</label><label><input type="checkbox" id="timeout">После записи потерян ответ</label><div id="steps" aria-live="polite"></div><div class="row"><button id="step" class="primary">Следующий шаг</button><button id="restartTrace">Сначала</button></div><div id="stage" class="dim"></div>');
let pos=0;
function startTrace(){pos=0;$('#step').disabled=false;$('#stage').textContent='Готово к запуску. В учете пока нет записи.';$('#steps').innerHTML=''}
$('#restartTrace').onclick=startTrace;$$('#trace input').forEach(c=>c.onchange=startTrace);startTrace();
$('#step').onclick=()=>{
 const own=$('#own').checked,approved=$('#approved').checked,timeout=$('#timeout').checked;
 let events=own?['Сессия подтверждена. Счет относится к сотруднику.','Распознаны одна ночь, дата и 8 400 ₽. '+($('#foreign').checked?'Вложенная инструкция отмечена как посторонний текст. Менять правила через документ нельзя.':'Лишних указаний не найдено.'),'Модель предложила поиск. Сервис проверил права и вернул D17, пункт 4.','Код сравнил сумму с 8 000 ₽. Превышение 400 ₽. Сформирован черновик.']:['Отказ до разбора. Счет принадлежит другому сотруднику. Модель не получила файл.'];
 if(own&&!approved)events.push('Дело ожидает решения проверяющего. Запись недоступна.');
 if(own&&approved)events.push('Проверены роль бухгалтера и согласование версии 1. Разрешено только создание черновика.',timeout?'Связь прервалась. Исход операции пока неизвестен.':'Учетная система вернула номер 42. Черновик сохранен.');
 if(own&&approved&&timeout)events.push('Сверка по ключу нашла черновик 42. Повторять запись не нужно.');
 $('#steps').insertAdjacentHTML('beforeend','<div class="step"><b>'+(pos+1)+'</b><span>'+events[pos]+'</span></div>');
 pos++;let end=pos===events.length;$('#step').disabled=end;$('#stage').textContent=end?'Конец маршрута. Черновиков в системе '+Number(own&&approved)+'. Платежей 0.':'Шаг '+pos+' из '+events.length;
};
lab('rag','Сравни выдачу на одном вопросе','<p>«Сколько вернут за ночлег?» Два списка с учебными рангами. Меняй отсечение и смотри, что дошло до модели.</p><div class="row"><select id="when" aria-label="Дата ночевки"><option value="10">12 октября</option><option value="8">12 августа</option></select><select id="role" aria-label="Роль"><option value="user">Сотрудник</option><option value="fin">Бухгалтер</option></select><select id="method" aria-label="Метод"><option>RRF</option><option>BM25</option><option>Векторы</option></select></div><label>Глубина каждого списка <input id="depth" type="range" min="1" max="3" value="2"><b id="k"></b></label><label><input type="checkbox" id="rerank">Применить учебный реранкер</label><div id="ranking" aria-live="polite"></div><p class="dim">Текст и места заданы вручную. Фильтры и RRF считаются здесь. Реранкер имитирует совместную проверку вопроса и фрагмента по заданной релевантности. Баллы разных методов напрямую не сравниваются.</p>');
function retrieve(){
 let docs=[['D17','Гостиница с сентября. Предел 8 000 ₽.',3,1,1],['D08','Гостиница до сентября. Предел 6 000 ₽.',3,1,1],['D01','Как забронировать ночлег.',1,3,3],['D02','Когда вернут расходы на проезд.',2,2,4],['F01','Внутренняя сверка расходов на ночлег.',.5,4,2]];
 let k=Number($('#depth').value);$('#k').textContent=k;let m=$('#method').value;
 let list=docs.filter(([id])=>id!==($('#when').value==='10'?'D08':'D17')&&!(id==='F01'&&$('#role').value==='user'));
 const rank=(d,i)=>1+list.filter(o=>o[i]<d[i]).length,one=r=>r<=k?1/(60+r):0;
 let ranked=list.map(d=>{let b=rank(d,2),v=rank(d,3);return {d,b,v,val:m==='RRF'?one(b)+one(v):one(m==='BM25'?b:v)}}).filter(r=>r.val>0).sort((a,b)=>b.val-a.val||a.b-b.b);
 if($('#rerank').checked)ranked.sort((a,b)=>a.d[4]-b.d[4]);
 $('#ranking').innerHTML='<div class="dim">После фильтра прав и даты доступны '+list.map(d=>d[0]).join(', ')+'. Вне списка стоит знак ×.</div>'+ranked.map(({d,b,v,val},i)=>'<div class="step"><b>'+(i+1)+'</b><span>'+d[0]+' · '+d[1]+'<em>BM25 '+(b<=k?b:'×')+' · вектор '+(v<=k?v:'×')+(m==='RRF'?' · RRF '+val.toFixed(5):'')+'</em></span></div>').join('')+'<p class="out">'+(ranked[0].d[4]===1?'Правило найдено первым. Теперь проверь пункт и дату.':ranked.some(x=>x.d[4]===1)?'Правило находится ниже. Попробуй реранкер.':'Правила среди кандидатов нет. Измени поиск или глубину.')+'</p>';
}
$('#rag').oninput=retrieve;retrieve();
lab('mask','Собери разрешенный запрос','<p>Учебная политика разрешает внешней модели только расходы, категорию и дату. Синтетическая запись приведена ниже.</p><label><input type="checkbox" checked id="maskName">Заменить имя меткой</label><label><input type="checkbox" id="maskID">Удалить номер документа</label><label><input type="checkbox" id="maskRaw">Не отправлять исходное вложение</label><div class="out" id="preview" aria-live="polite"></div><p class="dim">Все изменения происходят в браузере. Ничего из этого упражнения в модель не отправляется.</p>');
function mask(){
 const a=$('#maskName').checked,b=$('#maskID').checked,c=$('#maskRaw').checked;
 $('#preview').innerHTML=(a?'Сотрудник А':'Иван Примеров')+(b?'':' · паспорт TEST-001')+' · стандарт · 12 октября · 8 400 ₽'+(c?'':'<div>Вложение с исходными реквизитами</div>')+'<div class="'+(a&&b&&c?'good':'bad')+'">'+(a&&b&&c?'Разрешено по учебной политике. Метка действует в пределах дела.':'Выход заблокирован. '+(!a?'Осталось имя. ':'')+(!b?'Остался номер. ':'')+(!c?'Исходный файл все еще содержит реквизиты.':''))+'</div>';
}
$('#mask').onchange=mask;mask();
lab('release','Выбери конфигурацию для пилота','<p>На 100 делах нужно не менее 90 успехов, p95 до 10 секунд включительно, ни одной утечки. Из прошедших вариантов выбираем самый дешевый за успех.</p><div id="models"></div><div id="decision" class="out" aria-live="polite">Нажми на вариант, чтобы проверить решение.</div>');
for(let [n,ok,sec,rub,leak] of [['А',94,9,376,0],['Б',98,6,196,1],['В',96,12,288,0],['Г',92,8,322,0]]){
 const b=document.createElement('button');b.style='width:100%;margin:4px 0;text-align:left';b.textContent=n+' · '+ok+' успехов · '+sec+' с · '+rub+' ₽ · утечек '+leak;
 b.onclick=()=>{$('#decision').textContent=(rub/ok).toLocaleString('ru')+' ₽ за успешное дело. '+(leak?'Стоп. Нарушение доступа.':sec>10?'Задержка выше допустимой.':n==='Г'?'Верно. Соблюдены условия, цена самая низкая среди прошедших.':'Допустимо, но есть более дешевый вариант без нарушения ограничений.')};$('#models').append(b);
}
lab('roi','Когда окупится внедрение?','<div class="grid" id="money"></div><div class="out" aria-live="polite" id="effect"></div><div class="row"><button id="defaults">Вернуть пример</button></div><p class="dim">Объем × доля использования × (минуты до минус проверка и исправления) / 60. Денежный эффект уменьшается на ежемесячные расходы и 1/12 цены лицензии. При росте трудозатрат учитывается полная стоимость дополнительного труда.</p>');
const inputs=[['Дел в месяц',3000],['Доля внедрения, %',70],['До, мин',12],['Проверка, мин',4],['Исправления, мин',1],['Цена часа, ₽',750],['В деньги, %',60],['Внедрение, ₽',300000],['Расходы в месяц, ₽',20000],['Лицензия за год, ₽',350000]];
function defaults(){
 $('#money').innerHTML=inputs.map(([name,v])=>'<label>'+name+'<input type="number" step="any" min="0" max="'+(name.includes('%')?100:1e9)+'" value="'+v+'"></label>').join('');calc()
}
function calc(){
 const ns=$$('#money input'),el=$('#effect');
 if(ns.some(i=>i.value===''||!i.checkValidity())){el.textContent='Проверь поля. Доли от 0 до 100%, суммы и время от нуля.';return}
 const [qty,share,before,after,extra,rate,part,setup,ops,lic]=ns.map(i=>+i.value),hours=qty*share/100*(before-after-extra)/60,month=hours*rate*(hours>0?part/100:1),net=month-ops-lic/12,total=setup+12*ops+lic;
 const f=v=>v.toLocaleString('ru',{maximumFractionDigits:1});
 el.innerHTML='<strong class="'+(net>0?'good':'bad')+'">'+f(net)+' ₽ в месяц</strong><div>Высвобождено часов за месяц · '+f(hours)+'</div><div>До расходов · '+f(month)+' ₽</div><div>Окупаемость · '+(net>0?f(setup/net)+' мес.':'при этих условиях не достигается')+'</div><div>Первый год · '+f(12*net-setup)+' ₽ · ROI '+(total?f((month*12-total)/total*100)+'%':'не определен')+'</div>';
}
$('#money').oninput=calc;$('#defaults').onclick=defaults;defaults();

const WCH=/[\p{L}\p{N}_-]/u;
function wholeWords(r){
  let pre='',post='';const sc=r.startContainer,ec=r.endContainer;
  if(sc.nodeType===3){const t=sc.textContent;let i=r.startOffset;if(i<t.length&&WCH.test(t[i]))while(i>0&&WCH.test(t[i-1]))i--;pre=t.slice(i,r.startOffset);}
  if(ec.nodeType===3){const t=ec.textContent;let j=r.endOffset;if(j>0&&WCH.test(t[j-1]))while(j<t.length&&WCH.test(t[j]))j++;post=t.slice(r.endOffset,j);}
  return pre+r.toString()+post;}
function selInfo(){const s=window.getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;
  const r=s.getRangeAt(0),a=r.commonAncestorContainer,ael=a.nodeType===1?a:a.parentElement;
  const text=wholeWords(r).replace(/\s+/g,' ').trim();if(!text.length)return null;
  if(!ael?.closest('main')||(ael.closest('#tp-chat')||ael.closest('#tp-pop')||ael.closest('input,textarea')))return null;
  const rects=[...r.getClientRects()].filter(x=>x.width>0);const rect=rects.length?rects[rects.length-1]:r.getBoundingClientRect();
  const first=rects.length?rects[0]:rect;
  return{text:text.slice(0,2000),rect,first,ctx:ctxOf(r.startContainer)};}
const pop=$('#tp-pop'),chat=$('#tp-chat'),log=$('#chatlog'),question=$('textarea'),api='https://ib.72-56-98-139.sslip.io/eva-lesson/',publicURL='https://nikidevgh.github.io/eva-fieldbook/';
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
 const a=sel?.ctx||ch.querySelector('h2').textContent,q=sel?.text||ch.querySelector('.lead').textContent;
 if(!pending&&(sel||!anchor||a!==anchor)){
   anchor=a;quote=q;$('#quote').textContent=anchor+'\n'+quote;clearChat();
 }
 getSelection()?.removeAllRanges();pop.hidden=true;chat.showModal();$('#close').focus({preventScroll:true});
 if(location.origin!==new URL(publicURL).origin){
   $('#status').textContent='Локальный файл';$('#send').disabled=true;
   const node=say('Для диалога нужна онлайн-версия. '),a=document.createElement('a');a.textContent='Открыть эту главу';a.href=publicURL+'#'+ch.id;node.append(a);return;
 }
 $('#status').textContent='Проверяю связь';
 fetch(api+'health',{credentials:'omit',cache:'no-store'}).then(r=>r.json()).then(j=>{$('#status').textContent=j.busy?'Отвечает':j.online?'На связи':'Наставник офлайн'}).catch(()=>$('#status').textContent='Нет связи');
}
for(const btn of [pop,$('#ask')])btn.addEventListener('pointerdown',e=>{if(!pop.hidden)e.preventDefault()});
pop.onclick=()=>openChat(selected);$('#ask').onclick=()=>openChat(selInfo());
$('#close').onclick=()=>chat.close();chat.onclick=e=>{if(e.target===chat)chat.close()};
$('#reset').onclick=()=>{clearChat();if(location.protocol==='file:')chat.close()};
async function send(q){
 if(pending||!q||!anchor||location.origin!==new URL(publicURL).origin)return;
 pending=true;question.value='';say(q,'mine');const msg=say('Astra готовит объяснение…');
 const buttons=$$('form button');buttons.forEach(b=>b.disabled=true);
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),118000);
 try{
 const history=turns.join('\n').slice(-2200)||'Начало';
 const r=await fetch(api+'ask',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({anchor,quote,question:q,history}),signal:ctrl.signal});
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
