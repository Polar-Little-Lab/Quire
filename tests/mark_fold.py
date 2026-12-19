exec(open("tests/bridge.py").read().split('send(op="open"')[0])
def menu(n):click('more');click('menu:'+n)
click('dismissHint')
ed=p.locator(".cm-content").first
ed.fill('alpha beta alpha')
ed.focus();key("Control+Home")
for i in range(5):key("Shift+ArrowRight")
menu("colorMarks")
for i in range(5):
 p.select_option('#colorSlot',index=i)
 click('paint:one')
 assert p.locator('.cm-content .paint'+str(i)).count()==1
 click('paint:all')
 assert p.locator('.cm-content .paint'+str(i)).count()==2
 click('paint:next');click('paint:prev')
 click('paint:clear')
 assert p.locator('.cm-content .paint'+str(i)).count()==0
 click('paint:all')
menu('copyPaint')
for i in range(5):
 click('copyColor:'+str(i))
 assert p.evaluate("bridge.at(-1).text")=='alpha\nalpha\n'
menu('colorMarks');click('paint:clearAll')
assert p.locator('[class^="paint"]',has_text='alpha').count()==0
print('five colors OK',flush=True)
menu("language");click("lang:JavaScript")
ed.fill('if (true) {\n'*8+'run();\n'+'}\n'*8)
menu('folds')
for i in range(1,9):
 click('foldDepth:'+str(i))
 p.wait_for_selector('.cm-foldPlaceholder')
 click('expandDepth:'+str(i))
 p.wait_for_selector('.cm-foldPlaceholder',state='detached')
print('folding OK',flush=True)
click("dismiss")
menu('cloneOther');assert p.locator('.pane').count()==2
menu('switchView');menu('syncOptions')
click('syncX');click('syncY');click('syncZoom')
assert not errors,errors
print('split OK',flush=True)
b.close();pw.stop()
