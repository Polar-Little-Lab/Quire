exec(open("tests/ui.py").read().split("t=time.monotonic()")[0])
import statistics,tempfile,json
p.set_default_timeout(15000)
def now():return time.perf_counter()
def frame():
 p.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
runs=[]
for i in range(5):
 t=now()
 p.goto(Path('dist/Quire.html').resolve().as_uri())
 p.wait_for_selector('.cm-content')
 frame()
 runs.append(round((now()-t)*1000))
print('ms five fresh page loads',runs,'median',statistics.median(runs),flush=True)
with tempfile.TemporaryDirectory() as tmp:
 path=Path(tmp)/'10MiB.log'
 line=b'2026-12-19 12:31:00 INFO sample entry'
 path.write_bytes((line.ljust(79)+b'\n')*131071+b'LAST_ROW'.ljust(79)+b'\n')
 assert path.stat().st_size==10*1024*1024
 t=now()
 p.locator('#openFile').set_input_files(path)
 p.locator('#title',has_text='10MiB').wait_for()
 frame();print('10MiB open ms',round((now()-t)*1000))
 click('find')
 p.fill('#needle','LAST_ROW')
 t=now();click('next')
 p.locator('#count',has_text='1 / 1').wait_for()
 frame();print('search ms',round((now()-t)*1000))
assert not errors
b.close();pw.stop()

