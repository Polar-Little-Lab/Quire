import sys, json, subprocess

def check(pattern, replacement, text, exact=True):
    parts = [x.encode() for x in [pattern, replacement, text]]
    header = ("%d %d %d %d\n" % (*map(len,parts),exact)).encode()
    return json.loads(subprocess.check_output([sys.argv[1]], input=header+b''.join(parts),timeout=5))

assert check(r"\((?:[^()]++|(?R))*\)",'x','😊한(a(b)c)') == [{"from":3,"to":10,"insert":"x"}]
assert check('(foo)',r'$1\n','FOO',False)[0]['insert']=='FOO\n'
assert check('a.b','','a\nb')==[]
assert check('(?s)a.b','','a\nb')[0]['to']==3
assert check(r'foo\Kbar','"','foobar')[0]['from']==3
