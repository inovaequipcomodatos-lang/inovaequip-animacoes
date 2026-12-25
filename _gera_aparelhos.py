# Gera os blocos das 5 páginas de aparelho (aluguel-de-*.html) a partir da prévia aprovada
# (site-online/equipamentos/): o miolo da página com os scripts dela (troca de modelo, 3D, formulário).
# Cabeçalho e rodapé ficam no Wix. Uso: python3 _gera_aparelhos.py [aluguel-de-espirometro ...]
import re, sys
from _gera_apoio import AQUI, SITE, W, LINKS, POSTS_WIX

PAGINAS = ['aluguel-de-eletrocardiografo', 'aluguel-de-eletroencefalografo', 'aluguel-de-espirometro',
           'aluguel-de-holter', 'aluguel-de-mapa']

EXTRA_CSS = '''
html,body{overflow:hidden}
.wa-float{display:none!important}
section[id]{scroll-margin-top:72px}
'''

SCRIPT = '''<script>
// Dentro do Wix o bloco não rola nem troca a página sozinho: pede ao Wix
// ({inovaequip:'rolar', y} e {inovaequip:'abrir', url}; código das páginas no Wix).
function avisaWix(m){try{window.parent.postMessage(m,'*');}catch(_){}}
function vaiPara(id){var el=id==='topo'?document.body.firstElementChild:document.getElementById(id);if(!el)return false;
  window.__ultimoIr={id:id,t:Date.now()};
  var y=Math.max(0,Math.round(el.getBoundingClientRect().top+window.scrollY)-(el.matches('.leitura h2')?56:8));
  avisaWix({inovaequip:'rolar',y:y});try{el.scrollIntoView({behavior:'smooth',block:'start'});}catch(_){}
  if(id==='form-nome'||id==='proposta'){var n=document.getElementById('form-nome');if(n)setTimeout(function(){n.focus({preventScroll:true});},900);}
  return true;}
document.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(!a)return;
  var h=a.getAttribute('href');
  if(h.charAt(0)==='#'){if(vaiPara(h.slice(1)))e.preventDefault();return;}
  if(!/(^|\\.)inovaequip\\.com\\.br$/.test(a.hostname))return;
  e.preventDefault();
  var id=a.getAttribute('data-ir')||'';
  if(id){try{localStorage.setItem('inovaequip-ir',JSON.stringify({id:id,t:Date.now()}));}catch(_){}}
  avisaWix({inovaequip:'abrir',url:a.href.split('#')[0]});});
window.addEventListener('message',function(e){var d=e.data;if(d&&d.inovaequip==='ir'&&d.id)vaiPara(d.id);});
try{var q=new URLSearchParams(location.search).get('ir');if(q)setTimeout(function(){vaiPara(q);},1500);}catch(_){}
// perguntas: uma aberta por vez (a altura do bloco no Wix é fixa)
document.querySelectorAll('#perguntas details').forEach(function(d){d.addEventListener('toggle',function(){if(d.open)document.querySelectorAll('#perguntas details[open]').forEach(function(o){if(o!==d)o.removeAttribute('open');});});});
// tamanho: o Wix dá ao bloco uma altura fixa; no celular desenha com 320 px e amplia (zoom 0,82 desfaz);
// em janela estreita o bloco diminui até caber; o que sobra no fim fica na cor do fim da página.
(function(){
  var teste=new URLSearchParams(location.search).get('altura');
  if(window===window.top&&!teste)return;
  var raiz=document.documentElement,main=document.getElementById('topo'),ench=document.createElement('div');
  var ult=main.lastElementChild;ench.setAttribute('aria-hidden','true');
  var est=ult&&getComputedStyle(ult),cor=est?est.backgroundColor:'#fff',grad=est&&est.backgroundImage.match(/rgba?\\([^)]*\\)/g);
  if(grad)cor=grad[grad.length-1]; // fim em degradê: a sobra segue a última cor, nunca branca
  ench.style.cssText='height:0;background:'+cor;main.after(ench);
  var z=1,larg=0;
  function H(){return teste?+teste:window.innerHeight;}
  function alto(){return main.getBoundingClientRect().height;}
  function poe(v){z=Math.round(v*1000)/1000;raiz.style.zoom=z;}
  // guarda, dentro da seção de perguntas, o espaço da maior resposta: abrir uma pergunta não empurra o resto
  function reserva(){var s=document.getElementById('perguntas');if(!s)return;var ds=[].slice.call(s.querySelectorAll('details')),ab=ds.filter(function(d){return d.open;}),m=0;
    s.style.minHeight='';ds.forEach(function(d){d.open=false;});
    ds.forEach(function(d){d.open=true;m=Math.max(m,s.offsetHeight);d.open=false;});
    ab.forEach(function(d){d.open=true;});s.style.minHeight=m+'px';}
  function ajusta(tudo){var h=H();if(!h)return;var z0=z;
    if(tudo){larg=window.innerWidth;poe(larg<=480?0.82:1);reserva();while(alto()>h-60&&z>0.62){poe(z-0.005);reserva();}}
    else{while(alto()>h&&z>0.62)poe(z-0.005);}
    ench.style.height=Math.max(0,(h-alto()-1)/z)+'px';
    var u=window.__ultimoIr;if(z!==z0&&u&&Date.now()-u.t<10000)vaiPara(u.id);}
  ajusta(true);
  window.addEventListener('load',function(){ajusta(true);});
  var t;window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){ajusta(window.innerWidth!==larg);},150);});
  try{new ResizeObserver(function(){requestAnimationFrame(function(){ajusta(false);});}).observe(main);}catch(_){}
})();
avisaWix({inovaequip:'pronto'});
</script>'''


