exec(open("tests/ui.py").read().split("click('demo')")[0])
import tempfile
p.set_default_timeout(7000)
with tempfile.TemporaryDirectory() as td:
 path=Path(td)/'Sandbox'
 path.mkdir()
 (path/'orders.sql').write_text("""-- 결제 완료 주문을 최신순으로 조회
SELECT order_id,
       customer_id,
       amount,
       currency,
       paid_at
FROM   orders
WHERE  status = 'PAID'
  AND  currency = 'KRW'
ORDER BY paid_at DESC
LIMIT  20;""")
 (path/'response.json').write_text('{\n  "order_id": "A-2048",\n  "amount": 32000,\n  "currency": "KRW",\n  "status": "PAID"\n}')
 (path/'events.log').write_text('14:31:09  INFO    tx=2048  paid\n14:31:15  WARN    tx=2051  retry\n14:31:22  INFO    tx=2051  accepted\n14:32:08  ERROR   tx=2052  timeout')
 click('dismissHint')
 click('settings');click('theme:2');p.select_option('#mode',label='다크');click('hide')
 with p.expect_file_chooser() as c:click('more');click('menu:tree')
 c.value.set_files(str(path))
 def select(name):
  p.locator(".treefile",has_text=name).first.click()
  p.locator("#title",has_text=name).wait_for()
  p.locator(".pane.focus .cm-content").click()
 select('orders.sql')
 click('tabOptions');click('pin')
 click('split');click('addRight');key('F6')
 select('response.json')
 click('split');click('addBelow');key('F6')
 select('events.log')
 key('Control+End');p.keyboard.insert_text('\n14:32:15  INFO    tx=2052  retry')
 p.wait_for_timeout(1100)
 p.evaluate("document.getElementById('toast').hidden=true"); shot('Workspace')
 click('recovery');shot('Recovery');click('dismiss')
 p.reload()
 p.locator('.cm-content',has_text='14:32:15').wait_for()
 assert p.locator('.pane').count()==3
 click('tabOptions')
 with p.expect_popup() as pop:click('popout')
 win=pop.value
 win.locator('.cm-content').fill('별도 창에서 수정')
 p.locator('.cm-content',has_text='별도 창에서 수정').wait_for()
 win.close()
 p.wait_for_timeout(1100)
 p.reload()
 p.locator('.cm-content',has_text='별도 창에서 수정').wait_for()
assert not errors
print('recovery folder popout ok')
b.close();pw.stop()

