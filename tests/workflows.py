"""macOS bridge workflows, including cancellation and concurrent edits."""
exec(open("tests/bridge.py").read().split('send(op="open"')[0].replace("p.goto(Path", """p.add_init_script("Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'})")
p.goto(Path"""))
ed=p.locator(".cm-content").first
dirty=p.locator("#tabs0 .chosen .dirty")
def last_save():
    return p.evaluate("bridge.filter(x=>x.op==='save').at(-1).id")
def saved(token):
    send(op="saved",name="demo.sql",path="/"+token+"/demo.sql",token=token,id=last_save())
ed.fill("SELECT 1;")
click("save")
saved("A")
assert p.inner_text("#status [data-op=language]")=="SQL"
ed.focus()
key("Control+End")
p.keyboard.type("X")
assert dirty.count()
key("Meta+z")
assert not dirty.count(),text()
def read(token,folder):
    send(op="open",token=token,path="/"+folder+"/demo.sql",name="demo.sql",data=payload("SELECT 2;"))
read("dup","A")
assert "SELECT 1;" in text()
read("B","B")
tabs=p.locator("#tabs0 .filename")
names=tabs.all_text_contents()
assert len(names)==2 and names[0]!=names[1],names
click("more");click("menu:folder")
p.fill("#fileNeedle","SELECT")
p.press("#fileNeedle","Enter")
p.wait_for_selector(".fileHits mark")
tabs.first.click()
assert p.locator(".fileHits mark:visible").count()==2
click("dismiss")
click("more");click("menu:folder")
assert p.input_value("#fileNeedle")=="SELECT"
click("dismiss")
click("find");click("reveal")
p.fill("#needle","1")
p.fill("#substitute","42")
click("endfind")
click("more");click("menu:folder")
assert p.input_value("#fileNeedle")=="1" and p.input_value("#fileSub")=="42"
click("dismiss")
def close_and_save():
    p.locator('#tabs0 .chosen [data-op^="close:"]').click()
    click("saveClose")
ed.fill("new content")
close_and_save()
send(op="cancel",id=last_save())
assert dirty.count() and tabs.count()==2
close_and_save()
ed.fill("newer content")
saved("A")
assert dirty.count() and tabs.count()==2
close_and_save()
saved("A")
assert tabs.count()==1
ed.fill("A   \nA   ")
click("plugins");click("catalogInstall:quire.tidy");p.click("#confirmExtension")
click("pinPlugin:0")
click("dismiss")
ed.locator(".cm-line").first.click(position=dict(x=1,y=10))
for _ in range(4):key("Shift+ArrowRight")
key("Meta+Shift+l")
click("ext_quire.tidy")
click("scopeRanges")
click("commitPlugin")
assert text()=="A\nA",repr(text())
ed.focus()
key("Meta+z")
assert text()=="A   \nA   "
p.set_viewport_size(dict(width=780,height=640))
assert not p.locator("#pinnedExtensions .pinExt").is_visible()
click("pinnedMenu")
assert p.locator('#modal [data-op="menu:ext_quire.tidy"]').is_visible()
click("hide")
assert not errors,errors
print("Save, close, duplicate paths, search, pinned multi-range extension OK")
b.close();pw.stop()
