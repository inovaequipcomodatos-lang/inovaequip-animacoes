# Gera os blocos das páginas de apoio (Quem somos e as outras do mesmo molde) a partir da prévia
# aprovada (site-online/equipamentos/<pagina>.html): só o miolo da página; cabeçalho e rodapé ficam no Wix.
# Uso: python3 _gera_apoio.py quem-somos [outra-pagina ...]
import re, sys, json, pathlib
AQUI = pathlib.Path(__file__).parent
SITE = AQUI.parent / 'site-online' / 'equipamentos'

W = 'https://www.inovaequip.com.br/'
LINKS = {
    'aluguel-de-eletrocardiografo.html': W + 'comodato-equipamentos-m%C3%A9dicos-eletrocardiograma',
    'aluguel-de-eletroencefalografo.html': W + 'comodato-equipamentos-m%C3%A9dicos-eletroencefalograma',
    'aluguel-de-espirometro.html': W + 'comodato-equipamentos-medicos-espirometria',
    'aluguel-de-holter.html': W + 'comodato-equipamentos-m%C3%A9dicos-holter24horas',
    'aluguel-de-mapa.html': W + 'comodato-equipamentos-m%C3%A9dico-mapa24hrs',
    'condicoes-gerais.html': W + 'condi%C3%A7%C3%B5es-gerais',
    'politica-de-calibracao.html': W + 'pol%C3%ADticas-de-calibra%C3%A7%C3%A3o',
    'quem-somos.html': W + 'quem-somos',
    'medicina-do-trabalho.html': W + 'medicina-do-trabalho',
    'hospitais.html': W + 'hospitais',
    'ja-sou-cliente.html': W + 'ja-sou-cliente',
    'politica-de-privacidade.html': W + 'politica-de-privacidade',
    '../blog/index.html': W + 'blog',
    '../index.html': W,
}

# posts da prévia (../blog/<slug>.html) -> endereço do post no Wix
POSTS_WIX = {p['slug']: p['url_antigo'] for p in json.load(open(AQUI.parent / 'site-online' / '_dados' / 'posts-do-wix.json', encoding='utf-8'))}

EXTRA_CSS = '''
html,body{overflow:hidden}
.wa-float{display:none!important}
'''

SCRIPT = '''<script>
// Dentro do Wix o bloco não troca a página sozinho: pede ao Wix ({inovaequip:'abrir', url}).
// Link para um ponto da página inicial (#proposta): deixa o pedido guardado e a página inicial rola até lá.
function avisaWix(m){try{window.parent.postMessage(m,'*');}catch(_){}}
// Índice "Nesta página": pede ao Wix para rolar ({inovaequip:'rolar', y}); 90 px deixam o título abaixo do menu fixo.
function vaiPara(id){var el=document.getElementById(id);if(!el)return false;
  avisaWix({inovaequip:'rolar',y:Math.max(0,Math.round(el.getBoundingClientRect().top+window.scrollY)-90)});
  if(window===window.top)el.scrollIntoView({behavior:'smooth',block:'start'});
  return true;}
document.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(!a)return;
  var h=a.getAttribute('href');
  if(h.charAt(0)==='#'){e.preventDefault();vaiPara(h.slice(1));return;}
  if(!/(^|\\.)inovaequip\\.com\\.br$/.test(a.hostname))return;
  e.preventDefault();
  var id=(a.getAttribute('data-ir')||'');
  if(id){try{localStorage.setItem('inovaequip-ir',JSON.stringify({id:id,t:Date.now()}));}catch(_){}}
  avisaWix({inovaequip:'abrir',url:a.href.split('#')[0]});});
// No celular a altura do bloco no Wix é fixa: se o texto passar dela, o bloco diminui um pouco até caber.
(function(){
  if(window===window.top)return;
  var raiz=document.documentElement,main=document.getElementById('topo'),larg=0;
  function cabe(){larg=window.innerWidth;var z=1;raiz.style.zoom=1;if(larg>480||!window.innerHeight)return;
    while(main.getBoundingClientRect().height>window.innerHeight&&z>0.9){z=Math.round((z-0.01)*100)/100;raiz.style.zoom=z;}}
  cabe();window.addEventListener('load',cabe);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(cabe);
  var t;window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(cabe,150);});
})();
avisaWix({inovaequip:'pronto'});
</script>'''


def gera(nome):
    s = (SITE / (nome + '.html')).read_text()
    css = re.search(r'<style>(.*?)</style>', s, re.S).group(1)
    ini = s.index('<main id="topo">') + len('<main id="topo">')
    fim = s.index('</main>')
    corpo = s[ini:fim]
    # a seção "Leia no blog" (fora do <main>, posta pelo _aplica_blog_seo.py) entra no fim do bloco
    lb = re.search(r'<!-- leia-no-blog -->(.*?)<!-- /leia-no-blog -->', s, re.S)
    if lb:
        corpo += lb.group(1)
        lcss = re.search(r'<style id="leia-blog-css">(.*?)</style>', s, re.S)
        if lcss:
            css += lcss.group(1)
    corpo = re.sub(r'href="\.\./blog/([\w-]+)\.html"', lambda m: 'href="%s"' % POSTS_WIX.get(m.group(1), W + 'blog'), corpo)
    # link para um ponto da página inicial: guarda o destino
    corpo = re.sub(r'href="\.\./index\.html#([\w-]+)"', lambda m: 'href="%s" data-ir="%s"' % (W, m.group(1)), corpo)
    for a, b in LINKS.items():
        corpo = corpo.replace('href="%s"' % a, 'href="%s"' % b)
    corpo = re.sub(r'\sdata-local="[^"]*"', '', corpo)
    sobra = re.findall(r'href="((?!https?:|mailto:|#)[^"]+)"', corpo)
    assert not sobra, sobra
    html = ('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="robots" content="noindex, indexifembedded">'
            '<base href="https://inovaequipcomodatos-lang.github.io/inovaequip-animacoes/" target="_top">'
            '<style>' + css + EXTRA_CSS + '</style></head><body><main id="topo">' + corpo +
            '</main>' + SCRIPT + '</body></html>')
    # páginas com aparelhos em 3D saem com nome novo: o bloco antigo continua no ar até o Wix ser publicado
    saida = nome + ('-3d' if 'cards3d:inicio' in html else '')
    (AQUI / (saida + '.html')).write_text(html)
    print(nome, len(html))


if __name__ == '__main__':
    for n in (sys.argv[1:] or ['quem-somos']):
        gera(n)
