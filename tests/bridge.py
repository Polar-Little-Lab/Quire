exec(open("tests/ui.py").read().split("t=time.monotonic()")[0])
import base64
p.add_init_script("""window.bridge=[];Object.defineProperty(window,'webkit',{value:{messageHandlers:{quire:{postMessage(p){window.bridge.push(p)}}}}})""")
p.goto(Path('dist/Quire.html').resolve().as_uri())
p.wait_for_selector('.cm-content')
def send(**data):
 p.evaluate('msg=>window.quireReceive(msg)',data)
def payload(txt):
 return base64.b64encode(txt.encode()).decode()
send(op="open",token="abc",name="events.log",data=payload('a\r\nb'))
assert 'a' in text()
click('save')
msg=p.evaluate('bridge.at(-1)')
assert msg['token']=='abc' and msg['data']==payload('a\r\nb')
send(op='saved',token='abc',name='events.log',id=msg['id'])
click('more');click('menu:tailmenu');click('starttail')
send(op='tail',token='abc',data=payload('a\r\nb\r\nERROR'))
assert 'ERROR' in text()
click('stoptail')
click('save')
assert p.evaluate('bridge.at(-1).token')==None
assert not errors
print("bridge message tests ok (mock host)")
b.close();pw.stop()
