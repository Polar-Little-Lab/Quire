exec(open("tests/bridge.py").read().split('send(op="open"')[0])
def menu(n):click('more');click('menu:'+n)
def pref(name):return p.evaluate("k=>JSON.parse(localStorage.getItem('quire.'+k))",name)
ed=p.locator(".cm-content").first
send(op="open",name="first.txt",token="one",data=payload("beta"))
send(op="open",name="second.txt",token="two",data=payload("alpha"))
click('tabOptions');p.fill('#tabQuery','first');key('ArrowDown');key('Enter')
assert text()=='beta'
click('tabOptions');p.fill('#tabQuery','second');key("Escape")
assert text()=='beta'
menu("orderTabs")
for column in ["name","path","ext","size","date"]:
 for direction in ["up","down"]:
  click("order:"+column+"-"+direction)
  assert text()=="beta"
  if column=="name":
   labels=p.locator('#drawer button[data-op^="tab:"]').all_inner_texts()
   assert (labels.index("first.txt")<labels.index("second.txt"))==(direction=="up")
click("orderRecent")
assert "second.txt" in p.inner_text("#drawer")
menu("workspaceTree")
send(op='workspace',root="/tmp/docs",items=[dict(name='pay.txt',path='/tmp/docs/pay.txt',ref='q',size=8,webkitRelativePath='docs/pay.txt')])
assert 'pay.txt' in p.inner_text('#drawer')
p.locator('#drawer [data-op=removeRoot]').click()
assert 'pay.txt' not in p.inner_text('#drawer') and text()=='beta'
menu('searchSite');p.select_option('#webSite',index=2);click('dismiss')
assert pref("searchSite")==2
ed.focus();key("Control+a");menu("webSearch")
assert p.evaluate("bridge.at(-1).value")== "https://duckduckgo.com/?q=beta"
menu("keys");click("bind:macro");key("Control+Shift+L")
saved=pref('keys')['macro']
click("bind:macro");key('Escape')
assert pref('keys')['macro']==saved
ed.focus();key('Control+Shift+L')
p.locator('#drawer [data-op="record"]').wait_for()
click('record');click('sort');click('record')
p.add_init_script('window.prompt=()=>"RC5"')
p.evaluate('window.prompt=()=>"RC5"')
click('macroSave')
assert pref("macros")[0]['name']=='RC5'
click('load:0')
ed.fill("z\na");ed.focus();key("Control+Home")
click('macroPlay')
p.wait_for_function("()=>document.querySelector('.cm-content').innerText.startsWith('a')")
ed.focus();key("Control+z")
assert text().startswith('z')
menu('advanced');click('tokenStyle')
p.fill('#styleFG','#123456');click('styleCommit')
assert '#123456' in str(pref('advanced')['tokens'])
menu('advanced');click('tokenStyle');p.fill('#styleFG','#809090');click('dismiss')
assert '#809090' not in str(pref('advanced')['tokens'])
assert not errors,errors
b.close();pw.stop()
