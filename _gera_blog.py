# Gera os blocos da página do Blog no Wix, iguais à prévia aprovada (site-online/blog/index.html):
#   blog-topo.html   trilha, título, números, "Os mais lidos" e os temas (um bloco de altura fixa)
#   blog-cartao.html um cartão de artigo (vai dentro de uma repetição do Wix, um por post)
#   blog-linha.html  uma linha com até 3 cartões (a página usa 7 linhas; o código esconde as que sobram)
#   blog-fecha.html  a faixa verde "Sua agenda não para."
#   blog/img/        as capas da prévia
# Os posts vêm do próprio Wix (o código da página manda a lista para o blog-topo). O blog-topo junta
# com os dados da prévia (tema, autor, resumo, capa) e devolve ao Wix a lista pronta para os cartões.
# Post novo, que não está nos dados, entra sozinho: tema adivinhado pelo título, capa e resumo do Wix.
import ast, json, re, shutil, unicodedata, pathlib, base64
AQUI = pathlib.Path(__file__).parent
SITE = AQUI.parent / 'site-online'
H = 'https://www.inovaequip.com.br/'
BASE = 'https://inovaequipcomodatos-lang.github.io/inovaequip-animacoes/'

# o CSS da prévia, lido do gerador do blog dela (sem rodar o gerador)
fonte = (SITE / '_gera_blog.py').read_text()
CSSV = {}
for no in ast.parse(fonte).body:
    if isinstance(no, ast.Assign) and isinstance(no.targets[0], ast.Name) and no.targets[0].id in ('CSS', 'CSS_LISTA', 'CSS_RELEV', 'WA_SVG'):
        CSSV[no.targets[0].id] = ast.literal_eval(no.value)

def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()

WIX = json.load(open(SITE / '_dados' / 'posts-do-wix.json', encoding='utf-8'))
SEO = json.load(open(SITE / '_dados' / 'seo-posts.json', encoding='utf-8'))
TROCA_AUTOR = {'Renan Fontana': 'Carlos Felde'}
(AQUI / 'blog' / 'img').mkdir(parents=True, exist_ok=True)
DADOS = {}
for p in WIX:
    s = [v for k, v in SEO.items() if p['slug'].startswith(k)]
    desc = s[0]['desc'] if s else p['desc']
    chave = sem_acento(p['url_antigo'].split('/post/', 1)[1])
    img = p['img'].split('/')[-1]
    shutil.copy(SITE / p['img'], AQUI / 'blog' / 'img' / img)
    DADOS[chave] = {'h': p['h1'], 'r': desc, 'c': p['cat_id'], 'a': TROCA_AUTOR.get(p['autor'], p['autor']),
                    'i': 'blog/img/' + img, 'd': p['pub_txt']}
# o post novo de calibração entra quando existir no Wix com este endereço
shutil.copy(SITE / 'blog' / 'img' / 'calibracao-de-espirometro.jpg', AQUI / 'blog' / 'img' / 'calibracao-de-espirometro.jpg')
DADOS['calibracao-de-espirometro'] = {'h': 'Calibração de espirômetro: como funciona a verificação com a seringa de 3 litros',
    'r': 'Entenda a verificação diária do espirômetro com a seringa de 3 litros, a tolerância de 3% e o que fazer quando o aparelho reprova antes da agenda.',
    'c': 'espirometria', 'a': 'Equipe técnica InovaEquip', 'i': 'blog/img/calibracao-de-espirometro.jpg', 'd': '14 de dezembro de 2026'}

CATS = [('espirometria', 'Espirometria'), ('ecg', 'ECG'), ('holter-e-mapa', 'Holter e MAPA'), ('eeg', 'EEG'),
        ('normas-e-gestao', 'Normas e gestão'), ('saude-e-prevencao', 'Saúde e prevenção'), ('novidades', 'Novidades')]

COMUM = r'''
function avisaWix(m){try{window.parent.postMessage(m,'*');}catch(_){}}
function semAcento(s){return (s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();}
'''

