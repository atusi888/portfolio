/* 一本の線。実際の要素の位置から通り道を組み、読み進めた所まで描く。 */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;if(still)document.documentElement.classList.add('still');
const INK='#16244A',YEL='#16244A';
const noise=s=>Math.sin(s*.023)*.55+Math.sin(s*.061+1.7)*.3+Math.sin(s*.17+4)*.15;

let P=[],Q=[],marks={},ticks=[],total=0,pref=[],tiles=[[],[]],vw,vh,dpr,heroLen=0,H=0,dark=[0,0];
const T=512,base=()=>vw<900?3.3:5;

/* 通り道を組む。筆を上げた所（lift）は描かない */
function route(){
 const sy=scrollY,R=q=>{const e=typeof q=='string'?$(q):q,r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top+sy,b:r.bottom+sy,w:r.width,h:r.height,x:(r.left+r.right)/2,y:(r.top+r.bottom)/2+sy}};
 Q=[];let W=1,O=0,U=0;const n=vw<900;
 const go=(...a)=>{for(let i=0;i<a.length;i+=2){Q.push({x:a[i],y:a[i+1],w:W,o:O,h:U});U=0}},w=v=>{W=v},over=()=>{O=1},under=()=>{O=0},lift=()=>{U=1},mark=k=>{Q.at(-1).m=k};
 const ring=(r,px,py,a0,turn)=>{const N=Math.round(Math.abs(turn)*14),rx=r.w/2+px,ry=r.h/2+py;for(let i=0;i<=N;i++){const a=a0+Math.PI*2*turn*i/N,g=1+.07*i/N;go(r.x+Math.cos(a)*rx*g,r.y+Math.sin(a)*ry*g*(1+.03*Math.sin(a*2)))}};
 const wave=(x0,x1,y,h,k)=>{for(let i=0;i<=k;i++){const t=i/k,e=Math.sin(Math.PI*Math.min(1,t*1.06))*(.42+.58*Math.abs(Math.sin(i*1.9+.6)));go(x0+(x1-x0)*t,y+(i%2?1:-1)*h/2*e)}};
 const coil=(x0,y0,x1,y1,k,r)=>{const L=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/L,uy=(y1-y0)/L,N=k*12;for(let i=0;i<=N;i++){const t=i/N,a=t*k*2*Math.PI,g=Math.min(1,t*6,(1-t)*6),al=t*L+Math.sin(a)*r*.9*g,s=(1-Math.cos(a))*r*g-Math.sin(t*Math.PI)*r;go(x0+ux*al-uy*s,y0+uy*al+ux*s)}};

 /* 最初の画面：メモから始まり、13.3秒の下を通って、見積書の合計を囲み、右へ抜ける */
 const me=R('.cut'),bt=R('#between b'),qu=R('#quote'),yn=R('#yen');
 if(!n){const u=R('.stage').w/100;
  go(me.l+me.w*.6,me.t+me.h*.74, me.l+me.w*.84,me.t+me.h*.76, bt.l-u*.6,bt.b+u*1.1);w(1.15);go(bt.x,bt.b+u*.7, bt.r+u*.4,bt.b+u*.5, (bt.r+qu.l)/2+u*1.2,yn.b+u*1.4);w(1.1);
  go(yn.l-yn.w*.1,yn.b+yn.h*.12);over();w(1.35);ring(yn,yn.w*.075,yn.h*.2,Math.PI*.9,-1.24);mark('yen');w(1.1);
  go(yn.r+u*1.4,yn.b+u*1.5);under();go(qu.r+u*.8,qu.b+u*.6, Math.max(vw+30,qu.r+u*7),qu.b+u*1.9);mark('hero')}
 else{
  go(me.l+me.w*.7,me.t+me.h*.7, me.r-14,me.t+me.h*.78, vw-34,me.b-8, vw-22,me.b+50, vw-24,qu.t-26, qu.r-16,qu.t+26, qu.x,qu.y, yn.l-yn.w*.08,yn.b+yn.h*.1);
  over();w(1.25);ring(yn,yn.w*.055,yn.h*.17,Math.PI*.9,-1.24);mark('yen');w(1);go(yn.r+6,yn.b+16);go(vw+24,qu.b-4);under();mark('hero')}

 /* なくします。の下に、太く2往復 */
 const hz=R('#hazusu');lift();
 if(!n){w(1.2);go(vw+30,hz.b-46, hz.r+56,hz.b-6);w(1.9);go(hz.r-20,hz.b+9, hz.x,hz.b+10, hz.l+12,hz.b+13);w(1.6);go(hz.l+4,hz.b+23, hz.x,hz.b+25, hz.r+6,hz.b+21);mark('hazusu')}
 else{w(1.1);go(vw+20,hz.b-26, Math.min(vw-26,hz.r+18),hz.b-2);w(1.7);go(hz.r-8,hz.b+6, hz.x,hz.b+7, hz.l+8,hz.b+9);w(1.4);go(hz.l+4,hz.b+16, hz.x,hz.b+17, hz.r-6,hz.b+15);mark('hazusu')}

 /* 話すだけで日報：話した言葉の横から声の波になり、日報の紙の下へ入る */
 const wv=R('#wave'),rp=R('#rep');lift();w(1.2);
 if(!n){go(wv.l+10,wv.y+2);wave(wv.l+30,wv.r-24,wv.y,Math.min(190,wv.h*.56),11);go(rp.l+40,wv.y)}
 else{go(6,wv.y);wave(18,vw-64,wv.y,Math.min(104,wv.h*.8),15);go(vw-40,wv.y+8, vw-34,wv.b-6, vw-60,rp.t+34)}

 /* 電話と商談：受話器のコードで、2つの画面をつなぐ */
 const cl=R('.calls'),ph=R('#fphone'),tk=R('#ftalk');dark=[cl.t,cl.b];
 if(!n){lift();w(1.1);const x0=ph.x+ph.w*.2,x1=tk.x-tk.w*.2,g=tk.t-ph.b;go(x0,ph.b-20, x0+4,ph.b+g*.24, x0+46,ph.b+g*.44);coil(x0+70,ph.b+g*.46,x1-70,ph.b+g*.54,Math.max(6,Math.round((x1-x0-140)/42)),Math.min(17,g*.13));go(x1-46,ph.b+g*.56, x1-4,ph.b+g*.76, x1,tk.t+20)}

 /* 予約が入ってから次の日の朝まで：番号の順に、文字の行のように読む */
 const no=$$('.flow .no').map(R);lift();w(1.1);
 if(!n){go(no[0].r-6,no[0].y+3, (no[0].r+no[1].l)/2,no[0].y-5, no[1].x,no[1].y+3, (no[1].r+no[2].l)/2,no[1].y+6, no[2].x,no[2].y-2, (no[2].r+vw)/2,no[2].y-5, vw+30,no[2].y+8);
  lift();go(-30,no[3].y-10, no[3].l-14,no[3].y-3);lift();go(no[3].r-6,no[3].y+2, (no[3].r+no[4].l)/2,no[3].y+6, no[4].x,no[4].y-2, (no[4].r+no[5].l)/2,no[4].y-5, no[5].l+6,no[5].y+2)}
 else for(let i=0;i<5;i++){go(no[i].x,no[i].b-6, no[i].x+(i%2?3:-3),(no[i].b+no[i+1].t)/2);if(i==4)go(no[5].x,no[5].t+6)}

 /* 相談：例の紙から、書いてもらう枠へ。最後は名前の下 */
 const nt=R('#note1'),bk=R('#blank'),sg=R('#sign span');lift();w(1.1);
 if(!n){go(nt.r-60,nt.y+26, nt.r+30,nt.y+44, (nt.r+bk.l)/2+10,nt.y+30, bk.l-6,bk.y+16)}else{go(nt.x-30,nt.b-24, nt.x-34,nt.b+20, bk.l+60,bk.t-30, bk.l+6,bk.t+16)}
 mark('ask');w(1.25);const c=n?18:24;
 go(bk.l,bk.y+(n?6:24), bk.l+2,bk.b-c, bk.l+c,bk.b, bk.x,bk.b-4, bk.r-c,bk.b+1, bk.r,bk.b-c, bk.r-4,bk.y, bk.r+1,bk.t+c, bk.r-c,bk.t, bk.x,bk.t+4, bk.l+c+8,bk.t-3, bk.l-8,bk.t-9);
 lift();w(1.5);go(sg.r+(n?14:26),sg.b-2, sg.r-sg.w*.1,sg.b+(n?6:9), sg.x,sg.b+(n?6:9), sg.l+4,sg.b+(n?8:13));w(1.2);go(sg.l+2,sg.b+(n?15:23), sg.x,sg.b+(n?16:25), sg.r-sg.w*.04,sg.b+(n?14:20));mark('end');
}

