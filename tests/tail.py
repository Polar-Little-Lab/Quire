exec(open("tests/bridge.py").read().split("send(op=\"open\"")[0])
send(op="open",token="xyz",name="events.log",data=payload("BEGIN\n"))
click('more');click('menu:tailmenu');click('starttail')
def append(offset,buf):
 send(op='append',token='xyz',offset=offset,data=base64.b64encode(buf).decode())
data="결제완료".encode()
append(6,data[:2]);append(8,data[2:]);append(8,data[2:])
assert text().count('결제완료')==1
send(op="tail",token="xyz",error="로그 교체")
assert p.locator('.cm-content').get_attribute('contenteditable')=='true'
p.keyboard.press("Control+End")
click('save')
msg=p.evaluate('bridge.at(-1)')
send(op='cancel',id=msg['id'],error='원본 변경')
assert p.locator('#drawer',has_text='다른 이름으로 저장').count()
assert not errors
print("tail partial bytes, deduplication, rotation and conflict UI ok")
b.close();pw.stop()
