exec(open('tests/ui.py').read().split("# START_DEMO")[0])
def menu(n):click("more");click('menu:'+n)
ed=p.locator(".cm-content").first
ed.fill("hello   \nhello\n\nworld")
menu('plugins');click('catalogInstall:quire.tidy');p.click('#confirmExtension');click('runPlugin:0')
p.locator('#modal .output').last.wait_for()
assert text().count('hello')==2
click('commitPlugin')
assert text().strip()=='hello\nworld', text()
click('togglePlugin:0')
assert p.locator('button[data-op="runPlugin:0"]').count()==0
click('togglePlugin:0');click('safeStart')
assert p.locator('button[data-op="runPlugin:0"]').count()==0
assert p.locator(".extPaused button").inner_text()=="확장 실행 재개"
assert p.locator(".extBlocked").is_disabled()
assert not p.locator('[data-op="togglePlugin:0"]').count()
click("dismiss");click("plugins")
assert p.locator('[data-tab="installed"]').get_attribute("aria-pressed")=="true"
assert p.locator(".extPaused").is_visible()
click("safeStart")
assert p.locator(".extActions .extPrimary").inner_text()=="실행"
assert "빈 줄과 중복 행" in p.inner_text("#extList")
click("togglePlugin:0");click("safeStart");click("safeStart")
assert not p.locator('[data-op="runPlugin:0"]').count()
click("togglePlugin:0")
ed.fill("abc\nabc")
click("runPlugin:0")
p.locator('#modal .output').last.wait_for()
click("hide")
assert text()=="abc\nabc"
click('deletePlugin:0')
click('dismiss')
menu('direction')
assert ed.get_attribute('dir')=='rtl'
assert not errors,errors
b.close();pw.stop()
print('plugin lifecycle and RTL ok')
