exec(open("tests/ui.py").read().split("click('demo')")[0])
import tempfile
p.set_default_timeout(15000)
with tempfile.TemporaryDirectory() as tmp:
 path=Path(tmp)/'large.txt'
 block=b'abcdef'.ljust(126)+b'\r\n'
 data=bytearray(block*8192*33)
 data[262143-1:262147]=b'12345';data[:3]=b'\xef\xbb\xbf'
 data[262142:262142+4]='한X'.encode()
 data[524286:524290]=b'x\r\nz'
 path.write_bytes(data)
 p.locator('#openFile').set_input_files(path)
 click('editPage')
 key('Control+Home');p.keyboard.insert_text('시작')
 click('nextPage')
 p.locator(".paging input[value='2']").wait_for()
 p.locator('.cm-content').focus();key('Control+Home');p.keyboard.insert_text('중간')
 click('nextPage')
 p.locator(".paging input[value='3']").wait_for()
 p.locator('.cm-content').focus();key('Control+Home');p.keyboard.insert_text('끝')
 click('prevPage')
 p.locator(".paging input[value='2']").wait_for()
 assert '중간' in text()
 with p.expect_download() as download:click('save')
 result=Path(download.value.path()).read_bytes()
 expected=data[:3]+'시작'.encode()+data[3:262145]+'중간'.encode()+data[262145:524289]+'끝'.encode()+data[524289:]
 assert result==expected,(len(result),len(expected),result[:40],next((i for i,(a,b) in enumerate(zip(result,expected)) if a!=b),None))
 assert not errors
print("33 MiB download matches byte for byte")
b.close();pw.stop()
