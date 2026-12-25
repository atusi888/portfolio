{
const D={docs:["写真で書類","一番上の「山口 千鶴 様」を押し、数量を直して「書類を作り直す」。","docs/index.html"],check:["提出確認","「報告書の取り込み」から4件を足すと、未提出の人数が減ります。","check/index.html"],nippo:["話すだけで日報","「直す」で文を直して保存し、「上長へ提出」。右の画面に届きます。","nippo/index.html"],research:["ブラウザで調べる","右の「確認待ち」で「保存する」を押すと、表とグラフが変わります。","research/app/index.html"],phone:["電話の小さな窓","「つながった」や「留守電」を押すと、記録が残って次の方に進みます。","phone/index.html"],talk:["商談のメモ","「商談のあとの仕事を作る」を押し、上のタブを切り替えます。","talk/index.html"],booking:["予約アプリ","予約を1件入れてから、上の「管理画面」に切り替えます。","booking/app/index.html"],studio:["予約アプリができるまで","「スマホ」や「お客様と受付」で、完成した画面を見比べられます。","booking/studio/index.html"],lp:["見積AIの紹介ページ","「資料をもらう」からフォームへ。どこにも送信されません。","lp/index.html"],farm:["農園のホームページ","旬のカレンダーの下で、収穫体験の申し込みを試せます。","farm/index.html"],game:["まるばつゲーム","強さは3段。マスを押すと始まります。","game/index.html"]};
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],v=$("#v"),vs=$("#vs"),still=matchMedia("(prefers-reduced-motion:reduce)").matches,small=matchMedia("(max-width:899px)");let cur="",from=null,halt=still;
/* 見本を開く */
const load=()=>{const f=document.createElement("iframe");f.title=D[cur][0];f.onload=()=>f.classList.add("on");f.src=D[cur][2];vs.replaceChildren(f)};
const put=()=>{const n=location.hash.slice(1);if(D[n]){if(cur==n)return;const s=from||$(`.shot[data-open="${n}"]`);cur=n;$("#vt").textContent=D[n][0];$("#vh").textContent=D[n][1];const p=s?.querySelector("video")?.poster;vs.style.backgroundImage=p?`url("${p}")`:"";
  const go=()=>{if(s)s.style.viewTransitionName="";vs.style.viewTransitionName="demo";if(!v.open)v.showModal();load()};
  vs.style.viewTransitionName="none";if(document.startViewTransition&&!still&&s&&from!==null){s.style.viewTransitionName="demo";document.startViewTransition(go)}else go();from=null;play()}
 else if(v.open){cur="";vs.replaceChildren();v.close();play()}
 if(n=="movie"||n=="tate")location.replace("#anime");if(n=="systems")location.replace("#auto")};
