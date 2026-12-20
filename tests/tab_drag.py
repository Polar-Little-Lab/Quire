"""Real pointer drags over tab bars, editors, and the tab picker."""
exec(open("tests/bridge.py").read().split('send(op="open"')[0])
for letter in "abc":
    send(op="open",token=letter,name=letter+".txt",data=payload(letter+" body"))
def names(i=0):
    return p.locator(f"#tabs{i} .filename").evaluate_all("xs=>xs.map(b=>b.ariaLabel)")
def tab(letter,i=0):
    return p.locator(f'#tabs{i} .filename[aria-label="{letter}.txt"]')
def drag(source,dest,x,y,edge=None,cancel=False):
    start=source.bounding_box()
    target=p.locator(dest).bounding_box()
    a,b=start['x']+start['width']/2,start['y']+start['height']/2
    c,d=target['x']+target['width']*x,target['y']+target['height']*y
    p.mouse.move(a,b)
    p.mouse.down()
    p.mouse.move(a+10,b+2,steps=4)
    p.mouse.move(c,d,steps=12)
    p.mouse.move(c+1,d)
    if edge:
        assert p.locator(dest).get_attribute('data-edge')==edge,(edge,names(),p.locator('body').get_attribute('class'))
    else:
        assert p.locator(dest).evaluate('e=>!!e.style.getPropertyValue("--insert-x")'),names()
        assert p.locator('[data-edge]').count()==0
    if cancel:key('Escape')
    p.mouse.up()
    assert p.locator('.draggingTab,[data-edge]').count()==0
assert names()==["a.txt","b.txt","c.txt"],names()
drag(tab("c"),"#tabs0",.012,.5)
assert names()==["c.txt","a.txt","b.txt"],names()
drag(tab("c"),"#tabs0",.8,.5)
assert names()==["a.txt","b.txt","c.txt"]
drag(tab("a"),"#pane0 .canvas",.5,.5,"right")
assert names()==["b.txt","c.txt"] and names(1)==["a.txt"],(names(),names(1))
drag(tab("b"),"#tabs1",.02,.5)
assert names()==["c.txt"] and names(1)==["b.txt","a.txt"]
drag(tab("c"),"#tabs1",.9,.5)
assert names()==["b.txt","a.txt","c.txt"] and p.locator(".pane").count()==1
click("tabOptions")
drag(p.locator('.tablist button[aria-label="b.txt"]'),"#pane0 .canvas",.5,.9,"bottom")
assert not p.locator("dialog[open]").count() and names(1)==["b.txt"]
drag(tab("b",1),"#tabs0",.9,.5)
click("tabOptions");click("pin")
assert names()[0]=="b.txt"
drag(tab("a"),"#tabs0",.01,.5)
assert names()[0]=="b.txt"
drag(tab("b"),"#pane0 .canvas",.02,.5,"left",cancel=True)
assert p.locator(".pane").count()==1
click("tabOptions")
drag(p.locator('.tablist button[aria-label="a.txt"]'),"#pane0 .canvas",.5,.1,"top",cancel=True)
assert p.locator("dialog[open]").count()==1
click("hide")
if not p.locator("#files").is_visible():click("side")
drag(p.locator('#files .filename[aria-label="a.txt"]'),"#pane0 .canvas",.5,.1,"top")
assert names()==["a.txt"] and "b.txt" in names(1)
assert not errors,errors
b.close()
pw.stop()
print("Tab drop positions, pane transfers, pinned tabs, picker and cancel OK")
