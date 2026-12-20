exec(open("tests/ui.py").read().split("# START_DEMO")[0])
def file(name,data):return dict(name=name,mimeType="text/plain",buffer=data)
p.locator("#openFile").set_input_files([file("euro.txt",b"\x80"),file("invalid.txt",b"\x00"),file("good.txt",b"abc")])
p.locator("#decodeChoice").wait_for()
p.select_option("#decodeChoice",label="ANSI (1252)")
assert "€" in p.inner_text("#decodePreview")
click("decodeChosen")
p.locator("#modal",has_text="invalid.txt").wait_for()
assert p.locator("[data-op=decodeChosen]").is_disabled()
assert "읽을 수 없습니다" in p.inner_text("#decodePreview")
click("hide")
assert "€" in text() and p.locator("#tabs0 .tab",has_text="good.txt").count()==1
with p.expect_download() as saved:click("save")
assert saved.value.path().read_bytes()==b"\x80"
assert not errors,errors
print("Invalid automatic decoding, multi-file choice, rejection and byte roundtrip OK")
b.close();pw.stop()
