// Startet nur eine kurzlebige Testinstanz. Keinen vorhandenen Server angeben.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {randomBytes,createHash}=require('node:crypto');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:wait}=require('node:timers/promises');
const pw=require('playwright');
const random=()=>randomBytes(24).toString('hex');
assert.ok(process.env.GRAFANA_HOME,'GRAFANA_HOME muss auf ein frisch entpacktes Grafana-Archiv zeigen.');
const home=path.resolve(process.env.GRAFANA_HOME);
const binary=path.join(home,'bin','grafana');
fs.accessSync(binary,fs.constants.X_OK);
const content=fs.readFileSync(path.join(__dirname,'index.html'));
const evidence=process.env.SHOTS;
const report={sha256:createHash('sha256').update(content).digest('hex'),browsers:[]};
(async()=>{
  if(evidence)fs.mkdirSync(evidence,{recursive:true});
  const probe=require('node:net').createServer().listen(0,'127.0.0.1');
  await once(probe,'listening');
  const port=probe.address().port,base='http://127.0.0.1:'+port;
  await new Promise(resolve=>probe.close(resolve));
  const workspace=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'kurvenblick-'));
  const password=random(), external=[];
  for(const name of ['data','logs','plugins','provisioning','provisioning/datasources','provisioning/dashboards','provisioning/alerting','provisioning/plugins'])fs.mkdirSync(path.join(workspace,name));
  const config=path.join(workspace,'test.ini');
  fs.writeFileSync(config,'[server]\nhttp_addr = 127.0.0.1\nhttp_port = '+port+'\nroot_url = '+base+'/\n[analytics]\nreporting_enabled = false\ncheck_for_updates = false\ncheck_for_plugin_updates = false\n[plugins]\npreinstall_disabled = true\npreinstall_auto_update = false\n[security]\ndisable_gravatar = true\n');
  const g=spawn(binary,['server','--homepath',home,'--config',config],{
    cwd:workspace,stdio:['ignore','pipe','pipe'],env:{PATH:process.env.PATH,HOME:workspace,GF_SECURITY_ADMIN_PASSWORD:password,GF_SECURITY_SECRET_KEY:random(),GF_PATHS_DATA:path.join(workspace,'data'),GF_PATHS_PLUGINS:path.join(workspace,'plugins'),GF_PATHS_PROVISIONING:path.join(workspace,'provisioning'),GF_PATHS_LOGS:path.join(workspace,'logs')}});
  let ready=false;
  const exit=once(g,'exit');
  function track(data){const message=String(data);if(message.includes('HTTP Server Listen')&&message.includes('127.0.0.1:'+port))ready=true}
  g.stdout.on('data',track);g.stderr.on('data',track);
  process.once('exit',()=>{if(g.exitCode===null&&g.signalCode===null)g.kill()});
  try{
    for(let i=0;i<180&&!ready&&g.exitCode===null;i++)await wait(180);
    assert.ok(ready&&g.exitCode===null,'Testinstanz nicht bereit');
    const api=async(endpoint,body)=>{
      const r=await fetch(base+endpoint,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from('admin:'+password).toString('base64'),'Content-Type':'application/json'},redirect:'error',body:body&&JSON.stringify(body)});
      if(!r.ok)throw Error(endpoint+' '+r.status+' '+(await r.json()).message);
      return r.json();
    };
    report.version=(await api('/api/health')).version;
    const viewer=await api('/api/serviceaccounts',{name:'Kurvenblick',role:'Viewer'});
    const {key}=await api('/api/serviceaccounts/'+viewer.id+'/tokens',{name:'Browser',secondsToLive:300});
    const type='grafana-testdata-datasource',uid='testdaten',datasource={type,uid};
    await api('/api/datasources',{...datasource,name:'Testdaten',access:'proxy',isDefault:true});
    const panels=['timeseries','stat','gauge','table'].map((type,i)=>({id:i+1,type,title:['Leistungsverlauf','Batteriestand','Temperatur','Messprotokoll'][i],datasource,gridPos:{y:i===3?8:0,x:[0,12,18,0][i],w:[12,6,6,24][i],h:8},targets:[{refId:'A',scenarioId:'random_walk',alias:['Leistung','Reserve','Temperatur','Leistung'][i],datasource}],fieldConfig:{defaults:{unit:['watt','percent','celsius','watt'][i],min:0,max:100,decimals:1}}}));
    await api('/api/dashboards/db',{dashboard:{uid:'speicher',title:'Speicher am Kai',tags:['Probebetrieb'],time:{from:'now-1h',to:'now'},schemaVersion:41,panels},overwrite:false});
    console.log('Grafana bereit',report.version);

    for(const name of ['chromium','firefox','webkit']){
      const browser=await pw[name].launch({headless:true,...(name==='chromium'?{channel:'chrome'}:{})});
      try{
        // Die zweite Runde schaltet nur die alte Suche ab. Die neue API und alle Messwerte kommen vom Dienst.
        for(const apiVersion of ['klassisch','v1']){
          const p=await browser.newPage({viewport:{width:1440,height:900},locale:'de-DE'});
          p.setDefaultTimeout(7500);
          const site=base+'/kurvenblick/',errors=[],queries=[];
          let callbacks=[];
          p.on('pageerror',e=>errors.push(String(e)));
          await p.route('**/*',r=>{
            const u=new URL(r.request().url());
            if(apiVersion==='v1'&&u.origin===base&&u.pathname==='/api/search')return r.fulfill({status:404,json:{}});
            if(u.href===site)return r.fulfill({contentType:'text/html; charset=utf-8',body:content});
            if(u.origin===base&&u.pathname.startsWith('/api')&&!u.href.includes(key))return r.continue();
            external.push(u.origin);return r.abort();
          });
          p.on('response',r=>{if(r.url()===base+'/api/ds/query'){
            callbacks.push(r.json().then(data=>queries.push({status:r.status(),rows:data.results?.A?.frames?.[0]?.data?.values?.[0]?.length,error:!!data.results?.A?.error})));
          }});
          await p.goto(site);
          const click=t=>p.getByRole('button',{name:t,exact:true}).last().click();
          await click('Server verbinden');
          const dialog=p.locator('dialog[open]').last();
          await dialog.getByLabel('Grafana-Adresse').fill(base);
          await dialog.getByLabel('Service-Account-Token').fill(key);
          await click('Verbinden');
          await p.waitForFunction(()=>document.querySelector('#heading')?.textContent==='Speicher am Kai'&&document.querySelectorAll('#grid .panel').length===4&&document.querySelector('#grid .chartarea svg path')&&document.querySelector('#grid .value')&&document.querySelector('#grid tbody tr')).catch(async()=>{
             console.log('Anzeige',await p.locator('#grid .empty,.dialog-error').allTextContents(),queries);throw Error(name+' Übernahme nicht belegt');
          });
          await Promise.all(callbacks);
          assert.equal(queries.length,4);assert.ok(queries.every(q=>q.status===200&&q.rows>1&&!q.error));
          assert.equal(await p.evaluate(t=>[JSON.stringify(localStorage),JSON.stringify(sessionStorage),location.href,document.documentElement.outerHTML].some(s=>s.includes(t)),key),false);
          const lines=await p.locator('#grid tbody tr').count();
          if(evidence)await p.screenshot({path:path.join(evidence,name+(apiVersion==='v1'?'-v1':'')+'.png')});
          assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
          report.browsers.push({name,version:browser.version(),apiVersion,queries,lines});
          console.log(name,apiVersion,'OK',queries.map(q=>q.rows));
          await p.close();
        }
      }finally{await browser.close()}
    }
    if(evidence)fs.writeFileSync(path.join(evidence,'pruefung.json'),JSON.stringify(report,null,2)+'\n');
  }finally{
    if(g.exitCode===null){g.kill('SIGTERM');await Promise.race([exit,wait(10000,null,{ref:false})]);if(g.exitCode===null&&g.signalCode===null)g.kill('SIGKILL')}
    fs.rmSync(workspace,{force:true,recursive:true});
  }
})().catch(e=>{console.error(e.message);process.exitCode=1});
