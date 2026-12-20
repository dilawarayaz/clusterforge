export type Pt = { x: number; y: number };
export const COLORS = ["#38bdf8","#f472b6","#a3e635","#fbbf24","#a78bfa","#fb7185","#2dd4bf","#f97316"];
function rng(seed:number){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function gauss(r:()=>number){return (r()+r()+r()-1.5)/1.5}
export function preset(name:string,seed=42):Pt[]{
  const r=rng(seed); const pts:Pt[]=[];
  if(name==="blobs"){const c=[[.25,.3],[.72,.28],[.5,.74]];for(let i=0;i<180;i++){const k=c[i%3];pts.push({x:clamp(k[0]+gauss(r)*.11),y:clamp(k[1]+gauss(r)*.11)})}}
  else if(name==="moons"){for(let i=0;i<90;i++){const a=Math.PI*r();pts.push({x:clamp(.5+Math.cos(a)*.34+gauss(r)*.025),y:clamp(.68-Math.sin(a)*.28+gauss(r)*.025)})}
    for(let i=0;i<90;i++){const a=Math.PI*r();pts.push({x:clamp(.5-Math.cos(a)*.34+gauss(r)*.025),y:clamp(.32+Math.sin(a)*.28+gauss(r)*.025)})}}
  else if(name==="rings"){for(let i=0;i<180;i++){const rad=i<90?.16:.36;const a=r()*Math.PI*2;pts.push({x:clamp(.5+Math.cos(a)*rad+gauss(r)*.018),y:clamp(.5+Math.sin(a)*rad+gauss(r)*.018)})}}
  else if(name==="customers"){const c=[[.2,.78],[.38,.45],[.68,.62],[.82,.22]];for(let i=0;i<200;i++){const k=c[Math.floor(r()*4)];pts.push({x:clamp(k[0]+gauss(r)*.09),y:clamp(k[1]+gauss(r)*.09)})}}
  else {for(let i=0;i<180;i++)pts.push({x:r(),y:r()})}
  return pts;
}
export const clamp=(v:number)=>Math.max(.02,Math.min(.98,v));
export const dist=(a:Pt,b:Pt)=>Math.hypot(a.x-b.x,a.y-b.y);
export function initCentroids(pts:Pt[],k:number,seed=7):Pt[]{ // k-means++
  const r=rng(seed); if(!pts.length)return[];
  const cents=[pts[Math.floor(r()*pts.length)]];
  while(cents.length<k){const d=pts.map(p=>Math.min(...cents.map(c=>dist(p,c)**2)));const sum=d.reduce((a,b)=>a+b,0)||1;let t=r()*sum,idx=0;while(t>d[idx]&&idx<d.length-1)t-=d[idx++];cents.push(pts[idx])}
  return cents.map(c=>({...c}));
}
export function assign(pts:Pt[],cents:Pt[]):number[]{return pts.map(p=>{let bi=0,bd=1e9;cents.forEach((c,i)=>{const d=dist(p,c);if(d<bd){bd=d;bi=i}});return bi})}
export function update(pts:Pt[],labels:number[],cents:Pt[]):Pt[]{return cents.map((c,i)=>{const m=pts.filter((_,j)=>labels[j]===i);return m.length?{x:m.reduce((a,p)=>a+p.x,0)/m.length,y:m.reduce((a,p)=>a+p.y,0)/m.length}:c})}
export function inertia(pts:Pt[],labels:number[],cents:Pt[]){return pts.reduce((a,p,i)=>a+dist(p,cents[labels[i]])**2,0)}
export function runKMeans(pts:Pt[],k:number,seed=7){let cents=initCentroids(pts,k,seed);let labels=assign(pts,cents);
  for(let i=0;i<100;i++){const nc=update(pts,labels,cents);const nl=assign(pts,nc);const moved=nc.some((c,j)=>dist(c,cents[j])>1e-6);cents=nc;labels=nl;if(!moved)break}
  return{cents,labels,inertia:inertia(pts,labels,cents)}}
export function elbow(pts:Pt[],maxK=8){return Array.from({length:maxK},(_,i)=>({k:i+1,inertia:runKMeans(pts,i+1,11+i).inertia}))}
export function silhouette(pts:Pt[],labels:number[]):number{
  const groups=new Map<number,number[]>();labels.forEach((l,i)=>{if(l>=0){if(!groups.has(l))groups.set(l,[]);groups.get(l)!.push(i)}});
  if(groups.size<2)return 0; let total=0,count=0;
  pts.forEach((p,i)=>{const own=groups.get(labels[i]);if(!own||own.length<2)return;
    const a=own.filter(j=>j!==i).reduce((s,j)=>s+dist(p,pts[j]),0)/(own.length-1);
    let b=Infinity;groups.forEach((g,l)=>{if(l!==labels[i])b=Math.min(b,g.reduce((s,j)=>s+dist(p,pts[j]),0)/g.length)});
    total+=(b-a)/Math.max(a,b);count++});
  return count?total/count:0;
}
export function dbscan(pts:Pt[],eps:number,minPts:number):number[]{
  const labels=new Array(pts.length).fill(-2);let cid=0;
  const neigh=(i:number)=>pts.map((p,j)=>dist(pts[i],p)<=eps?j:-1).filter(j=>j>=0);
  for(let i=0;i<pts.length;i++){if(labels[i]!==-2)continue;const n=neigh(i);if(n.length<minPts){labels[i]=-1;continue}
    labels[i]=cid;const queue=[...n];
    while(queue.length){const j=queue.pop()!;if(labels[j]===-1)labels[j]=cid;if(labels[j]!==-2)continue;labels[j]=cid;const nn=neigh(j);if(nn.length>=minPts)queue.push(...nn)}
    cid++}
  return labels;
}
export function clusterStats(labels:number[]){const m=new Map<number,number>();labels.forEach(l=>m.set(l,(m.get(l)||0)+1));return[...m.entries()].sort((a,b)=>a[0]-b[0]).map(([id,count])=>({id,count}))}
export function imagePalette(data:Uint8ClampedArray,k:number){
  const samples:number[][]=[];for(let i=0;i<data.length;i+=16)samples.push([data[i],data[i+1],data[i+2]]);
  let cents=Array.from({length:k},(_,i)=>samples[Math.floor(samples.length*(i+0.5)/k)]||[0,0,0]);
  let labels=new Array(samples.length).fill(0);
  for(let iter=0;iter<30;iter++){labels=samples.map(s=>{let bi=0,bd=1e18;cents.forEach((c,i)=>{const d=(s[0]-c[0])**2+(s[1]-c[1])**2+(s[2]-c[2])**2;if(d<bd){bd=d;bi=i}});return bi});
    cents=cents.map((c,i)=>{const m=samples.filter((_,j)=>labels[j]===i);return m.length?[0,1,2].map(ch=>Math.round(m.reduce((a,s)=>a+s[ch],0)/m.length)):c})}
  return cents.map((c,i)=>({rgb:c,hex:"#"+c.map(v=>v.toString(16).padStart(2,"0")).join(""),share:labels.filter(l=>l===i).length/labels.length})).sort((a,b)=>b.share-a.share);
}
