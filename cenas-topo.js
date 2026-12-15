/* Cenas do topo: 5 fotos (pessoa fazendo cada exame + computador), em crossfade lento (3 s cada).
   Na tela do computador de cada foto, um <canvas> desenha o gráfico do exame correspondente,
   com os mesmos desenhos do monitor (monitor-exames.js: window.InovaExames).
   Posição da tela na foto: variáveis CSS do slide, em % da foto (--tx, --ty, --tw, --th; --tt opcional para inclinar).
   Enquanto não houver foto (data-src vazio), fica o bloco provisório e nada anima.
   prefers-reduced-motion: primeira cena parada, sem troca. Pausa com a aba escondida ou o bloco fora da tela. */
(function(){
  var box=document.querySelector('.cenas'); if(!box)return;
  var slides=[].slice.call(box.querySelectorAll('.cena'));
  var reduz=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR=3, prontos=[], atual=-1, anterior=-1, inicio=0, relogio=0, ultimo=null, raf=0, visivel=true, naTela=true, DPR=1;
  var FUNDO='#1F2326', GRADE='rgba(64,176,120,.08)';

  function pinta(sl,t){
    var cv=sl.querySelector('canvas'), ex=window.InovaExames; if(!cv||!ex)return;
    var w=cv.offsetWidth, h=cv.offsetHeight; if(!w||!h)return;
    var pw=Math.round(w*DPR), ph=Math.round(h*DPR); if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}
    var c=cv.getContext('2d');
    /* tela pequena na foto: desenha num tamanho virtual mínimo e reduz, para os textos não encavalarem */
    var k=Math.max(1,300/w); c.setTransform(DPR/k,0,0,DPR/k,0,0); w*=k; h*=k;
    c.fillStyle=FUNDO; c.fillRect(0,0,w,h);
    c.strokeStyle=GRADE; c.lineWidth=1; c.beginPath();
    for(var x=10;x<w;x+=20){c.moveTo(Math.round(x)+.5,0);c.lineTo(Math.round(x)+.5,h);}
    for(var y=10;y<h;y+=20){c.moveTo(0,Math.round(y)+.5);c.lineTo(w,Math.round(y)+.5);}
    c.stroke();
    var m=Math.max(4,w*.03); c.save(); c.translate(m,m);
    ex.pinta(c,w-2*m,h-2*m,+sl.getAttribute('data-ex'),t);
    c.restore();
  }
  /* data-quad no slide: os 4 cantos da tela na foto, em % (sup. esq., sup. dir., inf. dir., inf. esq.).
     O canvas é deformado em perspectiva (matrix3d) para casar com a tela, mesmo inclinada. */
  function homografia(w,h,q){
    var x0=q[0][0],y0=q[0][1],x1=q[1][0],y1=q[1][1],x2=q[2][0],y2=q[2][1],x3=q[3][0],y3=q[3][1];
    var dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;
    var g=(sx*dy2-dx2*sy)/den, hh=(dx1*sy-sx*dy1)/den;
    var a=x1-x0+g*x1, b=x3-x0+hh*x3, d=y1-y0+g*y1, e=y3-y0+hh*y3;
    a/=w; d/=w; g/=w; b/=h; e/=h; hh/=h;
    return 'matrix3d('+[a,d,0,g, b,e,0,hh, 0,0,1,0, x0,y0,0,1].join(',')+')';
  }
  function encaixa(){
    slides.forEach(function(sl){
      var qs=sl.getAttribute('data-quad'), cv=sl.querySelector('canvas'); if(!qs||!cv)return;
      var W=sl.offsetWidth, H=sl.offsetHeight; if(!W||!H)return;
      var q=qs.trim().split(/\s+/).map(function(p){var v=p.split(',');return [parseFloat(v[0])/100*W,parseFloat(v[1])/100*H];});
      var w=Math.round((Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])+Math.hypot(q[2][0]-q[3][0],q[2][1]-q[3][1]))/2);
      var h=Math.round((Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])+Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]))/2);
      var s=cv.style; s.left='0'; s.top='0'; s.width=w+'px'; s.height=h+'px'; s.transformOrigin='0 0'; s.borderRadius='2px';
      s.transform=homografia(w,h,q);
    });
  }
  function mostra(k){
    anterior=atual; atual=k; inicio=relogio;
    slides.forEach(function(sl,i){sl.classList.toggle('ativa',i===prontos[k]);sl.setAttribute('aria-hidden',i===prontos[k]?'false':'true');});
  }
  function quadro(ts){
    raf=0; if(!visivel||!naTela){ultimo=null;return;}
    if(ultimo!==null)relogio+=Math.min(.1,(ts-ultimo)/1000); ultimo=ts;
    if(prontos.length>1&&relogio-inicio>=DUR)mostra((atual+1)%prontos.length);
    pinta(slides[prontos[atual]],relogio-inicio);
    if(anterior>=0&&relogio-inicio<1.6)pinta(slides[prontos[anterior]],relogio-inicio+DUR); // a que está saindo continua viva no crossfade
    raf=requestAnimationFrame(quadro);
  }
  function liga(){if(!reduz&&!raf&&visivel&&naTela&&prontos.length)raf=requestAnimationFrame(quadro);}
  function pronta(i){
    if(prontos.indexOf(i)>=0)return;
    prontos.push(i); prontos.sort(function(a,b){return a-b;});
    slides[i].classList.add('tem-foto'); box.classList.add('tem-foto');
    if(atual<0){mostra(0);} else {atual=prontos.indexOf(slides.indexOf(box.querySelector('.cena.ativa')));}
    encaixa(); if(reduz)pinta(slides[prontos[atual]],30); else liga();
  }
  function carrega(){
    DPR=Math.min(2,window.devicePixelRatio||1);
    slides.forEach(function(sl,i){
      var img=sl.querySelector('img'), src=img&&img.getAttribute('data-src');
      if(!src)return;
      img.addEventListener('load',function(){pronta(i);},{once:true});
      img.src=src; if(img.complete&&img.naturalWidth)pronta(i);
    });
  }
  document.addEventListener('visibilitychange',function(){visivel=!document.hidden;liga();});
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){naTela=es[0].isIntersecting;liga();}).observe(box);
  window.addEventListener('resize',function(){encaixa();if(reduz&&atual>=0)pinta(slides[prontos[atual]],30);});
  carrega();
  window._cenasTopo={carrega:carrega,estado:function(){return {prontos:prontos.slice(),atual:atual,raf:!!raf};}};
})();
