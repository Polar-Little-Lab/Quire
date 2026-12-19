"""RC3 extra desktop fixtures. Invoked by reference.py on the disposable runner."""
import re
def label(x):
 buf=c.create_unicode_buffer(2048)
 send(x,13,2048,c.addressof(buf))
 return buf.value.replace("&","").strip()
def edit(x,s):
 send(x,177,0,-1)
 send(x,258,8)
 for ch in s:send(x,258,ord(ch))
def panel(key):
 post(key);await_dialog(2);time.sleep(.18)
 return next(x for x in dialogs() if title(x))
def fields(win):
 return [x for x,cls in children(win) if cls=="Edit"]
def press(win,*names):
 b=[x for x,cls in children(win) if cls=="Button" and (label(x).lower() in names or ("choose files" in names and label(x).lower().startswith("choose files")))][-1]
 user.PostMessageW(b,245,0,0);time.sleep(.25)
def picker(win,target):
 time.sleep(.55)
 x=next((x for x in fields(win) if user.GetDlgCtrlID(x)==1001),fields(win)[-1])
 edit(x,str(target));time.sleep(.25)
 if label(x)!=str(target):raise ValueError("incomplete selection")
 user.PostMessageW(next(x for x,cls in children(win) if cls=="Button" and user.GetDlgCtrlID(x)==1),245,0,0)
 time.sleep(.45)
def deepFind(key):
 with fixture("cat dog cat",more=[("other.txt","dog cat")] if key=="S10" else []):
  sel(0,0);win=panel("SEARCH_REPLACE" if key=="S10" else key)
  boxes=fields(win);edit(boxes[0],"cat")
  if key=="S10":record("RC3_REPLACE_UI",[label(x) for x,k in children(win) if k=="Button"])
  if key=="SEARCH_FIND":
   sel(0,0);press(win,"find next");record("RC3_"+key,selection())
  elif key in ["SEARCH_REPLACE","S10"]:
   edit(boxes[1],"fox")
   press(win,"replace all" if key!="S10" else "replace all in all opened documents")
   for d in dialogs():
    if d!=win and title(d): 
     for x,cls in children(d):
      if cls=="Button" and (label(x).lower() in ("yes","ok") or user.GetDlgCtrlID(x)==6):user.PostMessageW(x,245,0,0)
   time.sleep(.3)
   if key=="S10":
    values=[]
    for i in [1,2]:run(44085+i);values.append(body())
    record("RC3_"+key,values)
   else:record("RC3_"+key,body())
  else:
   press(win,"mark all");run("SEARCH_MARKEDTOCLIP");record("RC3_"+key,clipboard())
for op in ["SEARCH_FIND","SEARCH_REPLACE","SEARCH_MARK","S10"]:stage(lambda:deepFind(op))
@stage
def deepGo():
 with fixture("aaa\nbbb\nccc"):
  win=panel("SEARCH_GOTOLINE");record("RC3_GO_UI",[(k,label(x)) for x,k in children(win) if k in ["Button","Edit"]]);edit(fields(win)[1],"3");press(win,"go","go!")
  record("RC3_SEARCH_GOTOLINE",selection())
@stage
def deepInc():
 with fixture("cat dog cat"):
  before=children(h);post("SEARCH_FINDINCREMENT");time.sleep(.4)
  box=next(x for x,k in children(h) if (x,k) not in before and k=="Edit")
  edit(box,"dog");time.sleep(.4);record("RC3_SEARCH_FINDINCREMENT",selection())
@stage
def deepSession():
 import xml.etree.ElementTree as ET
 out=folder/"probe.session"
 out.unlink(missing_ok=True)
 with fixture("cat",more=[("other.txt","dog")]):
  sel(0,2);picker(panel("FILE_SAVESESSION"),out)
  root=ET.parse(out)
  record("RC3_FILE_SAVESESSION",[Path(e.get("filename")).name for e in root.findall(".//File")])
 with fixture("cat"):
  picker(panel("FILE_LOADSESSION"),out);time.sleep(.4)
  record("RC3_FILE_LOADSESSION",send(h,2031,1,0))
