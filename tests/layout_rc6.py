"""Measure the rendered editor in every preset, including a small Mac window."""
exec(open("tests/bridge.py").read().split('send(op="open"')[0])

def menu(op):
    click("more")
    click("menu:"+op)

def check_fit(selector):
    issues=p.locator(selector).evaluate_all("""els=>els.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2)
        .map(e=>[e.id||e.dataset.op||e.className,e.scrollWidth,e.clientWidth])""")
    assert not issues,(theme,mode,width,issues)

for n in range(2):
    name="workspace-"+"longproject"*8+str(n)+".txt"
    send(op="open",token="doc"+str(n),name=name,data=payload("가나다\n메모 "+str(n)))

for theme in range(3):
    for mode in ("라이트","다크"):
        width=780
        p.set_viewport_size(dict(width=width,height=510))
        click("settings")
        click("theme:"+str(theme))
        p.select_option("#mode",label=mode)
        done=p.locator(".appearance .primary").bounding_box()
        assert done["y"]+done["height"]<=510
        check_fit(".appearance, .settings, .appearance .row")
        click("hide")
        for width,height in [(780,510),(1024,650),(1360,820),(1600,900)]:
            p.set_viewport_size(dict(width=width,height=height))
            check_fit("#nav,#tools,#tools button")
            menu("folder")
            check_fit("#findbar,#findbar .row,#drawer,#drawer .inside")
            assert not p.locator("#findbar").is_visible()
            p.locator("#fileReplace summary").click()
            for field in ["#fileNeedle","#fileSub"]:
                assert p.locator(field).bounding_box()["width"]>=155,(width,field)
            click("dismiss")

        p.set_viewport_size(dict(width=780,height=510))
        menu("compare")
        p.locator('#modal button[data-op^="pair:"]').first.click()
        check_fit("#modal,.compareHead,#diff + .row")
        assert p.locator(".compareHead").bounding_box()["height"]<60
        click("hide")

click("split")
p.locator('button[data-op^="pairSplit:"]').first.click()
assert p.locator(".pane").count()==2
menu("folder")
check_fit("#findbar,#drawer,.tabs")
assert not errors,errors
print("Three presets, both modes, compact and wide windows, comparison and split passed")
b.close();pw.stop()
