import os,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.webkit.launch(executable_path=pw.webkit.executable_path) if os.getenv("WEBKIT") else pw.chromium.launch(executable_path=os.getenv("CHROME"),args=["--no-sandbox"])
 p=b.new_page(viewport={"width":1360,"height":820})
 p.on("dialog",lambda d:d.accept())
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.goto(Path("dist/audit.html").resolve().as_uri())
 p.wait_for_selector(".cm-content")
 results=p.evaluate("audit()")
 assert not errors,errors
 print("Quire",len(results))
 b.close()
ref=json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
dialogs={"LANG_USER_DLG":"Edit","MACRO_SAVECURRENTMACRO":"Shortcut","EDIT_CHANGESEARCHENGINE":"Preferences","FILE_SAVESESSION":"Save Session","FILE_LOADSESSION":"Load Session","FILE_OPENFOLDERASWORKSPACE":"Select a folder to add in Folder as Workspace panel","SETTING_IMPORTSTYLETHEMES":"Open","SETTING_IMPORTPLUGIN":"Open","SEARCH_MARK":"Mark","SEARCH_FIND":"Find","SEARCH_REPLACE":"Replace","SEARCH_FINDINCREMENT":"Edit","SEARCH_FINDINFILES":"Find in Files","SEARCH_GOTOLINE":"Go To...","WINDOW_WINDOWS":"Windows - Total documents:  1","LANGSTYLE_CONFIG_DLG":"Style Configurator","SETTING_SHORTCUT_MAPPER":"Shortcut mapper","VIEW_SUMMARY":"Summary","SEARCH_FINDCHARINRANGE":"Find Characters in Range...","MACRO_RUNMULTIMACRODLG":"Run a Macro Multiple Times"}
deep=results.pop("deep")
rows={}
for k,v in results.items():
 source={"E19":"OVERWRITE"}.get(k,k)
 expected=ref.get(source)
 if k.startswith('VIEW_') and isinstance(expected,list) and expected and isinstance(expected[0],list):expected=[a[0] for a in expected]
 if k in ["VIEW_POSTIT","VIEW_DISTRACTIONFREE"]:
  expected=[[a[1],"SysTabControl32" in a[3],"msctls_statusbar32" in a[3]] for a in ref.get(k+"_UI",[])]
 if k=="EDIT_AUTOCOMPLETE":expected=[ref.get("API_"+ext) for ext in ["cpp","py","php"]]
 if k.startswith("EDIT_FUNCCALLTIP"):expected=[ref.get(k+"_"+ext) for ext in ["cpp","php"]]
 if k=="MACRO_PLAYBACKRECORDEDMACRO":expected=[expected,ref.get("REPLAY_DELETE"),ref.get("RECORD_CHAR"),ref.get("REPLAY_CHAR")]
 if k in dialogs:expected=dialogs[k] in (expected or [])
 if k.startswith("TOOL_") and k.endswith(("GENERATE","GENERATEFROMFILE")):
  expected=ref.get(k.split("_GENERATE")[0]+"_GENERATEINTOCLIPBOARD") if expected else None
 rows[k]=dict(scope="bridge" if k in ["VIEW_ALWAYSONTOP","FILE_CONTAININGFOLDERASWORKSPACE","VIEW_GOTO_NEW_INSTANCE","VIEW_LOAD_IN_NEW_INSTANCE"] else "digest" if k.startswith("TOOL_") and not k.endswith("CLIPBOARD") else "entry" if k in dialogs else "sample",npp=expected,quire=v,match=source in ref and expected==v and v is not None)
 if not rows[k]['match']:print("DIFF",k,repr(expected),repr(v))
import re
for k in list(rows):
 if k.startswith("TOOL_") and k.endswith(("GENERATE","GENERATEFROMFILE")):
  deep[k]=results[k]
deep["FILE_CONTAININGFOLDERASWORKSPACE"]=results["FILE_CONTAININGFOLDERASWORKSPACE"]
checks={}
for k,v in deep.items():
 expected=ref.get("RC3_"+k)
 if k=="VIEW_SUMMARY" and expected:
  expected=[int(re.search(pattern+r": (\d+)",expected[0]).group(1)) for pattern in ("Lines","Words",r"Characters \(without line endings\)","Document length")]
 if k=="P05" and expected:expected=expected[0]
 checks[k]=dict(npp=expected,quire=v,match=expected==v and v is not None)
 if k in rows:rows[k]["additional"]=checks[k]
 if not checks[k]["match"]:print("RC3 DIFF",k,repr(expected),repr(v))
Path("dist/rc3-comparison.json").write_text(json.dumps(checks,indent=2))
print("RC3 matched",sum(v['match'] for v in checks.values()),"/",len(checks))
Path("dist/extended-comparison.json").write_text(json.dumps(rows,indent=2))
print("Matched",sum(r['match'] for r in rows.values()),"/",len(rows))
if len(rows)!=237 or not all(r["match"] for r in rows.values()):sys.exit(1)

if len(checks)!=22 or not all(r["match"] for r in checks.values()):sys.exit(1)
