exec(open("tests/ui.py").read().split("click('demo')")[0])
p.set_default_timeout(12000)
secret='testing-password-123'
p.locator('.cm-content').fill("복구용 테스트 본문")
click('recovery');click('encrypt')
p.fill('#secret',secret);p.fill('#repeat',secret);key('Enter')
p.locator('#drawer',has_text='AES-GCM').wait_for()
click('checkpoint')
p.wait_for_timeout(1400)
assert '복구용' not in p.evaluate("JSON.stringify(localStorage)")
records=p.evaluate("""async()=>await new Promise((res,rej)=>{
const req=indexedDB.open("quire04:"+location.pathname,1);req.onsuccess=()=>{
const q=req.result.transaction("sessions").objectStore("sessions").getAll();q.onsuccess=()=>res(q.result)
}})""")
assert records and all(x['sealed']==1 and 'docs' not in x for x in records)
p.reload()
p.fill('#secret','incorrect');key('Enter')
p.locator('#unlockError',has_text="암호").wait_for()
p.fill('#secret',secret);key('Enter')
p.locator('.cm-content',has_text="복구용 테스트 본문").wait_for()
assert not errors
print('encrypted recovery ok')
b.close();pw.stop()
