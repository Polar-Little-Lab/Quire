"""Rebuild strict legacy codecs using the standard Python charsets."""
import json,csv,base64,struct,codecs
from pathlib import Path
def label(key):
 return key.replace('ISO_8859_','ISO-8859-').replace('DOS_','CP').replace('WIN_','CP').replace('KOI8R_CYRILLIC','KOI8-R').replace('KOI8U_CYRILLIC','KOI8-U').replace('SHIFT_JIS','Shift_JIS')
names=[label(r[0][11:]) for r in list(csv.reader(open('docs/coverage.csv',encoding='utf-8-sig')))[1:] if r[1]=='C03']
names+=['ANSI (1252)']
tables={};samples={}
for name in names:
 codec={'MAC_CYRILLIC':'mac_cyrillic','ANSI (1252)':'cp1252','Shift_JIS':'cp932'}.get(name,name)
 codecs.lookup(codec)
 multi=name in ('BIG5','GB2312','Shift_JIS')
 def char(i):
  b=i.to_bytes(1 if i<256 else 2,'big')
  try:
   c=b.decode(codec)
   if len(c)==1 and c.encode(codec)==b:return ord(c)
  except UnicodeError:pass
  return 65535
 vals=[char(i) for i in range(128,256)]
 if multi:
  vals+=[char(i) for i in range(32768,65536)]
  file='map-'+name+'.js'
  Path('src/'+file).write_text('export default "'+base64.b64encode(struct.pack('>'+str(len(vals))+'H',*vals)).decode()+'";\n')
  tables[name]=file
 else:tables[name]=''.join(chr(c) for c in vals)
 samples[name]=[next(chr(c) for c in vals[j:] if c!=65535) for j in ([0,128] if multi else [0])]
 samples[name]=[''.join(samples[name]),''.join(samples[name]).encode(codec).hex()]
with open('src/codepages.js','w') as f:
 for i,(key,t) in enumerate(tables.items()):
  if t.endswith('.js'):print(f'import map{i} from "./{t}";',file=f)
 print('export const tables = {',file=f)
 for i,(key,t) in enumerate(tables.items()):
  print(json.dumps(key)+': '+(f'{{data:map{i}}}' if t.endswith('.js') else json.dumps(t))+',',file=f)
 print('};',file=f)
Path("tests/bytes.json").write_text(json.dumps(samples,indent=2)+'\n')
print(len(names),names)
