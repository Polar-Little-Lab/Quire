exec(open("tests/bridge.py").read().split('send(op="open"')[0])
send(op="open",token="a",path="/data/면접.md",name="면접.md",data=payload("인성\r\n상사와 갈등이 있다면?\r\n갈등 해소"))
send(op="open",token="b",path="/data/갈등.txt",name="갈등.txt",data=payload("본문만 검색"))
click("more");click("menu:folder")
assert p.evaluate("document.activeElement.id")=="fileNeedle"
def search(word):
 p.fill("#fileNeedle",word)
 p.press("#fileNeedle","Enter")
 p.locator("#plans [role=status]").wait_for()
search("갈등")
assert p.locator(".fileHits summary").count()==1
assert p.locator(".fileHits mark").all_text_contents()==["갈등","갈등"]
assert "2행" in p.inner_text(".fileHits button:first-of-type")
assert not p.locator("#batchlabel").count()
p.locator(".fileHits button").last.click()
assert p.inner_text("#title").startswith("면접.md")
assert p.evaluate("getSelection().toString()")=="갈등"
assert p.locator(".fileHits").is_visible()
p.check("#fileRegex")
assert not p.locator(".fileHits").count()
search("갈[등]")
assert p.locator(".fileHits mark").count()==2
p.uncheck("#fileRegex")
p.locator("#fileFilter summary").click()
p.fill("#glob","*.txt")
search("갈등")
assert "일치하는 내용이 없습니다" in p.inner_text("#plans")
p.fill("#glob","")
search("불일치")
assert "일치하는 내용이 없습니다" in p.inner_text("#plans")
p.fill("#fileNeedle","갈등")
p.select_option("#scope","선택한 폴더")
click("pick")
send(op="workspace",root="/data",items=[dict(name="기출.md",path="/data/기출.md",ref="x",size=22,webkitRelativePath="data/기출.md")])
assert p.input_value("#fileNeedle")=="갈등"
click("fileSearchRun")
p.wait_for_function("bridge.at(-1)?.op==='refRead'")
req=p.evaluate("bridge.at(-1)")
data=payload("<em>갈등</em>")
send(op="range",id=req["id"],data=data)
p.locator(".fileHits button").click()
assert not p.locator(".fileHits em").count()
assert p.evaluate("bridge.at(-1).op")=="refOpen"
send(op="open",name="기출.md",path="/data/기출.md",token="c",data=data)
assert p.evaluate("getSelection().toString()")=="갈등"
assert p.locator(".fileHits").is_visible()
p.select_option("#scope","열린 문서")
send(op="open",name="긴문서.txt",token="long",data=payload("내용\n"*500+"위치\n"*41))
send(op="open",name="다른문서.txt",token="other",data=payload("확인"))
click("more");click("menu:folder")
p.select_option("#scope","열린 문서")
search("위치")
assert p.locator(".fileHits mark").count()==40
p.locator(".fileHits button").last.click()
assert p.locator(".fileHits mark").count()==41
p.locator(".fileHits button").last.click()
p.wait_for_function('()=>document.querySelector(".cm-scroller").scrollTop>1000')
assert "541행" in p.locator(".fileHits button").last.inner_text()
assert not errors,errors
b.close();pw.stop()
