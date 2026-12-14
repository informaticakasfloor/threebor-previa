"""Teste rápido do site da Threebor. Uso: python3 tests/smoke.py  (precisa do playwright e do Chrome)."""
import asyncio, functools, http.server, os, threading, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f'http://127.0.0.1:{srv.server_port}/'
REF = "decodeURIComponent(document.querySelector('.wa').getAttribute('href')).split('ref ')[1].replace(')','')"
fails = []
def ok(cond, msg):
    print(('  ok  ' if cond else '  FALHOU  ') + msg)
    if not cond: fails.append(msg)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        # 1. origem: cada tipo de link vira o código certo e nada perigoso passa
        casos = {'?utm_source=ig&utm_medium=paid&utm_content=120299': 'TB-TOPO-AD-120299', '?gclid=abc': 'TB-TOPO-GADS',
                 '?o=ig-bio': 'TB-TOPO-IG-BIO', '?fbclid=x': 'TB-TOPO-META-ORG', '': 'TB-TOPO-DIRETO',
                 '?o=%3Cscript%3Ealert(1)%3C/script%3E': 'TB-TOPO-SCRIPTALERT1SCRIPT', '?utm_source=%22%3E%3Cimg%20src=x%3E': 'TB-TOPO-IMGSRCX'}
        for q, esperado in casos.items():
            c = await b.new_context(); pg = await c.new_page(); await pg.goto(U + q)
            ok(await pg.evaluate(REF) == esperado, f'origem {q or "(direto)"} -> {esperado}'); await c.close()
        # 2. retorno em 30 dias e valor adulterado no navegador
        c = await b.new_context(); pg = await c.new_page(); await pg.goto(U + '?utm_medium=paid&utm_content=777'); await pg.goto(U)
        ok(await pg.evaluate(REF) == 'TB-TOPO-AD-777-R', 'retorno mantém a origem com -R')
        await pg.evaluate("localStorage.setItem('tb_o', JSON.stringify({o:'<img src=x onerror=alert(1)>', t:Date.now()}))"); await pg.goto(U)
        ok('<' not in await pg.evaluate(REF), 'valor adulterado no navegador é limpo'); await c.close()
        # 3. computador e celular: sem erro, sem rolagem lateral, 3D e botões funcionando
        for nome, w, h, mob, calmo in [('computador', 1366, 800, False, False), ('celular', 360, 740, True, False), ('sem animação', 1366, 800, False, True)]:
            c = await b.new_context(viewport={'width': w, 'height': h}, has_touch=mob, is_mobile=mob, reduced_motion='reduce' if calmo else 'no-preference')
            pg = await c.new_page(); errs = []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(U); await pg.wait_for_timeout(500)
            ok(not await pg.evaluate('document.documentElement.scrollWidth>innerWidth'), f'{nome}: sem rolagem lateral')
            links = await pg.evaluate("[...document.querySelectorAll('.wa')].map(a=>a.href)")
            ok(len(links) == 9 and all(l.startswith('https://wa.me/55') and 'ref%20TB-' in l for l in links), f'{nome}: 9 botões com número e código')
            await pg.evaluate("(()=>{const r=document.getElementById('espR');r.value=r.max;r.dispatchEvent(new Event('input'))})()"); await pg.click('#tam button[data-t="50"]')
            msg = await pg.evaluate("decodeURIComponent(document.querySelector('[data-b=PLACA]').href)")
            ok('Placa de 50 × 50 cm, 50 mm' in msg, f'{nome}: medida e espessura entram na mensagem')
            ok(await pg.evaluate("document.getElementById('area').textContent") == '0,25 m²', f'{nome}: área por placa muda com a medida')
            await pg.evaluate("document.getElementById('board').scrollIntoView({block:'center'})")
            cor = "getComputedStyle(document.querySelector('.tile[data-i=\"27\"]')).backgroundColor"
            antes = await pg.evaluate(cor); await pg.evaluate("document.querySelector('.tile[data-i=\"27\"]').click()"); await pg.wait_for_timeout(500)
            ok(await pg.evaluate(cor) != antes, f'{nome}: tocar na placa troca a cor')
            await pg.fill('#cidade', '<b>Vitória</b>\n=cmd'); await pg.fill('#m2', 'uns 40,5 m2')
            msg = await pg.evaluate("decodeURIComponent(document.getElementById('enviar').href)")
            ok('<' not in msg.split('text=')[1] and 'Área aproximada (m²): 40,5' in msg, f'{nome}: formulário limpa o texto digitado')
            ok(not errs, f'{nome}: sem erro no console (inclui a política de segurança)' + (f' {errs}' if errs else '')); await c.close()
        await b.close()
asyncio.run(main()); srv.shutdown()
print('\nTUDO CERTO' if not fails else f'\n{len(fails)} FALHA(S)'); sys.exit(1 if fails else 0)
