(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const input = $('phrase'), enter = $('submit'), status = $('status');
  const scope='lyzj.23.session.';
  const file = location.pathname.split('/').pop();
  const page = !file || file==='index.html' ? 'viewer.html' : file;
  const slot=scope+'key';
  function message(text, error=false) {
    status.className = error ? 'error':'';
    status.textContent=text;
  }
  async function openPage(pw,cached) {
    if(enter.disabled) return;
    if(!window.crypto?.subtle || typeof DecompressionStream!=='function'){
      message('请用新版 Edge 或 Chrome，通过 HTTPS 打开。',true);return;
    }
    enter.disabled = true;
    message('正在加载森林…');
    let stage='download';
    try {
      const response=await fetch('forest.bin?v=9df747d4a299');
      if(!response.ok) throw Error('download');
      const bytes=new Uint8Array(await response.arrayBuffer());
      const salt=bytes.slice(0,16), iv=bytes.slice(16,28);
      stage='key';
      let material;
      if(cached) material=Uint8Array.from(atob(cached),c=>c.charCodeAt(0));
      else {
        const source=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
        material=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},source,256));
      }
      const key=await crypto.subtle.importKey('raw',material,'AES-GCM',false,['decrypt']);
      const payload=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,bytes.slice(28));
      stage='content';
      const stream=new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'));
      const pages=JSON.parse(await new Response(stream).text());
      if(typeof pages[page]!=='string') throw Error('page');
      try{sessionStorage.setItem(slot,btoa(String.fromCharCode(...material)));}catch{}
      material.fill(0);input.value='';
      document.open();
      document.write(pages[page]);
      document.close();
    } catch(e) {
      if(stage==='key'){
        try{sessionStorage.removeItem(slot);}catch{}
        message(cached?'请重新输入演示口令。':'口令不正确，请检查后再试。',true);
        input.select();
      } else message('森林加载失败，请检查网络并刷新。',true);
      enter.disabled=false;
    }
  }
  $('entry').addEventListener('submit',ev=>{ev.preventDefault();const pw=input.value.trim();input.value='';openPage(pw,null);});
  try {const cached=sessionStorage.getItem(slot);if(cached) openPage('',cached);}catch{}
})();
