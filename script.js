
const $=id=>document.getElementById(id);
const records=[{"salt":"I/yoacSIldLIxOzK5vOeow==","iv":"wOZu7bmYF7Pg+HLH","cipher":"trzgBLmO1IizW5NysR+U9nn3bkrmXd3GHmfKgH5lZ1G8sAwx3pYTWA1c/Rvp/GUIctjYH3t9mWXoPrMDRQ=="},{"salt":"SrsfAf8t01Gnf3vVTq9lFw==","iv":"HmX8bsDg90AJIgvt","cipher":"5hPi1Pzz+yZhJm3kC651mi3BY2kVcdX1OM/b+gzVGUWO2F0yjlD0c73702IAnlcANN5zcu3r0zT7e1iUPst7kDxsHg=="},{"salt":"ucD2u1VwYW4zJQ5w8EaPEA==","iv":"jBd9NBjI9+aPD/ex","cipher":"RbN1dAVr/94lM4emLo7ima4MPZPKsXwF++FOcnB//Ze6fKKRfhlFaFpVf+TsBejbzfbWt9uxYi5B7Z/4Nw=="},{"salt":"CtSH6ezKCpnopo6Y5wOtrQ==","iv":"My9RUWab6GL48Smd","cipher":"bNpfqe8X5TM/Azu0HICbyrYlA7Q+OkAk6Q6ptf2U/uhm29RGJtrUWfm9dyT/UybSiRW4sEWkc5TggvQfFVITjyw="},{"salt":"HsDMGghgSjn/svMob7RiqQ==","iv":"6U+ktQAuE1WYNtcF","cipher":"iSfOqVT9HXGkl24r1evREqw4FJyeoP04at6R1iHUx1i/UIwCxCxQQMrYB+WNlaq0ypAx16b8oTHFIh1E"}];
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const enc=new TextEncoder(),dec=new TextDecoder();
async function api(action,{code}){if(!globalThis.crypto?.subtle)throw Error('Buka website dengan Chrome modern atau melalui HTTPS.');code=code.trim().toUpperCase();if(!/^[A-Z0-9]{5,32}$/.test(code))throw Error('Kode akses salah atau tidak ditemukan.');const raw=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveKey']);const found=await Promise.all(records.map(async r=>{try{const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(r.salt),iterations:120000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['decrypt']);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(r.iv)},k,bytes(r.cipher))));}catch{return null}}));const result=found.find(Boolean);if(!result)throw Error('Kode akses salah atau tidak ditemukan.');return result;}
function msg(el,text){el.textContent=text;}
function busy(form,val){$('checkButton').disabled=val;$('checkButton').textContent=val?'Mengecek…':'Cek hasil';}
function resultPhoto(value){const im=$('resultPhoto');im.hidden=!value;if(value)im.src=value;else im.removeAttribute('src');}
let revealVersion=0, celebrationTimer=null, celebrationEnd=null;
// External audio files: opening and result tracks loop until the next scene. No music controls.
const trackData={"start":"./musik-pembukaan.mp3","pass":"./musik-lulus.mp3","fail":"./musik-belum-lulus.mp3"};
const trackSeconds={start:143,pass:30,fail:57};
const audioBuffers={};
let musicContext=null,openingSource=null,openingGain=null,resultSource=null,resultGain=null,openingToken=0,musicToken=0;
function unlockMusic(){
 try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return Promise.resolve(false);if(!musicContext||musicContext.state==='closed')musicContext=new Audio();return musicContext.resume().then(()=>musicContext.state==='running',()=>false)}catch{return Promise.resolve(false)}
}
function loadTrack(kind){
 if(!musicContext)return Promise.resolve(null);
 if(!audioBuffers[kind])audioBuffers[kind]=fetch(trackData[kind]).then(response=>{if(!response.ok)throw Error('Audio HTTP '+response.status);return response.arrayBuffer()}).then(data=>musicContext.decodeAudioData(data)).catch(err=>{delete audioBuffers[kind];console.warn('Audio unavailable:',kind,err);return null});
 return audioBuffers[kind];
}
function stopOpening(fade=0){
 openingToken++;const src=openingSource,g=openingGain;openingSource=null;openingGain=null;
 if(!src)return;try{const now=musicContext.currentTime;if(fade&&g){g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(g.gain.value,now);g.gain.linearRampToValueAtTime(0,now+fade);}src.stop(now+fade)}catch{}
}
function stopMusic(){musicToken++;const src=resultSource;resultSource=null;resultGain=null;if(src){try{src.stop()}catch{}}}
async function playOpening(unlocked){
 stopOpening();const token=openingToken;
 if(!(await unlocked)||token!==openingToken)return;
 const buffer=await loadTrack('start');if(!buffer||token!==openingToken)return;
 try{const ctx=musicContext,src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;src.loop=true;src.loopStart=0;src.loopEnd=Math.min(buffer.duration,trackSeconds.start);gain.gain.value=.62;src.connect(gain);gain.connect(ctx.destination);openingSource=src;openingGain=gain;src.onended=()=>{src.disconnect();gain.disconnect();if(openingSource===src){openingSource=null;openingGain=null}};src.start(0);}catch(err){console.warn('Opening music:',err)}
}
async function playMusic(unlocked,version,kind){
 stopMusic();const token=musicToken;
 if(!(await unlocked)||token!==musicToken||version!==revealVersion)return;
 const buffer=await loadTrack(kind);if(!buffer||token!==musicToken||version!==revealVersion||$('result').hidden||!['transition','result'].includes(document.body.dataset.stage))return;
 try{const ctx=musicContext,src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;src.loop=true;src.loopStart=0;src.loopEnd=Math.min(buffer.duration,trackSeconds[kind]);gain.gain.value=.86;src.connect(gain);gain.connect(ctx.destination);resultSource=src;resultGain=gain;src.onended=()=>{src.disconnect();gain.disconnect();if(resultSource===src){resultSource=null;resultGain=null}};src.start(0);}catch(err){console.warn('Result music:',err)}
}

