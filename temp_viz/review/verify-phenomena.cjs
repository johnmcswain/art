const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname, '..');
const keep=setInterval(()=>{},1000);
const child=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-sandbox','--disable-gpu-sandbox','--no-first-run','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--remote-debugging-port=9257',`--user-data-dir=${path.join(__dirname,'.thermal-phenomena-browser')}`,'about:blank'
],{windowsHide:true,stdio:'ignore'});
let ws;const timer=setTimeout(()=>{console.error('Phenomena verification timed out');child.kill();process.exit(1);},180000);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  let tabs;for(let i=0;i<60;i++){try{tabs=await(await fetch('http://127.0.0.1:9257/json')).json();break;}catch{await delay(200);}}
  assert.ok(tabs);ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let seq=0;const pending=new Map(),errors=[];
  ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.j(m.error):p.r(m.result);}};
  const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,{r,j});ws.send(JSON.stringify({id,method,params}));});
  const ev=async expression=>{const x=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(x.exceptionDetails)throw Error(JSON.stringify(x.exceptionDetails));return x.result.value;};
  const snap=async name=>{const x=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(__dirname,name),Buffer.from(x.data,'base64'));};

  await send('Runtime.enable');await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(navigator,'onLine',{get:()=>false});let seed=4242;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};`});
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  const baseURL=pathToFileURL(path.join(root,'temp_viz.enhanced.html')).href;
  async function loaded(){for(let i=0;i<120;i++){if(await ev('Boolean(window.__dbg)'))break;await delay(100);}await delay(300);assert.equal(await ev("document.getElementById('fail').textContent"),'');await ev('__dbg.settle()');await delay(400);}

  // 1. Test live cursor thermal plumes in January (with motion enabled!)
  await send('Page.navigate',{url:baseURL+'#m=0'});await loaded();
  assert.equal(await ev('__dbg.look().freeze'),1);
  // Sweep pointer across central US to spawn buoyant & katabatic plumes
  for(let step=0;step<14;step++){
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:520+step*18,y:450-step*5});
    await delay(75);
  }
  const plumeStats=await ev('__dbg.plumes()');
  assert.ok(plumeStats.active>0 && plumeStats.segments>0, 'Cursor sweep spawns 3D thermal plume ribbons');
  assert.equal(await ev('__dbg.graphics().error'),0);
  await snap('thermal-plumes-desktop.png');

  // 2. Test sound toggle & loop button
  await ev("document.getElementById('btnSound').click()");
  assert.equal(await ev('__dbg.sound()'),true);
  await ev("document.getElementById('btnSound').click()");
  assert.equal(await ev('__dbg.sound()'),false);
  assert.equal(await ev("document.getElementById('loopPlay').getAttribute('aria-pressed')"),'true');

  // 3. Test Δ Map (3D B - A Seasonal Swing Sculpture)
  await ev("__dbg.pin('Seattle');__dbg.pin('Miami');__dbg.pin('Fargo')||__dbg.pin('Minneapolis');document.getElementById('btnCompare').click()");
  await delay(500);
  await ev("document.getElementById('deltaCompare').click()");
  await delay(600);
  assert.equal(await ev('__dbg.deltaMode()'),true);
  assert.equal(await ev('__dbg.graphics().error'),0);
  assert.match(await ev("document.getElementById('scaleName').textContent"),/Seasonal change/);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:640,y:390});
  await delay(350);
  await snap('thermal-delta-desktop.png');

  // 4. Verify URL hash round-trip preserves Δ Map & freeze setting
  const hash=await ev('__dbg.state()');
  assert.match(hash,/cd=1/);
  await send('Page.navigate',{url:baseURL+'?delta-share=1#'+hash});await loaded();await delay(400);
  assert.equal(await ev('__dbg.deltaMode()'),true);
  assert.equal(await ev('__dbg.graphics().error'),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: 32°F freeze front, 3D cursor thermal plumes, Δ Map seasonal swing relief, URL round-trip, loop & sound toggles; zero WebGL/JS errors.');
  await send('Browser.close');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearInterval(keep);clearTimeout(timer);if(ws)ws.close();child.kill();});
