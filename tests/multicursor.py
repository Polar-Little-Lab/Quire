"""Exercise the steps printed in the guide, including the macOS keymap."""
exec(open("tests/ui.py").read().split("t=time.monotonic()")[0])
p.add_init_script("Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'})")
p.goto(Path('dist/Quire.html').resolve().as_uri())
press=p.keyboard.press
click("help")
field=p.locator("#shortcutQuery")
field.fill("Cmd+Shift+L")
assert "일치 항목 모두 선택" in p.inner_text("#shortcutList")
field.fill("다중 커서")
assert p.locator(".shortcutTable tbody tr").count()==7
field.fill("없는 명령")
assert "없습니다" in p.inner_text("#shortcutList")
for op in p.locator('.lesson aside button').evaluate_all('xs=>xs.map(x=>x.dataset.op)'):
    click(op)
    for summary in p.locator('.guidePath summary').all():summary.click()
    p.wait_for_function('''()=>{const a=[...document.querySelectorAll(".guideSteps img")];
        return a.length && a.every(x=>x.complete&&x.naturalWidth>0)}''')
    assert p.locator('.lessonbody').evaluate('x=>x.scrollWidth<=x.clientWidth+1'),op
click("hide")
ed=p.locator(".cm-content").first
ed.fill("USER_ID\nUSER_NAME\nUSER_EMAIL")
def select_first():
    ed.locator(".cm-line").first.click(position=dict(x=1,y=10))
    for _ in range(4):press("Shift+ArrowRight")
def cursors(n):
    p.wait_for_function('(n)=>document.querySelector("#status").innerText.includes("커서 "+n+"개")',arg=n)
select_first()
press("Meta+d")
cursors(2)
press("Escape")
select_first()
press("Meta+Shift+l")
cursors(3)
press("Escape")
assert "커서" not in p.inner_text("#status")
ed.locator(".cm-line").first.click(position=dict(x=1,y=10))
press("Meta+Alt+ArrowDown")
cursors(2)
press("Escape")
ed.locator(".cm-line").nth(2).click(modifiers=["Meta"],position=dict(x=1,y=10))
cursors(2)
select_first()
click("more")
p.fill("#filter","다중 선택 옵션")
click("menu:multiSelect")
click("help:다중 커서")
assert p.locator(".lessonbody h2").inner_text()=="다중 커서"
if os.getenv("SHOTS"):p.locator("#modal").screenshot(path="/tmp/guide-test.png")
click("hide")
assert not p.is_checked("#multiWord")
click("multi:all")
cursors(3)
p.keyboard.type("CUSTOMER")
assert ed.inner_text()=="CUSTOMER_ID\nCUSTOMER_NAME\nCUSTOMER_EMAIL",ed.inner_text()
assert not errors,errors
b.close()
pw.stop()
print("Multi-cursor guide, illustrations, search and simultaneous edits OK")
