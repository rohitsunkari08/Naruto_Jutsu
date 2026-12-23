"""Serve only the compiled website on the loopback adapter."""
import functools, http.server, pathlib, webbrowser, threading
class Static(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.wasm':'application/wasm','.js':'text/javascript','.mjs':'text/javascript'}
    def end_headers(self):
        self.send_header('Permissions-Policy','camera=(self), microphone=()')
        self.send_header('Cache-Control','no-cache')
        super().end_headers()
if __name__=='__main__':
    folder=pathlib.Path(__file__).resolve().parent/'dist'
    if not (folder/'index.html').is_file():
        raise SystemExit('Build the app first with npm ci and npm run build.')
    handler=functools.partial(Static,directory=str(folder))
    for port in [8164,0]:
        try:
            site=http.server.ThreadingHTTPServer(('127.0.0.1',port),handler)
            break
        except OSError:
            if not port:raise
    with site:
        url='http://127.0.0.1:%d/'%site.server_port
        print('Open',url,'in your browser. Press Ctrl+C here to stop.',flush=True)
        threading.Timer(.4,webbrowser.open,args=(url,)).start()
        try:site.serve_forever()
        except KeyboardInterrupt:pass
