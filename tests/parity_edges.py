exec(open("tests/bridge.py").read().split('send(op="open"')[0])
def menu(n):click('more');click('menu:'+n)
def last():return p.evaluate("bridge.at(-1)")
def upload(s):
 p.set_input_files("#advFile",[])
 p.set_input_files("#advFile",dict(name="shortcuts.xml",mimeType="application/xml",buffer=s.encode()))
click('dismissHint')
ed=p.locator(".cm-content").first
ed.fill("한글 e\u0301 😀")
ed.focus();key("Control+a");menu("webSearch")
assert last()["op"]=="web" and "%ED%95%9C" in last()["value"]
menu("nativePanel");click("nativeOp:udlFolder");assert last()["op"]=="udlFolder"
menu("plugins");click("pluginFolder");assert last()["op"]=="pluginFolder"
menu("support");click("site:udlSite");assert last()["value"].endswith("/userDefinedLanguages")
click("site:updatePage");assert last()["value"].endswith("/Quire/releases")
assert "프록시" in p.inner_text("#drawer")
click("dismiss");click("find");p.fill("#needle","한")
p.locator("#needle").evaluate("""x=>{x.dispatchEvent(new CompositionEvent("compositionstart",{bubbles:true}));x.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",isComposing:true,bubbles:true}));x.dispatchEvent(new CompositionEvent("compositionend",{bubbles:true}))}""")
assert p.locator("#needle").evaluate("x=>document.activeElement===x")
click("endfind")
assert text()=="한글 e\u0301 😀"
menu("advanced")
part='<Shortcut Key="75" Ctrl="yes" />'
wrap=lambda x:'<NotepadPlus><InternalCommands>'+x+'</InternalCommands></NotepadPlus>'
upload(wrap(part));p.locator("#toast",has_text="기준을 등록").wait_for()
upload(wrap(part));p.locator("#toast",has_text="일치합니다").wait_for()
upload(wrap(part*2));p.locator("#toast",has_text="중복 단축키").wait_for()
click("dismiss")
menu("systemPanel");p.check("#tabBelow");p.select_option("#historyCap","10");p.fill("#wordChars","-$");click("systemSave")
assert p.is_checked("#tabBelow") and p.input_value("#wordChars")=="-$"
click("dismiss")
click("help");click("matrix")
for stage in ["P0","P1","P2"]:
 p.select_option("#matrixPhase",stage)
 assert p.locator("#matrixRows details").count()>0 and p.locator("#matrixRows summary").first.inner_text().startswith(stage)
assert not errors,errors
b.close();pw.stop()
print("Composition event, external command destinations, shortcut integrity, preferences and filters OK")
