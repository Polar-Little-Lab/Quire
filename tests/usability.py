"""Exercise RC19 follow-up workflows in the rendered app with the mock Mac host."""
exec(open("tests/bridge.py").read().split('send(op="open"')[0].replace("p.goto(Path", """p.add_init_script("Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'})")
p.goto(Path"""))
def menu(k):
    click("more");click("menu:"+k)
def width(selector):
    return p.locator(selector).bounding_box()["width"]
def snap(name):
    if os.getenv("SHOTS"):p.screenshot(path="/tmp/"+name+".png")
ed=p.locator(".cm-content").first
for i in range(10):
    send(op="open",token=str(i),name="report.json",path=f"/client{i}/report.json",data=payload('{"id":1}\n{"id":1}'))
click("tabPicker")
snap("tabs20")
p.fill("#tabQuery","client3")
key("Enter")
assert "client3" in p.inner_text("#title")
click("format");click("setformat")
assert not p.locator("#tabs0 .chosen .dirty").count()
menu("extras")
if not p.locator("#files").is_visible():click("side")
for name,arrow in [("files","ArrowRight"),("drawer","ArrowLeft")]:
    before=width("#"+name)
    grip=p.locator("#"+name+"Grip")
    grip.press(arrow)
    assert width("#"+name)==before+16
    grip.press("Home")
    assert width("#"+name)==before
    box=grip.bounding_box()
    x=box["x"]+4
    p.mouse.move(x,270);p.mouse.down();p.mouse.move(x+(50 if name=="files" else -50),270,steps=5);p.mouse.up()
    assert width("#"+name)>before
p.set_viewport_size(dict(width=780,height=600))
assert not p.locator("#files").is_visible() and width("main")>=480
snap("narrow20")
p.set_viewport_size(dict(width=1360,height=820))
assert width("#files")>222 and width("#drawer")>335
def select_pair():
    ed.locator(".cm-line").first.click(position=dict(x=1,y=10))
    for _ in range(8):key("Shift+ArrowRight")
    key("Meta+Shift+l")
    p.wait_for_function('()=>document.querySelector("#status").innerText.includes("2곳 선택")')
select_pair()
assert "2곳" in p.inner_text("#formatScope")
click("formatCode")
assert text().count('"id": 1')==2,repr(text())
assert "2곳 선택" in p.inner_text("#status")
click("compact")
assert text()=='{"id":1}\n{"id":1}',repr(text())
key("Meta+z")
assert text().count('"id": 1')==2
# Replace through the editor keymap. Playwright fill rewrites the editable
# DOM while CodeMirror may still hold secondary selections from Undo.
def replace_buffer(value):
    ed.focus()
    key("Meta+a")
    p.keyboard.insert_text(value)
    assert text()==value,repr(text())
replace_buffer('{"id":1}\n{"id":x}')
key("Meta+ArrowUp")
key("Meta+Alt+ArrowDown")
p.wait_for_function('()=>document.querySelector("#status").innerText.includes("커서 2개")')
for _ in range(8):key("Shift+ArrowRight")
assert "2곳 선택" in p.inner_text("#status"),p.inner_text("#status")
click("formatCode")
assert "2번째" in p.inner_text("#toast") and text()=='{"id":1}\n{"id":x}',p.inner_text("#toast")
click("dismiss")
menu("folder")
p.fill("#fileNeedle","id")
p.locator("#fileReplace summary").click()
p.fill("#fileSub","key")
click("review")
click("clearPlans")
assert p.locator("[data-op=batch]").is_disabled()
click("selectPlans")
assert p.locator("[data-op=batch]").is_enabled()
p.locator("#fileFilter summary").click()
p.fill("#glob","*.txt")
click("review")
click("allFileNames")
p.locator(".fileHits").first.wait_for()
assert not p.locator("#batchlabel").count()
click("collapseHits")
click("dismiss")
menu("folder")
p.locator(".fileHits").first.wait_for()
assert not p.locator(".fileHits[open]").count()
click("expandHits")
assert p.locator(".fileHits[open]").count()==10
click("dismiss")
click("plugins");click("catalogInstall:quire.tidy");p.click("#confirmExtension")
click("bind:ext_quire.tidy")
key("Control+Shift+j")
assert p.locator("#market kbd").is_visible()
click("dismiss")
replace_buffer("hello   ")
ed.focus();key("Control+Shift+j")
p.locator('[data-op="commitPlugin"]').wait_for()
click("hide")
assert not p.locator("#drawer").is_visible()
ed.locator(".cm-line").first.click(button="right")
click("menu:ext_quire.tidy")
click("commitPlugin")
assert text()=="hello" and not p.locator("#drawer").is_visible()
replace_buffer("👩‍💻🇰🇷가")
ed.focus();key("Meta+a")
assert "3자" in p.inner_text("#status"),p.inner_text("#status")
click("find");p.check("#inSelection")
click("new")
assert not p.is_checked("#inSelection")
click("endfind")
menu("extras")
replace_buffer("SELECT 1")
click("save")
request=p.evaluate("bridge.filter(x=>x.op==='save').at(-1)")
send(op="saved",name="query.sql",token="sql1",path="/a/query.sql",id=request["id"])
assert p.input_value("#documentLanguage")=="SQL"
p.select_option("#sqlDialect","mysql")
send(op="open",token="sql2",name="query.sql",path="/b/query.sql",data=payload("SELECT 2"))
assert p.input_value("#sqlDialect")=="sql"
click("tabOptions")
p.fill("#tabQuery","/a/query.sql");key("Enter")
assert p.input_value("#sqlDialect")=="mysql"
click("dismiss")
click("split");click("addRight")
assert p.locator(".pane.focus").count()==1
divider=p.locator(".divider")
divider.press("ArrowLeft")
assert divider.get_attribute("aria-valuenow")=="45"
divider.press("Home")
assert divider.get_attribute("aria-valuenow")=="50"
assert not errors,errors
print("Tab picker, adjustable panels, multi-range JSON, batch selection, direct extensions OK")
b.close();pw.stop()
