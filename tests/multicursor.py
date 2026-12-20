"""Exercise the steps printed in the guide, including the macOS keymap."""
exec(open("tests/ui.py").read().split("t=time.monotonic()")[0])
p.add_init_script("Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'})")
p.goto(Path('dist/Quire.html').resolve().as_uri())
press=p.keyboard.press
click("help")
field=p.locator("#shortcutQuery")
assert p.locator(".shortcutTable kbd").count()==108
assert p.locator(".shortcutTable tbody tr").count()==96
for term,label in [("Ctrl+V","아래 페이지"),("Alt+I","후보 열기"),("Cmd+End","문서 끝")]:
    field.fill(term)
    assert label in p.inner_text("#shortcutList"),term
field.fill("Cmd+Shift+L")
assert "일치 항목 모두 선택" in p.inner_text("#shortcutList")
field.fill("다중 커서")
assert p.locator(".shortcutTable tbody tr").count()==5
field.fill("없는 명령")
assert "없습니다" in p.inner_text("#shortcutList")
pages=p.locator('.lesson aside button').evaluate_all('xs=>xs.map(x=>x.dataset.op)')
assert len(pages)==13
import json
pictures=set()
paragraphs=set()
for op in pages:
    click(op)
    for summary in p.locator('.guidePath summary').all():summary.click()
    p.wait_for_function('''()=>{const a=[...document.querySelectorAll(".guideSteps img")];
        return a.length && a.every(x=>x.complete&&x.naturalWidth>0)}''')
    assert p.locator('.lessonbody').evaluate('x=>x.scrollWidth<=x.clientWidth+1'),op
    body=p.locator(".lessonbody")
    pictures.update(body.locator(".guideSteps img").evaluate_all("imgs=>imgs.map(i=>i.src.split(',')[1])"))
    texts=body.locator("p, h4").all_text_contents()
    assert not paragraphs.intersection(texts),op
    paragraphs.update(texts)
    if op!="help:다중 변경":
        assert "같은 내용 찾아 선택" not in body.inner_text(),op
    if op=="help:다중 변경":
        assert body.locator(".guideSteps img").count()==6
        assert "CUSTOMER" in body.inner_text()
    if op=="help:다중 커서":
        assert "CUSTOMER" not in body.inner_text()
        if os.getenv("SHOTS"):p.locator("#modal").screenshot(path="/tmp/cursors14.png")
        assert not body.locator(".shortcutTable").count()
        assert body.locator(".guideSteps img").count()==5
    for target in body.locator(".relatedGuides button").evaluate_all("xs=>xs.map(b=>b.dataset.op)"):
        click(target)
        assert p.locator(".lesson aside [aria-current]").get_attribute("data-op") == target.replace("guideJump:","help:")
        click(op)
assert pictures=={v[2] for v in json.loads(Path("src/guideShots.json").read_text()).values()}
click("help:열 편집")
click("guideJump:다중 커서")
click("multiKeys")
assert field.input_value()=="다중 커서"
assert p.locator(".shortcutTable tbody tr").count()==5
click("help:다중 커서")
click("guideJump:다중 변경")
click("changeKeys")
assert field.input_value()=="다중 변경"
assert p.locator(".shortcutTable tbody tr").count()==2
assert "⌘D" in p.inner_text("#shortcutList") and "⇧⌘L" in p.inner_text("#shortcutList")
click("hide")
for cmd,topic in [("tailmenu","대용량과 로그"),("project1","프로젝트와 설정"),("marks","파일과 검색")]:
    click("more")
    click("menu:"+cmd)
    p.locator("#drawer .dh button[data-op^='help:']").click()
    assert p.locator(".lessonbody h2").inner_text()==topic
    click("hide")
    click("dismiss")
ed=p.locator(".cm-content").first
ed.fill("id\nuser_name\nemail")
for i in range(3):
    ed.locator(".cm-line").nth(i).click(position=dict(x=205,y=10),modifiers=["Meta"] if i else [])
p.wait_for_function('()=>document.querySelector("#status").innerText.includes("커서 3개")')
press("ArrowLeft")
press("ArrowRight")
p.keyboard.type(" = ")
assert ed.inner_text()=="id = \nuser_name = \nemail = "
p.wait_for_timeout(250)
if p.locator(".cm-tooltip-autocomplete").count():press("Escape")
press("Escape")
assert "커서" not in p.inner_text("#status")
ed.fill("USER_ID\nUSER_NAME\nUSER_EMAIL")
def select_first():
    ed.locator(".cm-line").first.click(position=dict(x=1,y=10))
    for _ in range(4):press("Shift+ArrowRight")
def selections(n):
    p.wait_for_function('(n)=>document.querySelector("#status").innerText.includes(n+"곳 선택")',arg=n)
def cursors(n):
    p.wait_for_function('(n)=>document.querySelector("#status").innerText.includes("커서 "+n+"개")',arg=n)
select_first()
press("Meta+d")
selections(2)
press("Escape")
select_first()
press("Meta+Shift+l")
selections(3)
press("Escape")
assert "곳 선택" not in p.inner_text("#status")
ed.locator(".cm-line").first.click(position=dict(x=1,y=10))
press("Meta+Alt+ArrowDown")
cursors(2)
press("Escape")
ed.locator(".cm-line").nth(2).click(modifiers=["Meta"],position=dict(x=1,y=10))
cursors(2)
select_first()
click("more")
p.fill("#filter","다중 커서")
assert not p.locator('[data-op="menu:multiSelect"]:visible').count()
click("menu:help:다중 커서")
assert p.locator(".lessonbody h2").inner_text()=="다중 커서"
click("hide")
select_first()
click("more")
for name in ["다중 선택 옵션","다중 변경","같은 내용 찾아 선택"]:
    p.fill("#filter",name)
    assert p.locator('[data-op="menu:multiSelect"]:visible').inner_text()=="같은 내용 찾아 선택"
click("menu:multiSelect")
assert "일치 항목 모두 선택" in p.inner_text("#drawer")
click("help:다중 변경")
assert p.locator(".lessonbody h2").inner_text()=="다중 변경"
if os.getenv("SHOTS"):p.locator("#modal").screenshot(path="/tmp/guide-test.png")
click("hide")
assert not p.is_checked("#multiWord")
click("multi:all")
selections(3)
p.keyboard.type("CUSTOMER")
assert ed.inner_text()=="CUSTOMER_ID\nCUSTOMER_NAME\nCUSTOMER_EMAIL",ed.inner_text()
assert not errors,errors
b.close()
pw.stop()
print("Multi-cursor guide, illustrations, search and simultaneous edits OK")
