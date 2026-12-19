exec(open('tests/ui.py').read().split("click('demo')")[0])
def menu(n):click('more');click('menu:'+n)
click("dismissHint")
ed=p.locator(".cm-content").first
ed.fill("alpha beta")
menu("project1")
click("projectAdd");click("projectAdd")
assert p.locator('[data-op^="projectOpen:"]').count()==1
click("project2");assert not p.locator('[data-op^="projectOpen:"]').count()
click("project3");click("projectAdd")
click("dismiss");click("new");ed.fill("alpha private")
menu("project1");click("projectSearch")
p.fill("#needle","alpha");p.wait_for_timeout(350);click("review")
p.locator("#file0").wait_for()
assert p.locator("#file1").count()==0
click("endfind")
menu("orderTabs");click("order:name-down");click("dismiss")
click("settings");click("advanced")
p.check("#advPairs");p.check("#ctxfind");p.fill("#advMargin","18");p.fill("#advRuler","80");click("advSave")
assert p.is_checked("#ctxfind")
with p.expect_download() as dl:click("advExport")
import json
cfg=json.loads(dl.value.path().read_text())
assert cfg["menu"]==["find"] and "private" not in str(cfg)
click("advReset")
p.set_input_files("#advFile",dl.value.path())
p.locator("#ctxfind:checked").wait_for()
click("dismiss")
ed.click(button="right");click("menu:find");click("endfind")
menu("switches");click("flip:all");click("dismiss")
menu("eolCRLF");assert "CRLF" in p.inner_text("#status")
p.wait_for_timeout(1200);p.reload();p.wait_for_selector(".cm-content")
menu("project3");click("projectOpen:0")
assert "alpha beta" in text(),text()
click("help");click("matrix")
assert p.locator("#matrixRows details").count()==496
p.select_option("#matrixScope",label="추가 검토")
assert p.locator("#matrixRows details").count()==268
p.select_option("#matrixScope",label="전체");p.select_option("#matrixStatus",label="표본 일치")
assert p.locator("#matrixRows details").count()==67
p.fill("#matrixText","GOTO_END")
assert p.locator("#matrixRows details").count()==1
click("dismiss")
menu("VIEW_GOTO_END")
assert p.locator("#tabs0 .tab").last.evaluate("x=>x.classList.contains('chosen')")
menu("VIEW_GOTO_START")
assert p.locator("#tabs0 .tab").first.evaluate("x=>x.classList.contains('chosen')")
click("find");p.fill("#needle","alpha")
menu("results");click("resultRemove:0")
assert p.locator('[data-op^="resultJump:"]').count()==0
assert not errors,errors
b.close();pw.stop()
