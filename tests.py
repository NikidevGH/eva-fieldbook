"""Run using python tests.py. Optional --live sends one educational question."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
base=Path(__file__).parent.resolve()
public="https://nikidevgh.github.io/eva-fieldbook/"
def check(b,w,live=False):
    ctx=b.new_context(viewport=dict(width=w,height=820),has_touch=w<630,is_mobile=w<630)
    pg=ctx.new_page()
    pg.set_default_timeout(5000)
    errors=[]
    pg.on("pageerror",lambda e: errors.append(str(e)))
    pg.on("requestfailed",lambda req: print("failed:",req.url[:120],req.failure))
    r=pg.goto(public if live else (base/"docs/index.html").as_uri())
    if live:assert r.ok,r.status
    q=pg.locator
    assert q('.quiz').count()==13 and q('main section').count()==14
    assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    if w>720:
        q('#phone').click()
        assert q('#qr').is_visible() and q('#qr img').evaluate('el=>el.naturalWidth')>100
        q('#closeQR').click()
    if w<=900: q('#menu').click()
    q('#find').fill('маскиров')
    assert q('#results a').count()>0
    q('#find').fill('')
    q('nav a[href="#ch4"]').click()
    q('#ch4 .done').click()
    pg.reload()
    assert q('#ch4 .done').get_attribute('aria-pressed')=='true'
    q('#quiz1 button').nth(0).click()
    assert q('#quiz1 .bad').count()==1
    q('#quiz1 button').nth(1).click()
    assert q('#quiz1 .good').count()==1
    q('#approved').check()
    q('#timeout').check()
    for _ in range(7):q('#step').click()
    assert 'системе 1' in q('#stage').inner_text()
    q('#own').uncheck()
    q('#step').click()
    assert 'Отказ' in q('#steps').inner_text()
    q('#role').select_option('fin')
    q('#when').select_option('8')
    q('#rerank').check()
    assert 'D08' in q('#ranking .step').first.inner_text()
    q('#role').select_option('user')
    assert 'F01' not in q('#ranking').inner_text()
    q('#maskID').check();q('#maskRaw').check()
    assert q('#preview .good').count()==1
    q('#models button').last.click()
    assert 'Верно' in q('#decision').inner_text()
    assert '61083' in ''.join(q('#effect strong').inner_text().split())
    q('#money input').nth(6).fill('0')
    assert 'не достигается' in q('#effect').inner_text()
    q('#theme').click();q('#size').click()
    assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    q('#ch13 summary').first.click()
    assert q('#ch13 details[open]').count()==1
    el=q('#ch6 strong').first
    el.scroll_into_view_if_needed()
    el.evaluate("""el=>{const s=getSelection(),r=document.createRange();r.selectNodeContents(el);s.removeAllRanges();s.addRange(r)}""")
    q('#tp-pop').wait_for()
    if w<630:q('#tp-pop').tap()
    else:q('#tp-pop').click()
    assert q('#tp-chat').is_visible()
    assert 'Retrieval' in q('#quote').inner_text()
    if live:
        print("Sending question on published site",flush=True)
        q("textarea").fill('Объясни по-простому, как RAG помогает найти лимит гостиницы в регламенте.')
        with pg.expect_response(lambda r:r.url.endswith('/ask') and r.request.method=='POST',timeout=120000) as res:
            q('#send').click()
        response=res.value
        print(response.status,response.text()[:370],flush=True)
        assert response.ok
        assert response.json()['model']=='gpt-6.3-astra'
        pg.wait_for_function("!document.querySelector('#send').disabled")
        assert len(q('#chatlog .msg').last.inner_text())>80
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

