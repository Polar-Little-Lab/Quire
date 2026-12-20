"""QA after RC20. Use the same controls as the Mac toolbar and sidebar."""
exec(open("tests/bridge.py").read().split('send(op="open"')[0])
def menu(op):
 click('more');click('menu:'+op)
def tool(op):
 return p.locator(f'#tools [data-op="{op}"],#nav [data-op="{op}"]').first
def scope():
 return p.locator('#scope option').all_text_contents()
ed=p.locator('.cm-content').first
for i in range(3):
 send(op="open",token=str(i),name=f"{i}.txt",path=f"/A/{i}.txt",data=payload("cat dog cat\nabc"))
send(op="action",action="close")
assert p.inner_text('#title')=='1.txt'
assert ed.evaluate('e=>e===document.activeElement')
click("settings");click("theme:2");click("hide")
for op in ['col','language','outline','folder','macro','marks','extras','plugins']:
 t=tool(op)
 t.click()
 assert t.get_attribute('aria-expanded')=='true',op
 t.click()
 assert not p.locator('#drawer').is_visible(),op
 assert ed.evaluate('e=>e===document.activeElement'),op
tool('find').click();tool('replace').click()
assert p.locator("#replacebar").is_visible()
tool('replace').click()
assert not p.locator("#findbar").is_visible()
tool('find').click();tool('find').click()
assert not p.locator("#findbar").is_visible()
tool('folder').click()
assert scope()==["열린 문서","선택한 폴더"],scope()
menu("project3")
assert not p.locator('[data-op=projectSearch]').count()
p.fill('#projectName','주문 <QA>');p.press('#projectName','Enter')
click('projectAdd');click('projectSearch')
assert scope()==['열린 문서','선택한 폴더','주문 <QA> · 1개 파일'],scope()
assert p.input_value('#scope')=='project2'
p.fill('#fileNeedle','cat');p.press('#fileNeedle','Enter')
p.locator('#plans [role=status]').wait_for()
assert p.locator('.fileHits summary').count()==1 and '1.txt' in p.inner_text('.fileHits summary')
tool('folder').click();tool('folder').click()
assert p.input_value('#scope')=='project2'
p.locator('.fileHits').wait_for()
menu('project3');click('projectRemove:0')
tool('folder').click()
assert scope()==["열린 문서","선택한 폴더"] and p.input_value('#scope')=='열린 문서'
tool('folder').click()
ed.focus();key('Control+Home')
for _ in range(3):key('Shift+ArrowRight')
tool('replace').click()
assert p.input_value('#needle')=='cat'
key("Enter")
p.locator('#count',has_text='2 / 2').wait_for()
key('Control+Shift+g')
assert '1 / 2' in p.inner_text('#count')
p.fill('#substitute','fox')
click('one')
p.locator('.cm-line',has_text='fox dog cat').first.wait_for()
click('endfind')
ed.focus();key('Control+Home')
tool('col').click()
assert p.locator('[data-op=applyCol]').is_disabled()
p.fill('#colvalue','KR-')
click('multiDown')
assert p.input_value('#colvalue')=='KR-'
assert '2개 위치' in p.inner_text('#columnEditor')
click('applyCol')
assert text()=='KR-fox dog cat\nKR-abc',repr(text())
key('Control+z')
assert text()=='fox dog cat\nabc'
ed.fill("chargeValue\ncha")
ed.focus();key('Control+End');key("Escape")
tool("complete").click()
p.locator(".cm-tooltip-autocomplete").wait_for()
tool("complete").click()
p.locator(".cm-tooltip-autocomplete").wait_for(state='detached')
click("recovery")
send(op='diskHistory',enabled=True,paths=['/demo/folder/report.md'],limit=20)
assert p.inner_text('.pathRow small')=='/demo/folder'
p.locator("#closedTabs summary").click()
assert '2.txt' in p.inner_text("#closedTabs .snapshotRow")
click("recovery")
assert not p.locator("#drawer").is_visible()
for theme in range(3):
 for mode in ['라이트','다크']:
  click('settings');click('theme:'+str(theme));p.select_option('#mode',label=mode);click('hide')
  menu("col")
  for width in [780,1360]:
   p.set_viewport_size(dict(width=width,height=580))
   for action in ['앞에 추가','번호 매기기','내용 교체']:
    p.select_option('#colmode',label=action)
    assert p.locator('#columnEditor').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(theme,width,action)
    up,down,all_rows=p.locator('.colActions button').evaluate_all('xs=>xs.map(x=>x.getBoundingClientRect().toJSON())')
    assert up['y']==down['y'] and abs(up['width']-down['width'])<1
    assert abs(all_rows['width']-up['width']-down['width']-8)<1
  p.select_option('#colmode',label='번호 매기기')
  p.fill('#widthNum','-1')
  assert p.locator('[data-op=applyCol]').is_disabled()
  click('dismiss')
assert not errors,errors
print("Direct toggle, project scope, search, adjacent tab and column layout QA passed")
b.close();pw.stop()
