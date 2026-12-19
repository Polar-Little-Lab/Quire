exec(open("tests/ui.py").read().split("click('help')")[0])
click('tabOptions')
p.locator("#modal").screenshot(path="dist/Tabs.png")
for width in [390,920]:
 p.set_viewport_size({"width":width,"height":690})
 assert p.locator('#modal').evaluate('e=>e.scrollWidth<=e.clientWidth')
 assert p.locator('.tabactions').bounding_box()['y']-p.locator('.tabsearch').bounding_box()['y']>=50
p.fill('#tabQuery','none-here')
assert p.locator('.tablist button:visible').count()==0
p.fill('#tabQuery','orders')
key('ArrowDown');key('Enter')
p.locator('#title',has_text='orders.sql').wait_for(state='attached')
assert not errors
b.close();pw.stop()
