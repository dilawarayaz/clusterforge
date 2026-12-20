"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { COLORS, Pt, assign, clusterStats, dbscan, elbow, imagePalette, inertia, initCentroids, preset, silhouette, update } from "../lib/cluster";

export default function Home(){
  const [pts,setPts]=useState<Pt[]>(()=>preset("customers"));
  const [presetName,setPresetName]=useState("customers");
  const [k,setK]=useState(4); const [mode,setMode]=useState<"kmeans"|"dbscan">("kmeans");
  const [cents,setCents]=useState<Pt[]>([]); const [labels,setLabels]=useState<number[]>([]);
  const [iter,setIter]=useState(0); const [playing,setPlaying]=useState(false); const [converged,setConverged]=useState(false);
  const [eps,setEps]=useState(0.05); const [minPts,setMinPts]=useState(6);
  const [palette,setPalette]=useState<{hex:string;share:number}[]>([]); const [imgUrl,setImgUrl]=useState("");
  const [seed,setSeed]=useState(42); const drawing=useRef(false);
  const svgRef=useRef<SVGSVGElement>(null);

  const reset=(p=pts,kk=k)=>{const c=initCentroids(p,kk,seed);setCents(c);setLabels(assign(p,c));setIter(0);setConverged(false);setPlaying(false)};
  useEffect(()=>{reset(pts,k)},[]); // eslint-disable-line
  const step=()=>{ if(mode!=="kmeans"||converged)return;
    const nc=update(pts,labels,cents); const nl=assign(pts,nc);
    const moved=nc.some((c,i)=>Math.hypot(c.x-cents[i].x,c.y-cents[i].y)>0.0005);
    setCents(nc);setLabels(nl);setIter(i=>i+1); if(!moved){setConverged(true);setPlaying(false)}
  };
  useEffect(()=>{if(!playing)return;const t=setInterval(step,650);return()=>clearInterval(t)}); // eslint-disable-line
  const runDbscan=()=>{setLabels(dbscan(pts,eps,minPts));setCents([]);setIter(0);setConverged(true)};
  const loadPreset=(name:string)=>{setPresetName(name);const p=preset(name,seed);setPts(p);if(mode==="kmeans")reset(p,k);else setLabels(dbscan(p,eps,minPts))};
  const addPoint=(e:React.PointerEvent)=>{const r=svgRef.current!.getBoundingClientRect();
    const p={x:Math.max(.02,Math.min(.98,(e.clientX-r.left)/r.width)),y:1-Math.max(.02,Math.min(.98,(e.clientY-r.top)/r.height))};
    setPts(prev=>{const np=[...prev,p]; if(mode==="kmeans"&&cents.length) setLabels(assign(np,cents)); return np})};
  const sil=useMemo(()=>labels.length===pts.length?silhouette(pts,labels):0,[pts,labels]);
  const iner=useMemo(()=>mode==="kmeans"&&cents.length&&labels.length===pts.length?inertia(pts,labels,cents):0,[pts,labels,cents,mode]);
  const elb=useMemo(()=>pts.length>10?elbow(pts,8):[],[pts]);
  const maxElb=Math.max(...elb.map(e=>e.inertia),0.001);
  const stats=clusterStats(labels);
  const verdict=sil>0.5?"Strong, well-separated groups":sil>0.25?"Reasonable groups — some overlap":sil>0?"Weak groups — try another K or algorithm":"No clear groups found yet";
  const onImage=(f:File)=>{setImgUrl(URL.createObjectURL(f));const img=new Image();img.onload=()=>{const c=document.createElement("canvas");const s=Math.min(1,160/img.width);c.width=img.width*s;c.height=img.height*s;const ctx=c.getContext("2d")!;ctx.drawImage(img,0,0,c.width,c.height);setPalette(imagePalette(ctx.getImageData(0,0,c.width,c.height).data,6))};img.src=URL.createObjectURL(f)};
  const download=(name:string,text:string,type="text/plain")=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()};

  return <main className="mx-auto max-w-6xl px-4 py-8">
    <header className="text-center mb-8">
      <div className="inline-block rounded-full border border-sky-400/40 bg-sky-400/10 px-3 py-1 text-xs text-sky-300">Unsupervised AI · runs 100% in your browser</div>
      <h1 className="mt-4 text-4xl md:text-6xl font-black">Cluster<span className="text-sky-400">Forge</span></h1>
      <p className="mt-3 text-slate-300 max-w-2xl mx-auto">Watch AI find hidden groups in data — with no labels and no training answers. Animate K-Means step by step, switch to DBSCAN for weird shapes, or draw your own points.</p>
    </header>

    <div className="flex flex-wrap gap-2 justify-center mb-4">
      {[["customers","🛍 Customer segments"],["blobs","● Three blobs"],["moons","☾ Two moons"],["rings","◎ Rings"],["random","🎲 Pure noise"]].map(([n,l])=>
        <button key={n} onClick={()=>loadPreset(n)} className={`rounded-full px-4 py-2 text-sm ${presetName===n?"bg-sky-500 text-white":"bg-slate-800 hover:bg-slate-700"}`}>{l}</button>)}
      <button onClick={()=>{const s=seed+1;setSeed(s);const p=preset(presetName,s);setPts(p);reset(p,k)}} className="rounded-full px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700">↻ New data</button>
    </div>

    <div className="grid lg:grid-cols-[1fr_320px] gap-5">
      <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4">
        <svg ref={svgRef} viewBox="0 0 100 100" className="w-full aspect-square rounded-2xl bg-[#0a1122] cursor-crosshair touch-none"
          onPointerDown={e=>{drawing.current=true;addPoint(e)}} onPointerMove={e=>drawing.current&&addPoint(e)} onPointerUp={()=>drawing.current=false} onPointerLeave={()=>drawing.current=false}>
          {Array.from({length:9},(_,i)=><g key={i} stroke="#1e293b" strokeWidth="0.2"><line x1={(i+1)*10} y1="0" x2={(i+1)*10} y2="100"/><line x1="0" y1={(i+1)*10} x2="100" y2={(i+1)*10}/></g>)}
          {pts.map((p,i)=><circle key={i} cx={p.x*100} cy={(1-p.y)*100} r="1.15" fill={labels[i]===undefined||labels[i]<0?"#64748b":COLORS[labels[i]%COLORS.length]} opacity="0.9"/>)}
          {mode==="kmeans"&&cents.map((c,i)=><g key={i}><circle cx={c.x*100} cy={(1-c.y)*100} r="3.2" fill="none" stroke="#fff" strokeWidth="0.7"/><path d={`M ${c.x*100-2} ${(1-c.y)*100} H ${c.x*100+2} M ${c.x*100} ${(1-c.y)*100-2} V ${(1-c.y)*100+2}`} stroke="#fff" strokeWidth="0.7"/></g>)}
        </svg>
        <p className="mt-3 text-sm text-slate-400">✏️ Click or drag on the chart to draw your own points · {pts.length} points · white ⊕ = cluster centres</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {stats.map(s=><span key={s.id} className="rounded-full px-3 py-1 text-xs font-semibold" style={{background:s.id<0?"#334155":COLORS[s.id%COLORS.length]+"33",color:s.id<0?"#cbd5e1":COLORS[s.id%COLORS.length]}}>{s.id<0?"Noise":`Group ${s.id+1}`}: {s.count}</span>)}
        </div>
      </section>

      <aside className="space-y-4">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="grid grid-cols-2 gap-2 mb-4">
            {(["kmeans","dbscan"] as const).map(m=><button key={m} onClick={()=>{setMode(m);setPlaying(false);if(m==="dbscan")setLabels(dbscan(pts,eps,minPts));else reset()}} className={`rounded-xl py-2 font-bold ${mode===m?"bg-sky-500":"bg-slate-800"}`}>{m==="kmeans"?"K-Means":"DBSCAN"}</button>)}
          </div>
          {mode==="kmeans"?<>
            <label className="text-sm text-slate-300">Groups (K): <b className="text-white">{k}</b></label>
            <input type="range" min="2" max="8" value={k} onChange={e=>{const v=+e.target.value;setK(v);reset(pts,v)}} className="w-full accent-sky-400"/>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <button onClick={()=>reset()} className="rounded-xl bg-slate-800 py-2 text-sm">Reset</button>
              <button onClick={step} disabled={converged} className="rounded-xl bg-slate-800 py-2 text-sm disabled:opacity-40">Step →</button>
              <button onClick={()=>setPlaying(!playing)} disabled={converged} className="rounded-xl bg-sky-500 py-2 text-sm font-bold disabled:opacity-40">{playing?"Pause":"▶ Play"}</button>
            </div>
            <p className="mt-3 text-sm text-slate-400">Iteration <b className="text-white">{iter}</b>{converged?" · ✅ converged — centres stopped moving":""}</p>
          </>:<>
            <label className="text-sm text-slate-300">Neighbourhood radius: <b className="text-white">{eps.toFixed(2)}</b></label>
            <input type="range" min="0.03" max="0.2" step="0.01" value={eps} onChange={e=>setEps(+e.target.value)} className="w-full accent-sky-400"/>
            <label className="text-sm text-slate-300">Min points to form a group: <b className="text-white">{minPts}</b></label>
            <input type="range" min="3" max="15" value={minPts} onChange={e=>setMinPts(+e.target.value)} className="w-full accent-sky-400"/>
            <button onClick={runDbscan} className="mt-3 w-full rounded-xl bg-sky-500 py-2 font-bold">Run DBSCAN</button>
            <p className="mt-2 text-xs text-slate-400">DBSCAN finds its own number of groups and marks lonely points as noise. Try it on moons & rings — K-Means fails there.</p>
          </>}
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="font-bold mb-2">How good are these groups?</h2>
          <div className="flex justify-between text-sm"><span className="text-slate-400">Silhouette score</span><b>{sil.toFixed(3)}</b></div>
          <div className="h-2 rounded bg-slate-800 mt-1"><div className="h-2 rounded bg-gradient-to-r from-rose-400 via-amber-300 to-lime-400" style={{width:`${Math.max(0,Math.min(100,(sil+1)/2*100))}%`}}/></div>
          <p className="text-sm mt-2 text-sky-300">{verdict}</p>
          {mode==="kmeans"&&<p className="text-sm text-slate-400 mt-1">Inertia (spread): <b className="text-white">{iner.toFixed(3)}</b> — lower is tighter.</p>}
          <h3 className="font-semibold text-sm mt-4 mb-1">Elbow chart — best K is where the curve bends</h3>
          <div className="flex items-end gap-1 h-20">{elb.map(e=><div key={e.k} className="flex-1 text-center"><div className={`rounded-t ${e.k===k?"bg-sky-400":"bg-slate-600"}`} style={{height:`${Math.max(6,e.inertia/maxElb*64)}px`}}/><div className="text-[10px] text-slate-400">{e.k}</div></div>)}</div>
        </div>

        <div className="flex gap-2">
          <button onClick={()=>download("clusters.csv","x,y,cluster\n"+pts.map((p,i)=>`${p.x.toFixed(4)},${p.y.toFixed(4)},${labels[i]}`).join("\n"),"text/csv")} className="flex-1 rounded-xl bg-slate-800 py-2 text-sm">⬇ CSV</button>
          <button onClick={()=>{setPts([]);setLabels([]);setCents([])}} className="flex-1 rounded-xl bg-slate-800 py-2 text-sm">Clear points</button>
        </div>
      </aside>
    </div>

    <section className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 grid md:grid-cols-2 gap-6 items-center">
      <div>
        <h2 className="text-2xl font-black">🎨 Same AI, on your photo</h2>
        <p className="text-slate-300 mt-2 text-sm leading-6">Upload any image and K-Means clusters its millions of pixels into the 6 colours that represent it best — exactly how palette generators and image compression work. Your photo never leaves this browser.</p>
        <label className="mt-4 inline-block cursor-pointer rounded-xl bg-sky-500 px-5 py-3 font-bold">Upload an image<input type="file" accept="image/*" className="hidden" onChange={e=>e.target.files?.[0]&&onImage(e.target.files[0])}/></label>
        {palette.length>0&&<div className="mt-4 space-y-2">{palette.map(p=><button key={p.hex} onClick={()=>navigator.clipboard?.writeText(p.hex)} className="flex w-full items-center gap-3 rounded-xl bg-slate-800 p-2 text-left"><span className="h-9 w-12 rounded-lg border border-white/20" style={{background:p.hex}}/><b>{p.hex}</b><span className="text-slate-400 text-sm">{Math.round(p.share*100)}% of pixels · tap to copy</span></button>)}</div>}
      </div>
      <div>{imgUrl?<img src={imgUrl} alt="Your uploaded" className="rounded-2xl max-h-80 w-full object-contain bg-slate-950"/>:<div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-slate-500">Your image preview will appear here</div>}</div>
    </section>

    <section className="mt-6 grid md:grid-cols-3 gap-4 text-sm">
      {[["1 · Assign","Every point joins its nearest centre. That is the colour you see."],["2 · Move","Each centre jumps to the average of its points. Press Step and watch."],["3 · Repeat","Assign → move → assign… until centres stop. Nobody labelled anything — the groups emerged."]].map(([t,d])=>
      <div key={t} className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5"><h3 className="font-bold text-sky-300">{t}</h3><p className="text-slate-300 mt-2 leading-6">{d}</p></div>)}
    </section>
    <footer className="text-center text-slate-500 text-sm mt-8">Built with Next.js + TypeScript · K-Means++ & DBSCAN implemented from scratch · No data uploaded, ever</footer>
  </main>;
}
