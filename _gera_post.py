# Gera as postagens do blog para o Wix, iguais à prévia aprovada (site-online/blog/<post>.html).
#   blog/post/<chave>.html  o miolo de cada post (artigo, faixa verde e "Leia também"), já com os links do Wix
#   blog-post.html          uma "fatia" da postagem: a página do Post no Wix tem várias fatias empilhadas
#                           (?f=0, 1, 2...), cada uma mostra um pedaço da mesma postagem. O código da página
#                           do Post esconde as fatias que sobram. A chave é o endereço do post sem acento.
# Post que não está aqui (post novo no Wix): a fatia 0 avisa e o Wix mostra o post do próprio Wix.
import json, re, shutil, unicodedata, pathlib, urllib.parse
AQUI = pathlib.Path(__file__).parent
SITE = AQUI.parent / 'site-online'
W = 'https://www.inovaequip.com.br/'
BASE = 'https://inovaequipcomodatos-lang.github.io/inovaequip-animacoes/'


def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()


WIX = json.load(open(SITE / '_dados' / 'posts-do-wix.json', encoding='utf-8'))
# arquivo da prévia -> endereço do post no Wix e chave
POSTS = {}
for p in WIX:
    url = p['url_antigo']
    chave = sem_acento(urllib.parse.unquote(url.split('/post/', 1)[1]))
    POSTS[p['slug']] = (url, chave)

EQUIP = {
    'aluguel-de-eletrocardiografo.html': W + 'comodato-equipamentos-m%C3%A9dicos-eletrocardiograma',
    'aluguel-de-eletroencefalografo.html': W + 'comodato-equipamentos-m%C3%A9dicos-eletroencefalograma',
    'aluguel-de-espirometro.html': W + 'comodato-equipamentos-medicos-espirometria',
    'aluguel-de-holter.html': W + 'comodato-equipamentos-m%C3%A9dicos-holter24horas',
    'aluguel-de-mapa.html': W + 'comodato-equipamentos-m%C3%A9dico-mapa24hrs',
    'condicoes-gerais.html': W + 'condi%C3%A7%C3%B5es-gerais',
    'politica-de-calibracao.html': W + 'pol%C3%ADticas-de-calibra%C3%A7%C3%A3o',
    'quem-somos.html': W + 'quem-somos',
}


def link(h):
    """endereço da prévia -> (endereço no Wix, ponto da página inicial ou '')"""
    if h.startswith(('http', 'mailto:', '#')):
        return h, ''
    if h.startswith('../index.html'):
        return W, h.split('#', 1)[1] if '#' in h else ''
    if h.startswith('index.html'):
        return W + 'blog', ''
    if h.startswith('../equipamentos/'):
        return EQUIP[h.split('/')[-1].split('#')[0]], ''
    nome = h.split('#')[0][:-5]
    if nome in POSTS:
        return POSTS[nome][0], ''
    return W + 'blog', ''          # post que ainda não existe no Wix


