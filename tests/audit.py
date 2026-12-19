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
dialogs={"SEARCH_MARK":"Mark","SEARCH_FIND":"Find","SEARCH_REPLACE":"Replace","SEARCH_FINDINCREMENT":"Edit","SEARCH_FINDINFILES":"Find in Files","SEARCH_GOTOLINE":"Go To...","WINDOW_WINDOWS":"Windows - Total documents:  1","LANGSTYLE_CONFIG_DLG":"Style Configurator","SETTING_SHORTCUT_MAPPER":"Shortcut mapper","VIEW_SUMMARY":"Summary","SEARCH_FINDCHARINRANGE":"Find Characters in Range...","MACRO_RUNMULTIMACRODLG":"Run a Macro Multiple Times"}
rows={}
for k,v in results.items():
 expected=ref.get(k)
 if k.startswith('VIEW_') and isinstance(expected,list) and expected and isinstance(expected[0],list):expected=[a[0] for a in expected]
 if k in dialogs:expected=dialogs[k] in (expected or [])
 rows[k]=dict(scope="entry" if k in dialogs else "sample",npp=expected,quire=v,match=k in ref and expected==v and v is not None)
 if not rows[k]['match']:print("DIFF",k,repr(expected),repr(v))
Path("dist/extended-comparison.json").write_text(json.dumps(rows,indent=2))
print("Matched",sum(r['match'] for r in rows.values()),"/",len(rows))
if not all(r['match'] for r in rows.values()):sys.exit(1)