# ---------------------------------------------------------------- topo
TOPO = '''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="''' + BASE + '''" target="_top">
<style>''' + CSSV['CSS'] + CSSV['CSS_LISTA'] + CSSV['CSS_RELEV'] + '''
html,body{overflow:hidden}
.topo-blog{padding-top:28px}
.filtro-sec{padding-bottom:0}.filtro-sec .filtro{margin-bottom:0}
</style></head><body>
<section class="topo-blog">
  <div class="wrap">
    <nav class="trilha" aria-label="Você está em"><ol><li><a href="''' + H + '''">Início</a></li><li aria-current="page">Blog</li></ol></nav>
    <h1>Blog da InovaEquip</h1>
    <p class="sub">Guias práticos para clínicas ocupacionais e hospitais sobre espirometria, ECG, Holter, MAPA, EEG, normas e gestão de equipamentos médicos.</p>
    <ul class="faixa-num"><li><strong>+100</strong> clínicas atendidas</li><li><strong>+600</strong> equipamentos em operação</li><li><strong id="n-art">18</strong> artigos publicados</li><li><strong id="n-tem">7</strong> temas técnicos</li></ul>
  </div>
</section>
<section class="mais-lidos" aria-labelledby="ml-t"><div class="wrap"><h2 id="ml-t">Os mais lidos</h2><ol id="ml"></ol></div></section>
<section class="filtro-sec" aria-label="Temas"><div class="wrap"><h2 class="filtro-t">Todos os artigos por tema</h2>
<div class="filtro" role="group" aria-label="Filtrar por tema" id="filtro"></div></div></section>
<script>''' + COMUM + '''
var DADOS=''' + json.dumps(DADOS, ensure_ascii=False) + ''';
var CATS=''' + json.dumps(CATS, ensure_ascii=False) + ''';
var BASE='@@BASE@@';var NOME={};CATS.forEach(function(c){NOME[c[0]]=c[1];});
var MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function tema(t){t=semAcento(t);
  if(/espiro/.test(t))return 'espirometria';if(/holter|mapa|pressao|pressorico/.test(t))return 'holter-e-mapa';
  if(/eletroencef|\\beeg\\b/.test(t))return 'eeg';if(/eletrocard|\\becg\\b|arritmia|cardiac/.test(t))return 'ecg';
  if(/novembro|outubro|setembro|agosto|maio|abril|junho|julho|marco|janeiro|fevereiro|dezembro|saude/.test(t))return 'saude-e-prevencao';
  return 'normas-e-gestao';}
function capaWix(c){var m=/^wix:image:\\/\\/v1\\/([^\\/]+)/.exec(c||'');return m?'https://static.wixstatic.com/media/'+m[1]+'/v1/fill/w_880,h_1100,al_c,q_85/capa.jpg':'';}
function resumo(e){e=(e||'').replace(/\\s+/g,' ').trim();return e.length>170?e.slice(0,168).replace(/\\s+\\S*$/,'')+'…':e;}
var LISTA=[],tema_atual='todos';
function monta(posts){
  LISTA=posts.map(function(p,i){var k=semAcento(p.s),d=DADOS[k];
    if(!d){for(var q in DADOS){if(k.indexOf(q)===0){d=DADOS[q];break;}}}
    var dt=new Date(p.d);
    return {_id:'p'+i,u:p.u,v:p.v||0,
      h:d?d.h:p.t,r:d?d.r:resumo(p.e),c:d?d.c:tema(p.t),a:d?d.a:'Equipe técnica InovaEquip',
      i:d?BASE+d.i:capaWix(p.c),
      dt:d?d.d:(dt.getDate()+' de '+MESES[dt.getMonth()]+' de '+dt.getFullYear()),iso:p.d};});
  LISTA.forEach(function(p){p.n=NOME[p.c]||'Novidades';});
  document.getElementById('n-art').textContent=LISTA.length;
  var conta={};LISTA.forEach(function(p){conta[p.c]=(conta[p.c]||0)+1;});
  document.getElementById('n-tem').textContent=CATS.filter(function(c){return conta[c[0]];}).length;
  var top=LISTA.slice().sort(function(a,b){return b.v-a.v;}).slice(0,5);
  document.getElementById('ml').innerHTML=top.map(function(p,i){return '<li><a href="'+p.u+'"><span class="n">'+(i+1)+'</span><span class="t"></span><span class="c">'+p.n+'</span></a></li>';}).join('');
  [].forEach.call(document.querySelectorAll('#ml .t'),function(el,i){el.textContent=top[i].h;});
  var f=document.getElementById('filtro');
  f.innerHTML='<button type="button" data-cat="todos" aria-pressed="true">Todos <span class="qt">'+LISTA.length+'</span></button>'+
    CATS.filter(function(c){return conta[c[0]];}).map(function(c){return '<button type="button" data-cat="'+c[0]+'" aria-pressed="false">'+c[1]+' <span class="qt">'+conta[c[0]]+'</span></button>';}).join('');
  envia();}
function envia(){var l=LISTA.filter(function(p){return tema_atual==='todos'||p.c===tema_atual;});
  [].forEach.call(document.querySelectorAll('#filtro button'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-cat')===tema_atual?'true':'false');});
  avisaWix({inovaequip:'lista',itens:l});}
document.addEventListener('click',function(e){
  var b=e.target.closest('#filtro button');if(b){tema_atual=b.getAttribute('data-cat');envia();return;}
  var a=e.target.closest('a[href]');if(a){e.preventDefault();avisaWix({inovaequip:'abrir',url:a.href});}});
window.addEventListener('message',function(e){var d=e.data||{};if(d.inovaequip==='posts'&&d.posts)monta(d.posts);});
avisaWix({inovaequip:'pronto'});
</script></body></html>'''
(AQUI / 'blog-topo.html').write_text(TOPO.replace('@@BASE@@', BASE))

