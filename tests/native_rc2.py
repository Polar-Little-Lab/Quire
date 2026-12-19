exec(open("tests/bridge.py").read().split('send(op="open"')[0])
def menu(n):click('more');click('menu:'+n)
def last():return p.evaluate("bridge.at(-1)")
click("dismissHint")
send(op="open",token="abc",name="x.txt",path="/tmp/x.txt",data=payload("abc"))
menu("instanceCopy");req=last();assert req["op"]=="independent" and not req["move"]
send(**req,ok=True);assert text()=="abc"
menu("instanceMove");req=last();assert req["move"]
p.locator(".cm-content").first.fill("edit")
send(**req,ok=True);assert text()=="edit"
click("recovery");assert last()["op"]=="diskHistory"
send(op="diskHistory",paths=["/tmp/f.txt"],enabled=True)
click("openDisk:0");assert last()==dict(op="openDisk",index=0,path="/tmp/f.txt")
click("clearDisk");assert last()["op"]=="clearDisk"
click("toggleDisk");assert last()["op"]=="toggleDisk"
menu("workspaceTree");p.locator("#drawer [data-op='tree']").click()
assert last()["op"]=="pickRoot"
rows=[dict(ref="xyz",path="/tmp/a/b/f.txt",name="f.txt",size=6,webkitRelativePath="a/b/f.txt")]
send(op="workspace",root="/tmp",items=rows)
assert not p.locator("#drawer [data-op='treefile:0']").count()
p.locator("#drawer summary").last.click()
p.locator("#drawer [data-op='treefile:0']").click()
assert last()["op"]=="refOpen" and last()["token"]=="xyz"
click("refreshRoot");assert last()["op"]=="refreshRoot"
click("removeRoot");assert last()["op"]=="removeRoot"
assert not p.locator(".explorer").count()
menu("saveas");x=last();assert x["token"]==None
send(op="saved",id=x["id"],name="changed.txt",token="b",path="/tmp/changed.txt")
assert p.inner_text("#title")=="changed.txt"
menu("saveCopy");x=last();assert x["token"]==None
send(op="saved",id=x["id"],name="copy.txt",token="c",path="/tmp/copy.txt")
assert p.inner_text("#title")=="changed.txt"
menu("save");assert last()['token']=="b"
assert not errors,errors
print("Disk history, folder, refresh, removal, save-as and copy OK")
b.close();pw.stop()
