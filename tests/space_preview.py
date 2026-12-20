exec(open("tests/bridge.py").read().split('send(op="open"')[0])
import json
item=json.loads(r'''{"format":1,"id":"community.spaces","name":"연속 공백 줄이기","author":"Polar Little Lab","version":"1.0.0","steps":[{"kind":"rx","find":" {2,}","replace":" ","rx":true,"exact":true}]}''')
original="테스트\n\n\t동해\n\n ㅁㄴㅇㄹ\n\n\n\t오늘\t날씨\n\t\n"
send(op="open",token="sample",name="테스트",data=payload(original))
click("plugins")
p.locator("#pluginFile").set_input_files({"name":"spaces.json","mimeType":"application/json","buffer":json.dumps(item).encode()})
p.click("#confirmExtension")
click("runPlugin:0")
p.wait_for_selector("#spaceResult pre")
assert p.evaluate("document.activeElement.matches('#modal .dh h3')")
assert p.locator('[data-op="commitPlugin"]').is_disabled()
assert "→" in p.inner_text("#spaceResult")
if os.getenv("SHOTS"):p.locator("#modal").screenshot(path="/tmp/initial-space.png")
assert p.locator("#modal .dh button").evaluate("x=>!x.matches(':focus-visible')")
p.keyboard.press("Tab")
assert p.evaluate("document.activeElement.matches('#modal .dh button')")
if os.getenv("SHOTS"):p.locator("#modal").screenshot(path="/tmp/no-space.png")
p.check("#spaceBlank");p.check("#spaceTabs");p.check("#spaceIndent")
p.wait_for_selector('[data-op="commitPlugin"]:enabled')
if os.getenv("SHOTS"):p.locator("#modal").screenshot(path="/tmp/with-space.png")
p.uncheck("#spaceMarks")
expected="테스트\n동해\nㅁㄴㅇㄹ\n오늘 날씨\n"
assert p.locator("#spaceResult pre").last.text_content()==expected
assert "\n".join(p.locator(".cm-content .cm-line").all_text_contents())==original
click("commitPlugin")
assert "\n".join(p.locator(".cm-content .cm-line").all_text_contents())==expected
p.keyboard.press("Control+z")
assert "\n".join(p.locator(".cm-content .cm-line").all_text_contents())==original
p.set_viewport_size(dict(width=390,height=650))
click("runPlugin:0")
p.wait_for_selector("#spaceResult pre")
assert p.locator("#modal").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
p.keyboard.press("Escape")
assert not p.locator("#modal").is_visible()
assert not errors,errors
b.close();pw.stop()
