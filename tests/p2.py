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
click('safeStart');click('deletePlugin:0')
click('dismiss')
menu('direction')
assert ed.get_attribute('dir')=='rtl'
assert not errors,errors
b.close();pw.stop()
print('plugin lifecycle and RTL ok')