function stopCelebration(){clearInterval(celebrationTimer);clearTimeout(celebrationEnd);celebrationTimer=null;celebrationEnd=null;$('confettiLayer').replaceChildren()}
function cancelReveal(){stopMusic();resultPhoto('');revealVersion++;$('revealOverlay').hidden=true;$('transitionScreen').hidden=true;stopCelebration();busy($('checkForm'),false)}

function stage(next){document.documentElement.dataset.stage=next;document.body.dataset.stage=next; $('publicView').hidden=next!=='entry';$('welcomeActions').hidden=next!=='welcome';$('revealOverlay').hidden=next!=='countdown'&&next!=='transition';$('transitionScreen').hidden=next!=='transition';$('result').hidden=next!=='result'&&next!=='transition';$('result').inert=next==='transition';if(next==='transition')$('result').setAttribute('aria-hidden','true');else $('result').removeAttribute('aria-hidden');window.scrollTo(0,0);if(next==='result'||next==='transition'){ $('result').scrollTop=0; $('result').scrollLeft=0; fitResult(); } if(typeof updateFsWakeButton==='function')updateFsWakeButton(); }
function fitResult(){const screen=$('result'),content=screen.querySelector('.result-content');if(screen.hidden)return;content.style.setProperty('--result-fit','1');const st=getComputedStyle(screen),w=screen.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight),h=screen.clientHeight-parseFloat(st.paddingTop)-parseFloat(st.paddingBottom);const cw=content.offsetWidth,ch=content.offsetHeight;if(w>0&&h>0&&cw>0&&ch>0){const f=Math.min(1,w/cw,h/ch);content.style.setProperty('--result-fit',String(Math.max(.1,f)));}screen.scrollTop=0;screen.scrollLeft=0;}
window.addEventListener('resize',fitResult);document.addEventListener('fullscreenchange',fitResult);window.visualViewport?.addEventListener('resize',fitResult);$('resultPhoto').addEventListener('load',fitResult);
function enterFullscreen(){try{const root=document.documentElement;if(document.fullscreenElement||document.webkitFullscreenElement)return;const f=root.requestFullscreen||root.webkitRequestFullscreen;if(f){const promise=f.call(root);if(promise?.catch)promise.catch(()=>{});}}catch{}}
let navigating=false;
function navImpact(kind){try{const ctx=musicContext;if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime+.02, soft=kind==='return';
 const bus=ctx.createGain(),lim=ctx.createDynamicsCompressor();bus.gain.value=soft?.32:.56;lim.threshold.value=-13;lim.ratio.value=5;bus.connect(lim);lim.connect(ctx.destination);
 function tone(from,to,vol,offset,dur,type='sine',attack=.035){const o=ctx.createOscillator(),g=ctx.createGain(),at=t+offset;o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+dur*.8);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+dur);o.connect(g);g.connect(bus);o.start(at);o.stop(at+dur+.03);o.onended=()=>{o.disconnect();g.disconnect()};}
 if(!soft){tone(105,34,.8,0,1.25,'sine',.025);tone(175,48,.36,.04,.8,'triangle');tone(85,32,.48,.72,1.2);const len=Math.floor(ctx.sampleRate*1.45),buf=ctx.createBuffer(1,len,ctx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,1.8);const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=buf;f.type='lowpass';f.frequency.setValueAtTime(3400,t);f.frequency.exponentialRampToValueAtTime(180,t+1.35);g.gain.setValueAtTime(.24,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);n.connect(f);f.connect(g);g.connect(bus);n.start(t);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect()};}
 const notes=soft?[392,493.88,587.33,783.99]:[261.63,392,523.25,659.25,783.99,1046.5];notes.forEach((f,i)=>{tone(f,f,.10,soft?.16+i*.14:.28+i*.13,soft?1.25:1.6,'sine',.09);tone(f*2,f*2,.025,soft?.16+i*.14:.28+i*.13,.8,'triangle',.055)});
 setTimeout(()=>{try{bus.disconnect();lim.disconnect()}catch{}},3800);
}catch{}}
function fillNavSparks(kind){const layer=$('navSparks');layer.replaceChildren();const count=kind==='start'?48:30,colors=['#fff1bb','#75e7fa','#f9b969','#b6bbff','#ffffff'];for(let i=0;i<count;i++){const el=document.createElement('i'),angle=i*2.399963,r=(.35+(i%11)/15)*Math.max(innerWidth,innerHeight);el.className='nav-spark';el.style.cssText=`--dx:${Math.cos(angle)*r}px;--dy:${Math.sin(angle)*r}px;--sx:${Math.cos(angle)*r*.6}px;--sy:${Math.sin(angle)*r*.6}px;--size:${2+i%5}px;--delay:${.15+(i%9)*.075}s;--c:${colors[i%colors.length]}`;layer.append(el)}}
async function navigateLogin(kind,unlocked){
 if(navigating)return;navigating=true;
 const veil=$('navTransition'),main=document.querySelector('main.land'),header=document.querySelector('header'),result=$('result');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const duration=reduced?250:kind==='start'?3000:3500, midpoint=reduced?125:kind==='start'?2300:2250;
 document.activeElement?.blur();document.documentElement.classList.add('navigating');document.body.classList.add('navigating');
 main.inert=true;header.inert=true;result.inert=true;
 if(kind==='return'){stopMusic();stopCelebration();playOpening(unlocked);}
 veil.dataset.kind=kind;veil.dataset.phase='show';if(!reduced)fillNavSparks(kind);veil.hidden=false;
 if(!reduced)Promise.resolve(unlocked).then(ok=>{if(ok&&navigating&&veil.dataset.kind===kind)navImpact(kind)});
 try{await delay(midpoint);if(kind==='return'){cancelReveal();$('code').value='';$('code').type='password';$('toggle').setAttribute('aria-pressed','false');$('toggle').setAttribute('aria-label','Tampilkan kode');msg($('checkError'),'');}stage('entry');result.inert=true;document.body.style.setProperty('--login-fade',(duration-midpoint)+'ms');document.body.classList.add('nav-login-reveal');veil.dataset.phase='exit';await delay(duration-midpoint);}
 finally{veil.hidden=true;delete veil.dataset.kind;delete veil.dataset.phase;document.body.classList.remove('nav-login-reveal');document.body.style.removeProperty('--login-fade');document.documentElement.classList.remove('navigating');document.body.classList.remove('navigating');main.inert=false;header.inert=false;result.inert=false;navigating=false;}
}
// Never request fullscreen from START: browser chrome must settle before animation.
const fsCheck=$('fullscreenCheck'),fsStart=$('startButton'),fsStatus=$('fullscreenStatus');
const FS_PREF_KEY='genre_natuna_fullscreen_pref_v2';
let fsReady=false,fsPending=false,fsSettleTimer=0,fsRequestTimer=0;
let fsWanted=(()=>{try{return localStorage.getItem(FS_PREF_KEY)==='1'}catch{return false}})();
const isFullscreen=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement||document.webkitIsFullScreen);
function saveFsWanted(v){fsWanted=!!v;try{localStorage.setItem(FS_PREF_KEY,fsWanted?'1':'0')}catch{}}
function ensureFsButton(){let btn=$('resumeFullscreenButton');if(btn)return btn;btn=document.createElement('button');btn.id='resumeFullscreenButton';btn.type='button';btn.hidden=true;btn.textContent='Aktifkan lagi layar penuh';btn.setAttribute('aria-live','polite');btn.addEventListener('click',()=>{if(navigating||fsPending)return;requestFullscreenNow(true);});document.body.append(btn);return btn;}
function updateFsWakeButton(){const btn=ensureFsButton();const shouldShow=fsWanted&&!isFullscreen()&&!navigating;btn.hidden=!shouldShow;if(shouldShow){btn.textContent=document.body.dataset.stage==='welcome'?'Aktifkan lagi layar penuh':'Masuk layar penuh lagi';}}
function fsMessage(message,error=false){fsStatus.textContent=message;fsStatus.dataset.error=String(error);updateFsWakeButton();}
function fsReset(message='Aktifkan layar penuh untuk membuka tombol START.',error=false,preserveChoice=fsWanted){clearTimeout(fsSettleTimer);clearTimeout(fsRequestTimer);fsReady=false;fsPending=false;fsCheck.checked=!!preserveChoice;fsCheck.disabled=false;fsStart.disabled=true;fsMessage(message,error);}
function settleFullscreen(){
 if(document.body.dataset.stage!=='welcome'||navigating){updateFsWakeButton();return;}
 clearTimeout(fsSettleTimer);
 if(!isFullscreen()){if(!fsPending)fsReset(fsWanted?'Layar penuh terlepas. Ketuk layar atau tombol di bawah untuk mengaktifkan lagi.':'Aktifkan layar penuh untuk membuka tombol START.',false,fsWanted);return;}
 clearTimeout(fsRequestTimer);fsPending=false;fsReady=false;fsCheck.checked=true;fsCheck.disabled=true;fsStart.disabled=true;fsMessage('Menyesuaikan tampilan layar penuh…');
 fsSettleTimer=setTimeout(()=>{if(!isFullscreen()){fsReset(fsWanted?'Layar penuh terlepas. Ketuk layar atau tombol di bawah untuk mengaktifkan lagi.':'Aktifkan layar penuh untuk membuka tombol START.',false,fsWanted);return;}saveFsWanted(true);fsReady=true;fsCheck.disabled=false;fsStart.disabled=false;fsMessage('✓ Layar penuh aktif. Kamu bisa menekan START.');},650);
}
function fullscreenFailure(){if(isFullscreen()){settleFullscreen();return;}fsReset('Layar penuh belum aktif. Setelah HP mati atau browser ditutup, Android/Chrome biasanya perlu satu ketukan lagi untuk masuk layar penuh.',true,true);}
function requestFullscreenNow(fromUserGesture=false){
 const root=document.documentElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
 if(!request){fullscreenFailure();return Promise.resolve(false);}
 saveFsWanted(true);
 fsPending=true;fsReady=false;fsCheck.checked=true;fsCheck.disabled=true;fsStart.disabled=true;fsMessage(fromUserGesture?'Mengaktifkan lagi layar penuh…':'Mengaktifkan layar penuh…');
 clearTimeout(fsRequestTimer);fsRequestTimer=setTimeout(fullscreenFailure,4000);
 try{const result=request.call(root);return Promise.resolve(result).then(()=>{if(isFullscreen())settleFullscreen();updateFsWakeButton();return isFullscreen();}).catch(err=>{fullscreenFailure();updateFsWakeButton();return false;});}catch{fullscreenFailure();updateFsWakeButton();return Promise.resolve(false);}
}
fsCheck.addEventListener('change',()=>{
 if(navigating)return;
 if(fsCheck.checked){saveFsWanted(true);unlockMusic().then(ok=>{if(ok){loadTrack('start');loadTrack('pass');loadTrack('fail');}});}
 if(!fsCheck.checked){saveFsWanted(false);fsReady=false;fsStart.disabled=true;clearTimeout(fsSettleTimer);if(isFullscreen()){try{const exit=document.exitFullscreen||document.webkitExitFullscreen||document.webkitCancelFullScreen;const result=exit?.call(document);Promise.resolve(result).then(()=>{if(isFullscreen())settleFullscreen();else fsReset('Aktifkan layar penuh untuk membuka tombol START.',false,false);}).catch(()=>settleFullscreen());}catch{settleFullscreen();}}else fsReset('Aktifkan layar penuh untuk membuka tombol START.',false,false);return;}
 if(isFullscreen()){settleFullscreen();return;}
 requestFullscreenNow(false);
});
function fullscreenChanged(){if(isFullscreen()){saveFsWanted(true);if(document.body.dataset.stage==='welcome'&&!navigating)settleFullscreen();else updateFsWakeButton();return;}if(document.body.dataset.stage==='welcome'&&!navigating)fsReset(fsWanted?'Layar penuh terlepas. Ketuk layar atau tombol di bawah untuk mengaktifkan lagi.':'Aktifkan layar penuh untuk membuka tombol START.',false,fsWanted);else updateFsWakeButton();}
document.addEventListener('fullscreenchange',fullscreenChanged);document.addEventListener('webkitfullscreenchange',fullscreenChanged);
document.addEventListener('fullscreenerror',()=>{if(fsPending)fullscreenFailure();});document.addEventListener('webkitfullscreenerror',()=>{if(fsPending)fullscreenFailure();});
window.addEventListener('resize',()=>{if(document.body.dataset.stage==='welcome'&&isFullscreen()&&!navigating)settleFullscreen();else updateFsWakeButton();});
window.visualViewport?.addEventListener('resize',()=>{if(document.body.dataset.stage==='welcome'&&isFullscreen()&&!navigating)settleFullscreen();else updateFsWakeButton();});
function restoreFullscreenPrompt(){if(fsWanted&&!isFullscreen()){if(document.body.dataset.stage==='welcome'&&!navigating){fsCheck.checked=true;fsStart.disabled=true;fsMessage('Layar penuh terlepas setelah HP dimatikan atau layar terkunci. Ketuk layar atau tombol di bawah untuk mengaktifkan lagi.');}updateFsWakeButton();}else updateFsWakeButton();}
window.addEventListener('pageshow',()=>setTimeout(restoreFullscreenPrompt,120));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(restoreFullscreenPrompt,120);});
document.addEventListener('pointerdown',e=>{if(!fsWanted||isFullscreen()||fsPending||navigating||document.visibilityState!=='visible')return;const button=ensureFsButton();if(e.target===button)return;requestFullscreenNow(true);},{passive:true});
fsStart.onclick=()=>{if(navigating||!fsReady||!isFullscreen())return;const unlocked=unlockMusic();playOpening(unlocked);navigateLogin('start',unlocked);};
function clockTick(n){try{const ctx=musicContext;if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.setValueAtTime(n%2?760:1040,t);osc.frequency.exponentialRampToValueAtTime(190,t+.055);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.24,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+.095);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.10);osc.onended=()=>{osc.disconnect();gain.disconnect()};}catch{}}

