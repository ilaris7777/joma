// Optional, host-only. Serve the game and the model adapter from the same loopback origin.
'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {spawn}=require('node:child_process'), {createInterface}=require('node:readline');
const {ask,configured}=require('./malli.cjs');
const {safe}=require('./putki.js');
const root=path.resolve(__dirname,'..');
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2'};
function piper() {
  let child=null,pending=null;
  function stop(){
    const old=child; child=null; old?.kill();
    pending?.(null); pending=null;
  }
  function speak(line) {
    if(!process.env.NIRMO_PIPER || pending || !safe(line))return null;
    if(!child){
      const worker=child=spawn(process.env.NIRMO_PIPER,['-u',path.join(__dirname,'puhu.py'),'--palvelu'],
        {windowsHide:true,stdio:['pipe','pipe','inherit']});
      const fail=()=>{if(child===worker)stop()};
      worker.on('error',fail);worker.on('exit',fail);worker.stdin.on('error',fail);
      createInterface({input:worker.stdout}).on('line',s=>{
        if(child!==worker)return;
        pending?.(s.startsWith('UklG')?Buffer.from(s,'base64'):null);pending=null;
      });
    }
    return new Promise(resolve=>{
      const timer=setTimeout(stop,6500);
      pending=data=>{clearTimeout(timer);resolve(data)};
      child.stdin.write(line+'\n');
    });
  }
  return {speak,stop};
}
function server(){
  const voice=piper();
  let active=0, windowStart=Date.now(), calls=0;
  const app=http.createServer(async(req,res)=>{
    const host='127.0.0.1:'+app.address().port;
    const finish=(status,body='',type='text/plain')=>{
      if(!res.destroyed && !res.headersSent)res.writeHead(status,{'Content-Type':type,
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(body);
    };
    const json=data=>finish(200,JSON.stringify(data),'application/json');
    try {
      if(req.headers.host!==host)return finish(403);
      const route=decodeURIComponent(new URL(req.url,'http://'+host).pathname);
      if(req.method==='GET'){
        if(route==='/nirmo/status')return json({model:configured(),chat:configured()&&process.env.NIRMO_CHAT==='1',
          piper:!!process.env.NIRMO_PIPER});
        const resource=route==='/'?'/biisivisa.html':route;
        const type=mime[resource.split('.').pop()];
        if(!type || !/^\/(?:biisivisa\.html|(?:kuvat|baari|nirmo)\/[\p{L}\d _/.’&'()+,-]+\.(?:js|css|webp|png|jpe?g|woff2|svg))$/iu.test(resource)
           || resource.includes('..'))return finish(404);
        const data=await fs.promises.readFile(path.join(root,resource));
        return finish(200,data,type);
      }
      if(req.method!=='POST' || req.headers.origin!=='http://'+host ||
         req.headers['content-type']!=='application/json' || !['/nirmo/line','/nirmo/voice'].includes(route))
        return finish(403);
      if(Date.now()-windowStart>60000){windowStart=Date.now();calls=0}
      if(active>=3 || ++calls>50)return finish(429);
      const chunks=[];let size=0;
      for await(const part of req){if((size+=part.length)>4096)return finish(413);chunks.push(part)}
      const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const abort=new AbortController();
      res.once('close',()=>abort.abort());
      const timer=setTimeout(()=>abort.abort(),3800);
      active++;
      try{
        if(route==='/nirmo/voice'){
          const wav=await voice.speak(data.text);
          return wav?finish(200,wav,'audio/wav'):finish(204);
        }
        json({text:await ask(data,abort.signal)});
      } finally {active--;clearTimeout(timer)}
    }catch{finish(req.method==='GET'?404:503)}
  });
  app.on('close',voice.stop);
  return app;
}
if(require.main===module)server().listen(8643,'127.0.0.1',()=>{
  console.log('Biisivisa   http://127.0.0.1:8643/biisivisa.html');
  console.log(configured()?'Kielimalli määritetty':'Paikalliset repliikit');
});
module.exports=server;
