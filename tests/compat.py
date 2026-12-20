exec(open("tests/bridge.py").read().split('send(op="open"')[0])
def wait(expr):
 for i in range(100):
  if p.evaluate(expr):return
  p.wait_for_timeout(40)
 raise AssertionError((expr,text(),errors))
send(op="open",name="intro.txt",token="abc",data=payload("hello"))
click("more");click("menu:macro")
xml="""<NotepadPlus><Macros>
<Macro name="Upper"><Action type="0" message="2013"/><Action type="2" wParam="42016"/></Macro>
<Macro name="Unsafe"><Action type="1" message="2170" sParam="BAD"/><Action type="2" wParam="99999"/></Macro>
<Macro name="Replace"><Action type="3" message="1700"/><Action type="3" message="1601" sParam="HELLO"/><Action type="3" message="1625" lParam="0"/><Action type="3" message="1602" sParam="ok"/><Action type="3" message="1702" lParam="768"/><Action type="3" message="1701" lParam="1609"/></Macro>
</Macros></NotepadPlus>"""
p.set_input_files('#macroXML',dict(name='shortcuts.xml',mimeType='application/xml',buffer=xml.encode()))
click('load:0')
assert text()=="hello" and "Unsafe" not in p.inner_text("#drawer")
click('macroPlay')
wait("document.querySelector('.cm-content').innerText==='HELLO'")
click("load:1");click("macroPlay")
wait("document.querySelector('.cm-content').innerText==='ok'")
click("dismiss")
p.locator(".cm-content").first.focus()
key("Control+f")
advanced=p.locator('#boost')
assert advanced.is_hidden()
click('regex')
assert advanced.is_visible()
advanced.hover()
tip=p.locator('#commandHint')
tip.wait_for()
assert "고급 정규식" in tip.inner_text() and "Notepad++" in tip.inner_text()
assert advanced.get_attribute('aria-describedby')=='commandHint'
key('Escape')
assert advanced.is_visible()
for other in ['findWhole','findExtended',None]:
 advanced.check()
 if other: p.check('#'+other)
 else: click('regex')
 assert advanced.is_hidden() and not advanced.is_checked()
 click('regex')
 assert advanced.is_visible() and not advanced.is_checked()
advanced.check()
click("regexGuide")
assert "고급 정규식" in p.inner_text("#modal") and "Boost" not in p.inner_text("#modal")
example=p.locator('#modal table').filter(has_text="A(a(b)c)D")
assert example.locator("tbody tr").count()==2
assert example.locator("tbody tr").last.locator("td").first.inner_text()==r"\((?:[^()]++|(?R))*\)"
p.locator('#modal .regexDetails summary').click()
assert "Boost.Regex" in p.inner_text("#modal")
click("hide")
assert advanced.is_checked()
p.fill("#needle","(?R)")
click("next")
wait("bridge.at(-1).resource==='regex'")
msg=p.evaluate("bridge.at(-1)")
assert msg['find']=='(?R)' and msg['text']=='ok'
send(op="resource",ticket=msg["ticket"],data=[dict(to=2,insert="",**{"from":0})])
wait("document.querySelector('#count').textContent.includes('1 / 1')")
click("endfind")
def menu(k):click("more");click("menu:"+k)
menu("language");click("apiImport")
api="""<NotepadPlus><AutoComplete><KeyWord name="polar" func="yes">
<Overload retVal="int"><Param name="count"/></Overload>
<Overload retVal="str"><Param name="name"/></Overload>
</KeyWord></AutoComplete></NotepadPlus>"""
p.set_input_files("#apiXML",dict(name="custom.xml",mimeType="application/xml",buffer=api.encode()))
p.locator("#apiXML").wait_for(state="hidden")
ed=p.locator(".cm-content").first
ed.fill("polar(");ed.focus();key("Control+End");menu("callTip")
assert "polar(count)" in p.inner_text("#drawer")
click("hint:1");assert "polar(name)" in p.inner_text("#drawer")
click("dismiss")
menu("language");click("apiImport");click("apiClear")
ed.fill('<root>\n<!-- test --><p a=">">a <b/> b</p><x><![CDATA[><]]></x></root>')
menu("extras");p.select_option("#documentLanguage","XML");click("formatCode")
assert '\n  <!-- test -->\n  <p a=">">a <b/> b</p>\n  <x><![CDATA[><]]></x>\n' in text(),repr(text())
assert not errors,errors
b.close();pw.stop()
