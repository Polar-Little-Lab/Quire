exec(open("tests/ui.py").read().split("click('demo')")[0])
import tempfile
with tempfile.TemporaryDirectory() as tmp:
 path=Path(tmp)/'test.log'
 path.write_text("시작\n")
 p.expose_function('diskLog',lambda:path.read_text())
 p.evaluate("""()=>{window.showOpenFilePicker=async()=>[{getFile:async()=>new File([await diskLog()],'test.log',{lastModified:123})}]}""")
 click('more');click('menu:tailmenu');click('liveopen')
 p.locator('.cm-content',has_text='시작').wait_for()
 with path.open('a') as log:log.write("작업 완료\n")
 p.locator('.cm-content',has_text='작업 완료').wait_for(timeout=9000)
 path.write_text('짧음')
 p.locator('.cm-content[contenteditable=true]').wait_for(timeout=9000)
 assert not errors
print("disk append and truncate via test picker ok")
b.close();pw.stop()