/* 通り道を細かい点にし、太さと描く時期を決める */
function build(){
 vw=document.documentElement.clientWidth;vh=innerHeight;dpr=Math.min(devicePixelRatio||1,2);H=document.documentElement.scrollHeight;
 route();const q=Q.filter((p,i)=>!i||p.h||Math.hypot(p.x-Q[i-1].x,p.y-Q[i-1].y)>1.2||p.m&&(Q[i-1].m=p.m,0)),B=base();
 P=[];marks={};let l=0;const S=[0];
 const kn=(a,b)=>Math.max(1e-3,Math.sqrt(Math.hypot(a.x-b.x,a.y-b.y)));
 for(let i=0;i<q.length-1;i++){const b=q[i],c=q[i+1];if(c.h){S.push(l);P.push({x:c.x,y:c.y,l,w:c.w,o:c.o,h:1,k:S.length-1});continue}
  const a=i&&!b.h?q[i-1]:{x:2*b.x-c.x,y:2*b.y-c.y},e=q[i+2]&&!q[i+2].h?q[i+2]:{x:2*c.x-b.x,y:2*c.y-b.y};
  const t1=kn(a,b),t2=t1+kn(b,c),t3=t2+kn(c,e),N=Math.max(1,Math.ceil(Math.hypot(b.x-c.x,b.y-c.y)/2.8));
  for(let j=i?1:0;j<=N;j++){const t=t1+(t2-t1)*j/N,m=(p,q,s,u)=>({x:(p.x*(u-t)+q.x*(t-s))/(u-s),y:(p.y*(u-t)+q.y*(t-s))/(u-s)});
   const A1=m(a,b,0,t1),A2=m(b,c,t1,t2),A3=m(c,e,t2,t3),B1=m(A1,A2,0,t2),B2=m(A2,A3,t1,t3),p=m(B1,B2,t1,t2),z=P.at(-1);
   if(z)l+=Math.hypot(p.x-z.x,p.y-z.y);P.push({x:p.x,y:p.y,l,w:b.w+(c.w-b.w)*j/N,o:c.o&&b.o?1:0,k:S.length-1})}
  if(c.m)marks[c.m]=l}
 total=l;S.push(l);heroLen=marks.hero;
 const th=P.map((p,i)=>{let a=P[Math.max(0,i-2)],b=P[Math.min(P.length-1,i+2)];if(a.k!==p.k)a=p;if(b.k!==p.k)b=p;return Math.atan2(b.y-a.y,b.x-a.x)});
 const W=P.map((p,i)=>B*p.w*(.6+.6*Math.abs(Math.sin(th[i]+.62)))*(1+.14*noise(p.l))*Math.min(1,.22+(p.l-S[p.k])/70,.16+(S[p.k+1]-p.l)/90));
 P.forEach((p,i)=>{let s=0,c=0;for(let j=Math.max(0,i-9);j<=Math.min(P.length-1,i+9);j++)if(P[j].k===p.k){s+=W[j];c++}p.w=s/c;p.c=p.y>dark[0]&&p.y<dark[1]?1:0});
 pref=new Float64Array(P.length);let mx=0;const cap=H-vh-2;P.forEach((p,i)=>pref[i]=mx=Math.max(mx,p.l<heroLen?0:Math.min(cap,p.y-vh*.74)));
 tiles.flat().forEach(t=>t.c&&t.c.remove());const mk=o=>{const a=[];for(let k=0;k*T<H;k++)a.push({k,o,s:[],i:0});return a};tiles=[mk(0),mk(1)];
 for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],m=b.w+3,L=tiles[b.o];if(b.h)continue;for(let t=Math.max(0,Math.floor((Math.min(a.y,b.y)-m)/T));t<=Math.floor((Math.max(a.y,b.y)+m)/T)&&t<L.length;t++)L[t].s.push(i)}
 ticks.forEach(t=>t.d=0);prev=-1;
}
function paint(t,to){
 if(!t.c){const c=document.createElement('canvas');c.className='tile';const h=Math.min(T,H-t.k*T);c.width=Math.ceil(vw*dpr);c.height=Math.ceil(h*dpr);c.style.cssText=`left:0;top:${t.k*T}px;width:${vw}px;height:${h}px`;
  const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,-t.k*T*dpr);g.lineCap=g.lineJoin='round';t.c=c;t.g=g;t.i=0;$(t.o?'#ink1':'#ink0').append(c)}
 const g=t.g,S=t.s;let w=-1,k=-1,open=0,pi=-9;
 while(t.i<S.length&&S[t.i]<=to){const i=S[t.i++],a=P[i-1],b=P[i],q=Math.round(b.w*3)/3;if(q!==w||b.c!==k||i!==pi+1){if(open)g.stroke();g.beginPath();g.lineWidth=w=q;k=b.c;g.strokeStyle=k?YEL:INK;g.moveTo(a.x,a.y);open=1}g.lineTo(b.x,b.y);pi=i}
 if(open)g.stroke();
}
const find=(v,f)=>{let a=0,b=P.length-1;while(a<b){const m=(a+b+1)>>1;f(m)<=v?a=m:b=m-1}return a};
let D=0,prev=-1,ly=-1,stopped=still,t0=0,pt=0;const dot=$('#dot'),sign=$('#sign span');
function frame(now){
 requestAnimationFrame(frame);if(!P.length)return;const dt=Math.min(.05,(now-(pt||now))/1000);pt=now;t0=t0||now;const y=scrollY;
 if(stopped)D=total;else{const u=Math.min(1,(now-t0)/3600),intro=heroLen*(u*u*(3-2*u)*.6+u*.4),goal=y<4&&u<1?intro:Math.max(intro,P[find(y+1,m=>pref[m])].l);
  if(goal>D){const g=goal-D;D=y<4&&u<1?goal:D+Math.min(g,Math.max(700,g*3.6)*dt)}}
 if(D===prev&&y===ly){if(dot.style.opacity!=='0')dot.style.opacity=0;return}const mv=D!==prev;prev=D;ly=y;const to=find(D,m=>P[m].l);
 tiles.forEach(L=>L.forEach(t=>{const a=t.k*T;if(a+T>y-vh*.6&&a<y+vh*1.6)paint(t,to);else if(t.c){t.c.width=0;t.c.remove();t.c=null}}));
 if(mv){const p=P[to];dot.style.transform=`translate(${p.x}px,${p.y}px)`;dot.style.opacity=!mv||stopped||D>=total-2?0:1;dot.style.background=p.c?YEL:INK;dot.style.zIndex=p.o?6:0;ticks.forEach(t=>{if(!t.d&&marks[t.m]!==undefined&&D>=marks[t.m]){t.d=1;t.f()}})}
}
const line=window.__line={when:(m,f)=>ticks.push({m,f}),get stopped(){return stopped},set stopped(v){stopped=v;prev=-1},get D(){return D},get total(){return total},get marks(){return marks},get P(){return P},build};
let tm,key='';const now=()=>document.documentElement.clientWidth+'x'+document.documentElement.scrollHeight+'x'+(Math.abs(innerHeight-vh)>120?innerHeight:vh);
const again=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(now()!==key){build();key=now()}},160)};
Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,900))]).then(()=>{build();key=now();requestAnimationFrame(frame);new ResizeObserver(again).observe(document.body);addEventListener('resize',again);document.fonts.addEventListener('loadingdone',()=>{clearTimeout(tm);tm=setTimeout(()=>{build();key=now()},160)})});
})();
