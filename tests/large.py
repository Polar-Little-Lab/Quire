exec(open("tests/ui.py").read().split("click('demo')")[0])
import tempfile
p.set_default_timeout(15000)
with tempfile.TemporaryDirectory() as tmp:
 path=Path(tmp)/'large.log'
 count=int(os.getenv('MIB','35'))
 sample=b'2026-12-19 INFO worker 1542 ok'.ljust(127)+b'\n'
 with path.open('wb') as f:
  block=sample*8192
  for i in range(count):f.write(block)
  f.seek(1048576-3);f.write('EDGE_한글'.encode())
  f.seek(count*1048576-128);f.write(b'LAST_ROW')
 start=time.monotonic()
 p.locator('#openFile').set_input_files(path)
 p.wait_for_selector('.paging')
 print(count,'MiB first window ms',round(1000*(time.monotonic()-start)),flush=True)
 click('save')
 assert '저장할 수 없습니다' in p.locator('#toast').inner_text()
 click('whole');p.fill('#streamText','EDGE_한글');click('streamStart')
 p.locator('#progress',has_text='완료 · 1건').wait_for(timeout=90000)
 click('matchPage:0')
 p.locator('.cm-content',has_text='EDGE_한글').wait_for()
 click('lastPage')
 p.locator('.paging input').wait_for()
 p.wait_for_timeout(600)
 assert p.input_value('.paging input')==str(count*4)
 click('whole');p.fill('#streamText','LAST_ROW')
 start=time.monotonic();click('streamStart')
 p.locator('#progress',has_text='완료 · 1건').wait_for(timeout=90000)
 print('search ms',round(1000*(time.monotonic()-start)),flush=True)
 click('matchPage:0')
 p.locator('.cm-content',has_text='LAST_ROW').wait_for()
 if count<100:
  click('whole');p.fill('#streamText','worker [0-9]+');p.check('#streamRx');click('streamStart')
  p.locator('#progress',has_text='완료').wait_for(timeout=45000)
  print(p.locator('#progress').inner_text())
  assert p.locator('#matches button').count()==100
  click('resultNext')
  assert p.locator('#resultnav input').input_value()=='2'
  click('matchPage:100')
  p.locator('.cm-content',has_text='worker').wait_for()
  click('streamStart');click('streamCancel')
  assert '중지됨' in p.locator('#progress').inner_text()
 assert not errors,errors
 print('large ok')
b.close();pw.stop()

