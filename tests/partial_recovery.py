exec(open('tests/ui.py').read().split("click('demo')")[0])
p.evaluate("""async()=>new Promise((resolve,reject)=>{
 const req=indexedDB.open("quire04:"+location.pathname,1)
 req.onsuccess=()=>{
 const tx=req.result.transaction("sessions","readwrite"),s=tx.objectStore("sessions")
 const doc=(id,text)=>({id,name:"test"+id+".txt",text,lang:"일반 텍스트",enc:"UTF-8",eol:"LF",dirty:true,cursor:0,marks:[]})
 const basic={version:4,time:Date.now()+100000,focus:0,tree:{tabs:[1,2,3],id:1},linked:false,recent:[]}
 s.put({...basic,docs:[doc(1,"previous draft"),doc(2,"outdated")]},'before')
 s.put({...basic,time:basic.time+1,docs:[doc(1,null),doc(2,"latest untouched"),doc(3,{})]},'now')
 tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error)
 }
})""")
p.reload()
p.locator('.cm-content',has_text='previous draft').wait_for()
assert p.locator('#tabs0 .tab').count()==2
click('tab:2')
assert 'latest untouched' in text()
assert not errors
print('partial recovery OK')
b.close();pw.stop()
