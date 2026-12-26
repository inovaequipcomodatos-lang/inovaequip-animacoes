# Gera inicio.html (antes pagina-inicial.html): a prévia aprovada (site-online/index.html), do topo até a proposta,
# como um bloco só para o Wix (Incorporar > Código). Cabeçalho e rodapé ficam no Wix.
import re, pathlib, sys
ORDEM = 'ordem' in sys.argv[1:]  # nova ordem de convencimento (nova-ordem.html -> inicio-ordem.html)
AQUI = pathlib.Path(__file__).parent
SITE = AQUI.parent / 'site-online'
s = (SITE / ('nova-ordem.html' if ORDEM else 'index.html')).read_text()

css = re.search(r'<style>(.*?)</style>', s, re.S).group(1) + re.search(r'<style id="css-novidades">(.*?)</style>', s, re.S).group(1)
if ORDEM:
    css += re.search(r'<style id="css-nova-ordem">(.*?)</style>', s, re.S).group(1)
ini = s.index('<section class="hero">')
fim = s.index('<!-- newsletter:inicio -->')  # a newsletter do Wix é nativa, no rodapé
corpo = s[ini:fim]
corpo = re.sub(r'</main>\s*$', '', corpo.strip())
if ORDEM:  # os motivos são só da prévia
    corpo = re.sub(r'<div class="pq">.*?</div></div>\n', '', corpo)
    assert 'class="pq"' not in corpo

# planos (aprovado manter): entra depois da seção da enfermagem, no estilo da prévia
planos = '''
<section class="planos-sec">
  <div class="wrap">
    <h2>Estruturamos a parceria para cada necessidade e momento.</h2>
    <div class="planos">
      <div class="pl"><h3>Essencial</h3><p>Para profissionais que estão iniciando sua trajetória, consultórios recém-abertos ou salas de atendimento que precisam de equipamentos modernos sem alto investimento inicial.</p></div>
      <div class="pl"><h3>Avançado</h3><p>Desenvolvido para clínicas médicas, laboratórios, odontologia, medicina ocupacional e centros multiprofissionais que buscam eficiência, suporte ágil e equipamentos de alta performance.</p></div>
      <div class="pl"><h3>Corporativo</h3><p>Solução completa para hospitais, operadoras de saúde, redes de clínicas, grandes laboratórios e empresas que necessitam de escala, padronização e suporte técnico prioritário.</p></div>
    </div>
  </div>
</section>
'''
marca = '<!-- 7 · Como funciona -->'
assert corpo.count(marca) == 1
if not ORDEM:  # na nova ordem os planos já vêm da prévia
    corpo = corpo.replace(marca, planos + '\n' + marca)

# links das páginas: endereços do Wix
W = 'https://www.inovaequip.com.br/'
LINKS = {
    'equipamentos/aluguel-de-eletrocardiografo.html': W + 'comodato-equipamentos-m%C3%A9dicos-eletrocardiograma',
    'equipamentos/aluguel-de-eletroencefalografo.html': W + 'comodato-equipamentos-m%C3%A9dicos-eletroencefalograma',
    'equipamentos/aluguel-de-espirometro.html': W + 'comodato-equipamentos-medicos-espirometria',
    'equipamentos/aluguel-de-holter.html': W + 'comodato-equipamentos-m%C3%A9dicos-holter24horas',
    'equipamentos/aluguel-de-mapa.html': W + 'comodato-equipamentos-m%C3%A9dico-mapa24hrs',
    'equipamentos/condicoes-gerais.html': W + 'condi%C3%A7%C3%B5es-gerais',
    'equipamentos/politica-de-calibracao.html': W + 'pol%C3%ADticas-de-calibra%C3%A7%C3%A3o',
    'equipamentos/quem-somos.html': W + 'quem-somos',
    'equipamentos/medicina-do-trabalho.html': W + 'medicina-do-trabalho',
    'equipamentos/hospitais.html': W + 'hospitais',
    'equipamentos/ja-sou-cliente.html': W + 'ja-sou-cliente',
    'blog/index.html': W + 'blog',
}
for a, b in LINKS.items():
    corpo = corpo.replace('href="%s"' % a, 'href="%s"' % b)