# ATENÇÃO (25/12/2026): a folga do fim caiu de 200 para 60. No ar, as 5 páginas de aparelho ainda usam a regra antiga (200),
# porque o texto nativo do Wix encosta no fim do bloco. Se regerar uma delas, conferir e acertar a altura no Wix junto.
def gera(nome):
    s = (SITE / (nome + '.html')).read_text()
    css = re.search(r'<style>(.*?)</style>', s, re.S).group(1)
    ini = s.index('<main id="topo">') + len('<main id="topo">')
    corpo = s[ini:s.index('</main>')]
    corpo = re.sub(r'\s*<p class="priv".*?</p>', '', corpo)  # aviso de privacidade: só depois do advogado
    corpo = corpo.replace('../fotos/cenas/', 'fotos/cenas/')
    lcss = re.search(r'<style id="leia-blog-css">(.*?)</style>', s, re.S)
    if lcss:
        css += lcss.group(1)
    corpo = re.sub(r'href="\.\./blog/([\w-]+)\.html"', lambda m: 'href="%s"' % POSTS_WIX.get(m.group(1), W + 'blog'), corpo)
    corpo = re.sub(r'href="\.\./index\.html#([\w-]+)"', lambda m: 'href="%s" data-ir="%s"' % (W, m.group(1)), corpo)
    for a, b in LINKS.items():
        corpo = corpo.replace('href="%s"' % a, 'href="%s"' % b)
    corpo = re.sub(r'\sdata-local="[^"]*"', '', corpo)
    sobra = re.findall(r'href="((?!https?:|mailto:|#)[^"]+)"', corpo)
    assert not sobra, (nome, sobra)
    # scripts da própria página (não o JSON-LD): troca de modelo, 3D, formulário
    inline = ''.join('<script>%s</script>' % x for x in re.findall(r'<script>(.*?)</script>', s[s.index('</main>'):], re.S))
    html = ('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="robots" content="noindex, indexifembedded">'
            '<base href="https://inovaequipcomodatos-lang.github.io/inovaequip-animacoes/" target="_top">'
            '<style>' + css + EXTRA_CSS + '</style></head><body><main id="topo">' + corpo +
            '</main>' + inline + SCRIPT + '</body></html>')
    # páginas com aparelhos em 3D saem com nome novo: o bloco antigo continua no ar até o Wix ser publicado
    saida = nome + ('-3d' if 'cards3d:inicio' in html else '')
    (AQUI / (saida + '.html')).write_text(html)
    print(nome, len(html))


if __name__ == '__main__':
    for n in (sys.argv[1:] or PAGINAS):
        gera(n)
