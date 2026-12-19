exec(open("tests/ui.py").read().split("click('demo')")[0])
import json
def menu(n):click("more");click("menu:"+n)
click("dismissHint")
ed=p.locator('.cm-content').first
ed.fill("A😀B");ed.focus();key("Control+Home");key("ArrowRight");key("Insert")
p.keyboard.type("X")
assert text()=="AXB",repr(text())
key("Insert");menu("virtualSpace");ed.focus();key("Control+End");key("ArrowRight");key("ArrowRight")
assert text()=="AXB" and "+2" in p.inner_text("#status")
p.keyboard.type("Q")
assert text()=="AXB  Q",repr(text())
menu("direction:rtl");menu("direction:rtl");assert ed.get_attribute("dir")=="rtl"
menu("direction:ltr");assert ed.get_attribute("dir")=="ltr"
menu("language");click("lang:Python")
ed.fill("pri");ed.focus();key("Control+End");menu("functionComplete");click("insertFunction:0");assert text()=="print"
ed.fill('range(len("abc"), ');ed.focus();key("Control+End");menu("callTip")
assert "range(stop)" in p.inner_text("#drawer")
click("hint:1");assert "step=1" in p.inner_text("#drawer")
click("hint:0");assert "range(stop)" in p.inner_text("#drawer")
click("dismiss")
menu("advanced");click("advSave")
cfg=p.evaluate("JSON.parse(localStorage['quire.advanced'])")
orig=cfg['margin'];cfg['margin']=13;cfg['menu']=['find']
p.check("#selectImport")
p.set_input_files("#advFile",dict(name="settings.json",mimeType="application/json",buffer=json.dumps(cfg).encode()))
p.check("#imp_menu");click("importSelected")
cfg=p.evaluate("JSON.parse(localStorage['quire.advanced'])")
assert cfg["menu"]==["find"] and cfg["margin"]==orig
click("dismiss")
menu("focusMode");assert not p.locator("#nav").is_visible()
key("Escape");assert p.locator("#nav").is_visible()
ed.fill("first")
with p.expect_popup() as event:menu("popout")
other=event.value;other.set_default_timeout(5000)
target=other.locator(".cm-content").first
target.wait_for()
assert target.inner_text()=="first"
target.fill("changed")
p.wait_for_function("document.querySelector('.cm-content').innerText.includes('changed')")
ed.fill("sync");other.wait_for_function("document.querySelector('.cm-content').innerText.includes('sync')")
other.close()
assert text()=="sync"
with p.expect_popup() as event:menu("moveWindow")
other=event.value
other.locator(".cm-content").first.wait_for()
assert p.locator("#tabs0 .tab").count()==1
other.locator(".cm-content").first.fill("from moved")
other.close()
p.locator(".cm-content",has_text="from moved").first.wait_for()
assert not errors,errors
b.close();pw.stop()
print("overwrite, virtual, direction, completion, argument hints, import and linked window OK")