corpo = re.sub(r'\s*<p class="priv".*?</p>', '', corpo)  # só depois do advogado
corpo = re.sub(r'(?:equipamentos/)?aluguel-de-equipamentos-medicos-([a-z-]+)\.html', W + r'aluguel-de-equipamentos-medicos/\1', corpo)  # páginas de estado: roteador do Wix
corpo = re.sub(r'\sdata-local="[^"]*"', '', corpo)
sobra = re.findall(r'href="((?!https?:|mailto:|#)[^"]+)"', corpo)
assert not sobra, sobra

scripts = ''.join('<script>%s</script>' % (SITE / n).read_text() for n in ['monitor-exames.js', 'cenas-topo.js', 'monitor-defeito.js'])
inline = [x for x in re.findall(r'<script>(.*?)</script>', s, re.S) if 'fila de pacientes' in x][0]

extra_css = '''
html,body{overflow:hidden}
.wa-float{display:none!important}
section[id]{scroll-margin-top:72px}
.planos-sec{padding:72px 0;background:#fff}
.planos{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:28px}
.planos .pl{background:#fff;border:1px solid var(--linha);border-radius:var(--raio);padding:26px 24px;border-top:4px solid var(--verde)}
.planos .pl h3{font-size:22px;margin:0 0 10px}
.planos .pl p{margin:0;font-size:16px;line-height:1.55}
@media(max-width:760px){.planos-sec{padding:48px 0}.planos{grid-template-columns:1fr}}
'''
if ORDEM:  # o estilo dos planos já vem da prévia
    extra_css = extra_css.split('.planos-sec{')[0]

