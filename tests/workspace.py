exec(open("tests/ui.py").read().split("# START_DEMO")[0])
import tempfile
p.set_default_timeout(6000)
def panes():return p.locator('.pane').count()
def command(op):click('more');click('menu:'+op)
seed_documents()
click('settings');click('theme:2');p.select_option('#mode',label='다크');click('hide')
click('split');click('pairSplit:3')
assert panes()==2
click('split');click('addBelow')
assert panes()==3
key('F6')
p.keyboard.insert_text('draft 04')
click('split');click('clone')
assert panes()==4
p.keyboard.insert_text(' abc')
p.wait_for_timeout(200)
print('contents',p.locator('.cm-content').all_text_contents())
assert sum('draft 04 abc' in s for s in p.locator('.cm-content').all_text_contents())==2
key('F6');key('Control+z')
p.wait_for_timeout(150)
assert sum('draft 04 abc' in s for s in p.locator('.cm-content').all_text_contents())==0
p.keyboard.insert_text(' restored')
click('split');click('zoom')
assert p.locator('.pane:visible').count()==1
key('Control+Shift+Enter')
assert p.locator('.pane:visible').count()==4
g=p.locator('.divider').first.bounding_box()
x,y=g['x']+3,g['y']+10
p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-50,y);p.mouse.up()
ratio=p.locator('.branch').first.evaluate("el=>el.style.getPropertyValue('--ratio')")
click('recovery');click('checkpoint')
p.wait_for_timeout(300)
print('session',p.locator('#drawer').inner_text())
p.reload()
p.wait_for_selector('.cm-content')
assert panes()==4,panes()
assert ratio==p.locator('.branch').first.evaluate("el=>el.style.getPropertyValue('--ratio')")
assert sum('restored' in s for s in p.locator('.cm-content').all_text_contents())==2
click('recovery')
with p.expect_download() as d:click('exportSession')
sess=d.value.path().read_bytes()
click('dismiss')
count=p.locator('.tabs .tab').count()
click('recovery')
with p.expect_file_chooser() as fc:click("appendSession")
fc.value.set_files(dict(name="session.json",mimeType="application/json",buffer=sess))
p.wait_for_timeout(400)
assert panes()==4 and p.locator('.tabs .tab').count()>count
click('new')
p.locator('#sessionFile').set_input_files(dict(name='session.json',mimeType='application/json',buffer=sess))
p.wait_for_timeout(400)
assert panes()==4
assert sum('restored' in s for s in p.locator('.cm-content').all_text_contents())==2
click('recovery');click('restoreOnStart');click('auto');p.wait_for_timeout(500)
p.reload();p.wait_for_selector('.cm-content')
assert panes()==1
assert 'draft 04' not in text()
assert not errors,errors
print('workspace ok')
b.close();pw.stop()

