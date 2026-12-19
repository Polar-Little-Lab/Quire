exec(open("tests/ui.py").read().split("click('demo')")[0])
p.locator('.cm-content').fill('10\n2\n3')
click('more');click('menu:transforms')
click('transform:SORTLINES_INTEGER_ASCENDING')
assert text().strip()=='2\n3\n10',text()
key('Control+z')
assert text().strip()=='10\n2\n3'
assert not errors
print('sort and undo ok')
b.close();pw.stop()
