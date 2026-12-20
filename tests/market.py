exec(open("tests/bridge.py").read().split('send(op="open"')[0])
import hashlib,json
def resource(kind):
 p.wait_for_function("kind=>bridge.some(m=>m.resource===kind)",arg=kind)
 return p.evaluate("kind=>bridge.splice(bridge.findIndex(m=>m.resource===kind),1)[0]",kind)
def extension(version):
 return dict(format=1,id="community.test",name="테스트 목록",author="Example",version=version,steps=[dict(kind="rx",rx=True,exact=True,find="^(.+)$",replace="- $1")])
def refresh(version,corrupt=False):
 item=extension(version)
 data=json.dumps(item)
 entry={k:v for k,v in item.items() if k!="steps"}
 checksum=hashlib.sha256(data.encode()).hexdigest()
 entry.update(description="목록 변환",sha256=checksum)
 send(op="resource",ticket=resource("catalog")["ticket"],data=json.dumps(dict(format=1,revision="a"*40,entries=[entry])))
 p.fill("#extQuery","테스트 목록")
 click("catalogInstall:community.test")
 req=resource("package")
 assert req["id"]=="community.test"
 send(op="resource",ticket=req["ticket"],data=payload(data+" " if corrupt else data))
send(op="open",token="md",name="tasks.txt",data=payload("one\ntwo"))
click("plugins")
refresh("1.0.0",True)
p.locator("#toast",has_text="SHA-256").wait_for()
assert not p.evaluate("localStorage.getItem('quire.extensions')")
click("refreshCatalog")
refresh("1.0.0")
p.locator("#modal",has_text="작성자 이름").wait_for()
p.click("#confirmExtension")
click("runPlugin:0")
click("commitPlugin")
assert "- one" in text()
click("togglePlugin:0")
click("refreshCatalog")
p.locator('[data-tab="updates"]').click()
refresh("1.1.0")
p.click("#confirmExtension")
assert not p.locator('[data-op="runPlugin:0"]').count()
click("rollbackPlugin:0")
assert p.evaluate("JSON.parse(localStorage.getItem('quire.extensions'))[0].version")=="1.0.0"
click("togglePlugin:0")
click("deletePlugin:0")
click("dismiss")
send(op="open",token="js",name="sample.js",data=payload("const x={a:1};"))
click("more");click("menu:extras")
click("formatCode")
send(op="resource",ticket=resource("formatter")["ticket"],data=Path("dist/Formatter.js").read_text())
p.wait_for_function("()=>document.querySelector('.cm-content').innerText.includes('a: 1')")
p.locator(".formatDefaults summary").click();click("autoFormat")
for ext,src,hint in [
 ("java","class A{int i=2;}","int i = 2;"),
 ("ts","const n:number=1;","n: number = 1"),
 ("css","a{color:red}","color: red;"),
 ("html","<div><p>Hello</p></div>","Hello"),
 ("sql","select id,name from users where id=5","id = 5"),
 ("json",'{"n":999999999999999999}', '": 999999999999999999')]:
 send(op="open",token=ext,name="sample."+ext,data=payload(src))
 click("save")
 p.wait_for_function("ext=>bridge.some(x=>x.op==='save' && x.token===ext)",arg=ext)
 msg=p.evaluate("ext=>bridge.find(x=>x.op==='save' && x.token===ext)",ext)
 assert hint in base64.b64decode(msg['data']).decode(),(ext,msg)
 send(op="saved",id=msg['id'],token=ext,name=msg['name'])
send(op="open",token="bad",name="bad.js",data=payload("let = ;"))
click("save")
p.locator("#toast",has_text="저장 중단").wait_for()
assert not p.evaluate("bridge.some(x=>x.op==='save' && x.token==='bad')")
click("more");click("menu:extras");click("plainSave")
assert p.evaluate("bridge.some(x=>x.op==='save' && x.token==='bad')")
assert not errors
b.close()
pw.stop()