@stage
def deepMacro():
 # Interrupted portable sessions leave incomplete preferences. Let Notepad++
 # initialize a fresh profile, including its own default shortcut validation.
 import tempfile
 with tempfile.TemporaryDirectory() as config, fixture("abcdefghijkl",settings=config):
  assert (Path(config)/"shortcuts.xml").is_file()
  sel(0,0);run("MACRO_STARTRECORDINGMACRO");run(42006);run("MACRO_STOPRECORDINGMACRO")
  win=panel("MACRO_RUNMULTIMACRODLG")
  record("RC3_MACRO_UI",[(k,label(x)) for x,k in children(win) if k in ["Button","Edit"]]);radio=next(x for x,k in children(win) if k=="Button" and label(x)=="Run")
  send(radio,245);time.sleep(.1)
  edit(fields(win)[0],"3")
  assert label(fields(win)[0])=="3" and send(radio,240)==1
  record("RC3_BEFORE_MACRO",body())
  send(win,273,1,0)
  time.sleep(.4)
  record("RC3_MACRO_RUNMULTIMACRODLG",body())
@stage
def deepChars():
 with fixture("A~Z"):
  win=panel("SEARCH_FINDCHARINRANGE")
  press(win,"custom range (0–255):");edit(fields(win)[0],"126");edit(fields(win)[1],"126");press(win,"find");record("RC3_SEARCH_FINDCHARINRANGE",selection())
  record("RC3_RANGE_UI",[(k,label(x)) for x,k in children(win) if k in ["Button","Edit"]])
@stage
def deepSummary():
 with fixture("abc\nxyz"):
  win=panel("VIEW_SUMMARY")
  record("RC3_VIEW_SUMMARY",[label(x) for x,k in children(win) if k in ["Static","Edit"] and "lines" in label(x).lower()])
def digestProbe(k):
 with fixture("abc"):
  win=panel(k)
  if k.endswith("FILE"):
   if k.startswith("TOOL_MD5"):record("RC3_HASH_FILE_UI",[(c1,label(x)) for x,c1 in children(win) if c1 in ["Button","Edit"]])
   press(win,"choose files to generate "+k.split("_")[1].lower()+"...","choose files","browse...","select files...","select files","choose file...")
   time.sleep(.45);sub=next(x for x in dialogs() if x!=win and fields(x))
   picker(sub,path)
  else:
   if k.startswith("TOOL_MD5"):record("RC3_HASH_UI",[(c1,label(x)) for x,c1 in children(win) if c1 in ["Button","Edit"]])
   edit(fields(win)[0],"abc")
  time.sleep(.25)
  text=" ".join(label(x) for x,k in children(win) if k in ["Edit","Static"])
  matches=re.findall(r"\b[0-9a-fA-F]{32,128}\b",text)
  record("RC3_"+k,matches[0].lower() if matches else "unobserved")
for k in ids:
 if k.startswith("TOOL_") and k.endswith(("GENERATE","GENERATEFROMFILE")):stage(lambda:digestProbe(k))
@stage
def deepFiles():
 with fixture("abc","js"):
  for key in ["FILE_CONTAININGFOLDERASWORKSPACE","LANG_USER_DLG"]:
   before=children(h);post(key);time.sleep(.5)
   diff=[x for x in children(h) if x not in before]
   if key=="FILE_CONTAININGFOLDERASWORKSPACE":record("RC3_"+key,any(send(x,4357)>0 for x,k in diff if k=="SysTreeView32"))
   else:record("RC3_"+key,sum(k=="Edit" for x,k in diff))
@stage
def deepBOM():
 with fixture("abc"):
  path.write_bytes(b"\xef\xbb\xbfhello")
  agree("FILE_RELOAD",lambda:body()=="hello")
  record("RC3_C04",body())
@stage
def deepAssoc():
 with fixture("a"):
  record("RC3_P05",[sci(2121),sci(2123),sci(2133)])

