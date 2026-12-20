exec(open("tests/ui.py").read().split("# START_DEMO")[0])
def menu(n):click("more");click("menu:"+n)
def upload(id,data):
 p.set_input_files("#"+id,dict(name="settings.xml",mimeType="application/xml",buffer=data.encode()))
 p.wait_for_timeout(220)
menu("language");click("userLang")
xml="""<NotepadPlus><UserLang name="Grove" ext="gv"><Settings><Global caseIgnored="yes"/><Prefix Keywords2="yes"/></Settings><KeywordLists>
<Keywords name="Keywords2">RUN</Keywords><Keywords name="Keywords1">BEGIN END</Keywords><Keywords name="Comments">00// 01 02 03/* 04*/</Keywords>
<Keywords name="Operators1">=&gt; /</Keywords><Keywords name="Delimiters">00[ 01~ 02] 03« 04 05»</Keywords>
<Keywords name="Folders in code1, open">BEGIN</Keywords><Keywords name="Folders in code1, close">END</Keywords>
</KeywordLists><Styles><WordsStyle name="KEYWORDS2" fgColor="AB2376" fontStyle="1"/></Styles></UserLang></NotepadPlus>"""
upload("langXML",xml)
assert p.input_value("#langName")=="Grove" and p.input_value("#langComment")=="//"
assert p.is_checked("#langInsensitive")
with p.expect_download() as download:click("exportLang")
data=download.value.path().read_text()
assert 'name="Keywords2">RUN' in data and "01~" in data and "AB2376" in data
upload("langXML",data)
assert p.is_checked("#prefix1") and p.input_value("#group1")=="RUN"
assert p.input_value("#langoperators")=="=> /" and p.input_value("#langopen")=="["
assert p.input_value("#langblockOpen")=="/*" and p.input_value("#langblockClose")=="*/" and p.input_value("#langExtra")=="« »"
click("saveLang")
p.locator(".cm-content").first.fill("begin\n[abc~]\nrest] => 42\nrunner\nEND")
p.wait_for_selector(".cm-foldGutter .cm-gutterElement span[title='Fold line']")
assert p.get_by_text("runner",exact=True).first.evaluate("e=>getComputedStyle(e).color")=="rgb(171, 35, 118)"
menu("advanced")
theme='<NotepadPlus><LexerStyles><LexerType name="grove"><WordsStyle name="KEYWORD" fgColor="ab2301" bgColor="FFFFFF" fontStyle="1"/></LexerType></LexerStyles></NotepadPlus>'
upload("advFile",theme)
read="JSON.parse(localStorage.getItem('quire.advanced')).tokens.Grove.kw"
assert p.evaluate(read)["fg"]=="#ab2301"
upload("advFile",theme.replace("ab2301","invalid"))
assert p.evaluate(read)["fg"]=="#ab2301"
upload("advFile","<!DOCTYPE NotepadPlus>"+theme.replace("ab2301","999999"))
assert p.evaluate(read)["fg"]=="#ab2301"
assert not errors,errors
b.close();pw.stop()
print("XML roundtrip and invalid import isolation OK")