addEventListener("click",e=>{const b=e.target.closest("[data-open]");if(!b)return;const n=b.dataset.open;from=b.matches(".shot")?b:b.closest("section,header")?.querySelector(`.shot[data-open="${n}"]`)||null;if(location.hash=="#"+n)put();else location.hash=n});
const shut=()=>{const k=scrollY;history.pushState("",document.title,location.pathname+location.search);put();scrollTo({top:k,behavior:"instant"})};
$("#vx").onclick=shut;v.addEventListener("cancel",e=>{e.preventDefault();shut()});
$("#vr").onclick=()=>{const f=vs.firstElementChild;if(!f)return;if(cur=="lp"||cur=="studio")load();else f.contentWindow.postMessage("sample-reset","*")};
addEventListener("hashchange",put);addEventListener("popstate",put);
/* 録画：近づいたら読み込み、見えている間だけ動かす */
const vis=new Set(),src=e=>small.matches&&e.dataset.sp||e.dataset.src;
let hold=false;const play=()=>vis.forEach(e=>{const a=e.id=="av";if(v.open||a&&hold||halt&&!(a&&!e.muted))e.pause();else e.play().catch(()=>{})});
/* 読み込みに失敗した動画は、少し待って自分で読み直す（5回まで） */
const again=e=>{const n=+(e.dataset.n||0);if(!e.getAttribute("src")||n>4)return;e.dataset.n=n+1;setTimeout(()=>{e.src=src(e)+"&n="+(n+1);if(vis.has(e))play()},400*2**n)};
const near=new IntersectionObserver(a=>a.forEach(({target:e,isIntersecting:i})=>{if(!i)return;near.unobserve(e);e.src=e.tagName=="IFRAME"?e.dataset.src:src(e);if(vis.has(e))play()}),{rootMargin:"900px 0px"});
const see=new IntersectionObserver(a=>a.forEach(({target:e,isIntersecting:i})=>{if(i){vis.add(e);play()}else{vis.delete(e);e.pause()}}),{threshold:.2});
$$("video[data-src]").forEach(e=>{if(small.matches&&e.dataset.sp)e.poster=e.dataset.sp.replace("mp4","jpg");near.observe(e);see.observe(e);e.addEventListener("error",()=>again(e))});$$("iframe[data-src]").forEach(e=>near.observe(e));
/* アニメ：ボタンの字は、本当に動いているか・音が出ているかを見てから変える。絵を押しても再生・一時停止できる */
const av=$("#av"),sn=$("#snd"),pl=$("#pl"),say=()=>{const w=!av.muted&&!hold&&av.readyState<3;sn.textContent=av.error&&+av.dataset.n>4?"もう一度読み込む":av.muted?"音を出して見る":hold?"続きを見る":w?"読み込んでいます":"音を消す";pl.classList.toggle("on",av.paused&&!w);pl.setAttribute("aria-label",av.muted||av.paused?"アニメを音つきで再生する":"アニメを一時停止する")};
const start=()=>{const z=av.muted;hold=false;av.muted=false;if(av.error){if(+av.dataset.n>4){av.dataset.n=0;again(av)}}else{if(z)av.currentTime=0;av.play().catch(()=>{})}say()};
sn.onclick=()=>{if(av.muted||hold||av.error)start();else{av.muted=true;if(halt)av.pause();say()}};pl.onclick=()=>{if(av.muted||av.paused)start();else{hold=true;av.pause();say()}};
["play","playing","pause","canplay","volumechange","error"].forEach(t=>av.addEventListener(t,say));say();
/* 困っている事の一覧：選んだ行の画面を右に出す */
const R={phone_r:"1170/1402",talk_r:"1170/1360",check_r:"1170/1380",research_r:"1170/1380",lp_r:"1170/1380",booking_p:"1170/1464"},rows=$$("#rows button"),lv=$("#lookv"),lb=$("#lookb");let li=0,tm;
const pick=i=>{if(small.matches||i==li&&rows[i].parentNode.className)return;li=i;rows.forEach((b,j)=>b.parentNode.className=i==j?"on":"");const n=rows[i].dataset.v;lb.dataset.open=rows[i].dataset.open;lb.style.aspectRatio=R[n]||"1170/1440";lv.poster=`v/${n}.jpg?v=1225i`;lv.dataset.src=`v/${n}.mp4?v=1225i`;if(lv.src||lv.currentSrc){lv.dataset.n=0;lv.src=lv.dataset.src;play()}};
rows.forEach((b,i)=>{b.addEventListener("pointerenter",e=>{if(e.pointerType=="mouse"){clearTimeout(tm);tm=setTimeout(()=>pick(i),70)}});b.addEventListener("focus",()=>pick(i))});pick(0);
/* 上の帯・動きを止める・蛍光ペン */
new IntersectionObserver(e=>$("#bar").classList.toggle("on",!e[0].isIntersecting),{rootMargin:"-64px 0px 0px"}).observe($(".lead"));
const st=$("#stop");if(still)st.remove();else st.onclick=()=>{halt=!halt;st.setAttribute("aria-pressed",halt);st.setAttribute("aria-label",halt?"動きを再開する":"動きを止める");document.documentElement.classList.toggle("still",halt);__line.stopped=halt;play()};
document.fonts.ready.then(()=>$(".stage").classList.add("go"));
put();
}
