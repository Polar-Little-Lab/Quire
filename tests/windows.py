"""Black-box comparison of saved text. No editor state or process memory access."""
import ctypes as c, ctypes.wintypes as w, subprocess, time, pathlib, json, sys
from pathlib import Path
user=c.WinDLL("user32")
user.SendMessageTimeoutW.argtypes=[w.HWND,w.UINT,w.WPARAM,w.LPARAM,w.UINT,w.UINT,c.POINTER(c.c_size_t)]
user.GetWindowTextW.argtypes=[w.HWND,w.LPWSTR,c.c_int]
user.GetWindowThreadProcessId.argtypes=[w.HWND,c.POINTER(w.DWORD)]
cb=c.WINFUNCTYPE(w.BOOL,w.HWND,w.LPARAM)
def window(proc,filename):
 titles=set()
 for _ in range(80):
  found=[]
  @cb
  def visit(h,_):
   pid=w.DWORD()
   user.GetWindowThreadProcessId(h,c.byref(pid))
   if pid.value==proc.pid:
    title=c.create_unicode_buffer(1024)
    user.GetWindowTextW(h,title,len(title))
    titles.add(title.value)
    if filename in title.value:found.append(h)
   return True
  user.EnumWindows(visit,0)
  if found:return found[0]
  time.sleep(.1)
 raise RuntimeError("Notepad++ document window not found "+repr(sorted(titles)[:10])+" code="+str(proc.poll()))
def cmd(h,n):
 res=c.c_size_t()
 if not user.SendMessageTimeoutW(h,273,n,0,2,4000,c.byref(res)):raise TimeoutError(n)
ids=json.loads(Path('tests/menu.json').read_text())
cases=json.loads(Path('cases.json').read_text(encoding='utf-8'))
folder=Path("fixtures");folder.mkdir(exist_ok=True)
for i,row in enumerate(cases):
 file=(folder/f"t{i}.txt").resolve()
 file.write_bytes(row["sample"].encode())
 inputs=[file]
 if 'tabs' in row:
  inputs=[(folder/name).resolve() for name in row['tabs']]
  for path in inputs:path.write_text('test')
 proc=subprocess.Popen([str(Path("npp/notepad++.exe").resolve()),"-multiInst","-nosession","-noPlugin",*map(str,inputs)])
 try:
  h=window(proc,inputs[-1].name)
  if 'tabs' in row:
   def title():
    t=c.create_unicode_buffer(1024)
    user.GetWindowTextW(h,t,len(t))
    return next(x for x in row['tabs'] if x in t.value)
   cmd(h,ids['IDM_VIEW_TAB'+str(row['start'])])
   cmd(h,ids[row['id']])
   names=[title()]
   for n in range(1,len(inputs)+1):
    cmd(h,ids['IDM_VIEW_TAB'+str(n)])
    names.append(title())
   text=' '.join(names)
  else:
   for op in row.get("ops",["IDM_EDIT_SELECTALL",row["id"]]):cmd(h,ids[op])
   cmd(h,41006)
   text=file.read_bytes().hex() if row.get("hex") else file.read_text(encoding="utf-8-sig")
  row.update(npp=text,match=text==row["quire"])
  print(row['id'],repr(text),repr(row["quire"]),row['match'],flush=True)
 except Exception as error:
  row.update(error=str(error),match=False)
  print(row["id"],repr(error),flush=True)
 finally:
  if proc.poll() is None:proc.terminate()
  proc.wait(timeout=10)
 Path("comparison.json").write_text(json.dumps(cases,ensure_ascii=False,indent=2),encoding="utf-8")
 if i>=2 and all("error" in r for r in cases[:i+1]):break
bad=[x['id'] for x in cases if not x.get('match')]
print(f"matched {len(cases)-len(bad)}/{len(cases)}")
if bad:sys.exit(1)

# Check the selected language in the real Language menu. This does not compare token colors.
user.GetMenu.argtypes=[w.HWND]
user.GetMenu.restype=w.HMENU
user.GetMenuState.argtypes=[w.HMENU,w.UINT,w.UINT]
user.GetMenuState.restype=w.UINT
languages=json.loads(Path("languages.json").read_text(encoding="utf-8"))
fixture=(folder/"language-probe.txt").resolve()
fixture.write_bytes(languages['sample'].encode())
proc=subprocess.Popen([str(Path("npp/notepad++.exe").resolve()),"-multiInst","-nosession","-noPlugin",str(fixture)])
try:
 h=window(proc,fixture.name)
 menu=user.GetMenu(h)
 for item in languages["checks"]:
  cmd(h,item['number'])
  state=user.GetMenuState(menu,item["number"],0)
  title=c.create_unicode_buffer(1024)
  user.GetWindowTextW(h,title,len(title))
  item['active']=state!=0xffffffff and bool(state&8)
  item['clean']=not title.value.startswith('*')
  if not item['active'] or not item['clean']:print("language check",item['id'],state,item['clean'])
 print('language selected clean',sum(x['active'] and x['clean'] for x in languages['checks']),'/ 94')
 Path("language-results.json").write_text(json.dumps(languages,indent=2),encoding="utf-8")
finally:
 if proc.poll() is None:proc.terminate()
 proc.wait(timeout=10)


if not all(x["active"] and x["clean"] for x in languages["checks"]):sys.exit(1)
