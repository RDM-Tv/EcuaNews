"""Prueba en navegador real: secciones, enlaces directos, cambio rápido de pestaña y service worker sin espacio.
   pip install playwright && playwright install chromium && python tests/navegador.py"""
import functools, http.server, json, pathlib, socketserver, sys, threading

RAIZ = pathlib.Path(__file__).resolve().parent.parent

class Servidor(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if not self.path.startswith('/api/'): return super().do_GET()
        cuerpo = json.dumps({'ok': True}).encode()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(cuerpo)

def main():
    from playwright.sync_api import sync_playwright
    socketserver.ThreadingTCPServer.daemon_threads = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Servidor, directory=str(RAIZ)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/'
    fallos = []
    def revisar(ok, texto):
        print(('OK   ' if ok else 'FALLA'), texto)
        if not ok: fallos.append(texto)
    def externo(route):
        u = route.request.url
        if u.startswith(url): return route.continue_()
        if '/api/' in u: return route.fulfill(json={'ok': True, 'noticias': [], 'total': 0}, headers={'Access-Control-Allow-Origin': '*'})
        return route.abort()
    with sync_playwright() as p:
        nav = p.chromium.launch()
        pag = nav.new_page(service_workers='block'); errores = []
        pag.on('pageerror', lambda e: errores.append(str(e)))
        pag.route('**/*', externo)
        pag.goto(url + '#monedas'); pag.wait_for_timeout(1500)
        revisar(pag.is_visible('#srvModal') and 'Conversor de monedas' in pag.inner_text('#srvBody'), 'enlace #monedas abre Monedas')
        for t in pag.evaluate('SRV_TABS.map(t=>t[0])'):
            antes = len(errores)
            pag.evaluate('t=>srvTab(t)', t); pag.wait_for_timeout(700)
            texto = pag.inner_text('#srvBody').strip()
            revisar(len(errores) == antes and texto and texto != 'Cargando…', f'sección {t} ' + ' '.join(errores[antes:]))
        pag.evaluate("srvTab('mapa');srvTab('econ')"); pag.wait_for_timeout(1500)
        revisar('Conversor de monedas' in pag.inner_text('#srvBody') and pag.url.endswith('#monedas'), 'cambio rápido mapa → monedas')
        pag.evaluate('closeSrv()'); revisar('#' not in pag.url, 'al cerrar se limpia el enlace')
        revisar(not errores, 'sin errores de JavaScript ' + ' | '.join(errores))

        # Con el service worker activo, los datos deben llegar aunque el navegador no pueda guardarlos
        ctx = nav.new_context()
        ctx.route('**/sw.js', lambda r: r.fulfill(content_type='application/javascript',
            body="Cache.prototype.put = () => Promise.reject(new Error('sin espacio'));\n" + (RAIZ / 'sw.js').read_text(encoding='utf-8')))
        pag = ctx.new_page(); pag.route(lambda u: not u.startswith(url), lambda r: r.abort())
        pag.goto(url); pag.evaluate('navigator.serviceWorker.ready.then(()=>1)'); pag.reload(); pag.wait_for_timeout(1500)
        r = pag.evaluate("fetch('/api/prueba').then(async r=>({s:r.status,j:await r.json()}))")
        revisar(r['s'] == 200 and r['j'].get('ok') is True, f'sin espacio para guardar, los datos llegan igual: {r}')
        nav.close()
    srv.shutdown()
    print('\nTodo bien' if not fallos else f'\n{len(fallos)} fallo(s)'); sys.exit(1 if fallos else 0)

main()
