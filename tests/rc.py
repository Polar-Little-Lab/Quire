exec(open('tests/ui.py').read().split("click('demo')")[0])
def menu(n):click('more');click('menu:'+n)
click('dismissHint')
ed=p.locator('.cm-content').first
ed.fill('<root>text</root>')
menu("language");click("lang:XML")
ed.focus();key('Control+Home');key('ArrowRight');key('ArrowRight')
p.wait_for_selector(".cm-pairedTag")
assert p.locator(".cm-pairedTag").count()==2
menu("advanced");click("tokenStyle")
p.fill("#styleFG","#ab4511");p.select_option("#styleFont",label="굵게")
click("styleCommit")
assert p.evaluate('JSON.parse(localStorage["quire.advanced"]).tokens.XML.kw.fg')=='#ab4511'
p.uncheck("#advTags");click("advSave")
assert p.locator(".cm-pairedTag").count()==0
click("dismiss")
click("new");click("new");menu("orderTabs")
p.check("#chooseDoc2");p.check("#chooseDoc3");click("orderClose")
assert p.locator("#tabs0 .tab").count()==1
assert 'text' in text()
assert not errors,errors
b.close();pw.stop()
