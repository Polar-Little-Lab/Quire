"""Run the portable editor on synthetic fixtures; use only window commands and public Scintilla scalar messages."""
import contextlib, os
from pathlib import Path
exec(Path("tests/windows.py").read_text(encoding="utf-8").split("ids=json.loads")[0])
ids=json.loads(Path("tests/reference-ids.json").read_text())
folder=Path("probe-docs").resolve()
folder.mkdir(exist_ok=True)
results={}

def clipboard():
 # Read only text copied by a fixture command on this isolated Actions runner.
 kernel=c.WinDLL("kernel32")
 user.GetClipboardData.argtypes=[w.UINT]
 user.GetClipboardData.restype=w.HANDLE
 kernel.GlobalSize.argtypes=[w.HANDLE];kernel.GlobalSize.restype=c.c_size_t
 kernel.GlobalLock.argtypes=[w.HANDLE]
 kernel.GlobalLock.restype=c.c_void_p
 kernel.GlobalUnlock.argtypes=[w.HANDLE]
 if not user.OpenClipboard(None):return None
 try:
  handle=user.GetClipboardData(13)
  if not handle:return None
  pointer=kernel.GlobalLock(handle)
  if not pointer:return None
  try:return c.wstring_at(pointer, min(512,kernel.GlobalSize(handle)//2)).split("\0")[0].replace("\r\n","\n")
  finally:kernel.GlobalUnlock(handle)
 finally:user.CloseClipboard()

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
def fixture(sample="one two one",ext="txt",more=(),settings=None):
 global h,editor,path
 path=folder/("example."+ext)
 path.write_bytes(sample.encode())
 paths=[path]
 for name,data in more:
  other=folder/name;other.write_bytes(data.encode());paths.append(other)
 for i,entry in enumerate(paths):os.utime(entry,(1700000000+i*50,1700000000+i*50))
 config=[] if settings is None else ["-settingsDir="+str(settings)]
 proc=subprocess.Popen([str(Path("npp/notepad++.exe").resolve()),"-multiInst","-nosession","-noPlugin",*config,*map(str,paths)])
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

user.PostMessageW.argtypes=[w.HWND,w.UINT,w.WPARAM,w.LPARAM]
user.GetDlgCtrlID.argtypes=[w.HWND]
def title(hwnd):
 buf=c.create_unicode_buffer(1024);user.GetWindowTextW(hwnd,buf,1024)
 return buf.value
def dialogs():
 pid=w.DWORD();user.GetWindowThreadProcessId(h,c.byref(pid))
 wins=[]
 @cb
 def visit(win,_):
  pid2=w.DWORD();user.GetWindowThreadProcessId(win,c.byref(pid2))
  if pid2.value==pid.value and win!=h and user.IsWindowVisible(win):
   wins.append(win)
  return True
 user.EnumWindows(visit,0)
 return wins
def await_dialog(max_seconds=4):
 end=time.monotonic()+max_seconds
 while time.monotonic()<end:
  time.sleep(.1)
  titles=[title(d) for d in dialogs() if title(d)]
  if titles:return titles
 return []
def post(op):user.PostMessageW(h,273,ids[op],0)
def agree(op,done):
 post(op)
 for _ in range(40):
  time.sleep(.08)
  if done():return
  for d in dialogs():
   for button,cls in children(d):
    if cls=="Button" and user.GetDlgCtrlID(button) in [1,6] and title(button).replace('&','').lower() in ['ok','yes','save','save all']:
     user.PostMessageW(button,245,0,0);break
 raise TimeoutError((op,[title(d) for d in dialogs()]))
@stage
def more_files():
 with fixture("one"):
  path.write_bytes(b"two")
  agree('FILE_RELOAD',lambda:body()=="two")
  record('FILE_RELOAD',body())
@stage
def entrypoints():
 for op in ["FILE_SAVEAS","FILE_SAVECOPYAS","SEARCH_FIND","SEARCH_REPLACE","SEARCH_FINDINCREMENT","SEARCH_GOTOLINE","DROPLIST_LIST"]:
  with fixture("hello\nworld",more=[("other.txt","Q")]):
   before=children(h)
   post(op)
   record(op,await_dialog(.6 if op in ["DROPLIST_LIST","SEARCH_FINDINCREMENT"] else 4) or [k for x,k in children(h) if (x,k) not in before])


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
  agree("FILE_SAVEALL",lambda:path.read_text()=="bc" and (folder/"other.txt").read_text()=="yz")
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


@stage
def editing():
 for key,sample in [
 ("BLOCK_COMMENT","alpha\nbeta"),("BLOCK_COMMENT_SET","alpha\nbeta"),("BLOCK_UNCOMMENT","// alpha\n// beta"),
 ("STREAM_COMMENT","alpha"),("STREAM_UNCOMMENT","/*alpha*/"),("REDACT_SELECTION","a b\nc\td")]:
  with fixture(sample,"js"):
   sel(0,len(sample));run("EDIT_"+key);record("EDIT_"+key,body())
 with fixture("abcd\nefgh\nijkl"):
  for key in ["EDIT_BEGINENDSELECT","EDIT_BEGINENDSELECT_COLUMNMODE"]:
   sel(1,1);run(key);sel(13,13);run(key);record(key,selection())
@stage
def colors():
 with fixture("cat dog cat end cat"):
  for i in range(1,6):
   def marked():
    a,b=sci(2009),sci(2008)
    sel(0,0);time.sleep(.04)
    active=[n for n in range(sci(2006)) if any(sci(2507,j,n) for j in range(8,36))]
    sel(a,b)
    return active
   def perform(op,fn):
    key="SEARCH_"+op.replace("!",str(i))
    run(key);record(key,fn())
   sel(0,3);perform("MARKONEEXT!",marked)
   perform("MARKALLEXT!",marked)
   perform("GONEXTMARKER!",selection)
   perform("GOPREVMARKER!",selection)
   perform("STYLE!TOCLIP",clipboard)
   perform("UNMARKALLEXT!",marked)
  sel(0,3);run("SEARCH_MARKALLEXT1");sel(4,7);run("SEARCH_MARKALLEXT2")
  perform("ALLSTYLESTOCLIP",clipboard);perform("CLEARALLMARKS",marked)
@stage
def bookmarks():
 for op in ["TOGGLE_BOOKMARK","NEXT_BOOKMARK","PREV_BOOKMARK","CLEAR_BOOKMARKS","INVERSEMARKS","CUTMARKEDLINES","COPYMARKEDLINES","PASTEMARKEDLINES","DELETEMARKEDLINES","DELETEUNMARKEDLINES"]:
  with fixture("one\ntwo\ntri\nend"):
   sel(0,3);run("EDIT_COPY")
   for p in [4,12]:
    sel(p,p);run("SEARCH_TOGGLE_BOOKMARK")
   sel(0,0);key="SEARCH_"+op;run(key)
   out=selection() if op.startswith(("NEXT","PREV")) else [i for i in range(4) if sci(2046,i)] if op in ["TOGGLE_BOOKMARK","INVERSEMARKS","CLEAR_BOOKMARKS"] else clipboard() if op=="COPYMARKEDLINES" else body()
   record(key,out)
@stage
def fold():
 with fixture("if (true) {\n"*8+"run();\n"+"}\n"*8,"js"):
  time.sleep(.2)
  def folded():return [i for i in range(8) if not sci(2230,i)]
  for f,u in [("FOLDALL","UNFOLDALL"),("FOLD_CURRENT","UNFOLD_CURRENT")]+[("FOLD_"+str(i),"UNFOLD_"+str(i)) for i in range(1,9)]:
   for k in [f,u]:
    run("VIEW_"+k);record("VIEW_"+k,folded())
  sel(12,24);run("VIEW_HIDELINES");record("VIEW_HIDELINES",[i for i in range(8) if not sci(2228,i)])
@stage
def windows():
 for op in ["CLOSEALL_BUT_CURRENT","CLOSEALL_BUT_PINNED","CLOSEALL_TOLEFT","CLOSEALL_TORIGHT","CLOSEALL_UNCHANGED"]:
  with fixture("a",more=[("second.txt","b"),("third.txt","c")]):
   run(44087);key="FILE_"+op;run(key)
   record(key,send(h,1024+1000+7,0,1))
 with fixture("aa",more=[("zz.js","z"),("bb.xml","bbb")]):
  for k in ids:
   if k.startswith("WINDOW_SORT"):
    run(k);names=[]
    for n in range(1,4):
     run(44085+n);names.append(next((x for x in ["example.txt","zz.js","bb.xml"] if x in title(h)),"?"))
    record(k,names)


@stage
def paths():
 with fixture("cat",more=[("second.txt","b")]):
  for k in ["FULLPATHTOCLIP","FILENAMETOCLIP","CURRENTDIRTOCLIP","COPY_ALL_NAMES","COPY_ALL_PATHS"]:
   run("EDIT_"+k)
   record("EDIT_"+k,clipboard().replace(str(folder),"ROOT").replace("\\","/"))
@stage
def toggles():
 for k in ["ALWAYSONTOP","POSTIT","DISTRACTIONFREE","DOC_MAP","DOCLIST","FUNC_LIST","FILEBROWSER","PROJECT_PANEL_1","PROJECT_PANEL_2","PROJECT_PANEL_3","ZOOM_SYNC","SYNSCROLLH","SYNSCROLLV"]:
  with fixture():
   if k in ["ZOOM_SYNC","SYNSCROLLH","SYNSCROLLV"]:run("VIEW_CLONE_TO_ANOTHER_VIEW")
   key="VIEW_"+k;st=[checked(key)];run(key);st.append(checked(key));run(key);st.append(checked(key));record(key,st)
@stage
def split():
 for op in ["GOTO_ANOTHER_VIEW","CLONE_TO_ANOTHER_VIEW"]:
  with fixture("a",more=[("second.txt","b")]):
   run("VIEW_"+op)
   record("VIEW_"+op,[send(h,2031,0,j) for j in [1,2]])
   run("VIEW_SWITCHTO_OTHER_VIEW");record("VIEW_SWITCHTO_OTHER_VIEW","example.txt" in title(h))
@stage
def macros():
 with fixture("abc"):
  run("MACRO_STARTRECORDINGMACRO");run(42006)
  record("MACRO_STARTRECORDINGMACRO",body())
  run("MACRO_STOPRECORDINGMACRO");record("MACRO_STOPRECORDINGMACRO",body())
  run("MACRO_PLAYBACKRECORDEDMACRO");record("MACRO_PLAYBACKRECORDEDMACRO",body())
@stage
def hashes():
 with fixture("abc"):
  for k in ids:
   if k.endswith("GENERATEINTOCLIPBOARD"):
    sel(0,3);run(k);record(k,clipboard())
@stage
def pasted():
 with fixture("abcdef"):
  sel(0,3);run("EDIT_COPY_BINARY");sel(6,6);run("EDIT_PASTE_BINARY")
  record("EDIT_COPY_BINARY",body());record("EDIT_PASTE_BINARY",body())
  sel(0,3);run("EDIT_CUT_BINARY");record("EDIT_CUT_BINARY",body())
@stage
def sidepanels():
 with fixture("abc"):
  for k in ["EDIT_CHAR_PANEL","EDIT_CLIPBOARDHISTORY_PANEL"]:
   run(k);record(k,checked(k))
@stage
def more_dialogs():
 for k in ["VIEW_SUMMARY","SETTING_SHORTCUT_MAPPER","LANGSTYLE_CONFIG_DLG","LANG_USER_DLG","SEARCH_FINDINFILES","SEARCH_MARK","WINDOW_WINDOWS","SEARCH_FINDCHARINRANGE","EDIT_CHANGESEARCHENGINE","FILE_SAVESESSION","FILE_LOADSESSION","TOOL_MD5_GENERATE","TOOL_SHA1_GENERATE","TOOL_SHA256_GENERATE","TOOL_SHA512_GENERATE","TOOL_MD5_GENERATEFROMFILE","TOOL_SHA1_GENERATEFROMFILE","TOOL_SHA256_GENERATEFROMFILE","TOOL_SHA512_GENERATEFROMFILE"]:
  with fixture():
   post(k);record(k,await_dialog(.5 if k=="LANG_USER_DLG" else 4))


@stage
def random_and_time():
 for op in ["INSERT_DATETIME_SHORT","INSERT_DATETIME_LONG","INSERT_DATETIME_CUSTOMIZED","RANDOMCASE","SORTLINES_RANDOMLY"]:
  sample="aBcDeFg" if op=="RANDOMCASE" else "red\ngreen\nblue" if op=="SORTLINES_RANDOMLY" else ""
  with fixture(sample):
   sel(0,len(sample));run("EDIT_"+op)
   out=body()
   record("EDIT_"+op,out.lower() if op=="RANDOMCASE" else sorted(out.splitlines()) if op=="SORTLINES_RANDOMLY" else bool(out and any(ch.isdigit() for ch in out)))
@stage
def completion():
 with fixture("alphaExample\nalphaExtra\nalp","js"):
  for k in ["EDIT_AUTOCOMPLETE_CURRENTFILE","EDIT_AUTOCOMPLETE"]:
   sel(27,27);run(k);record(k,bool(sci(2102)));sci(2101)
 with fixture("parseInt(","js"):
  sel(9,9)
  for op in ["EDIT_FUNCCALLTIP","EDIT_FUNCCALLTIP_NEXT","EDIT_FUNCCALLTIP_PREVIOUS"]:
   run(op);record(op,bool(sci(2202)))
@stage
def changeHistory():
 with fixture("abcd\nefgh\nijkl\nmnop"):
  for pos in [1,11]:
   sel(pos,pos);run(42006)
  sel(5,5)
  for op in ["NEXT","PREV"]:
   k="SEARCH_CHANGED_"+op;run(k);record(k,sci(2166,sci(2008)))
  run("SEARCH_CLEAR_CHANGE_HISTORY");record("SEARCH_CLEAR_CHANGE_HISTORY",[sci(2046,i) for i in range(4)])
@stage
def folderTree():
 with fixture("a"):
  run("FILE_CONTAININGFOLDERASWORKSPACE")
  record("FILE_CONTAININGFOLDERASWORKSPACE",checked("VIEW_FILEBROWSER"))
@stage
def otherDialogs():
 for name in ["SETTING_IMPORTSTYLETHEMES","SETTING_IMPORTPLUGIN","MACRO_RUNMULTIMACRODLG","MACRO_SAVECURRENTMACRO","FILE_OPENFOLDERASWORKSPACE","CONFUPDATERPROXY"]:
  with fixture("abc"):
   if name.startswith("MACRO_"):
    run("MACRO_STARTRECORDINGMACRO");run(42006);run("MACRO_STOPRECORDINGMACRO")
   post(name);record(name,await_dialog(.6 if name=="CONFUPDATERPROXY" else 4))
@stage
def markDefault():
 with fixture("cat dog cat cat"):
  post("SEARCH_MARK");time.sleep(.45)
  for d in dialogs():
   if title(d)!="Mark":continue
   field=next(x for x,k in children(d) if k=="Edit")
   for ch in "cat":send(field,258,ord(ch))
   for x,k in children(d):
    if k=="Button" and title(x).replace("&","")=="Mark All":send(x,245);break
   time.sleep(.1)
   for name in ["SEARCH_GONEXTMARKER_DEF","SEARCH_GOPREVMARKER_DEF","SEARCH_MARKEDTOCLIP"]:
    run(name);record(name,clipboard() if name.endswith("CLIP") else selection())


@stage
def tabColors():
 with fixture("abc"):
  for suffix in ["1","2","3","4","5","NONE"]:
   key="VIEW_TAB_COLOUR_"+suffix
   run(key);record(key,send(h,2024+114,0,0))
@stage
def tabList():
 with fixture("one",more=[("other.txt","two")]):
  run("WINDOW_MRU_FIRST");record("WINDOW_MRU_FIRST",body())
  post("DROPLIST_LIST");time.sleep(.45)
  record("DROPLIST_LIST",[title(d) for d in dialogs()])
@stage
def monitor():
 with fixture("alpha"):
  post("VIEW_MONITORING");time.sleep(.3)
  with path.open("ab") as f:f.write(b"\nbeta")
  for i in range(25):
   if body()=="alpha\nbeta":break
   time.sleep(.2)
  record("VIEW_MONITORING",body())
def bidi():
 # DirectWrite in NPP disables RTL. Set GDI for this isolated fixture only.
 config=Path("npp/config.xml")
 previous=config.read_bytes() if config.exists() else None
 try:
  config.write_text('<NotepadPlus><GUIConfigs><GUIConfig name="MISC" writeTechnologyEngine="0"/></GUIConfigs></NotepadPlus>')
  bidi_fixture()
 finally:
  if previous is None:config.unlink(missing_ok=True)
  else:config.write_bytes(previous)
def bidi_fixture():
 with fixture("abc"):
  user.GetWindowLongW.argtypes=[w.HWND,c.c_int]
  for op in ["EDIT_RTL","EDIT_LTR"]:
   run(op);record(op,bool(user.GetWindowLongW(editor,-20)&0x400000))
stage(bidi)
@stage
def matching():
 with fixture("cat dog cat cat"):
  post("SEARCH_FIND");time.sleep(.5)
  d=next(d for d in dialogs() if title(d)=="Find")
  edit=next(x for x,k in children(d) if k=="Edit")
  for ch in "cat":send(edit,258,ord(ch))
  button=next(x for x,k in children(d) if k=="Button" and title(x).replace("&","")=="Find All in Current Document")
  send(button,245);time.sleep(.2)
  run("FOCUS_ON_FOUND_RESULTS")
  record("FOCUS_ON_FOUND_RESULTS",any(user.IsWindowVisible(x) and k=="Scintilla" and x!=editor for x,k in children(h)))
  for name in ["SEARCH_GOTONEXTFOUND","SEARCH_GOTOPREVFOUND"]:
   run(name);time.sleep(.1);record(name,selection())
@stage
def richPaste():
 kernel=c.WinDLL("kernel32")
 kernel.GlobalAlloc.argtypes=[w.UINT,c.c_size_t];kernel.GlobalAlloc.restype=w.HANDLE
 kernel.GlobalLock.argtypes=[w.HANDLE];kernel.GlobalLock.restype=c.c_void_p
 kernel.GlobalUnlock.argtypes=[w.HANDLE]
 user.RegisterClipboardFormatW.argtypes=[w.LPCWSTR]
 user.SetClipboardData.argtypes=[w.UINT,w.HANDLE];user.SetClipboardData.restype=w.HANDLE
 for typ,fmt,data in [("HTML","HTML Format",b"<b>test</b>"),("RTF","Rich Text Format",br"{\rtf1 test}")]:
  with fixture("x"):
   code=user.RegisterClipboardFormatW(fmt)
   if not user.OpenClipboard(h):raise ValueError("clipboard unavailable")
   try:
    user.EmptyClipboard()
    mem=kernel.GlobalAlloc(0x42,len(data)+1)
    ptr=kernel.GlobalLock(mem)
    if not ptr:raise ValueError("clipboard fixture")
    c.memmove(ptr,data,len(data));kernel.GlobalUnlock(mem)
    if not user.SetClipboardData(code,mem):raise ValueError("clipboard failed")
   finally:user.CloseClipboard()
   sel(0,1);key="EDIT_PASTE_AS_"+typ;run(key);record(key,body())
@stage
def saveVariants():
 def value(x):
  buf=c.create_unicode_buffer(1024)
  send(x,13,1024,c.addressof(buf))
  return buf.value
 for op in ["FILE_SAVEAS","FILE_SAVECOPYAS"]:
  with fixture("abc"):
   out=folder/(op+".txt")
   out.unlink(missing_ok=True)
   run(42006)
   post(op);await_dialog();time.sleep(.35)
   d=next(x for x in dialogs() if title(x) in ("Save As","Save a Copy As"))
   field=next(x for x,k in children(d) if k=="Edit" and value(x) in ("example","example.txt"))
   send(field,177,0,-1)
   for ch in str(out):send(field,258,ord(ch))
   time.sleep(.2)
   if value(field)!=str(out):raise ValueError("unexpected dialog")
   button=next(x for x,k in children(d) if k=="Button" and user.GetDlgCtrlID(x)==1)
   user.PostMessageW(button,245,0,0)
   for _ in range(30):
    time.sleep(.1)
    if out.exists():break
   if out.exists():
    # The file can appear before the Save dialog closes and the frame repaints.
    # Sample both commands identically, without assuming which title should win.
    for _ in range(30):
     if d not in dialogs():break
     time.sleep(.1)
    time.sleep(.5)
    record(op,[out.read_text(),path.read_text(),out.name in title(h)])
   else:print("PROBE_ERROR",op,[title(x) for x in dialogs()],flush=True)


@stage
def apiFixtures():
 for ext,prefix,name in [("cpp","prin","printf"),("py","pri","print"),("php","strl","strlen")]:
  with fixture(prefix,ext):
   sel(len(prefix),len(prefix));run("EDIT_AUTOCOMPLETE");record("API_"+ext,bool(sci(2102)))
  with fixture(name+"(",ext):
   sel(len(name)+1,len(name)+1)
   for op in ["EDIT_FUNCCALLTIP","EDIT_FUNCCALLTIP_NEXT","EDIT_FUNCCALLTIP_PREVIOUS"]:
    run(op);record(op+"_"+ext,bool(sci(2202)))
@stage
def windowModes():
 for key in ["VIEW_POSTIT","VIEW_DISTRACTIONFREE","VIEW_ALWAYSONTOP"]:
  with fixture("alpha"):
   user.GetWindowLongW.argtypes=[w.HWND,c.c_int]
   def visible():
    return [bool(user.GetWindowLongW(h,-20)&8),bool(user.GetMenu(h)),bool(user.GetWindowLongW(h,-16)&0xc00000),[k for x,k in children(h) if k in ["ToolbarWindow32","SysTabControl32","msctls_statusbar32"]]]
   states=[visible()]
   for _ in range(2):
    post(key);time.sleep(.25);states.append(visible())
   record(key+"_UI",states)
@stage
def pathComplete():
 with fixture(str(folder)+"\\exa"):
  sel(sci(2006),sci(2006));run("EDIT_AUTOCOMPLETE_PATH");record("EDIT_AUTOCOMPLETE_PATH",bool(sci(2102)))
@stage
def userLanguages():
 with fixture("abc"):
  before=children(h)
  post("LANG_USER_DLG");time.sleep(.45)
  record("LANG_USER_DLG",[k for x,k in children(h) if (x,k) not in before][:50]+[title(d) for d in dialogs()])


@stage
def processWindows():
 # Only observe new windows that contain our unique synthetic document name.
 for mode in ["GOTO","LOAD_IN"]:
  op="VIEW_"+mode+"_NEW_INSTANCE"
  name="QuireProbe_"+mode+"_instance.txt"
  with fixture("left",more=[(name,"right")]):
   before=send(h,2024+7,0,0)
   post(op)
   found=[]
   @cb
   def visit(win,_):
    if win!=h and user.IsWindowVisible(win) and name in title(win) and "Notepad++" in title(win):found.append(win)
    return True
   for i in range(40):
    time.sleep(.12);user.EnumWindows(visit,0)
    if found:break
   if found:
    time.sleep(.3)
    record(op,[True,send(h,2024+7,0,0)<before])
    for win in found:user.PostMessageW(win,16,0,0)
    time.sleep(.4)
   else:print("PROBE_ERROR",op,"instance not observed",flush=True)
@stage
def virtualMode():
 with fixture("abc"):
  before=sci(2187)
  sci(2186,1)
  state=sci(2187)
  sci(2186,0)
  record("OVERWRITE",[before,state,sci(2187),body()])


@stage
def replayEvidence():
 with fixture("abcdef"):
  run("MACRO_STARTRECORDINGMACRO");run(42006);run("MACRO_STOPRECORDINGMACRO")
  run("MACRO_PLAYBACKRECORDEDMACRO");record("REPLAY_DELETE",body())
 with fixture("abc"):
  run("MACRO_STARTRECORDINGMACRO")
  send(editor,258,ord("x"));record("RECORD_CHAR",body())
  run("MACRO_STOPRECORDINGMACRO")
  run("MACRO_PLAYBACKRECORDEDMACRO");record("REPLAY_CHAR",body())
exec(Path("tests/deep_reference.py").read_text(encoding="utf-8"))
