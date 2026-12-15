/* Monitor da primeira dobra: 5 exames em simulacao ilustrativa (canvas, sem biblioteca).
   Troca sozinha a cada 6 s; clique numa aba mostra o exame e segura 10 s.
   Para quando a aba do navegador esta escondida ou o monitor fora da tela.
   prefers-reduced-motion: quadro parado de cada exame, troca so no clique. */
(function(){
  var cv=document.getElementById('tela-canvas'); if(cv&&!cv.getContext)return;
  var ctx=cv?cv.getContext('2d'):null;
  var abas=[].slice.call(document.querySelectorAll('.abas [role="tab"]'));
  var painel=document.getElementById('tela-exame');
  var elNome=document.getElementById('ex-nome'), elValor=document.getElementById('ex-valor');
  var monitor=cv&&cv.closest('.monitor');
  var reduz=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var VERDE='#40B078', VERDE_CLARO='#9ED9BB', EIXO='rgba(230,235,239,.22)', EIXO_FORTE='rgba(230,235,239,.45)', TXT='#A3ABB3';
  var FONTE=getComputedStyle(document.body).fontFamily;
  var W=0,H=0,DPR=1,principal=true; // principal: desenhando no monitor (e não numa cena do topo)

  /* ---------- utilidades ---------- */
  function g(x,mu,s,a){var d=x-mu;return a*Math.exp(-(d*d)/(2*s*s));}
  function rnd(seed){return function(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};}
  function fmt(n,c){return n.toFixed(c).replace('.',',');}
  function txt(t,x,y,al,cor,tam,peso){ctx.fillStyle=cor||TXT;ctx.font=(peso||600)+' '+(tam||10)+'px '+FONTE;ctx.textAlign=al||'left';ctx.fillText(t,x,y);}
  function linhaH(y,x0,x1,cor,trac){ctx.strokeStyle=cor;ctx.lineWidth=1;ctx.setLineDash(trac||[]);ctx.beginPath();ctx.moveTo(x0,Math.round(y)+.5);ctx.lineTo(x1,Math.round(y)+.5);ctx.stroke();ctx.setLineDash([]);}
  function pequeno(){return W<330;}

  /* ---------- ECG (modelo por gaussianas, tempo em s relativo ao pico R) ---------- */
  var DER={
    I:  [[-.17,.024,.10],[-.03,.009,-.05],[0,.011,.75],[.03,.010,-.12],[.28,.055,.22],[.33,.03,.05]],
    II: [[-.17,.025,.15],[-.03,.009,-.12],[0,.011,1.25],[.03,.010,-.30],[.28,.055,.33],[.33,.03,.08]],
    V1: [[-.185,.02,.07],[-.145,.02,-.05],[-.005,.010,.32],[.035,.014,-1.05],[.29,.055,-.12]]
  };
  function ecg(t,lead,rr){
    var fase=((t%rr)+rr)%rr - rr*.42, v=0, k, j, p=DER[lead];
    for(k=-1;k<=1;k++){var d=fase+k*rr; if(d<-.4||d>.6)continue; for(j=0;j<p.length;j++)v+=g(d,p[j][0],p[j][1],p[j][2]);}
    return v+.012*Math.sin(t*2*Math.PI*.25);
  }

  function desenhaECG(t){
    var leads=['I','II','V1'], rr=60/72, esq=pequeno()?20:24, larg=W-esq, vel=larg/2.6;
    var T=t+8, cx=(T*vel)%larg, lacuna=12, linhaH_=H/3;
    for(var L=0;L<3;L++){
      var base=linhaH_*L+linhaH_*(L===2?.42:.66), esc=linhaH_*(L===2?.34:.46);
      txt(leads[L],2,linhaH_*L+14,'left',TXT,10,700);
      ctx.strokeStyle=VERDE;ctx.lineWidth=pequeno()?1.6:1.9;ctx.lineJoin='round';ctx.beginPath();
      var desce=true;
      for(var x=0;x<=larg;x+=1){
        if(x>cx&&x<cx+lacuna){desce=true;continue;}
        var ts=x<=cx?T-(cx-x)/vel:T-(cx-x+larg)/vel;
        var y=base-ecg(ts,leads[L],rr)*esc;
        if(desce){ctx.moveTo(esq+x,y);desce=false;}else ctx.lineTo(esq+x,y);
      }
      ctx.stroke();
      // ponto de varredura
      var yc=base-ecg(T,leads[L],rr)*esc; ctx.fillStyle='#CFF0DE';ctx.beginPath();ctx.arc(esq+cx,yc,2.2,0,7);ctx.fill();
    }
  }

  /* ---------- Espirometria: curva fluxo-volume ---------- */
  var CVF=4.2, TAU=.6, PFE_REF=9.2;
  function fluxoExp(v){return PFE_REF*(1-Math.exp(-v/.13))*Math.pow(Math.max(0,(CVF-v)/(CVF-.32)),1.05);}
  function fluxoIns(v){return -5.6*Math.sin(Math.PI*v/CVF);}  // v = volume no eixo, de CVF ate 0
  var PFE=(function(){var m=0;for(var v=0;v<CVF;v+=.005)m=Math.max(m,fluxoExp(v));return m;})();
  var VEF1=CVF*(1-Math.exp(-1/TAU));

  function desenhaEspiro(t){
    var m={l:pequeno()?28:32,r:8,t:16,b:pequeno()?26:28}, pw=W-m.l-m.r, ph=H-m.t-m.b;
    var vMax=5, fMin=-7, fMax=10;
    function X(v){return m.l+v/vMax*pw;} function Y(f){return m.t+(fMax-f)/(fMax-fMin)*ph;}
    // eixos e grade
    for(var f=-5;f<=10;f+=5){linhaH(Y(f),m.l,W-m.r,f===0?EIXO_FORTE:EIXO); txt(String(f),m.l-5,Y(f)+3.5,'right');}
    for(var v=1;v<=5;v++){ctx.strokeStyle=EIXO;ctx.beginPath();ctx.moveTo(Math.round(X(v))+.5,m.t);ctx.lineTo(Math.round(X(v))+.5,m.t+ph);ctx.stroke(); txt(String(v),X(v),Y(0)+12,'center');}
    ctx.strokeStyle=EIXO_FORTE;ctx.beginPath();ctx.moveTo(m.l+.5,m.t);ctx.lineTo(m.l+.5,m.t+ph);ctx.stroke();
    txt('Fluxo (L/s)',m.l+4,m.t-5,'left',TXT,10,700);
    txt('Volume (L)',W-m.r,H-4,'right',TXT,10,700);
    // progresso: expiracao forcada em tempo comprimido, depois inspiracao
    var a=Math.max(0,(t-.3)*1.6), vAt=CVF*(1-Math.exp(-a/TAU)), fimExp=a>=4.2;
    ctx.strokeStyle=VERDE;ctx.lineWidth=2.2;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(X(0),Y(0));
    var vFim=fimExp?CVF:vAt;
    for(v=0;v<=vFim;v+=.01)ctx.lineTo(X(v),Y(fluxoExp(v)));
    if(fimExp)ctx.lineTo(X(CVF),Y(0));
    ctx.stroke();
    var pi=fimExp?Math.min(1,(t-.3-4.2/1.6)/1.3):0;
    if(pi>0){
      ctx.beginPath();ctx.moveTo(X(CVF),Y(0));
      var vi;for(vi=CVF;vi>=CVF*(1-pi);vi-=.01)ctx.lineTo(X(vi),Y(fluxoIns(vi)));
      ctx.stroke();
    }
    // ponta de desenho
    var px,py; if(!fimExp){px=X(vAt);py=Y(fluxoExp(vAt));} else if(pi<1){px=X(CVF*(1-pi));py=Y(fluxoIns(CVF*(1-pi)));}
    if(px!==undefined){ctx.fillStyle='#CFF0DE';ctx.beginPath();ctx.arc(px,py,2.6,0,7);ctx.fill();}
    // marca do VEF1 no traco e quadro de valores
    if(a>=1){var fv=fluxoExp(VEF1);ctx.fillStyle=VERDE_CLARO;ctx.beginPath();ctx.arc(X(VEF1),Y(fv),3,0,7);ctx.fill(); txt('VEF1',X(VEF1)+5,Y(fv)-5,'left',VERDE_CLARO,9.5,700);}
    var lin=[['CVF',fmt(CVF,1)+' L'],['VEF1',fmt(VEF1,1)+' L'],['VEF1/CVF',Math.round(VEF1/CVF*100)+'%'],['PFE',fmt(PFE,1)+' L/s']];
    var bx=W-m.r-6, by=m.t+12, mostra=fimExp?4:(a>=1?2:0), ls=pequeno()?12:13.5;
    var tf=pequeno()?9.5:10.5; ctx.font='700 '+tf+'px '+FONTE; var lv=0; lin.forEach(function(l){lv=Math.max(lv,ctx.measureText(l[1]).width);});
    for(var i=0;i<mostra;i++){txt(lin[i][0],bx-lv-6,by+i*ls,'right',TXT,tf,600); txt(lin[i][1],bx,by+i*ls,'right','#E6EBEF',tf,700);}
  }

  /* ---------- Holter: tendencia da FC em 24 h + tira de ECG ---------- */
  var HOLTER=(function(){
    var k=[[0,60],[1,57],[3,55],[5,56],[6,60],[6.7,78],[7.5,86],[8.2,94],[9,80],[11,76],[12.5,86],[13.5,78],[15,76],[17,82],[18,97],[18.7,88],[20,76],[21.5,70],[22.5,64],[23.3,60],[24,59]];
    var r=rnd(7), pts=[], soma=0, n=288, i, h, j, val;
    for(i=0;i<=n;i++){h=i*24/n; for(j=0;j<k.length-1&&k[j+1][0]<h;j++); var a=k[j],b=k[Math.min(j+1,k.length-1)]; var u=b[0]===a[0]?0:(h-a[0])/(b[0]-a[0]); val=a[1]+(b[1]-a[1])*u; var dia=(h>6.5&&h<22)?1:.45; val+=(r()-.5)*7*dia; pts.push([h,val]); if(i<n)soma+=val;}
    var desl=74-soma/n; for(i=0;i<pts.length;i++)pts[i][1]+=desl;
    return pts;
  })();
  function desenhaHolter(t){
    var m={l:pequeno()?26:30,r:8,t:8,b:16}, tira=H*.28, ph=H-tira-m.t-m.b-8, pw=W-m.l-m.r, yMin=40, yMax=120;
    function X(h){return m.l+h/24*pw;} function Y(v){return m.t+(yMax-v)/(yMax-yMin)*ph;}
    [60,80,100].forEach(function(v){linhaH(Y(v),m.l,W-m.r,EIXO);txt(String(v),m.l-5,Y(v)+3.5,'right');});
    linhaH(m.t+ph,m.l,W-m.r,EIXO_FORTE);
    for(var h=0;h<=24;h+=6)txt((h<10?'0':'')+h+'h',X(h),m.t+ph+12,h===0?'left':(h===24?'right':'center'));
    txt('bpm',m.l+4,m.t+9,'left',TXT,9.5,700);
    var p=Math.min(1,t/4.5), lim=24*p, ult=null;
    ctx.strokeStyle=VERDE;ctx.lineWidth=1.6;ctx.lineJoin='round';ctx.beginPath();
    for(var i=0;i<HOLTER.length&&HOLTER[i][0]<=lim;i++){var q=HOLTER[i];if(i===0)ctx.moveTo(X(q[0]),Y(q[1]));else ctx.lineTo(X(q[0]),Y(q[1]));ult=q;}
    ctx.stroke();
    if(ult&&p<1){ctx.fillStyle='#CFF0DE';ctx.beginPath();ctx.arc(X(ult[0]),Y(ult[1]),2.6,0,7);ctx.fill();}
    // tira de ECG rolando (canal 1, 74 bpm)
    var ty=H-tira, esc=tira*.5, base=ty+tira*.66, vel=(W-m.l)/2.2;
    linhaH(ty-2,0,W,EIXO);
    txt('ECG',2,ty+12,'left',TXT,9.5,700);
    ctx.strokeStyle=VERDE;ctx.lineWidth=1.5;ctx.beginPath();
    for(var x=0;x<=W-m.l;x++){var ts=t+5-(W-m.l-x)/vel, y=base-ecg(ts,'II',60/74)*esc; if(x===0)ctx.moveTo(m.l+x,y);else ctx.lineTo(m.l+x,y);}
    ctx.stroke();
  }

  /* ---------- MAPA: pressao em 24 h, medida a cada 30 min ---------- */
  var MAPA=(function(){
    var r=rnd(11), out=[];
    for(var i=0;i<48;i++){
      var h=i/2, dorme=(h>=23||h<6), trans=(h>=6&&h<7.5)?(h-6)/1.5:((h>=22&&h<23)?1-(h-22):1);
      var s=dorme?110:110+(125-110)*trans, d=dorme?66:66+(79-66)*trans;
      s+=(r()-.5)*(dorme?8:12); d+=(r()-.5)*(dorme?6:8);
      out.push([h,Math.round(s),Math.round(d)]);
    }
    out[0][1]=112;out[0][2]=67;
    return out;
  })();
  var MAPA_RES=(function(){var sd=0,dd=0,nd=0,sn=0,dn=0,nn=0;MAPA.forEach(function(p){var dorme=(p[0]>=23||p[0]<6);if(dorme){sn+=p[1];dn+=p[2];nn++;}else{sd+=p[1];dd+=p[2];nd++;}});
    var r={sd:Math.round(sd/nd),dd:Math.round(dd/nd),sn:Math.round(sn/nn),dn:Math.round(dn/nn)};r.desc=Math.round((1-r.sn/r.sd)*100);return r;})();
  function desenhaMAPA(t){
    var m={l:pequeno()?28:32,r:8,t:22,b:16}, pw=W-m.l-m.r, ph=H-m.t-m.b, yMin=50, yMax=150;
    function X(h){return m.l+h/24*pw;} function Y(v){return m.t+(yMax-v)/(yMax-yMin)*ph;}
    // faixa do sono
    ctx.fillStyle='rgba(230,235,239,.06)';ctx.fillRect(X(0),m.t,X(6)-X(0),ph);ctx.fillRect(X(23),m.t,X(24)-X(23),ph);
    txt('sono',X(3),m.t+ph-5,'center',TXT,9.5,700);
    [60,80,100,120,140].forEach(function(v){linhaH(Y(v),m.l,W-m.r,EIXO);txt(String(v),m.l-5,Y(v)+3.5,'right');});
    linhaH(m.t+ph,m.l,W-m.r,EIXO_FORTE);
    for(var h=0;h<=24;h+=6)txt((h<10?'0':'')+h+'h',X(h),m.t+ph+12,h===0?'left':(h===24?'right':'center'));
    txt('mmHg',m.l+4,m.t-8,'left',TXT,9.5,700);
    var n=Math.min(48,Math.floor(t/.1)+1);
    [[1,VERDE,true],[2,VERDE_CLARO,false]].forEach(function(c){
      ctx.strokeStyle=c[1];ctx.lineWidth=1.4;ctx.beginPath();
      for(var i=0;i<n;i++){var p=MAPA[i];if(i===0)ctx.moveTo(X(p[0]),Y(p[c[0]]));else ctx.lineTo(X(p[0]),Y(p[c[0]]));}
      ctx.stroke();
      for(var j=0;j<n;j++){var q=MAPA[j];ctx.beginPath();ctx.arc(X(q[0]),Y(q[c[0]]),pequeno()?1.7:2.1,0,7);if(c[2]){ctx.fillStyle=c[1];ctx.fill();}else{ctx.fillStyle='#1F2326';ctx.fill();ctx.strokeStyle=c[1];ctx.lineWidth=1.2;ctx.stroke();}}
    });
    var at=MAPA[n-1], hh=Math.floor(at[0]), mm=at[0]%1?'30':'00';
    if(principal)elValor.textContent=(reduz||t<.1?'122/78':at[1]+'/'+at[2])+' mmHg';
    if(!reduz&&n<48){txt((hh<10?'0':'')+hh+':'+mm,X(at[0]),Y(at[1])-8,'center','#E6EBEF',9.5,700);}
    if(n>=48||reduz){txt('vigília '+MAPA_RES.sd+'/'+MAPA_RES.dd+' · sono '+MAPA_RES.sn+'/'+MAPA_RES.dn+' · queda '+MAPA_RES.desc+'%',W-m.r,m.t-8,'right','#E6EBEF',pequeno()?8.5:9.5,700);}
  }

  /* ---------- EEG: 8 canais, montagem bipolar 10-20 ---------- */
  var CANAIS=['Fp1-F3','F3-C3','C3-P3','P3-O1','Fp2-F4','F4-C4','C4-P4','P4-O2'];
  var EEG=(function(){
    var r=rnd(23), perfil=[[.12,.14,.08,.18],[.10,.10,.18,.10],[.08,.08,.35,.08],[.09,.08,.56,.08],[.12,.14,.08,.18],[.10,.10,.18,.10],[.08,.08,.35,.08],[.09,.08,.52,.08]];
    // perfil: [beta, teta, alfa, lento]
    return perfil.map(function(pf){
      var c=[],i;
      for(i=0;i<4;i++)c.push([14+r()*14,pf[0]*(.6+r()*.6),r()*6.28]);
      for(i=0;i<2;i++)c.push([4.5+r()*2.5,pf[1]*(.6+r()*.6),r()*6.28]);
      for(i=0;i<4;i++)c.push([8.8+r()*2.2,pf[2]*(.35+r()*.4),r()*6.28]);
      for(i=0;i<2;i++)c.push([.8+r()*1.6,pf[3]*(.6+r()*.6),r()*6.28]);
      for(i=0;i<5;i++)c.push([22+r()*22,.05,r()*6.28]);
      return {c:c,env:[.25+r()*.35,r()*6.28]};
    });
  })();
  function eeg(t,ch){var o=EEG[ch],v=0,c=o.c,amb=.62+.38*Math.sin(2*Math.PI*o.env[0]*t+o.env[1]);
    for(var i=0;i<c.length;i++){var a=c[i][1]; if(c[i][0]>8.5&&c[i][0]<11.5)a*=amb; v+=a*Math.sin(2*Math.PI*c[i][0]*t+c[i][2]);}
    return v;}
  function desenhaEEG(t){
    var esq=pequeno()?42:48, larg=W-esq, vel=larg/2.6, linha=H/8, T=t+4;
    for(var ch=0;ch<8;ch++){
      var base=linha*ch+linha*.5, esc=linha*.42;
      if(ch===4)linhaH(linha*4,0,W,EIXO);
      txt(CANAIS[ch],0,base+3.5,'left',TXT,pequeno()?8.5:9.5,700);
      ctx.strokeStyle=VERDE;ctx.lineWidth=1.2;ctx.lineJoin='round';ctx.beginPath();
      for(var x=0;x<=larg;x++){var ts=T-(larg-x)/vel, y=base-Math.max(-1.15,Math.min(1.15,eeg(ts,ch)))*esc; if(x===0)ctx.moveTo(esq+x,y);else ctx.lineTo(esq+x,y);}
      ctx.stroke();
    }
    // escala de tempo: 1 s
    var sx=W-vel-2, sy=H-2; ctx.strokeStyle=EIXO_FORTE;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(sx,sy-3);ctx.lineTo(sx,sy);ctx.lineTo(sx+vel,sy);ctx.lineTo(sx+vel,sy-3);ctx.stroke(); txt('1 s',sx+vel/2,sy-4,'center',TXT,9,700);
  }

  /* ---------- exames ---------- */
  var EX=[
    {nome:'ECG · ritmo sinusal',valor:'FC 72 bpm',rot:'ECG com 3 derivações (I, II e V1) em ritmo sinusal, 72 bpm',f:desenhaECG},
    {nome:'Espirometria · fluxo-volume',valor:'VEF1/CVF 81%',rot:'Espirometria, curva fluxo-volume com CVF 4,2 L e VEF1 3,4 L',f:desenhaEspiro},
    {nome:'Holter · 24 h',valor:'FC média 74 bpm',rot:'Holter de 24 horas, tendência da frequência cardíaca com média de 74 bpm',f:desenhaHolter},
    {nome:'MAPA · 24 h',valor:'122/78 mmHg',rot:'MAPA de 24 horas, pressão arterial medida a cada 30 minutos, com queda noturna normal',f:desenhaMAPA},
    {nome:'EEG · 8 canais · 10-20',valor:'alfa 10 Hz',rot:'EEG de 8 canais na montagem bipolar 10-20, ritmo alfa posterior',f:desenhaEEG}
  ];
  // sem o monitor na página (bloco das cenas): só oferece os desenhos e para aqui
  if(!cv){window.InovaExames={total:EX.length,reduz:reduz,pinta:function(c2,w,h,i,t){var sc=ctx,sw=W,sh=H;ctx=c2;W=w;H=h;principal=false;try{EX[i].f(t);}finally{ctx=sc;W=sw;H=sh;principal=true;}}};return;}
  var atual=0, relogio=0, inicio=0, dur=6, ultimo=null, raf=0, visivel=true, naTela=true;

  function mede(){
    var r=cv.getBoundingClientRect(); DPR=Math.min(2,window.devicePixelRatio||1);
    W=r.width; H=r.height; cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR);
  }
  function desenha(){
    if(!W)return;
    ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
    var t=reduz?30:relogio-inicio;
    EX[atual].f(t);
    var p=reduz?100:Math.min(100,(relogio-inicio)/dur*100);
    abas[atual].style.setProperty('--p',p.toFixed(1)+'%');
  }
  function mostra(i,manual){
    abas[atual].style.removeProperty('--p');
    atual=i; inicio=relogio; dur=manual?10:6;
    abas.forEach(function(b,k){var on=k===i;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
    painel.setAttribute('aria-labelledby',abas[i].id);
    elNome.textContent=EX[i].nome; elValor.textContent=EX[i].valor; cv.setAttribute('aria-label',EX[i].rot+', simulação ilustrativa');
    desenha();
  }
  function quadro(ts){
    raf=0; if(!visivel||!naTela){ultimo=null;return;}
    if(ultimo!==null)relogio+=Math.min(.1,(ts-ultimo)/1000);
    ultimo=ts;
    if(relogio-inicio>=dur)mostra((atual+1)%EX.length,false);
    desenha();
    raf=requestAnimationFrame(quadro);
  }
  function liga(){if(!reduz&&!raf&&visivel&&naTela)raf=requestAnimationFrame(quadro);}

  abas.forEach(function(b,i){
    b.addEventListener('click',function(){mostra(i,true);liga();});
    b.addEventListener('keydown',function(e){
      var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0; if(!d)return;
      e.preventDefault(); var n=(atual+d+EX.length)%EX.length; mostra(n,true); abas[n].focus(); liga();
    });
  });
  document.addEventListener('visibilitychange',function(){visivel=!document.hidden; if(visivel)liga();});
  if('IntersectionObserver' in window){new IntersectionObserver(function(es){naTela=es[0].isIntersecting; if(naTela)liga();}).observe(monitor);}
  if('ResizeObserver' in window){new ResizeObserver(function(){mede();desenha();}).observe(cv);} else window.addEventListener('resize',function(){mede();desenha();});
  mede(); mostra(0,false); liga();
  // reaproveitado pelas cenas do topo (cenas-topo.js): desenha o exame i num outro canvas 2D
  window.InovaExames={total:EX.length,reduz:reduz,pinta:function(c2,w,h,i,t){
    var sc=ctx,sw=W,sh=H; ctx=c2;W=w;H=h;principal=false;
    try{EX[i].f(t);}finally{ctx=sc;W=sw;H=sh;principal=true;}
  }};
  window._monitorExames={mostra:function(i){mostra(i,true);},estado:function(){return {atual:atual,relogio:relogio,raf:!!raf};}};
})();
