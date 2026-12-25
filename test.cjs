// npm ci --ignore-scripts. Der Test spricht nur mit der lokalen Attrappe.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {chromium,firefox,webkit}=require('playwright');
const {readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const local=path.join(__dirname,'index.html');
const html=readFileSync(local,'utf8').replace(/\r\n?/g,'\n');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length,1);
const digest=createHash('sha256').update(scripts[0][1]).digest('base64');
assert.equal(html.match(/script-src ([^;]+)/)?.[1],"'sha256-"+digest+"'","Skript und Inhaltsrichtlinie stimmen nicht überein.");
const secret='nur-ein-test-token';
const calls=[];
const frames=[{schema:{fields:[{name:'Zeit',type:'time'},{name:'Tor A',type:'number'}]},data:{values:[[100000,120000,140000],[1,3,7]]}}];
const dashboard={uid:'a',title:'Technik',time:{from:'now-1h',to:'now'},refresh:'20s',
  templating:{list:[{name:'zone',type:'query',datasource:{uid:'test',type:'prometheus'},query:'label_values(load, zone)',current:{value:'nord'}}]},
  panels:[{title:'Verbrauch $zone',id:1,type:'timeseries',datasource:{uid:'test',type:'prometheus'},targets:[{refId:'A',expr:'sum(load{zone="$zone"})'}]},
    {title:'Text',id:2,type:'text',options:{content:'<img src=x onerror=alert(1)>'}},
    {title:'Bibliothek',id:3,libraryPanel:{uid:'lib-1'}}]};