const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
$('clockLogo').src=document.querySelector('.transition-logo').src;
$('navLogo').src=$('clockLogo').src;
let typingBase=0, keyboardScrollTimer;
function updateKeyboardSpace(){
 if(document.body.dataset.stage!=='entry'||document.activeElement!==$('code'))return;
 const vv=window.visualViewport, visible=vv?vv.height:innerHeight;
 const gap=Math.max(0,typingBase-visible);
 document.body.classList.add('typing');
 document.body.style.setProperty('--keyboard-space',Math.max(150,gap+42)+'px');
 clearTimeout(keyboardScrollTimer);
 keyboardScrollTimer=setTimeout(()=>{if(document.activeElement!==$('code')||document.body.dataset.stage!=='entry')return;const row=$('code').closest('.row');const rect=row.getBoundingClientRect();const bottom=vv?vv.offsetTop+vv.height:innerHeight;if(rect.bottom>bottom-22||rect.top<(vv?.offsetTop||0)+12)row.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});},90);
}
$('code').addEventListener('focus',()=>{typingBase=Math.max(innerHeight,window.visualViewport?.height||0);updateKeyboardSpace()});
$('code').addEventListener('blur',()=>{clearTimeout(keyboardScrollTimer);document.body.classList.remove('typing');document.body.style.removeProperty('--keyboard-space')});
window.visualViewport?.addEventListener('resize',updateKeyboardSpace);window.addEventListener('resize',updateKeyboardSpace);
function prepareGrandResult(unlocked,version){
 const layer=$('resultSparks');layer.replaceChildren();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const colors=['#fff0bb','#8ce7ff','#ffe1a1','#c7b8ff','#ffffff'];
 for(let i=0;i<42;i++){const el=document.createElement('i'),angle=i*2.399963,r=(.28+(i%11)/14)*Math.max(innerWidth,innerHeight);el.className='nav-spark';el.style.cssText=`--dx:${Math.cos(angle)*r}px;--dy:${Math.sin(angle)*r}px;--delay:${.1+(i%9)*.1}s;--size:${2+i%4}px;--c:${colors[i%colors.length]};background:${colors[i%colors.length]}`;layer.append(el);}
 Promise.resolve(unlocked).then(ok=>{if(ok&&version===revealVersion&&document.body.dataset.stage==='transition')navImpact('start');});
}
async function countdown(version){
 const ring=document.querySelector('.clock-ring'),num=$('revealNumber');
 ring.classList.remove('zero');ring.style.setProperty('--progress','0%');$('countFill').style.width='0%';num.textContent='10';
 stage('countdown');const start=performance.now();
 for(let n=10;n>=0;n--){
  if(version!==revealVersion)return false;
  num.textContent=String(n);num.classList.remove('tick');void num.offsetWidth;num.classList.add('tick');
  const progress=(10-n)*10+'%';ring.style.setProperty('--progress',progress);$('countFill').style.width=progress;
  if(n===0){ring.classList.add('zero');clockTick(0);await delay(450);break;}
  clockTick(n);await delay(Math.max(0,start+(11-n)*1000-performance.now()));
 }
 return version===revealVersion;
}
function burst(){const layer=$('confettiLayer'), colors=['#ff5178','#ffcf45','#2dbd85','#50b7ff','#b47aff','#ff8a3d','#f0f4ff'];for(let i=0;i<54;i++){const el=document.createElement('i'), side=i%2===0;el.className='confetti-piece';const dx=(side?1:-1)*(35+Math.random()*innerWidth*.55),dy=-(65+Math.random()*innerHeight*.45),spin=(Math.random()-.5)*900;const vals={'--x':side?'2%':'98%','--y':'70%','--w':(5+Math.random()*6)+'px','--h':(9+Math.random()*13)+'px','--c':colors[i%colors.length],'--dx':dx+'px','--dy':dy+'px','--endx':dx*1.18+'px','--endy':innerHeight*.45+'px','--spin':spin+'deg','--endspin':spin*2+'deg','--duration':(1.9+Math.random()*.65)+'s'};for(const [k,v] of Object.entries(vals))el.style.setProperty(k,v);el.addEventListener('animationend',()=>el.remove(),{once:true});layer.append(el)}}
function celebrate(){stopCelebration();if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;burst();celebrationTimer=setInterval(burst,1350);celebrationEnd=setTimeout(()=>{clearInterval(celebrationTimer);celebrationTimer=null;celebrationEnd=setTimeout(stopCelebration,2700)},8100)}
$('checkForm').addEventListener('submit',async e=>{e.preventDefault();$('code').blur();const unlocked=unlockMusic();cancelReveal();const version=revealVersion;$('result').hidden=true;msg($('checkError'),'');busy(e.currentTarget,true);try{const r=await api('check',{code:$('code').value.trim()});if(version!==revealVersion)return;const p=r.status==='LULUS',pending=r.status==='PENDING';if(!pending){loadTrack(p?'pass':'fail');if(!(await countdown(version)))return;stopOpening();}else{stopOpening(.3);}if(version!==revealVersion)return;resultPhoto(p?r.photo||'':'');$('result').className='result-screen center'+(p?'':' fail')+(pending?'':' seamless-result');$('mark').textContent=p?'✓':pending?'…':'×';$('resultTitle').textContent=p?'SELAMAT, KAMU LULUS!':pending?'HASIL BELUM DIUMUMKAN':'MOHON MAAF, KAMU BELUM LULUS';$('code').value='';$('resultName').textContent=r.name;$('resultText').textContent=p?'Kamu dinyatakan lulus seleksi Pemilihan Duta GenRe Kabupaten Natuna 2027. Jadilah remaja berencana, berkarakter, dan inspiratif!':pending?'Silakan periksa kembali sesuai informasi panitia.':'Terima kasih telah berpartisipasi. Perjalananmu tidak berhenti di sini. Terus berkarya dan tetap semangat, Salam GenRe!';$('resultNote').textContent=pending?'':r.note||'';$('printButton').hidden=!p;if(!pending){$('transitionScreen').dataset.outcome=p?'pass':'fail';document.documentElement.dataset.outcome=p?'pass':'fail';document.body.dataset.outcome=p?'pass':'fail';stage('transition');prepareGrandResult(unlocked,version);await delay(650);if(version!==revealVersion)return;$('revealOverlay').hidden=true;await delay(1850);if(version!==revealVersion)return;/* 2.5s into reveal: red/green tint is now visible. */playMusic(unlocked,version,p?'pass':'fail');await delay(2100);if(version!==revealVersion)return;}stage('result');$('resultTitle').focus({preventScroll:true});if(p)celebrate();}catch(e){if(version===revealVersion){stage('entry');msg($('checkError'),e.message)}}finally{if(version===revealVersion){$('revealOverlay').hidden=true;busy($('checkForm'),false)}}});
function prepareCertificate(){const ready=document.body.dataset.stage==='result'&&!$('result').hidden&&!$('printButton').hidden&&$('mark').textContent==='✓';document.body.classList.toggle('print-certificate',ready);if(!ready)return false;$('certName').textContent=$('resultName').textContent;$('certNote').textContent=$('resultNote').textContent;const src=$('resultPhoto'),dest=$('certPhoto');dest.hidden=src.hidden;if(!src.hidden)dest.src=src.src;else dest.removeAttribute('src');return true;}
window.addEventListener('beforeprint',prepareCertificate);window.addEventListener('afterprint',()=>document.body.classList.remove('print-certificate'));
$('printButton').onclick=()=>{if(prepareCertificate()){stopCelebration();window.print()}};$('code').oninput=()=>{cancelReveal();$('result').hidden=true;msg($('checkError'),'')};window.addEventListener('pagehide',()=>{stopOpening();cancelReveal()});

$('toggle').onclick=()=>{const visible=$('code').type==='password';$('code').type=visible?'text':'password';$('toggle').setAttribute('aria-pressed',String(visible));$('toggle').setAttribute('aria-label',visible?'Sembunyikan kode':'Tampilkan kode');};
$('again').onclick=()=>navigateLogin('return',unlockMusic());stage('welcome');ensureFsButton();if(isFullscreen())settleFullscreen();else restoreFullscreenPrompt();
