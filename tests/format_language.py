"""An untitled tab must have a language before formatting can run."""
exec(open("tests/bridge.py").read().split('send(op="open"')[0])
source="SELECT id, name, score FROM (VALUES (42, '지민', 88), (7, '서연', 95)) AS t(id, name, score);"
ed=p.locator(".cm-content").first
ed.fill(source)
ed.focus()
key("Alt+Shift+f")
p.locator("#choicePopup").wait_for()
assert p.input_value("#documentLanguage")=="일반 텍스트"
assert not p.locator("#sqlDialect,#formatTools + [data-op=compact]").count()
assert p.locator("#formatTools [data-op=formatCode]").is_disabled()
assert not p.evaluate("bridge.some(x=>x.resource==='formatter')")
p.locator("#choicePopup input").fill("sql")
visible=p.locator("#choicePopup [role=option]:visible").all_text_contents()
assert visible and all("SQL" in label for label in visible) and "SQL정렬 지원" in visible
p.locator("#choicePopup").get_by_role("option",name="SQL",exact=True).click()
assert p.locator("#formatTools [data-op=formatCode]").is_enabled()
assert p.locator("#status [data-op=language]").inner_text()=="SQL"
p.select_option("#sqlDialect","mysql")
assert text()==source
if os.getenv("SHOTS"):p.locator("#drawer").screenshot(path="/tmp/sql-tools.png")
click("formatCode")
p.wait_for_function("()=>bridge.some(x=>x.resource==='formatter')")
ticket=p.evaluate("bridge.find(x=>x.resource==='formatter').ticket")
send(op="resource",ticket=ticket,data=Path("dist/Formatter.js").read_text())
p.wait_for_function("()=>document.querySelector('.cm-content').innerText.includes('\\n')")
assert "지민" in text() and "서연" in text(),text()
formatted=text()
p.select_option("#documentLanguage","JSON")
assert not p.locator("#sqlDialect").count()
assert p.locator("#drawer [data-op=compact]").is_visible()
p.select_option("#documentLanguage","Python")
assert not p.locator("#sqlDialect,#drawer [data-op=compact]").count()
assert p.locator("#formatTools [data-op=formatCode]").is_disabled()
assert text()==formatted
p.select_option("#documentLanguage","SQL")
assert p.input_value("#sqlDialect")=="mysql"
click("new")
click("more");click("menu:extras")
assert p.input_value("#documentLanguage")=="일반 텍스트"
assert not errors,errors
b.close();pw.stop()