ancoras = '''<script>
// Dentro do Wix o bloco não consegue rolar nem trocar a página sozinho: ele pede ao Wix
// (código da página no Wix: mensagem {inovaequip:'rolar', y} e {inovaequip:'abrir', url})
function avisaWix(m){try{window.parent.postMessage(m,'*');}catch(_){}}
function alvo(id){return id==='topo'?document.body.firstElementChild:document.getElementById(id);}
function vaiPara(id){var el=alvo(id);if(!el)return false;
  window.__ultimoIr={id:id,t:Date.now()};
  var y=Math.max(0,Math.round(el.getBoundingClientRect().top+window.scrollY)-8);
  avisaWix({inovaequip:'rolar',y:y});try{el.scrollIntoView({behavior:'smooth',block:'start'});}catch(_){}
  if(id==='form-nome'||id==='proposta'){var n=document.getElementById('form-nome');if(n)setTimeout(function(){n.focus({preventScroll:true});},900);}
  return true;}
document.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(!a)return;
  if(e.defaultPrevented)return;var h=a.getAttribute('href');
  if(h.charAt(0)==='#'){if(vaiPara(h.slice(1)))e.preventDefault();return;}
  var u=new URL(h,document.baseURI); // o link do mapa é SVG e não tem hostname
  if(/(^|\.)inovaequip\.com\.br$/.test(u.hostname)){e.preventDefault();avisaWix({inovaequip:'abrir',url:u.href});}});
// o cabeçalho (outro bloco) pede para ir a um ponto da página
try{var canal=new BroadcastChannel('inovaequip-menu');canal.onmessage=function(e){if(document.visibilityState==='visible'&&e.data&&e.data.ir&&vaiPara(e.data.ir))canal.postMessage({ok:e.data.ir});};}catch(_){}
window.addEventListener('message',function(e){var d=e.data;if(d&&d.inovaequip==='ir'&&d.id)vaiPara(d.id);});
try{var pend=JSON.parse(localStorage.getItem('inovaequip-ir')||'null');if(pend&&Date.now()-pend.t<30000){localStorage.removeItem('inovaequip-ir');setTimeout(function(){vaiPara(pend.id);},1500);}}catch(_){}
try{var q=new URLSearchParams(location.search).get('ir');if(q)setTimeout(function(){vaiPara(q);},1500);}catch(_){}
// perguntas: uma aberta por vez (a altura do bloco no Wix é fixa)
document.querySelectorAll('#perguntas details').forEach(function(d){d.addEventListener('toggle',function(){if(d.open)document.querySelectorAll('#perguntas details[open]').forEach(function(o){if(o!==d)o.removeAttribute('open');});});});
// tamanho: o Wix dá ao bloco uma altura fixa (uma no computador, outra no celular) e o bloco se ajusta a ela.
// No celular o Wix desenha a página com 320 px e depois amplia: o zoom 0,82 desfaz isso (fica como num celular de 390 px).
// No computador, em janela estreita, o bloco diminui um pouco até caber; o que sobra no fim fica verde, como a proposta.
(function(){
  var teste=new URLSearchParams(location.search).get('altura');
  if(window===window.top&&!teste)return;
  var raiz=document.documentElement,main=document.getElementById('topo'),ench=document.createElement('div');
  ench.setAttribute('aria-hidden','true');ench.style.cssText='background:#40B078;height:0';ench.style.position='relative';ench.style.marginTop='-2px';main.after(ench);
  var z=1,larg=0;
  function H(){return teste?+teste:window.innerHeight;}
  function alto(){return main.getBoundingClientRect().height;}
  function poe(v){z=Math.round(v*1000)/1000;raiz.style.zoom=z;}
  // guarda, dentro da seção de perguntas, o espaço da maior resposta: abrir uma pergunta não empurra o resto
  // e a sobra não aparece como um vão verde no fim da página
  function reserva(){var s=document.getElementById('perguntas');if(!s)return;var ds=[].slice.call(s.querySelectorAll('details')),ab=ds.filter(function(d){return d.open;}),m=0;
    s.style.minHeight='';ds.forEach(function(d){d.open=false;});
    ds.forEach(function(d){d.open=true;m=Math.max(m,s.offsetHeight);d.open=false;});
    ab.forEach(function(d){d.open=true;});s.style.minHeight=m+'px';}
  function ajusta(tudo){var h=H();if(!h)return;var z0=z;
    if(tudo){larg=window.innerWidth;poe(larg<=480?0.82:1);reserva();while(alto()>h-60&&z>0.62){poe(z-0.005);reserva();}}
    else{while(alto()>h&&z>0.62)poe(z-0.005);}
    ench.style.height=Math.max(0,(h-alto()+1)/z)+'px';
    // se o Wix pediu para ir a um ponto antes do ajuste terminar, pede de novo com a posição certa
    var u=window.__ultimoIr;if(z!==z0&&u&&Date.now()-u.t<10000)vaiPara(u.id);}
  ajusta(true);
  window.addEventListener('load',function(){ajusta(true);});
  var t;window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){ajusta(window.innerWidth!==larg);},150);});
  try{new ResizeObserver(function(){requestAnimationFrame(function(){ajusta(false);});}).observe(main);}catch(_){}
})();
</script>'''

# aviso interno de depoimento fica só na prévia; nunca vai ao ar
import re as _re
corpo = _re.sub(r'[ \t]*<div class="inserir">\[INSERIR[^<]*</div>\n?', '', corpo)

html = ('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        '<meta name="robots" content="noindex, indexifembedded">'
        '<base href="https://inovaequipcomodatos-lang.github.io/inovaequip-animacoes/" target="_top">'
        '<style>' + css + extra_css + '</style></head><body><main id="topo">' + corpo +
        '</main>' + scripts + '<script>' + inline + '</script>' + ancoras + '</body></html>')
# nome novo: o inicio.html está no ar e mudaria na hora, sem o Publicar do Wix
(AQUI / ('inicio-ordem.html' if ORDEM else 'inicio-mapa.html')).write_text(html)
print(len(html))
