"""Run the four examples shown in the guide against the actual editor."""
exec(open("tests/ui.py").read().split("t=time.monotonic()")[0])
p.add_init_script("Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'})")
p.goto(Path('dist/Quire.html').resolve().as_uri())
click('help')
click('help:열 편집')
rows=p.locator('.guideComparison tbody tr').evaluate_all('rows=>rows.map(r=>Array.from(r.cells,c=>c.textContent))')
assert len(rows)==4
if os.getenv('SHOTS'):
    p.locator("#modal").screenshot(path="/tmp/guide23.png")
click('hide')
editor=p.locator('.cm-content').first
editor.fill(rows[0][1])
for (label,before,after),value in zip(rows,['KR-','시','1','확인']):
    editor.focus()
    key('Meta+a')
    key('Meta+Alt+c')
    assert p.locator('#colmode option').all_text_contents()==[r[0] for r in rows]
    assert p.locator('#numOpts').is_hidden()
    p.select_option('#colmode',label=label)
    assert p.locator('#numOpts').is_visible()==(label=='번호 매기기')
    p.fill('#colvalue',value)
    if label=='번호 매기기':
        p.fill('#widthNum','3')
    assert p.inner_text('#colprev')==after and text()==before,label
    click('applyCol')
    assert text()==after,label
    key('Meta+z')
    assert text()==before,label
assert not errors
b.close()
pw.stop()
