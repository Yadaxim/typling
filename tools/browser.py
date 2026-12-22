"""A headless Chromium driven over the DevTools protocol, with a small static server for web/.
Shared by tools/test.py. Needs chromium-browser and the Python package websockets."""
import asyncio, json, os, socket, subprocess, sys, tempfile, time, urllib.request
import websockets

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')


def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


class Browser:
    def __init__(self, size=(1040, 900)):
        self.size, self.n, self.errors, self.console = size, 0, [], []

    async def __aenter__(self):
        self.hp, cp = free_port(), free_port()
        self.tmp = tempfile.mkdtemp(dir=os.environ.get('TMPDIR'))
        self.srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(self.hp), '--bind', '127.0.0.1', '-d', ROOT],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.ch = subprocess.Popen(['chromium-browser', '--headless=new', f'--remote-debugging-port={cp}', f'--user-data-dir={self.tmp}',
                                    '--no-first-run', '--mute-audio', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required',
                                    f'--window-size={self.size[0]},{self.size[1]}', 'about:blank'],
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try: tabs = json.load(urllib.request.urlopen(f'http://127.0.0.1:{cp}/json')); break
            except Exception: time.sleep(.1)
        self.ws = await websockets.connect([t for t in tabs if t['type'] == 'page'][0]['webSocketDebuggerUrl'], max_size=None)
        await self.cmd('Runtime.enable'); await self.cmd('Page.enable')
        await self.cmd('Emulation.setDeviceMetricsOverride', width=self.size[0], height=self.size[1], deviceScaleFactor=1, mobile=False)
        return self

    async def __aexit__(self, *a):
        if getattr(self, 'reader', None): self.reader.cancel()
        try: await self.ws.close()
        except Exception: pass
        self.ch.terminate(); self.srv.terminate(); self.ch.wait()

    async def cmd(self, method, timeout=60, **params):
        """Send one DevTools command and wait for its answer. Several may be waiting at once."""
        if not getattr(self, 'reader', None):
            self.waiting = {}; self.reader = asyncio.create_task(self.read())
        self.n += 1; me = self.n; fut = asyncio.get_running_loop().create_future(); self.waiting[me] = fut
        await self.ws.send(json.dumps({'id': me, 'method': method, 'params': params}))
        try: return await asyncio.wait_for(fut, timeout)
        finally: self.waiting.pop(me, None)

    async def read(self):
        """One reader for the socket: answers go to whoever asked; page errors are collected."""
        async for raw in self.ws:
            r = json.loads(raw); m = r.get('method')
            if m == 'Runtime.exceptionThrown':
                d = r['params']['exceptionDetails']
                self.errors.append(f"{d.get('exception', {}).get('description', d.get('text'))} ({d.get('url', '')}:{d.get('lineNumber')})")
            elif m == 'Runtime.consoleAPICalled' and r['params']['type'] in ('error', 'warning'):
                self.errors.append('console ' + ' '.join(str(x.get('value', x.get('description'))) for x in r['params']['args']))
            f = self.waiting.get(r.get('id'))
            if f and not f.done(): f.set_result(r.get('result', r))

    async def open(self, path, wait=.8):
        self.errors = []
        await self.cmd('Page.navigate', url=f'http://127.0.0.1:{self.hp}/{path}')
        await asyncio.sleep(wait)

    async def eval(self, expr, timeout=120):
        """Evaluate JS (promises awaited) and return its value; raise on a JS exception."""
        r = await self.cmd('Runtime.evaluate', timeout=timeout, expression=expr, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r:
            e = r['exceptionDetails']; raise RuntimeError(e.get('exception', {}).get('description') or e.get('text'))
        return r.get('result', {}).get('value')

    async def shot(self, path):
        import base64
        r = await self.cmd('Page.captureScreenshot', format='png'); open(path, 'wb').write(base64.b64decode(r['data']))
