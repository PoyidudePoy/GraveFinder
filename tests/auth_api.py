# API: password hashing, login throttling, logout and token expiry. Run against a freshly seeded database
# with the server on :4000. Starts a second throwaway server on :4001 to test token expiry.
import json, os, sqlite3, subprocess, sys, time, hashlib, urllib.request, urllib.error
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'server', 'gravefinder.db')
ok_all = True
def check(name, ok):
    global ok_all; ok_all &= bool(ok); print(('PASS ' if ok else 'FAIL ') + name)
def call(method, path, body=None, tok=None, base='http://127.0.0.1:4000/api'):
    r = urllib.request.Request(base + path, json.dumps(body).encode() if body is not None else None,
                               {'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + tok} if tok else {})}, method=method)
    try:
        x = urllib.request.urlopen(r); t = x.read(); return x.status, (json.loads(t) if t else None), x.headers
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b'{}'), e.headers
login = lambda u, p, **k: call('POST', '/login', {'username': u, 'password': p}, **k)

db = sqlite3.connect(DB)
check('seeded admin password is salted scrypt, not bare SHA-256', db.execute("SELECT password_hash FROM admin_users WHERE username='admin'").fetchone()[0].startswith('scrypt$'))
s, body, _ = login('admin', 'admin123'); tok = body.get('token')
check('correct password logs in', s == 200 and tok)
check('token works on an admin route', call('POST', '/roads/nodes', {}, tok)[0] == 400)  # 400 = got past auth, bad body
check('wrong password refused', login('admin', 'nope')[0] == 401)
check('unknown user refused', login('ghost', 'x')[0] == 401)
check('missing credentials refused, no crash', call('POST', '/login', {})[0] == 401)

# old unsalted accounts still work, and are upgraded on first login
db.execute("INSERT OR REPLACE INTO admin_users (username, password_hash) VALUES ('legacy', ?)", (hashlib.sha256(b'old-pass').hexdigest(),)); db.commit()
check('legacy SHA-256 account can still log in', login('legacy', 'old-pass')[0] == 200)
check('...and its hash was upgraded to scrypt', db.execute("SELECT password_hash FROM admin_users WHERE username='legacy'").fetchone()[0].startswith('scrypt$'))
check('...and still logs in after the upgrade', login('legacy', 'old-pass')[0] == 200)
db.execute("DELETE FROM admin_users WHERE username='legacy'"); db.commit()

# throttling: per username, so other accounts are not locked out
codes = [login('locktest', 'bad')[0] for _ in range(5)]
s, body, h = login('locktest', 'bad')
check('5 bad attempts are answered 401', codes == [401] * 5)
check('the 6th is blocked with 429 and Retry-After', s == 429 and int(h['Retry-After']) > 0)
check('a blocked user cannot get in even with a guess that was right', login('locktest', 'admin123')[0] == 429)
check('other usernames are not affected', login('admin', 'admin123')[0] == 200)

# logout revokes the token
check('logout succeeds', call('POST', '/logout', tok=tok)[0] == 204)
check('token is rejected after logout', call('POST', '/roads/nodes', {}, tok)[0] == 401)

# expiry: separate server with a ~1 second token lifetime
env = {**os.environ, 'PORT': '4001', 'TOKEN_TTL_HOURS': '0.0004'}
p = subprocess.Popen(['node', 'server.js'], cwd=os.path.join(ROOT, 'server'), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    base = 'http://127.0.0.1:4001/api'
    for _ in range(40):
        try: urllib.request.urlopen(base + '/stats'); break
        except Exception: time.sleep(0.1)
    t2 = login('admin', 'admin123', base=base)[1]['token']
    check('fresh token works', call('POST', '/roads/nodes', {}, t2, base)[0] == 400)
    time.sleep(2)
    check('token is rejected after it expires', call('POST', '/roads/nodes', {}, t2, base)[0] == 401)
finally:
    p.terminate()
print('\nALL PASSED' if ok_all else '\nSOME FAILED'); sys.exit(0 if ok_all else 1)
