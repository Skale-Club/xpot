import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const origin=`http://127.0.0.1:${process.env.UI_EXPLORER_PORT||5192}`;
const cli=process.env.AGENT_BROWSER_CLI||path.join(os.homedir(),'AppData/Roaming/npm/node_modules/agent-browser/bin/agent-browser-win32-x64.exe');
const output=fileURLToPath(new URL('../.local/ui-explorer/evidence/fixtures.json',import.meta.url));
const results=[];
function call(...args){let stdout;try{stdout=execFileSync(cli,['--session','xpot-explorer-verify','--json',...args],{encoding:'utf8',windowsHide:true,timeout:25000,maxBuffer:2000000});}catch(e){if(!e.stdout?.trim())throw e;stdout=e.stdout;}const r=JSON.parse(stdout);if(!r.success)throw Error(r.error);return r.data;}
const ready=`(async()=>{const deadline=Date.now()+18000;do{if(window.__UI_EXPLORER_ERROR__)throw Error(window.__UI_EXPLORER_ERROR__);if(window.__UI_EXPLORER_READY__&&document.fonts.status==='loaded')return {text:document.body.innerText.length,overflow:document.documentElement.scrollWidth>innerWidth};await new Promise(r=>setTimeout(r,100))}while(Date.now()<deadline);throw Error('Fixture readiness timeout')})()`;
try{
 const catalog=await(await fetch(origin+'/__ui-explorer/catalog')).json();
 const items=[...catalog.screens,...catalog.components].filter(x=>x.fixture);
 for(const [width,height] of [[1440,900],[768,1024],[390,844]]){
  call('set','viewport',String(width),String(height));
  for(const item of items){
   const preview=origin+'/ui-explorer/preview.html?'+(item.kind==='screen'?'scenario='+encodeURIComponent(item.id):'name='+encodeURIComponent(item.name));
   call('open',preview);const state=call('eval',ready).result;
   assert(state.text>0);
   if(item.kind==='screen'){
    const screen=call('eval',"({text:document.body.innerText,busy:!!document.querySelector('[aria-busy=true]')})").result;
    if(item.id.endsWith('-loading'))assert(screen.busy,`${item.id} must show the real busy state`);
    else if(item.id.endsWith('-empty'))assert(!/North Alder|Avery Rivera/.test(screen.text),`${item.id} must not show populated fixture rows`);
    else assert.match(screen.text,item.id==='admin-overview'?/Avery Rivera/:/North Alder/,`${item.id} must show real fictional rows`);
   }
   results.push({item:item.id,width,...state});
  }
  console.log(`PASS ${items.length} actual fixtures at ${width}px`);
 }
 call('open',origin+'/ui-explorer/preview.html?scenario=visits');call('eval',ready);
 const isolation=call('eval',`(async()=>{const who=await(await fetch('/api/xpot/me')).json();const statuses=await Promise.all(['POST','PUT','PATCH','DELETE'].map(method=>fetch('/api/xpot/visits',{method}).then(r=>r.status)));const external=await fetch('https://example.invalid/api/xpot/me').then(r=>r.status);return {viewer:who.user.id,statuses,external,geolocation:typeof navigator.geolocation,clipboard:typeof navigator.clipboard,nfc:typeof window.NDEFReader}})()`).result;
 assert.equal(isolation.viewer,'fixture-user');assert.deepEqual(isolation.statuses,[403,403,403,403]);assert.equal(isolation.external,403);assert.equal(isolation.geolocation,'undefined');assert.equal(isolation.clipboard,'undefined');assert.equal(isolation.nfc,'undefined');
 console.log('PASS deterministic viewer, blocked mutations/external requests and unavailable hardware/clipboard');
 call('open',origin+'/ui-explorer/preview.html?name=Button');call('eval',ready);
 call('find','role','button','click','--name','Add visit');assert.match(call('eval','document.body.innerText').result,/Clicks: 1/);
 call('open',origin+'/ui-explorer/preview.html?name=Switch');call('eval',ready);
 call('find','role','switch','click');assert.match(call('eval','document.body.innerText').result,/Visible/);
 call('open',origin+'/ui-explorer/preview.html?name=Tabs');call('eval',ready);
 call('find','role','tab','click','--name','Pieces');assert.match(call('eval','document.body.innerText').result,/Assigned tags/);
 console.log('PASS actual Button, Switch and Tabs interactions');
 call('open',origin+'/ui-explorer/#tokens');
 call('eval',`(async()=>{for(let i=0;i<100;i++){if(document.querySelectorAll('.ux-token').length===${catalog.tokens.length})return true;await new Promise(r=>setTimeout(r,100))}throw Error('Token list not ready')})()`);
 assert.equal(call('eval',"document.querySelectorAll('.ux-token input[type=color]').length").result,catalog.tokens.length);
 console.log(`PASS ${catalog.tokens.length} active app tokens expose native pickers`);
}finally{
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({results},null,2)+'\n');try{call('close')}catch{}
}
