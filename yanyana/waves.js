/* Dalga havuzu: iki ekranı kaplayan tek yüzeyde 2B dalga denklemi (h_tt = c² ∇²h - sönüm).
   İki telefon aynı adımları aynı dokunuşlarla hesaplar. Geç gelen dokunuş için kısa süre geri sarılıp yeniden hesaplanır. */
const WAVE={DT:1/120,C:260,SIG:15,AMP:78,DAMP:.42,M:18,SIN:.82,COS:.572,HOLD:300};
function makePool(b,wall){ // b: iki ekranın ortak kutusu [x,y,en,boy], CSS pikseli
  const{DT,C,M,SIN}=WAVE,Q=b[3]/SIN;let cell=5;while((b[2]/cell+2*M)*(Q/cell+2*M)>44000)cell*=1.03;
  const nx=Math.ceil(b[2]/cell)+1+2*M,ny=Math.ceil(Q/cell)+1+2*M,n=nx*ny,k=(C*DT/cell)**2/6;
  let u=new Float32Array(n),p=new Float32Array(n),step=0,evs=[],snaps=[];const seen=new Set(),d=new Float32Array(n);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const e=Math.max(0,M-Math.min(x,y,nx-1-x,ny-1-y))/M;d[y*nx+x]=1-WAVE.DAMP*DT-(wall?0:.16*e*e)}
  const m=wall?M:1,x1=nx-1-m,y1=ny-1-m;
  function hit(e){ // sıfır toplamlı damla: yüzeyi iter, su eklemez
    const s=WAVE.SIG/cell,gx=(e[1]-b[0])/cell+M,gy=(e[2]-b[1])/SIN/cell+M,r=Math.ceil(s*4.2);
    for(let y=Math.max(m,Math.floor(gy-r));y<=Math.min(y1,gy+r);y++)for(let x=Math.max(m,Math.floor(gx-r));x<=Math.min(x1,gx+r);x++){
      const q=((x-gx)**2+(y-gy)**2)/(2*s*s),v=WAVE.AMP*e[4]*(1-q)*Math.exp(-q),i=y*nx+x;u[i]+=v;p[i]+=v}}
  function one(){
    if(step%12===0){const o=snaps.length>=12?snaps.shift():{u:new Float32Array(n),p:new Float32Array(n)};o.u.set(u);o.p.set(p);o.step=step;snaps.push(o)}
    for(const e of evs)if(e[5]===step)hit(e);
    if(wall){for(let y=m;y<=y1;y++){u[y*nx+m-1]=u[y*nx+m];u[y*nx+x1+1]=u[y*nx+x1]}for(let x=m-1;x<=x1+1;x++){u[(m-1)*nx+x]=u[m*nx+x];u[(y1+1)*nx+x]=u[y1*nx+x]}}
    for(let y=m;y<=y1;y++)for(let i=y*nx+m,z=y*nx+x1;i<=z;i++){const c=u[i];
      p[i]=c+(c-p[i])*d[i]+k*(4*(u[i-1]+u[i+1]+u[i-nx]+u[i+nx])+u[i-nx-1]+u[i-nx+1]+u[i+nx-1]+u[i+nx+1]-20*c)}
    const t=u;u=p;p=t;step++}
  return{nx,ny,cell,M,
    add(e,at){if(seen.has(e[0]))return;seen.add(e[0]);let s=Math.max(0,Math.round((e[3]-at)/1000/DT));
      if(s<step){const o=snaps.filter(z=>z.step<=s).pop();
        if(o){const to=step;evs.push([...e,s]);u.set(o.u);p.set(o.p);step=o.step;snaps=snaps.filter(z=>z.step<o.step);while(step<to)one();return}
        if(step-s>400)return;s=step}
      evs.push([...e,s])},
    run(t){let to=Math.floor(t/1000/DT);if(Math.abs(to-step)>300){u.fill(0);p.fill(0);snaps=[];step=Math.max(0,to-1)}
      let c=0;while(step<to&&c++<48)one();if(evs.length>80)evs=evs.filter(e=>e[5]>step-400)},
    out(a){for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const i=y*nx+x,j=i*3;a[j]=u[i];a[j+1]=u[i+1]-u[i-1];a[j+2]=u[i+nx]-u[i-nx]}},
    get step(){return step},field:()=>u}
}
