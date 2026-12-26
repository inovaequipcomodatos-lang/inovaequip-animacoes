# Gera os 27 blocos estado-<uf>.html e o _dados-estados.js (textos do roteador do Wix) a partir da prévia.
# No Wix é uma página-modelo só: /aluguel-de-equipamentos-medicos/<estado>. Uso: python3 _gera_estados_wix.py
import re, json, html
from _gera_aparelhos import gera, AQUI, SITE
PRE = 'aluguel-de-equipamentos-medicos-'
UFS = {e['uf']: e for e in json.load(open(SITE.parent / '_dados' / 'estados.json', encoding='utf-8'))['estados']}
idx = (SITE.parent / 'index.html').read_text()
dados = {}
for uf, slug in re.findall(r"'#ver-([a-z]{2})':'" + PRE + r"([a-z-]+)'", idx):
    s = (SITE / (PRE + slug + '.html')).read_text()
    p = lambda r: html.unescape(re.sub(r'<[^>]+>', '', re.search(r, s, re.S).group(1))).strip()
    gera(PRE + slug, 'estado-' + uf)
    hero = s[s.index('<section class="hero">'):]
    dados[slug] = {'uf': uf, 'nome': UFS[uf.upper()]['nome'], 'titulo': p(r'<title>(.*?)</title>'),
                   'desc': html.unescape(re.search(r'name="description" content="([^"]*)"', s).group(1)),
                   'h1': p(r'<h1[^>]*>(.*?)</h1>'), 'sub': re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', re.search(r'</h1>\s*<p[^>]*>(.*?)</p>', hero, re.S).group(1)))),
                   'zap': re.search(r'href="(https://wa\.me/[^"]+)"', hero).group(1)}
assert len(dados) == 27, len(dados)
(AQUI / '_dados-estados.js').write_text(json.dumps(dados, ensure_ascii=False, indent=1))
print(len(dados), 'estados')
