/* Secao 3: cinco telas de exame (simulacao ilustrativa), com cara de software de equipamento.
   Cada tela alterna defeitos de aparelho desatualizado; o alarme aparece numa faixa de aviso.
   Embaixo, a fila de pacientes conta ate 150. Pausa fora da tela e com a aba escondida.
   Movimento reduzido: quadro parado no pior defeito. */
(function(){
  var reduz=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* mesmas cores e fonte do monitor da primeira dobra (monitor-exames.js) */
  var COR={traco:'#40B078',ponta:'#CFF0DE',ref:'rgba(230,235,239,.45)',eixo:'rgba(230,235,239,.22)',texto:'#A3ABB3',claro:'#E6EBEF',buraco:'rgba(214,150,60,.18)',falha:'rgba(222,160,80,.75)'};
  var FONTE=getComputedStyle(document.body).fontFamily;
  var DUR=4.6;
  function h(n){var x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
  function g(x,mu,s,a){var d=x-mu;return a*Math.exp(-(d*d)/(2*s*s));}
  function ecg(t){var rr=.84,p=((t%rr)+rr)%rr;return g(p,.12,.022,.12)+g(p,.205,.007,-.12)+g(p,.22,.009,1)+g(p,.238,.008,-.26)+g(p,.42,.04,.28);}

  /* grade de papel: linha fina a cada 1 mm, grossa a cada 5 mm */
  function papel(){} // grade verde vem do CSS da tela, igual ao monitor de cima
  function eixos(c,m,W,H,k){c.strokeStyle=COR.ref;c.lineWidth=1;c.lineWidth=k;c.beginPath();c.moveTo(m.l,m.t);c.lineTo(m.l,H-m.b);c.lineTo(W-m.r,H-m.b);c.stroke();}
  function linha(c,W,f,cor,lw,tr){c.strokeStyle=cor;c.lineWidth=lw;c.lineJoin='round';c.setLineDash(tr||[]);c.beginPath();var ini=true;for(var x=0;x<=W;x++){var y=f(x);if(y===null){ini=true;continue;}if(ini){c.moveTo(x,y);ini=false;}else c.lineTo(x,y);}c.stroke();c.setLineDash([]);}
  function txt(c,s,x,y,px,cor,al,peso,mono){c.fillStyle=cor||COR.texto;c.font=(peso||'600')+' '+px+'px '+(mono?'ui-monospace,Menlo,Consolas,monospace':FONTE);c.textAlign=al||'left';c.textBaseline='middle';c.fillText(s,x,y);}
  function horas(c,X,y,k){['0h','6h','12h','18h','24h'].forEach(function(s,i){txt(c,s,X(i*6),y,9*k,COR.texto,i===0?'left':i===4?'right':'center');});}

  var EXAMES={
    ecg:{pior:2,defeitos:[
      {rot:'INTERFERÊNCIA DA REDE 60 Hz',par:'25 mm/s · sem filtro',lei:[['FC','72','bpm'],['PR','---',''],['QRS','---','']],f:function(ts,x,L){return ecg(ts+L*.03)*(L?1.1:.8)+.16*Math.sin(x*2.2);}},
      {rot:'ELETRODO OXIDADO · LINHA DE BASE INSTÁVEL',par:'25 mm/s · 10 mm/mV',lei:[['FC','7?','bpm'],['Ruído','alto',''],['Contato','ruim','']],f:function(ts,x,L){return ecg(ts)*(L?1.1:.8)+(h(Math.floor(ts*90)+L*999)-.5)*.42+.55*Math.sin(2*Math.PI*.35*ts+L)+.25*Math.sin(2*Math.PI*.9*ts);}},
      {rot:'DERIVAÇÃO SOLTA · II',par:'25 mm/s · 10 mm/mV',lei:[['FC','72','bpm'],['II','sem sinal',''],['Laudo','bloqueado','']],f:function(ts,x,L){return L?(h(Math.floor(ts*200))-.5)*.03:ecg(ts)*.8;}},
      {rot:'CALIBRAÇÃO VENCIDA · PULSO DE 1 mV FORA DA ALTURA',par:'25 mm/s · 10 mm/mV',cal:true,lei:[['FC','72','bpm'],['Cal.','0,6 mV',''],['Validade','vencida','']],f:function(ts,x,L){return ecg(ts)*(L?1.1:.8)*.6;}}],
      desenha:function(c,W,H,t,d,k){
        var mm=Math.max(4,W/60);papel(c,W,H,mm);
        var esc=mm*10*.9,bases=[H*.38,H*.82],janela=2.6,x0=d.cal?Math.round(mm*9):Math.round(mm*3);
        for(var L=0;L<2;L++){
          var b=bases[L];
          linha(c,W,function(x){if(x<x0)return null;var ts=t-(W-x)/W*janela;return Math.max(2,Math.min(H-2,b-d.f(ts,x,L)*esc*.9));},COR.traco,k*1.8);
          txt(c,L?'II':'I',4*k,b-esc*.95,10*k,COR.claro,'left','600');
          if(d.cal){var px=mm*2.5,pw=mm*4;
            c.strokeStyle=COR.ref;c.lineWidth=k;c.setLineDash([3*k,3*k]);c.strokeRect(px,b-esc,pw,esc);c.setLineDash([]);
            c.strokeStyle=COR.traco;c.lineWidth=k*1.6;c.beginPath();c.moveTo(px,b);c.lineTo(px,b-esc*.6);c.lineTo(px+pw,b-esc*.6);c.lineTo(px+pw,b);c.stroke();}
        }
        if(d.cal)txt(c,'1 mV',mm*2.5,bases[0]-mm*10*.9-7*k,9*k,COR.texto);
      }},
    espiro:{pior:2,defeitos:[
      {rot:'TURBINA SUJA · CURVA FORA DO PADRÃO',par:'fluxo × volume',lei:[['CVF','3,12','L'],['VEF1','2,41','L'],['PFE','5,8','L/s']]},
      {rot:'ESFORÇO INVÁLIDO · SOPRO DUPLO',par:'fluxo × volume',lei:[['PFE 1º','7,8','L/s'],['PFE 2º','6,1','L/s'],['Manobra','repetir','']]},
      {rot:'VERIFICAÇÃO 3 L REPROVADA',par:'seringa 3 L',lei:[['Seringa','3,00','L'],['Medido','3,24','L'],['Erro','+8,0','%']]}],
      desenha:function(c,W,H,t,d,k,tl){
        var m={l:30*k,r:10*k,t:12*k,b:22*k},p=Math.min(1,tl/2),iw=W-m.l-m.r,ih=H-m.t-m.b;
        var mm=Math.max(4,iw/40);papel(c,W-m.r,H-m.b,mm,m.l,m.t);eixos(c,m,W,H,k);
        if(d.rot.indexOf('ESFORÇO')===0){
          // quem sopra duas vezes: o fluxo cai e sobe de novo antes do fim (duplo pico)
          var fp=function(v){return v<.35?9*Math.pow(v/.35,.7):9*Math.pow(Math.max(0,1-(v-.35)/3.85),1.25);};
          var f2=function(v){var a=v<.35?7.8*Math.pow(v/.35,.7):7.8*Math.exp(-(v-.35)*1.4);return a+g(v,2.05,.34,5.45);};
          var Yd=function(f){return H-m.b-f/10*ih;},Vd=function(x){return (x-m.l)/iw*5;};
          linha(c,W,function(x){var v=Vd(x);if(v<0||v>4.2)return null;return Yd(fp(v));},COR.ref,k*1.2,[4*k,3*k]);
          linha(c,W,function(x){var v=Vd(x);if(v<0||v>4*p)return null;return Yd(Math.max(0,f2(v)));},COR.traco,k*1.6);
          [0,5,10].forEach(function(f){txt(c,String(f),m.l-5*k,Yd(f),9*k,COR.texto,'right');});
          [0,1,2,3,4,5].forEach(function(v){txt(c,String(v),m.l+v/5*iw,H-m.b+9*k,9*k,COR.texto,'center');});
          txt(c,'L/s',m.l+4*k,m.t+6*k,9*k,COR.texto);txt(c,'L',W-m.r,H-m.b-8*k,9*k,COR.texto,'right');
          txt(c,'- - previsto',W-m.r-2*k,m.t+8*k,9*k,COR.ref,'right');
          if(p>.15)txt(c,'1º',m.l+.35/5*iw,Yd(7.8)-9*k,10*k,COR.claro,'center','700');
          if(p>.55)txt(c,'2º',m.l+2.05/5*iw,Yd(f2(2.05))-9*k,10*k,COR.claro,'center','700');
        }else if(d.rot.indexOf('TURBINA')===0){
          var fv=function(v){return v<.35?9*Math.pow(v/.35,.7):9*Math.pow(Math.max(0,1-(v-.35)/3.85),1.25);};
          var Y=function(f){return H-m.b-f/10*ih;},V=function(x){return (x-m.l)/iw*5;};
          linha(c,W,function(x){var v=V(x);if(v<0||v>4.2)return null;return Y(fv(v));},COR.ref,k*1.2,[4*k,3*k]);
          linha(c,W,function(x){var v=V(x);if(v<0||v>4*p)return null;var f=Math.min(fv(v)*.94,5.8)+(h(Math.floor(v*28))-.5)*1.3*(v>.05?1:0);return Y(Math.max(0,f));},COR.traco,k*1.6);
          [0,5,10].forEach(function(f){txt(c,String(f),m.l-5*k,Y(f),9*k,COR.texto,'right');});
          [0,1,2,3,4,5].forEach(function(v){txt(c,String(v),m.l+v/5*iw,H-m.b+9*k,9*k,COR.texto,'center');});
          txt(c,'L/s',m.l+4*k,m.t+6*k,9*k,COR.texto);txt(c,'L',W-m.r,H-m.b-8*k,9*k,COR.texto,'right');
          txt(c,'- - previsto',W-m.r-2*k,m.t+8*k,9*k,COR.ref,'right');
        }else{
          var Y2=function(v){return H-m.b-v/4*ih;},S=function(x){return (x-m.l)/iw*3;};
          var y3=Y2(3);c.strokeStyle=COR.ref;c.lineWidth=k*1.2;c.setLineDash([4*k,3*k]);c.beginPath();c.moveTo(m.l,y3);c.lineTo(W-m.r,y3);c.stroke();c.setLineDash([]);
          linha(c,W,function(x){var s=S(x);if(s<0||s>3*p)return null;return Y2(3.24*(1-Math.exp(-s*2.4)));},COR.traco,k*1.6);
          [0,1,2,3,4].forEach(function(v){txt(c,String(v),m.l-5*k,Y2(v),9*k,COR.texto,'right');});
          [0,1,2,3].forEach(function(s){txt(c,s+'s',m.l+s/3*iw,H-m.b+9*k,9*k,COR.texto,'center');});
          txt(c,'3,00 L',W-m.r-2*k,y3+9*k,9*k,COR.ref,'right');
          if(p>.8)txt(c,'3,24 L',W-m.r-2*k,Y2(3.24)-9*k,11*k,COR.claro,'right','700',true);
        }
      }},
    holter:{pior:0,defeitos:[
      {rot:'SEM SINAL · 6 h 20 min SEM REGISTRO',par:'FC · 24 h',lei:[['Gravado','17h40','/ 24h'],['FC méd.','74','bpm'],['Perda','26','%']]},
      {rot:'BATERIA FRACA · GRAVAÇÃO INTERROMPIDA',par:'FC · 24 h',lei:[['Gravado','9h30','/ 24h'],['Bateria','3','%'],['Exame','repetir','']]},
      {rot:'ARTEFATO DE MOVIMENTO',par:'tira · 25 mm/s',lei:[['FC','---','bpm'],['Ruído','alto',''],['Análise','inválida','']]}],
      desenha:function(c,W,H,t,d,k,tl){
        if(d.rot.indexOf('ARTEFATO')===0){
          var mm=Math.max(4,W/60);papel(c,W,H,mm);var esc=mm*9,b=H*.6;
          linha(c,W,function(x){var ts=t-(W-x)/W*2.6,fase=((ts%2.2)+2.2)%2.2,burst=fase>.5&&fase<1.4?1:0;return Math.max(2,Math.min(H-2,b-(ecg(ts)+burst*((h(Math.floor(ts*45))-.5)*2.2+.9*Math.sin(ts*7)))*esc));},COR.traco,k*1.5);
          txt(c,'CM5',4*k,b-esc*1.1,10*k,COR.claro,'left','600');return;
        }
        var m={l:30*k,r:10*k,t:12*k,b:22*k},iw=W-m.l-m.r,ih=H-m.t-m.b;
        papel(c,W-m.r,H-m.b,Math.max(4,iw/48),m.l,m.t);eixos(c,m,W,H,k);
        var X=function(hr){return m.l+hr/24*iw;},Y=function(b){return H-m.b-(b-40)/100*ih;},hrv=function(hh){return 74+16*Math.sin((hh-15)/24*2*Math.PI)+(h(Math.floor(hh*20))-.5)*10;};
        var bur=d.rot.indexOf('SEM SINAL')===0?[[2.5,6.5],[13,15.3]]:[],fim=d.rot.indexOf('BATERIA')===0?9.5:24,ate=Math.min(fim,24*Math.min(1,tl/2.4));
        c.fillStyle=COR.buraco;bur.forEach(function(r){c.fillRect(X(r[0]),m.t,X(r[1])-X(r[0]),ih);});
        linha(c,W,function(x){var hh=(x-m.l)/iw*24;if(hh<0||hh>ate)return null;for(var i=0;i<bur.length;i++)if(hh>=bur[i][0]&&hh<bur[i][1])return null;return Y(hrv(hh));},COR.traco,k*1.4);
        [60,100,140].forEach(function(v){txt(c,String(v),m.l-5*k,Y(v),9*k,COR.texto,'right');});
        txt(c,'bpm',m.l+4*k,m.t+6*k,9*k,COR.texto);horas(c,X,H-m.b+9*k,k);
        if(fim<24&&tl>1.2){c.strokeStyle=COR.ref;c.setLineDash([3*k,3*k]);c.beginPath();c.moveTo(X(9.5),m.t);c.lineTo(X(9.5),H-m.b);c.stroke();c.setLineDash([]);txt(c,'fim 9h30',X(9.5)+4*k,m.t+8*k,9*k,COR.claro,'left','600');}
      }},
    mapa:{pior:1,defeitos:[
      {rot:'BRAÇADEIRA VAZANDO · LEITURAS PERDIDAS',par:'PA · 24 h',lei:[['Válidas','14','/ 24'],['PA méd.','124/79','mmHg'],['Falhas','10','']]},
      {rot:'ERRO DE LEITURA',par:'última medida',lei:[['PA','---/---','mmHg'],['Código','E04',''],['Hora','14:32','']]}],
      desenha:function(c,W,H,t,d,k,tl){
        if(d.rot.indexOf('ERRO')===0){
          papel(c,W,H,Math.max(4,W/48));
          c.fillStyle='#171A1D';c.fillRect(W*.1,H*.12,W*.8,H*.76);c.strokeStyle=COR.eixo;c.lineWidth=k;c.strokeRect(W*.1,H*.12,W*.8,H*.76);
          txt(c,'SIS',W*.16,H*.26,9*k,COR.texto);txt(c,'DIA',W*.16,H*.56,9*k,COR.texto);
          txt(c,'---',W*.84,H*.32,Math.round(H*.2),COR.claro,'right','700',true);
          txt(c,'---',W*.84,H*.6,Math.round(H*.14),COR.texto,'right','700',true);
          txt(c,'E04 · reinflando',W*.16,H*.8,9*k,COR.texto);return;
        }
        var m={l:30*k,r:10*k,t:12*k,b:22*k},iw=W-m.l-m.r,ih=H-m.t-m.b;
        papel(c,W-m.r,H-m.b,Math.max(4,iw/48),m.l,m.t);eixos(c,m,W,H,k);
        var X=function(hr){return m.l+hr/24*iw;},Y=function(p){return H-m.b-(p-40)/140*ih;};
        c.fillStyle='rgba(64,176,120,.10)';c.fillRect(m.l,Y(135),iw,Y(110)-Y(135));c.fillRect(m.l,Y(88),iw,Y(68)-Y(88));
        var ate=24*Math.min(1,tl/2.4);
        for(var i=0;i<24;i++){if(i>ate)break;var xx=X(i+.5);
          if(h(i*7+3)<.38){c.strokeStyle=COR.falha;c.lineWidth=k;c.beginPath();c.moveTo(xx-2.5*k,H-m.b-6*k);c.lineTo(xx+2.5*k,H-m.b-1*k);c.moveTo(xx+2.5*k,H-m.b-6*k);c.lineTo(xx-2.5*k,H-m.b-1*k);c.stroke();continue;}
          var sp=h(i*13+1)<.35?1:0,s=122+(h(i+5)-.5)*14+sp*(h(i*3)-.5)*90,di=78+(h(i+9)-.5)*10+sp*(h(i*5)-.5)*60;
          c.fillStyle=COR.traco;c.beginPath();c.arc(xx,Y(s),2.5*k,0,7);c.fill();
          c.strokeStyle=COR.traco;c.lineWidth=1.3*k;c.beginPath();c.arc(xx,Y(di),2.5*k,0,7);c.stroke();}
        [60,100,140,180].forEach(function(v){txt(c,String(v),m.l-5*k,Y(v),9*k,COR.texto,'right');});
        txt(c,'mmHg',m.l+4*k,m.t+6*k,9*k,COR.texto);horas(c,X,H-m.b+9*k,k);
      }},
    eeg:{pior:1,defeitos:[
      {rot:'IMPEDÂNCIA ALTA · Fp2 E T4',par:'30 mm/s · 7 µV/mm',lei:[['Fp2','48','kΩ'],['T4','35','kΩ'],['Limite','10','kΩ']]},
      {rot:'CANAL MORTO · O1',par:'30 mm/s · 7 µV/mm',lei:[['O1','0','µV'],['Canais','7','/ 8'],['Laudo','parcial','']]},
      {rot:'INTERFERÊNCIA DA REDE 60 Hz',par:'30 mm/s · sem filtro',lei:[['Canais','5','/ 8'],['60 Hz','alto',''],['Leitura','ruim','']]}],
      desenha:function(c,W,H,t,d,k){
        var nomes=['Fp1','Fp2','C3','C4','T3','T4','O1','O2'],N=8,lab=26*k,dy=H/(N+.3),esc=dy*.3;
        papel(c,W,H,Math.max(4,W/60),lab,0);
        c.strokeStyle=COR.eixo;c.beginPath();c.moveTo(lab+.5,0);c.lineTo(lab+.5,H);c.stroke();
        for(var ch=0;ch<N;ch++){
          var b=dy*(ch+.65);txt(c,nomes[ch],4*k,b,9*k,COR.claro,'left','600');
          linha(c,W,function(x){if(x<lab+2)return null;var ts=t-(W-x)/W*3,v=.55*Math.sin(2*Math.PI*(9+ch*.3)*ts+ch)+.35*Math.sin(2*Math.PI*3.7*ts+ch*2)+(h(Math.floor(ts*120)+ch*77)-.5)*.35;
            if(d.rot.indexOf('IMPED')===0){if(ch===1)v=(h(Math.floor(ts*70)+5)-.5)*4.2;if(ch===5)v*=.15;}
            if(d.rot.indexOf('CANAL')===0&&ch===6)v=(h(Math.floor(ts*300))-.5)*.04;
            if(d.rot.indexOf('INTERF')===0&&(ch===0||ch===2||ch===3||ch===5||ch===7))v+=.9*Math.sin(x*2.3);
            return Math.max(b-dy*.55,Math.min(b+dy*.55,b-v*esc));},COR.traco,k*1.05);
        }
      }}
  };

  /* ---------- telas ---------- */
  var ICONE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v5M12 17.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var paineis=[];
  document.querySelectorAll('.painel-defeito[data-exame]').forEach(function(el){
    var id=el.getAttribute('data-exame'),ex=EXAMES[id];if(!ex)return;
    var cv=el.querySelector('canvas');if(!cv||!cv.getContext)return;
    var al=el.querySelector('.alarme');if(al)al.innerHTML=ICONE+'<span></span>';
    paineis.push({el:el,ex:ex,cv:cv,ctx:cv.getContext('2d'),al:al,alTxt:al&&al.querySelector('span'),par:el.querySelector('.mon-param'),lei:el.querySelector('.mon-leituras'),atual:-1,vis:false,W:0,H:0,k:1,off:paineis.length*1.3});
  });
  function mede(p){var dpr=Math.min(window.devicePixelRatio||1,2),r=p.cv.getBoundingClientRect();p.k=dpr;p.W=Math.max(1,Math.round(r.width*dpr));p.H=Math.max(1,Math.round(r.height*dpr));if(p.cv.width!==p.W||p.cv.height!==p.H){p.cv.width=p.W;p.cv.height=p.H;}}
  function desenha(p,t,fixo){
    var n=p.ex.defeitos.length,tt=t+p.off,i=fixo!=null?fixo:Math.floor(tt/DUR)%n,tl=fixo!=null?99:tt%DUR,d=p.ex.defeitos[i];
    var c=p.ctx;c.clearRect(0,0,p.W,p.H);
    p.ex.desenha(c,p.W,p.H,tt,d,p.k,tl);
    if(p.atual!==i){
      p.atual=i;
      if(p.alTxt){p.alTxt.textContent=d.rot;p.al.hidden=false;}
      if(p.par)p.par.textContent=d.par;
      if(p.lei)p.lei.innerHTML=d.lei.map(function(l){return '<span><i>'+l[0]+'</i><b>'+l[1]+'</b>'+(l[2]?'<em>'+l[2]+'</em>':'')+'</span>';}).join('');
    }
  }

  /* fila de pacientes */
  var num=document.getElementById('fila-num'),fila=document.getElementById('fila'),filaVis=false,tFila=0;
  function poeFila(n){if(!num)return;num.textContent=n;var bolas=document.querySelectorAll('#fila i'),on=Math.round(n/150*bolas.length);for(var i=0;i<bolas.length;i++)bolas[i].classList.toggle('on',i<on);}

  var relogio=0;
  paineis.forEach(function(p){mede(p);desenha(p,0,reduz?p.ex.pior:null);});
  if('ResizeObserver' in window)new ResizeObserver(function(){paineis.forEach(function(p){mede(p);desenha(p,relogio,reduz?p.ex.pior:null);});}).observe(document.querySelector('.defeitos')||document.body);
  if(reduz){poeFila(150);return;}
  poeFila(0);

  var ultimo=null,raf=0;
  function algumVisivel(){if(filaVis)return true;for(var i=0;i<paineis.length;i++)if(paineis[i].vis)return true;return false;}
  function quadro(ts){
    raf=0;if(document.hidden||!algumVisivel()){ultimo=null;return;}
    var dt=ultimo===null?0:Math.min(.1,(ts-ultimo)/1000);ultimo=ts;relogio+=dt;
    paineis.forEach(function(p){if(p.vis)desenha(p,relogio);});
    if(filaVis){tFila=(tFila+dt)%16;poeFila(Math.min(150,Math.floor(tFila/13*150)));}
    raf=requestAnimationFrame(quadro);
  }
  function liga(){if(!raf&&!document.hidden&&algumVisivel())raf=requestAnimationFrame(quadro);}
  document.addEventListener('visibilitychange',liga);
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.target===fila)filaVis=e.isIntersecting;else paineis.forEach(function(p){if(p.el===e.target)p.vis=e.isIntersecting;});});liga();},{threshold:.1});
    paineis.forEach(function(p){io.observe(p.el);});if(fila)io.observe(fila);
  }else{paineis.forEach(function(p){p.vis=true;});filaVis=true;liga();}
  window._monitorDefeito={ir:function(t,tf){relogio=t;paineis.forEach(function(p){desenha(p,t);});if(tf!=null){tFila=tf;poeFila(Math.min(150,Math.floor(tFila/13*150)));}}};
})();