const serve=fn=>new Promise(resolve=>{
  const srv=createServer(fn);srv.listen(0,'127.0.0.1',()=>resolve({srv,url:'http://127.0.0.1:'+srv.address().port}));
});
(async()=>{
  const {srv:home,url}=await serve((q,r)=>r.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(html));
  const {srv:api,url:origin}=await serve(async(q,r)=>{
    r.setHeader('Access-Control-Allow-Origin','*');
    r.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
    r.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
    if(q.method==='OPTIONS')return r.writeHead(204).end();
    let data='';for await(const chunk of q)data+=chunk;
    const body=data?JSON.parse(data):null;
    const route=q.url.split('?')[0];calls.push({route,body,verb:q.method});
    const send=(v,code=200)=>r.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(v));
    if(q.headers.authorization!=='Bearer '+secret)return send({},403);
    if(route==='/demo/api/search')return send([{uid:'a',title:'Technik',folderTitle:'Lager',tags:['testort']}]);
    if(route==='/demo/api/dashboards/uid/a')return send({dashboard});
    if(route==='/demo/api/library-elements/lib-1')return send({result:{model:{type:'stat',targets:dashboard.panels[0].targets,datasource:dashboard.panels[0].datasource}}});
    if(route==='/demo/api/ds/query')return send({results:{A:{frames}}});
    if(route==='/demo/api/datasources/proxy/uid/test/api/v1/label/zone/values')return send({data:['nord','west']});
    if(route==='/demo/api/prometheus/grafana/api/v1/rules')return send({data:{groups:[{file:'Test',name:'Strom',rules:[{name:'Zu heiß',state:'firing',annotations:{__dashboardUid__:'a',__panelId__:'1'},alerts:[{value:'28',labels:{raum:'Tor A'}}]}]}]}});
    if(route==='/demo/apis/playlist.grafana.app/v1/namespaces/default/playlists')return send({items:[{spec:{title:'Testliste',items:[{type:'dashboard_by_tag',value:'testort'}]}}]});
    if(route==='/neu/apis/dashboard.grafana.app/v1/namespaces/default/dashboards')return send({items:[{metadata:{name:'zweite'},spec:{title:'Werk 2'}}]});
    if(route==='/neu/apis/dashboard.grafana.app/v1/namespaces/default/dashboards/zweite')return send({spec:dashboard});
    if(route==='/neu/api/ds/query')return send({results:{A:{error:'Fehler',status:400}}});
    if(route==='/alt/api/search')return send({bad:'redirect'},302);
    if(route==='/langsam/api/search')return setTimeout(()=>send([]),1500);
    return send({},404);
  });
  let browser;
  try{
    const engine=process.env.BROWSER||'chrome';
    browser=await ({chrome:chromium,firefox,webkit})[engine].launch({headless:true,...(engine==='chrome'&&{channel:'chrome'})});
    const errors=[];
    const p=await browser.newPage({viewport:{width:1440,height:910},locale:'de-DE'});
    p.setDefaultTimeout(7500);
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('request',req=>{
      const u=req.url();
      if(!u.startsWith('file:')&&!u.startsWith(url)&&!u.startsWith(origin)&&!u.startsWith('data:'))errors.push('Unerwartete Verbindung '+u);
      if(u.includes(secret))errors.push('Token in URL');
    });
    const button=(name,root=p)=>root.getByRole('button',{name,exact:true}).last();
    const click=name=>button(name).click();
    const dlg=p.locator('dialog[open]').last();
    const wait=text=>p.getByText(text,{exact:false}).first().waitFor();
    await p.goto(pathToFileURL(local).href);
    assert.equal(await p.locator('.panel').count(),9);
    await p.waitForSelector('.chartarea svg path');
    assert.equal(await p.locator('.panel .empty').count(),0);
    await click('Messwerte im Detail');
    assert.equal(await p.locator('.panel').count(),13);
    await click('Panel öffnen · Datenverkehr');
    await click('Daten');assert.ok(await dlg.locator('tbody tr').count()>100);
    await click('CSV');await click('Abfrage');await dlg.locator('pre').waitFor();
    await click('JSON');await p.keyboard.press('Escape');
    await click('Letzte 6 Std.');await click('Letzte 15 Min.');await click('Anwenden');
    await p.selectOption('#variables select','West');
    assert.equal(await p.locator('#time').innerText(),'Letzte 15 Min.');
    await click('Favorit umschalten');await click('Favoriten');
    assert.equal(await p.locator('#catalog .entry').count(),1);
    await click('Dashboards');
    await click('Wiedergabelisten');await click('Neue Liste');await click('Hinzufügen');
    await dlg.locator('select').selectOption({index:1});await click('Hinzufügen');await click('Speichern');
    await click('Starten · Rundgang');await p.waitForSelector('#wallbar');
    await click('Nächstes Dashboard');await p.waitForFunction(()=>document.querySelector('#heading').textContent==='Rechenzentrum');
    await click('Wanddisplay beenden');
    await p.waitForFunction(()=>!document.body.classList.contains('wall'));
    assert.equal(calls.length,0);
    for(const width of [320,390,800,1024,1240,1440]){
      await p.setViewportSize({width,height:840});
      await p.waitForTimeout(100);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Überbreite bei '+width);
    }
    await p.goto(url);
    const connect=async(base,key)=>{
      await click('Server verbinden');
      await dlg.getByLabel('Grafana-Adresse').fill(base);
      await dlg.getByLabel('Service-Account-Token').fill(key);
      await click('Verbinden');
    };
    await connect('http://grafana.example.org','');
    await wait('Verwende HTTPS');
    await p.keyboard.press('Escape');
    await connect(origin+'/demo','nein');
    await wait('Leseberechtigung fehlt');
    await p.keyboard.press('Escape');
    await connect(origin+'/langsam',secret);
    await p.keyboard.press('Escape');
    await connect(origin+'/demo',secret);
    await p.waitForFunction(()=>document.querySelector('#heading').textContent==='Technik'&&document.querySelector('#grid .chartarea svg path')&&document.querySelector('.panel .value'));
    assert.equal(await p.locator('.panel .value').first().innerText(),'7');
    assert.equal(await p.locator('#variables option').count(),2);
    assert.equal(await p.locator('.panel img').count(),0);
    assert.ok(calls.some(c=>c.body?.queries?.[0].expr.includes('"nord"')));
    await Promise.all([p.waitForResponse(r=>r.url().endsWith('/api/ds/query')&&r.request().method()==='POST'&&r.request().postData().includes('west')),p.selectOption('#variables select','west')]);
    assert.ok(calls.some(c=>c.body?.queries?.[0].expr.includes('"west"')));
    await click('Alarme');await wait('Zu heiß');
    await p.keyboard.press('Escape');await click('Wiedergabelisten');await wait('Testliste');
    await p.keyboard.press('Escape');await click('Favorit umschalten');
    assert.equal(await p.evaluate(token=>[JSON.stringify(localStorage),JSON.stringify(sessionStorage),document.documentElement.outerHTML].some(s=>s.includes(token)),secret),false);
    await connect(origin+'/neu',secret);
    await wait('Abfrage A fehlgeschlagen');
    await click('Server verbinden');
    const before=calls.length;
    const example={dashboard:{uid:'local',title:'Lokaler Stand',panels:[{...dashboard.panels[0],snapshotData:frames},dashboard.panels[2]]}};
    await dlg.locator('input[type=file]').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(example))});
    await p.waitForSelector('#grid .chartarea svg path');
    await wait('Diese JSON-Datei enthält nur');
    assert.equal(calls.length,before);
    assert.equal(calls.filter(c=>c.verb==='POST'&&!c.route.endsWith('/api/ds/query')).length,0);
    assert.deepEqual(errors,[]);
    console.log(engine,'OK · Datei, Zeitreihe, CSV, Filter, Listen, Wanddisplay, 6 Breiten, CORS, 403, Abbruch, Daten, Bibliothek, Alarme, neue API und Import');
  }finally{await browser?.close();home.close();api.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
