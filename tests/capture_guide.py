"""Refresh the in-app illustrations from a clean Quire build, never a live session.
Run npm run build, CHROME=/path/to/chromium python tests/capture_guide.py, then rebuild.
"""
import base64, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

shots = {}
def action(op):
    return page.locator(f'button[data-op="{op}"]:visible').first

def capture(name, target, width=355, height=92, above=25, left=None):
    el = action(target) if isinstance(target, str) else target
    page.mouse.move(2, 450)
    el.scroll_into_view_if_needed()
    page.wait_for_timeout(100)
    box = el.bounding_box()
    x = max(0,min(1120-width,round(box["x"]+(box["width"]-width)/2) if left is None else left))
    y = max(0,min(740-height,round(box["y"]-above)))
    assert box['x']>=x and box['x']+box['width']<=x+width and box['y']+box['height']<=y+height, (name,box)
    el.evaluate('e=>e.classList.add("guideTarget")')
    data = page.screenshot(clip=dict(x=x,y=y,width=width,height=height),animations="disabled")
    el.evaluate('e=>e.classList.remove("guideTarget")')
    shots[name] = [width,height,base64.b64encode(data).decode()]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME"),args=["--no-sandbox"])
    page = browser.new_page(viewport=dict(width=1120,height=740),device_scale_factor=1.5,color_scheme='light')
    page.set_default_timeout(4000)
    page.add_init_script("""Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'});
      window.webkit={messageHandlers:{quire:{postMessage(){}}}}""")
    page.goto(Path("dist/Quire.html").resolve().as_uri())
    page.add_style_tag(content=""".guideTarget{outline:2px solid #db182c!important;outline-offset:-2px!important;
    border-radius:6px!important;position:relative;z-index:2;box-shadow:none!important}
    .cm-selectionBackground.guideTarget{position:absolute;outline-offset:2px!important}""")
    for op in ['more','find','open','plugins','settings','split']:
        capture(op,op,width=250 if op=='open' else 355,height=50)
    action("settings").click()
    capture("keys","keys",410,62,12)
    action('hide').click()
    action('find').click()
    capture('regex','regex',265,46,6)
    action('regex').click()
    capture('advanced',page.locator('#boost').locator('..'),354,38,8,766)
    action('endfind').click()
    editor=page.locator('.cm-content').first
    page.add_style_tag(content="""
      .cm-cursorLayer{animation:none!important;visibility:visible!important}
      .cm-cursor.guidePoint::after{content:"";position:absolute;inset:-2px -8px -2px -4px;
        border:2px solid #db182c;border-radius:4px}
    """)
    def edit_shot(name,count):
        page.wait_for_function('n=>document.querySelectorAll(".cm-cursor").length===n',arg=count)
        page.mouse.move(2,450)
        page.wait_for_timeout(120)
        cursors=page.locator(".cm-cursor")
        cursors.evaluate_all('els=>els.forEach(e=>e.classList.add("guidePoint"))')
        box=page.locator(".cm-line").first.bounding_box()
        data=page.screenshot(clip=dict(x=0,y=int(box["y"])-6,width=310,height=91))
        shots[name]=[310,91,base64.b64encode(data).decode()]
        cursors.evaluate_all('els=>els.forEach(e=>e.classList.remove("guidePoint"))')
    editor.fill('id\nuser_name\nemail')
    for i in range(3):
        page.locator(".cm-line").nth(i).click(position=dict(x=205,y=10),modifiers=["Meta"] if i else [])
        if i==0:edit_shot("cursorStart",1)
    edit_shot("cursorAdd",3)
    capture("cursorCount","goto",84,32,3)
    page.keyboard.type(" = ")
    assert editor.inner_text()=="id = \nuser_name = \nemail = "
    edit_shot("cursorInput",3)
    page.keyboard.press("Escape")
    edit_shot("cursorEnd",1)
    editor.fill('USER_ID\nUSER_NAME\nUSER_EMAIL')
    editor.focus()
    page.locator('.cm-line').first.click(position={'x':1,'y':10})
    for _ in range(4):page.keyboard.press('Shift+ArrowRight')
    capture("first", page.locator(".cm-selectionBackground").first, 310, 91, 6, 0)
    page.keyboard.press('Meta+Shift+l')
    selections = page.locator('.cm-selectionBackground')
    selections.nth(2).wait_for()
    assert selections.count()==3
    box=selections.first.bounding_box()
    data=page.screenshot(clip=dict(x=0,y=int(box["y"])-6,width=310,height=91))
    shots['selection']=[310,91,base64.b64encode(data).decode()]
    page.keyboard.press('Escape')
    for op,term in [('project1','프로젝트 패널 1'),('macro','매크로'),('tailmenu','로그 추적'),
                    ('col','열 편집'),('extras','편집 도구'),('folder','여러 파일 검색'),('multiSelect','같은 내용 찾아 선택')]:
        action("more").click()
        page.fill('#filter',term)
        capture(op,'menu:'+op,506,117,70)
        if op!='multiSelect':action('hide').click()
    action('menu:multiSelect').click()
    capture('all','multi:all',333,137,81)
    action('multi:all').click()
    page.keyboard.type("CUSTOMER")
    assert editor.inner_text()=="CUSTOMER_ID\nCUSTOMER_NAME\nCUSTOMER_EMAIL"
    page.add_style_tag(content=".cm-tooltip-autocomplete,.cm-cursor{display:none!important}")
    edit_shot("replaced",3)
    action('dismiss').click()
    page.evaluate("""data=>window.quireReceive({op:'open',name:'메모.md',token:'guide',data})""",base64.b64encode(b'# Quire').decode())
    capture('preview','togglePreview',320,50)
    action("more").click()
    action("menu:folder").click()
    page.fill("#fileNeedle","Quire")
    page.press("#fileNeedle","Enter")
    hit=page.locator(".fileHits button").first
    hit.wait_for()
    page.add_style_tag(content=".queryRow.guideTarget{outline-offset:4px!important}")
    capture("fileQuery",page.locator(".queryRow"),335,88,14)
    capture("fileHit",hit,335,142,88)
    action("dismiss").click()
    page.evaluate("""data=>window.quireReceive({op:'open',name:'목록.txt',token:'guideList',data})""",base64.b64encode("회의\n회의\n기록".encode()).decode())
    action("plugins").click()
    action("catalogInstall:quire.tidy").click()
    page.click("#confirmExtension")
    action("safeStart").click()
    page.add_style_tag(content=".extPaused button.guideTarget,.extActions button.guideTarget,.dialogActions button.guideTarget{outline-offset:3px!important}")
    capture("extResume","safeStart",335,165,108,785)
    action("safeStart").click()
    capture("extRun","runPlugin:0",335,198,100,785)
    action("runPlugin:0").click()
    capture("extApply","commitPlugin",300,75,22,round(action("commitPlugin").bounding_box()["x"]+action("commitPlugin").bounding_box()["width"])-282)
    action("hide").click()
    action("dismiss").click()
    action("more").click()
    action("menu:extras").click()
    page.add_style_tag(content="#formatTools .guideTarget{outline-offset:3px!important}")
    capture("formatLanguage",page.locator("#documentLanguage"),335,94,38,785)
    page.select_option("#documentLanguage","SQL")
    page.select_option("#sqlDialect","mysql")
    page.locator("#documentLanguage").evaluate("el=>el.blur()")
    above=round(action("formatCode").bounding_box()["y"]-page.locator("#formatTools").bounding_box()["y"])+10
    capture("formatSQL","formatCode",335,above+50,above,785)
    action('dismiss').click()

    # Only synthetic documents are captured. Keep the same fixtures as the guide tables.
    def sample_file(name,text):
        page.evaluate("""p=>window.quireReceive(p)""",dict(op="open",name=name,token=name,
            data=base64.b64encode(text.encode()).decode()))
        assert editor.inner_text()==text
    def menu(op):
        action('more').click()
        action('menu:'+op).click()
    def panel(name,target,top=12,bottom=12):
        target=action(target) if isinstance(target,str) else target
        capture(name,target,335,round(target.bounding_box()['height'])+top+bottom,top,785)

    sample_file("도시.txt","서울\n부산\n대구")
    editor.focus()
    page.keyboard.press('Meta+a')
    page.keyboard.press('Meta+Alt+c')
    panel('columnMode',page.locator('#colmode'),38)
    for index,(op,value,expected) in enumerate([
        ('앞에 추가','KR-','KR-서울\nKR-부산\nKR-대구'),
        ('뒤에 추가','시','서울시\n부산시\n대구시'),
        ('번호 매기기','1','001 서울\n002 부산\n003 대구'),
        ('내용 교체','확인','확인\n확인\n확인')]):
        page.select_option('#colmode',label=op)
        page.fill('#colvalue',value)
        if op=='번호 매기기':page.fill('#widthNum','3')
        page.locator('#colvalue').evaluate('e=>e.blur()')
        assert page.inner_text('#colprev')==expected
        top=round(action('applyCol').bounding_box()['y']-page.locator('#colmode').bounding_box()['y'])+34
        capture('column'+str(index),'applyCol',335,top+49,top,785)
        action('applyCol').click()
        assert editor.inner_text()==expected
        page.keyboard.press('Meta+z')
        assert editor.inner_text()=="서울\n부산\n대구"
        if index!=3:
            page.keyboard.press('Meta+a')
            page.keyboard.press('Meta+Alt+c')

    menu('project1')
    page.fill('#projectName','지역 자료')
    page.press('#projectName','Enter')
    panel('projectAdd','projectAdd',78,51)
    action('projectAdd').click()
    action('projectSearch').click()
    panel('projectScope',page.locator('#scope'),38)
    action('dismiss').click()
    menu('macro')
    panel('record','record',12,12)
    action('record').click()
    action('trim').click()
    action('record').click()
    panel('macroPlay','macroPlay',91,55)
    action('dismiss').click()
    action('split').click()
    capture('addRight','addRight',510,145,12)
    action('hide').click()
    action('settings').click()
    capture('recovery','menu:recovery',516,87,20)
    action('menu:recovery').click()
    panel('restore','browseRecovery',57)
    action('dismiss').click()
    menu('tailmenu')
    panel('follow','starttail',12)
    action('dismiss').click()
    sample_file('상품.json','{"id":1}')
    page.locator('.readPanel article').wait_for()
    capture('jsonApply','applyJSON',316,121,10,804)
    action('applyJSON').click()
    assert editor.inner_text()=='{\n  "id": 1\n}'
    action('closePreview').click()
    sample_file('날짜.txt','2026-12-20')
    page.keyboard.press('Meta+Alt+f')
    if not page.locator('[data-op=regex]').evaluate('e=>e.classList.contains("chosen")'):
        action('regex').click()
    page.fill('#needle','([0-9]{4})-([0-9]{2})-([0-9]{2})')
    page.fill('#substitute','$3/$2/$1')
    page.locator('#substitute').evaluate('e=>e.blur()')
    rect=page.locator('#findbar').bounding_box()
    capture('dateApply','all',round(rect['width']),round(rect['height']),
            round(action('all').bounding_box()['y']-rect['y']),round(rect['x']))
    page.once("dialog",lambda d:d.accept())
    action('all').click()
    page.locator('.cm-line',has_text='20/12/2026').wait_for()
    browser.close()
Path('src/guideShots.json').write_text(json.dumps(shots,indent=1)+'\n')
