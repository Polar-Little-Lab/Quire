exec(open('tests/bridge.py').read().split('send(op="open"')[0])
def menu(op):click('more');click('menu:'+op)
send(op="open",token="a",name="a.log",data=payload("original"))
ed=p.locator('.cm-content').first
ed.fill("edited")
menu("saveCopy")
req=p.evaluate("bridge.at(-1)")
assert req["token"] is None
send(op='saved',id=req['id'],name="copy.log",token="b")
assert p.evaluate("window.hasEdits()")
menu("saveAll")
req=p.evaluate("bridge.at(-1)")
assert req["token"]=='a'
send(op="saved",token="a",id=req['id'],name="a.log")
menu('external')
p.fill('#toolArgs','--line\n{line}\n{file}')
click('runTool')
req=p.evaluate('bridge.at(-1)')
assert req['op']=='runTool' and req['args']==['--line','{line}','{file}'] and req['token']=='a'
send(op='toolResult',output="종료 코드 0\n완료")
assert '완료' in p.locator('#toolOutput').inner_text()
click("dismiss")
menu('reloadDisk')
r=p.evaluate('bridge.at(-1)')
assert r['op']=='reload'
send(op="reload",id=r["id"],rev=r["rev"],previous="a",token="fresh",data=payload("reloaded"))
assert "reloaded" in text()
send(op='large',token='l',name='big.txt',size=34500000)
def reply_range(data):
 p.wait_for_timeout(150)
 r=p.evaluate('bridge.at(-1)')
 assert r['op']=='range',r['op']
 send(op='range',id=r['id'],data=payload(data))
reply_range('a'*262148)
click('editPage')
key('Control+Home');p.keyboard.type('X')
click('save')
r=p.evaluate('bridge.at(-1)')
assert r['overwrite'] and r['token']=='l'
assert base64.b64decode(r['patches'][0]['data']).startswith(b'Xa')
send(op='largeSaved',id=r['id'],size=34500001,overwrite=True)
reply_range('X'+'a'*262147)
p.locator('.cm-content',has_text='Xa').wait_for()
assert not p.evaluate('window.hasEdits()')
assert not errors
print('native messages ok')
b.close();pw.stop()
