exec(open("tests/files.py").read().split('src="주문번호')[0])
assert p.locator("#tools button").evaluate_all("xs=>xs.length>0 && xs.every(x=>x.querySelector('svg'))")
click("settings");click("theme:1");click("hide")
ed=p.locator(".cm-content").first
ed.fill("대한사람 대한으로 길이 보전하세.\n\n대한사람 대한")
ed.focus();key("Control+End");key("Control+Space")
tip=p.locator(".cm-tooltip-autocomplete")
tip.wait_for()
assert tip.locator("li").count()>=2
assert tip.locator("li").first.evaluate("x=>x.getBoundingClientRect().height")==34
p.screenshot(path="dist/Completion4.png",clip={"x":max(0,tip.bounding_box()["x"]-110),"y":max(0,tip.bounding_box()["y"]-103),"width":490,"height":230})
key("Escape")
click("settings");click("theme:0");click("hide")
md="""# 릴리스 노트

**Quire**에서 Markdown과 JSON 파일을 더 편하게 읽을 수 있습니다.

> 원문을 편집하면 오른쪽에 결과가 표시됩니다.

## 작업 목록

- [x] 가이드 정리
- [ ] 새 테마 살펴보기

| 파일 | 보기 방식 |
| --- | --- |
| README.md | 문서 보기 |
| data.json | 들여쓰기 |

```js
const editor = "Quire"
```
"""
load("README.md",md.encode())
read=p.locator(".readPanel article")
read.locator("h1").wait_for()
assert read.locator("strong").inner_text()=="Quire"
assert read.locator("td").count()==4 and read.locator("pre").inner_text().strip()=='const editor = "Quire"'
assert output()==md.encode()
p.locator("#toast").wait_for(state="hidden");shot("Markdown4")
ed.fill("# 수정됨\n\n<script>alert(1)</script>\n\n![x](https://example.invalid/x)\n\n[link](javascript:alert(1))")
read.locator("h1",has_text="수정됨").wait_for()
assert not read.locator("script,img,a,iframe").count()
click("togglePreview");assert not read.count()
click("togglePreview");read.wait_for()
grip=p.locator(".readerGrip")
grip.press("ArrowLeft")
assert grip.get_attribute("aria-valuenow")=="47"
grip.dblclick()
assert grip.get_attribute("aria-valuenow")=="42"
raw='{"project":"Quire","version":"1.0.0-rc.4","files":[{"id":123456789123456789,"name":"README.md","open":true},{"id":2,"name":"data.json","open":false}]}'
load("data.json",raw.encode())
read.locator(".readJSON").wait_for()
assert output()==raw.encode() and '123456789123456789' in read.inner_text()
p.locator("#toast").wait_for(state="hidden");shot("JSON4")
click("applyJSON")
assert output().startswith(b'{\n  "project"')
ed.focus();key("Control+z")
assert output()==raw.encode()
ed.fill('{"broken":}')
p.locator(".previewError").wait_for()
assert p.locator('[data-op="applyJSON"]').is_disabled()
click("settings");p.uncheck("#autoPreview");click("hide")
load("example.markdown",md.encode())
assert not read.count()
click("togglePreview");read.locator("h1").wait_for()
assert not errors,errors
print("Completion, safe Markdown, JSON preservation, apply and undo passed")
b.close();pw.stop()
