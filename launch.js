/* GLORIOUS public web shell. No tracking, account or third-party requests. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id),gate=$('launch-gate'),btn=$('launch-button'),detail=$('launch-detail'),
  rotate=$('rotate-gate'),errorPanel=$('web-error'),errorText=$('web-error-text');
  let started=false,play=null,portraitAllowed=false,ready=false;
  const touch=()=>navigator.maxTouchPoints>0&&(matchMedia('(pointer: coarse)').matches||/iPhone|iPad|Android/i.test(navigator.userAgent||''));
  const orientationBlocked=()=>started&&touch()&&!portraitAllowed&&matchMedia('(orientation: portrait)').matches;
  function layout(){rotate.classList.toggle('show',orientationBlocked());}
  document.getElementById('portrait-continue').addEventListener('click',()=>{portraitAllowed=true;layout();});
  addEventListener('resize',layout);addEventListener('orientationchange',()=>{if(!matchMedia('(orientation: portrait)').matches)portraitAllowed=false;layout();});
  function error(message){
    errorText.textContent=message;
    errorPanel.hidden=false;
    if(!started){detail.textContent=message;btn.disabled=true;btn.textContent='UNABLE TO START';}
  }
  $('web-retry').addEventListener('click',()=>location.reload());
  function begin(){
    if(!ready||started||!play)return;
    started=true;
    try{play();gate.hidden=true;document.body.classList.remove('booting');layout();}
    catch(e){started=false;error('The game could not start. Reload this page in Safari or Chrome.');console.error(e);}
  }
  btn.addEventListener('click',begin);
  window.GloriousLaunch={
    ready(fn){if(started||location.protocol==='file:')return;play=fn;ready=true;btn.disabled=false;btn.textContent='TAP TO PLAY';detail.textContent=touch()?'Ready. Turn sideways for the full arena.':'Ready. Press Play to start.';errorPanel.hidden=true;},
    error,orientationBlocked
  };
  addEventListener('error',e=>{
    if(!started&&(e.error||e.target?.tagName==='SCRIPT'))error('Game files did not load. Open the published website and check your connection.');
    else if(started&&e.error)error('The game encountered an error. Please reload.');
  },true);
  window.setTimeout(()=>{if(!ready&&!started)error('Loading timed out. Check your connection or open the web address in Safari.');},35000);
  if('serviceWorker' in navigator&&location.protocol==='https:'){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  }
  if(location.protocol==='file:')error('This web edition needs a hosted URL. Open the published GitHub Pages address, not a downloaded HTML preview.');
})();
