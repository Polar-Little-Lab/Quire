exec(open("tests/bridge.py").read().split('send(op="open"')[0])
def menu(op):
 click('more');click('menu:'+op)
def snap(name, selector):
 if os.getenv("SHOTS"):p.locator(selector).first.screenshot(path='/tmp/'+name+'.png')
def choose(id):
 p.locator('#'+id).click()
 p.wait_for_selector('#choicePopup')
 assert p.locator("#choicePopup").evaluate("e=>{let r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1}")
p.set_viewport_size(dict(width=1121,height=720))
click("settings")
choose("mode")
key("End");key("Enter")
assert p.input_value("#mode")=="다크"
choose("size");key("Escape")
assert p.locator("dialog[open]").count()==1 and not p.locator("#choicePopup").count()
click("theme:2");click("hide")
assert p.locator("#tools button").evaluate_all("""xs=>xs.every(x=>x.scrollWidth<=x.clientWidth+1 && parseFloat(getComputedStyle(x).paddingLeft)>=12)""")
assert p.locator('[data-op=split]:visible,[data-op=paneMenu]:visible').count()==1
menu("extras")
assert not p.locator("#sqlDialect").count()
assert p.locator("#formatTools [data-op=formatCode]").is_disabled()
choose("documentLanguage")
p.locator("#choicePopup").get_by_role("option",name="SQL",exact=True).click()
assert p.input_value("#documentLanguage")=="SQL"
assert p.locator("#formatTools [data-op=formatCode]").is_enabled()
choose("sqlDialect")
snap("choice","#drawer")
p.locator("#choicePopup [role=option]",has_text="PostgreSQL").click()
assert p.input_value("#sqlDialect")=="postgresql"
assert not p.evaluate("localStorage.getItem('quire.sqlDialect')")
click("dialectDefault")
assert p.evaluate("JSON.parse(localStorage['quire.sqlDialect'])")=="postgresql"
click("dismiss")
click("help")
assert "연습장" not in p.inner_text("#modal") and not p.locator("#example,[data-op=demo]").count()
assert p.locator(".shortcutTable tbody tr").count() >= 9
assert "⇧⌘P" in p.locator(".shortcutTable").inner_text()
click("help:정규식 기준")
assert p.locator(".syntaxTable").count()==6
snap("syntax","#modal")
click("hide")
click("more")
p.eval_on_selector(".commandList .choices", "el=>el.scrollTop=200")
search = p.locator(".commandList .tabsearch").bounding_box()
header = p.locator("#modal .dh").bounding_box()
assert search["y"] - header["y"] - header["height"] >= 15
p.fill("#filter","없는 명령어 999")
assert p.locator(".commandList [role=status]").is_visible()
p.fill("#filter","저장")
assert p.locator(".commandList .tabsearch").bounding_box()["y"] == search["y"]
click("hide")
for i in [0,1,2]:
 click("settings");click("theme:"+str(i));click("hide")
 for ext,data in [('md','# 이름'),('json','{"value":1}')]:
  send(op='open',name=f'test{i}.'+ext,data=payload(data),token=str(i)+ext)
  p.locator(".readPanel").wait_for()
  click('closePreview')
  assert p.locator("#previewSwitch").is_visible()
  assert p.locator(".cm-content").first.evaluate("e=>e===document.activeElement")
  click("togglePreview")
  p.locator(".readPanel").wait_for()
  click('closePreview')
  menu('togglePreview')
  p.locator(".readPanel").wait_for()
  p.set_viewport_size(dict(width=780,height=510))
  menu("folder")
  assert p.locator(".readTools").evaluate_all("xs=>xs.length>0&&xs.every(x=>x.scrollWidth<=x.clientWidth+1&&x.offsetHeight<=x.parentElement.offsetHeight)")
  if i==1 and ext=='json':snap('jsonpaper','body')
  click('dismiss')
  p.set_viewport_size(dict(width=1121,height=720))
assert not errors,errors
print("Choices, keyboard, guide tables and preview re-entry OK")
b.close();pw.stop()