# ---------------------------------------------------------------- cartão
CARTAO = '''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="''' + BASE + '''" target="_top">
<style>''' + CSSV['CSS'] + CSSV['CSS_LISTA'] + '''
html,body{height:100%;overflow:hidden;background:transparent}
body{padding:1px}
.post{height:100%;display:none}
.post.ok{display:block}
.post .corpo{min-height:0}
.post h2{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.post .resumo{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;flex:0 1 auto}
.post .ver{margin-top:auto}
</style></head><body>
<article class="post" id="c"><a href="''' + H + '''blog">
<span class="img"><img alt="" width="880" height="1100" decoding="async"></span>
<span class="corpo"><span><span class="tag"></span></span><h2></h2><span class="resumo"></span><span class="meta"><time></time> · <span class="autor"></span></span><span class="ver">Ler artigo →</span></span>
</a></article>
<script>''' + COMUM + '''
var c=document.getElementById('c');
function mostra(p){c.querySelector('a').href=p.u;var im=c.querySelector('img');im.src=p.i;im.alt=p.h;
  c.querySelector('.tag').textContent=p.n;c.querySelector('h2').textContent=p.h;c.querySelector('.resumo').textContent=p.r;
  var t=c.querySelector('time');t.textContent=p.dt;t.setAttribute('datetime',(p.iso||'').slice(0,10));
  c.querySelector('.autor').textContent=p.a;c.classList.add('ok');}
c.addEventListener('click',function(e){e.preventDefault();avisaWix({inovaequip:'abrir',url:c.querySelector('a').href});});
window.addEventListener('message',function(e){var d=e.data||{};if(d.inovaequip==='cartao'&&d.p)mostra(d.p);});
avisaWix({inovaequip:'pronto'});
</script></body></html>'''
(AQUI / 'blog-cartao.html').write_text(CARTAO)

# ---------------------------------------------------------------- linha (3 cartões lado a lado)
LINHA = '''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="''' + BASE + '''" target="_top">
<style>''' + CSSV['CSS'] + CSSV['CSS_LISTA'] + '''
html,body{height:100%;overflow:hidden;background:transparent}
body{padding:1px}
#g{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;height:100%;align-items:stretch}
@media (max-width:700px){#g{grid-template-columns:1fr;gap:24px;height:auto}}
.post{height:100%}
.post .corpo{min-height:0}
.post h2{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.post .resumo{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;flex:0 1 auto}
.post .ver{margin-top:auto}
</style></head><body>
<div id="g"></div>
<script>''' + COMUM + '''
var g=document.getElementById('g');
function cartao(p){var a=document.createElement('article');a.className='post';
  a.innerHTML='<a><span class="img"><img alt="" width="880" height="1100" decoding="async"></span><span class="corpo"><span><span class="tag"></span></span><h2></h2><span class="resumo"></span><span class="meta"><time></time> · <span class="autor"></span></span><span class="ver">Ler artigo →</span></span></a>';
  var l=a.querySelector('a');l.href=p.u;var im=a.querySelector('img');im.src=p.i;im.alt=p.h;
  a.querySelector('.tag').textContent=p.n;a.querySelector('h2').textContent=p.h;a.querySelector('.resumo').textContent=p.r;
  var t=a.querySelector('time');t.textContent=p.dt;t.setAttribute('datetime',(p.iso||'').slice(0,10));
  a.querySelector('.autor').textContent=p.a;
  l.addEventListener('click',function(e){e.preventDefault();avisaWix({inovaequip:'abrir',url:p.u});});return a;}
function mostra(itens){g.innerHTML='';itens.forEach(function(p){g.appendChild(cartao(p));});}
window.addEventListener('message',function(e){var d=e.data||{};if(d.inovaequip==='linha'&&d.itens)mostra(d.itens);});
avisaWix({inovaequip:'pronto'});
</script></body></html>'''
(AQUI / 'blog-linha.html').write_text(LINHA)

# ---------------------------------------------------------------- faixa verde
WA = 'https://wa.me/554731704341?text=' + 'Ol%C3%A1!%20Vim%20pelo%20blog%20da%20InovaEquip%20e%20quero%20falar%20sobre%20comodato%20de%20equipamentos.'
FECHA = '''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="''' + BASE + '''" target="_top">
<style>''' + CSSV['CSS'] + '''
html,body{overflow:hidden;background:#40B078}
.fecha{min-height:100vh}
</style></head><body>
<section class="fecha"><div class="wrap">
<h2>Sua agenda não para.</h2>
<p class="lead">Conte quantos exames sua clínica faz e receba a proposta com os aparelhos indicados.</p>
<div class="btns"><a class="btn btn-pri" href="''' + H + '''" data-ir="proposta">Peça sua proposta</a>
<a class="btn btn-sec" href="''' + WA + '''" target="_blank" rel="noopener">''' + CSSV['WA_SVG'] + '''Falar no WhatsApp</a></div>
</div></section>
<script>''' + COMUM + '''
document.addEventListener('click',function(e){var a=e.target.closest('a[data-ir]');if(!a)return;e.preventDefault();
  try{localStorage.setItem('inovaequip-ir',JSON.stringify({id:a.getAttribute('data-ir'),t:Date.now()}));}catch(_){}
  avisaWix({inovaequip:'abrir',url:a.href});});
</script></body></html>'''
(AQUI / 'blog-fecha.html').write_text(FECHA)
print('ok', len(DADOS), 'posts nos dados')
