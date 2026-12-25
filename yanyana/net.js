/* Oda: Palus'taki gibi ücretsiz genel aktarıcılar üzerinden. İki aktarıcıya birden yazılır, biri düşerse diğeri taşır.
   Her telefon yalnızca kendi son durumunu yayınlar. */
function openRoom(code,onFail){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
  const base='yanyana-demo/v1/'+code+'/',urls=window.BROKERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
  let mine={},seq=0,timer=0,cb=()=>{},ever=false;const others=new Map();
  const list=()=>[{peer:id,sameTab:true,kind:'viewer',presence:mine},...[...others].map(([peer,o])=>({peer,sameTab:false,kind:'viewer',presence:o.d}))];
  const fire=()=>cb({peers:list()});
  const send=()=>{timer=0;const m=JSON.stringify({q:++seq,d:mine});for(const c of cs)if(c.connected)c.publish(base+id,m,{qos:0})};
  const soon=()=>{if(!timer)timer=setTimeout(send,25)};
  const cs=urls.map(u=>{const c=mqtt.connect(u,{clientId:'yy'+id+Math.random().toString(16).slice(2,6),keepalive:30,reconnectPeriod:1500,connectTimeout:8000,clean:true});
    c.on('connect',()=>{ever=true;c.subscribe(base+'+',()=>soon())});c.on('error',()=>{});
    c.on('message',(t,b)=>{const p=t.slice(base.length);if(p===id||b.length>6000)return;let m;try{m=JSON.parse(b.toString())}catch(e){return}
      if(!m||typeof m!=='object')return;if(m.bye){others.delete(p);return fire()}
      if(!m.d||typeof m.d!=='object'||!Number.isFinite(m.q))return;const o=others.get(p);if(o&&m.q<=o.q){return}
      if(!o){if(others.size>8)return;soon()}others.set(p,{q:m.q,d:m.d,at:Date.now()});fire()});
    return c});
  setInterval(()=>{soon();let x=0;for(const[p,o]of others)if(Date.now()-o.at>9000){others.delete(p);x=1}if(x)fire()},1500);
  setTimeout(()=>{if(!ever)onFail()},12000);
  addEventListener('pagehide',()=>{for(const c of cs)if(c.connected)c.publish(base+id,'{"bye":1}')});
  return{peers:list,onPeers(f){cb=f;setTimeout(fire,0)},presence(p){mine={...mine,...p};soon();return Promise.resolve()}}
}
