exec(open("tests/ui.py").read().split("# START_DEMO")[0])
for width,height in [(1280,820),(800,600),(390,670)]:
 p.set_viewport_size(dict(width=width,height=height))
 assert not p.locator('[data-op=demo],#hint').count()
 click("help")
 box=p.locator("#modal")
 dims=box.bounding_box()
 for op in p.locator(".lesson aside button[data-op^='help:']").evaluate_all("xs=>xs.map(x=>x.dataset.op)"):
  click(op)
  assert box.bounding_box()==dims,(op,dims,box.bounding_box())
  assert box.evaluate("x=>x.scrollHeight<=x.clientHeight+1 && x.querySelector('.lessonbody').scrollWidth<=x.querySelector('.lessonbody').clientWidth+1"),op
  assert not any(t in box.inner_text() for t in ["기능 대조표","오프라인 HTML","다운로드","브라우저"])
  if width==1280 and op=="help:파일과 검색":box.screenshot(path="dist/Guide3.png")
 click("hide")
 click("settings")
 p.select_option("#mode",label="다크")
 assert box.evaluate("x=>x.scrollWidth<=x.clientWidth+1")
 if width==1280:box.screenshot(path="dist/Settings3.png")
 click("hide")
assert not errors,errors
b.close();pw.stop()