(AQUI / 'blog' / 'post').mkdir(parents=True, exist_ok=True)
(AQUI / 'blog' / 'img').mkdir(parents=True, exist_ok=True)
css = None
feitos = []
for nome, (url, chave) in POSTS.items():
    s = (SITE / 'blog' / (nome + '.html')).read_text(encoding='utf-8')
    if css is None:
        css = re.search(r'<style>(.*?)</style>', s, re.S).group(1)
    corpo = s[s.index('<main id="topo">') + len('<main id="topo">'):s.index('</main>')]
    corpo = re.sub(r'\sdata-local="[^"]*"', '', corpo)
    # compartilhar: o endereço do post é o do Wix (/post/...), não o da prévia (/blog/...)
    corpo = corpo.replace('https%3A//www.inovaequip.com.br/blog/' + nome, urllib.parse.quote(url, safe=''))
    corpo = corpo.replace('https://www.inovaequip.com.br/blog/' + nome, urllib.parse.quote(url, safe=':/'))
    assert 'inovaequip.com.br/blog/' + nome not in corpo, nome

    def troca(m):
        destino, ir = link(m.group(1))
        return 'href="%s"%s' % (destino, ' data-ir="%s"' % ir if ir else '')
    corpo = re.sub(r'href="([^"]*)"', troca, corpo)
    corpo = re.sub(r'src="img/', 'src="../blog/img/', corpo)   # imagens do meio do texto
    for img in re.findall(r'src="\.\./blog/img/([^"]+)"', corpo):
        if not (AQUI / 'blog' / 'img' / img).exists():
            shutil.copy(SITE / 'blog' / 'img' / img, AQUI / 'blog' / 'img' / img)
    corpo = corpo.replace('src="../blog/img/', 'src="blog/img/')
    corpo = corpo.replace(' loading="lazy"', '')
    sobra = re.findall(r'(?:src|href)="((?!https?:|mailto:|#|blog/img/)[^"]+)"', corpo)
    assert not sobra, (nome, sobra)
    # o Google deve achar o texto na página do Wix, não aqui
    corpo = '<meta name="robots" content="noindex">' + corpo
    (AQUI / 'blog' / 'post' / (chave + '.html')).write_text(corpo, encoding='utf-8')
    feitos.append(chave)

EXTRA = '''
html,body{overflow:hidden;height:100%;margin:0}
#raiz{will-change:transform}
.wa-float{display:none!important}
.sumario{position:static!important}
.faq-post details summary{pointer-events:none}
.faq-post details summary::after,.faq-post details summary::marker{display:none}
'''

FATIA = '''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<base href="''' + BASE + '''" target="_top">
<style>''' + css + EXTRA + '''</style></head><body><main id="raiz"></main>
<script>
// Uma fatia da postagem. ?p=<chave do post>&f=<número da fatia>. A altura da fatia é a do bloco no Wix.
function avisaWix(m){try{window.parent.postMessage(m,'*');}catch(_){}}
var q=new URLSearchParams(location.search),chave=q.get('p')||'',f=parseInt(q.get('f')||'0',10),raiz=document.getElementById('raiz');
function altura(){return Math.ceil(raiz.getBoundingClientRect().height);}
function posiciona(){var H=window.innerHeight;raiz.style.transform='translateY('+(-f*H)+'px)';
  if(f===0)avisaWix({inovaequip:'post-altura',t:altura(),h:H});}
if(!chave){/* sem post: o código do Wix ainda não mandou qual */}
else fetch('blog/post/'+encodeURIComponent(chave)+'.html',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(t){
  raiz.innerHTML=t;
  document.querySelectorAll('.faq-post details').forEach(function(d){d.open=true;});
  posiciona();
  addEventListener('resize',posiciona);
  document.querySelectorAll('img').forEach(function(i){if(!i.complete)i.addEventListener('load',posiciona);});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(posiciona);
  setTimeout(posiciona,1500);
}).catch(function(){if(f===0)avisaWix({inovaequip:'post-sem-previa'});});
document.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(!a)return;
  var h=a.getAttribute('href');
  if(h.charAt(0)==='#'){e.preventDefault();var el=document.getElementById(h.slice(1));
    if(el)avisaWix({inovaequip:'post-rolar',y:Math.round(el.getBoundingClientRect().top+f*window.innerHeight)-80});return;}
  if(!/(^|\\.)inovaequip\\.com\\.br$/.test(a.hostname))return;
  e.preventDefault();var id=a.getAttribute('data-ir')||'';
  if(id){try{localStorage.setItem('inovaequip-ir',JSON.stringify({id:id,t:Date.now()}));}catch(_){}}
  avisaWix({inovaequip:'abrir',url:a.href.split('#')[0]});});
document.addEventListener('click',function(e){var b=e.target.closest('.partilha button[data-link]');if(!b)return;
  try{navigator.clipboard.writeText(b.getAttribute('data-link'));b.textContent='Link copiado';}catch(_){}});
</script></body></html>'''
(AQUI / 'blog-post.html').write_text(FATIA, encoding='utf-8')
print(len(feitos), 'posts ·', len(FATIA), 'bytes na fatia')
for c in feitos:
    print(' ', c)
