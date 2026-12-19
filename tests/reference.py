"""Run the portable editor on synthetic fixtures; use only window commands and public Scintilla scalar messages."""
import contextlib
from pathlib import Path
exec(Path("tests/windows.py").read_text(encoding="utf-8").split("ids=json.loads")[0])
ids=json.loads(Path("tests/reference-ids.json").read_text())
folder=Path("probe-docs").resolve()
folder.mkdir(exist_ok=True)
results={}
user.IsWindowVisible.argtypes=[w.HWND]
user.GetClassNameW.argtypes=[w.HWND,w.LPWSTR,c.c_int]
user.EnumChildWindows.argtypes=[w.HWND,cb,w.LPARAM]
user.GetMenu.argtypes=[w.HWND]
user.GetMenu.restype=w.HMENU
user.GetMenuState.argtypes=[w.HMENU,w.UINT,w.UINT]
user.GetMenuState.restype=w.UINT
def send(hwnd,msg,a=0,b=0):
 val=c.c_size_t()
 if not user.SendMessageTimeoutW(hwnd,msg,a,b,2,3000,c.byref(val)):raise TimeoutError(msg)
 return c.c_ssize_t(val.value).value
def sci(msg,a=0,b=0):return send(editor,msg,a,b)
def run(key):cmd(h,ids[key] if isinstance(key,str) else key)
def checked(key):
 v=user.GetMenuState(user.GetMenu(h),ids[key],0)
 return None if v==0xffffffff else bool(v&8)
def selection():
 return sorted([sorted([sci(2577,i),sci(2579,i)]) for i in range(sci(2570))])
def sel(a,b):sci(2160,a,b)
def body():
 n=sci(2006)
 if not 0<=n<500:raise ValueError(n)
 return bytes(sci(2007,i)&255 for i in range(n)).decode("utf8")
def children(hwnd):
 controls=[]
 @cb
 def visit(win,_):
  name=c.create_unicode_buffer(80)
  user.GetClassNameW(win,name,len(name))
  if user.IsWindowVisible(win):controls.append((win,name.value))
  return True
 user.EnumChildWindows(hwnd,visit,0)
 return controls
def record(key,result):
 results[key]=result
 print("PROBE "+key+"="+json.dumps(result,ensure_ascii=True),flush=True)
 Path("reference.json").write_text(json.dumps(results,indent=2))
@contextlib.contextmanager
def fixture(sample="one two one",ext="txt",more=()):
 global h,editor,path
 path=folder/("example."+ext)
 path.write_bytes(sample.encode())
 paths=[path]
 for name,data in more:
  other=folder/name;other.write_bytes(data.encode());paths.append(other)
 proc=subprocess.Popen([str(Path("npp/notepad++.exe").resolve()),"-multiInst","-nosession","-noPlugin",*map(str,paths)])
 try:
  h=window(proc,paths[-1].name)
  editor=next(x for x,k in children(h) if k=="Scintilla")
  time.sleep(.06)
  yield
 finally:
  if proc.poll() is None:proc.terminate()
  proc.wait(timeout=10)
def stage(fn):
 try:fn()
 except Exception as e:print("PROBE_ERROR",fn.__name__,repr(e),flush=True)
@stage
def files():
 with fixture() as _:
  record("FILE_OPEN",body())
  sel(0,3);run("EDIT_COPY");sel(11,11);run("EDIT_PASTE")
  record("EDIT_COPY",body());record("EDIT_PASTE",body())
  sel(0,3);run("EDIT_CUT");record("EDIT_CUT",body())
  run("FILE_SAVE");record("FILE_SAVE",path.read_text())
  run("FILE_NEW");record("FILE_NEW",[sci(2006),sci(2159)])
 with fixture("abc",more=[("other.txt","xyz")]):
  for i in [1,2]:
   run(44085+i);sel(0,1);run(42006)
  run("FILE_SAVEALL")
  record("FILE_SAVEALL",[f.read_text() for f in (path,folder/"other.txt")])
@stage
def lines():
 for key,sample in [("INS_TAB","red\nblue"),("RMV_TAB","\tred\n    blue"),("SPLIT_LINES","short words"),("JOIN_LINES","a   \n  b\nc"),("BLANKLINEABOVECURRENT","a\nb")]:
  with fixture(sample):
   sel(0,len(sample) if not key.startswith("BLANK") else 0)
   run("EDIT_"+key);record("EDIT_"+key,body())
@stage
def multi():
 with fixture("cat Cat cats cat cat"):
  for key in ids:
   if not key.startswith("EDIT_MULTISELECT"):continue
   sel(0,3)
   if key.endswith(("UNDO","SKIP")):run("EDIT_MULTISELECTNEXT")
   run(key);record(key,selection())
@stage
def locks():
 with fixture("abc",more=[("other.txt","xyz")]):
  for key in ["EDIT_TOGGLEREADONLY","EDIT_SETREADONLYFORALLDOCS","EDIT_CLEARREADONLYFORALLDOCS"]:
   run(key);result=[]
   for i in [1,2]:
    run(44085+i);result.append(sci(2140))
   record(key,result)
@stage
def search():
 with fixture("cat dog cat dog cat"):
  for key in ["SETANDFINDNEXT","FINDNEXT","FINDPREV","SETANDFINDPREV","VOLATILE_FINDNEXT","VOLATILE_FINDPREV"]:
   if not key.startswith("FIND"):sel(8,11)
   run("SEARCH_"+key);record("SEARCH_"+key,selection())
 for key in ["GOTOMATCHINGBRACE","SELECTMATCHINGBRACES"]:
  with fixture("f(a(b)c)","js"):
   sel(1,1);run("SEARCH_"+key);record("SEARCH_"+key,selection())
@stage
def views():
 for key in ("TAB_SPACE","EOL","NPC","NPC_CCUNIEOL","ALL_CHARACTERS","INDENT_GUIDE","WRAP_SYMBOL","WRAP"):
  with fixture():
   k="VIEW_"+key
   def read():return [checked(k),sci(2020),sci(2355),sci(2133),sci(2269),sci(2461)]
   r=[read()];run(k);r.append(read());run(k);r.append(read());record(k,r)
 with fixture():
  for key in ("ZOOMIN","ZOOMOUT","ZOOMIN","ZOOMRESTORE"):
   k="VIEW_"+key;run(k);record(k,sci(2374))
@stage
def codes():
 for key in ("ANSI","AS_UTF_8","UTF_8","UTF_16BE","UTF_16LE","KOREAN_WIN","EUC_KR"):
  with fixture("ABCD"):
   k="FORMAT_"+key;run(k);record(k,[checked(k),body()])

