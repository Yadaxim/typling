#!/usr/bin/env python3
"""Open a page of the app in headless Chromium, optionally run JS steps, and save screenshots.

usage: shot.py URLPATH OUT.png [--size WxH] [--wait MS] [--js CODE]... [--shot OUT2.png]...
Steps --js / --sleep / --shot / --type / --key run in the order given.
"""
import asyncio, base64, json, os, socket, subprocess, sys, tempfile, time, urllib.request
import websockets
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')

def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

async def main():
    a = sys.argv[1:]; path, out = a[0], a[1]; steps = []; size = (1200, 900); wait = 700; i = 2
    while i < len(a):
        if a[i] == '--size': size = tuple(map(int, a[i+1].split('x')))
        elif a[i] == '--wait': wait = int(a[i+1])
        else: steps.append((a[i][2:], a[i+1]))
        i += 2
    hp, cp = port(), port(); tmp = tempfile.mkdtemp(dir=os.environ.get('TMPDIR'))
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(hp), '--bind', '127.0.0.1', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ch = subprocess.Popen(['chromium-browser', '--headless=new', f'--remote-debugging-port={cp}', f'--user-data-dir={tmp}', '--no-first-run', '--mute-audio', '--hide-scrollbars', f'--window-size={size[0]},{size[1]}', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(80):
            try: tabs = json.load(urllib.request.urlopen(f'http://127.0.0.1:{cp}/json')); break
            except Exception: time.sleep(.1)
        ws = await websockets.connect([t for t in tabs if t['type'] == 'page'][0]['webSocketDebuggerUrl'], max_size=None)
        n = 0
        async def cmd(m, **p):
            nonlocal n; n += 1; me = n
            await ws.send(json.dumps({'id': me, 'method': m, 'params': p}))
            while True:
                r = json.loads(await asyncio.wait_for(ws.recv(), 30))
                if r.get('method') == 'Runtime.exceptionThrown':
                    d = r['params']['exceptionDetails']; print('PAGE ERROR:', d.get('exception', {}).get('description', d.get('text')), d.get('url'), d.get('lineNumber'))
                if r.get('method') == 'Runtime.consoleAPICalled':
                    print('console:', *[x.get('value', x.get('description')) for x in r['params']['args']])
                if r.get('id') == me: return r.get('result', r)
        async def shot(f):
            r = await cmd('Page.captureScreenshot', format='png'); open(f, 'wb').write(base64.b64decode(r['data']))
        await cmd('Runtime.enable'); await cmd('Page.enable')
        await cmd('Emulation.setDeviceMetricsOverride', width=size[0], height=size[1], deviceScaleFactor=1, mobile=False)
        await cmd('Page.navigate', url=f'http://127.0.0.1:{hp}/{path}')
        await asyncio.sleep(wait/1000)
        t0 = time.time()
        for k, v in steps:
            if time.time() - t0 > 70: print('GIVING UP after 70 s at', k, v[:80]); break
            if k == 'js':
                r = await cmd('Runtime.evaluate', expression=v, awaitPromise=True, returnByValue=True)
                if 'exceptionDetails' in r: print('JS ERROR:', r['exceptionDetails'].get('exception', {}).get('description'))
                elif r.get('result', {}).get('value') is not None: print(r['result']['value'], flush=True)
            elif k == 'sleep': await asyncio.sleep(int(v)/1000); await cmd('Runtime.evaluate', expression='0')
            elif k == 'type':
                for c in v: await cmd('Input.dispatchKeyEvent', type='keyDown', key=c, text=c); await cmd('Input.dispatchKeyEvent', type='keyUp', key=c)
            elif k == 'key': await cmd('Input.dispatchKeyEvent', type='keyDown', key=v, code=v); await cmd('Input.dispatchKeyEvent', type='keyUp', key=v, code=v)
            elif k == 'shot': await shot(v)
        if out != '-': await shot(out)
    finally:
        ch.terminate(); srv.terminate(); ch.wait()
asyncio.run(main())
