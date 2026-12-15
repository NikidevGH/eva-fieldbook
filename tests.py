"""Run using python tests.py. Optional --live sends one educational question."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
base=Path(__file__).parent.resolve()
public="https://nikidevgh.github.io/eva-fieldbook/"
def check(b,w,live=False):
    ctx=b.new_context(viewport=dict(width=w,height=820),has_touch=w<630,is_mobile=w<630)
    pg=ctx.new_page()
    pg.set_default_timeout(4000)
    errors=[]
    pg.on("pageerror",lambda e: errors.append(str(e)))
    url=public if live else (base/"docs/index.html").as_uri()
    response=pg.goto(url)
    if live:assert response.ok,response.status
    q=pg.locator
    assert q('article:visible').count()==1
    assert q('article').count()==52 and q('.chapter').count()==16
    pg.wait_for_timeout(230)
    assert pg.evaluate('window.scrollY')==0,pg.evaluate('window.scrollY')
    def navigate(id):
        pg.evaluate("id=>go(id)",id)
    def drawer():
        if w<=900:q('#menu').click()
    if w>=720:
        q('#phone').click()
        assert q('#qr img').evaluate('el=>el.naturalWidth')>100
        q('#closeQR').click()
    q('#next').click()
    q('#back').click()
    assert q('.speech').count()>=90 and q('.cast').count()==q('.take').count()==52
    assert pg.evaluate("pages.every(p=>p.querySelector('.cast')&&p.querySelector('.take')&&p.querySelector('h3'))")
    q('#filecase').click()
    assert 'Марина' in q('#helpBody').inner_text()
    q('#helpClose').click()
    navigate('ch1-3')
    q('#ch1-3 [data-who=sales]').click()
    assert 'не назначает срок' in q('#helpBody').inner_text()
    q('#helpClose').click()
    q('#dates button').nth(1).click()
    assert 'Денис' in q('#dates .out').inner_text()
    assert 'Анна отвечает тебе' in q('#ch1-3 .speech').nth(1).inner_text()
    navigate('ch1-2')
    assert q('#ch1-2 .mine-talk').count()==3
    assert all(v.startswith('Марина') for v in q('#ch1-2 .speech:not(.mine-talk) b').all_inner_texts())
    navigate('ch1-1')
    drawer();q('#plan').click();assert "6 ч 50 мин" in q('#helpBody').inner_text();q('#helpClose').click()
    drawer();q('#find').fill('маскиров')
    assert q('#results a').count()>0
    q('#results a').first.click()
    assert q('.chapter.show').get_attribute('id')=='ch9'
    navigate('ch1-3')
    q('.show .show .quiz button').nth(0).click()
    assert q('.quiz .bad').count()==1
    q('.show .show .quiz button').nth(1).click()
    assert q('.quiz .good').count()==1
    q('#exercise summary').click()
    q('#notes').fill('Локальная заметка')
    q('#next').click()
    pg.reload()
    assert q('#counter').inner_text()=='1 / 16'
    assert q('#ch2-1').is_visible()
    drawer();q('#review').click()
    assert 'Локальная заметка' in q('#helpBody').inner_text()
    q('#helpClose').click()
    navigate('ch5-2')
    for _ in range(5):q('#context .primary').click()
    assert q('#context .event').count()==5
    navigate('retrieval')
    q('#valid').check();q('#meaning').check()
    assert '4.2' in q('#list div').first.inner_text()
    navigate('run')
    for _ in range(6):q('#run .primary').click()
    assert 'Подскажи' in q('#run .event').nth(4).inner_text()
    q('#allowed').uncheck();q('#run .primary').click()
    assert 'отклонен' in q('#run .walk').inner_text()
    navigate('mask')
    q('#omit').check();q('#scrub').check()
    assert q('#payload .good').count()==1
    navigate('release')
    q('#release button').nth(1).click()
    assert 'Проходит' in q('#release .out').inner_text()
    navigate('money')
    assert 'совпала' in q('#effect').inner_text()
    q('#newFee').click()
    assert '60000' in ''.join(q('#effect strong').inner_text().split())
    q('#cash').fill('0');assert 'убыточны' in q('#effect').inner_text()
    navigate('exam')
    q('#startTimer').click();q('#another').click()
    q('#exam summary').click()
    assert 'скрипт' in q('#exam details').inner_text()
    q('#theme').click();q('#size').click()
    widths=pg.evaluate("""()=>pages.map(p=>{go(p.id,false);return [p.id,document.documentElement.scrollWidth,innerWidth,document.querySelectorAll('article.show').length]}).filter(([id,a,b,n])=>a>b+1||n!==1)""")
    assert not widths,widths
    if w==390 and not live:
        pg.screenshot(path='step.png')
    navigate('ch6-1')
    el=q('#ch6-1 p strong').first
    el.scroll_into_view_if_needed()
    el.evaluate("""el=>{const s=getSelection(),r=document.createRange();r.selectNodeContents(el);s.removeAllRanges();s.addRange(r)}""")
    q('#tp-pop').wait_for()
    if w<630:q('#tp-pop').tap()
    else:q('#tp-pop').click()
    assert q('#tp-chat').is_visible()
    assert 'RAG' in q('#quote').inner_text()
    if live:
        q('#tp-chat textarea').fill('Зачем мне как владельцу продукта проверять источник ответа на заявку о втором мониторе?')
        with pg.expect_response(lambda r:r.url.endswith('/ask') and r.request.method=='POST',timeout=120000) as res:
            q('#send').click()
        response=res.value
        import json
        sent=json.loads(response.request.post_data)
        assert sent['question'].startswith('Зачем мне как') and 'Локальная заметка' not in response.request.post_data
        print(response.status,flush=True)
        assert response.ok
        data=response.json()
        assert data['model']=='gpt-6.3-astra'
        pg.wait_for_function("!document.querySelector('#send').disabled")
        assert len(q('#chatlog .msg').last.inner_text())>80
        print(data["reply"][:420])
    q('#close').click()
    assert not errors,errors
    print('PASS',w,live,flush=True)
    ctx.close()
if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True)
        if '--live' in sys.argv:check(browser,390,True)
        else:
            for w in [1340,390,320,768]:check(browser,w)
        browser.close()

