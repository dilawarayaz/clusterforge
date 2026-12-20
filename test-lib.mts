import {preset,runKMeans,dbscan,silhouette,elbow,imagePalette} from "./lib/cluster.ts";
let pass=0,fail=0;const ok=(n:string,c:boolean)=>{c?pass++:fail++;console.log(c?"PASS":"FAIL",n)};
const blobs=preset("blobs");ok("180 blobs",blobs.length===180);
const km=runKMeans(blobs,3);ok("kmeans 3 groups used",new Set(km.labels).size===3);
ok("silhouette blobs >0.4",silhouette(blobs,km.labels)>0.4);
const moons=preset("moons");const db=dbscan(moons,0.05,5);ok("dbscan moons >=2 groups",new Set(db.filter(x=>x>=0)).size>=2);
const e=elbow(blobs,8);ok("elbow decreasing",e[0].inertia>e[7].inertia);
const data=new Uint8ClampedArray(400*4);for(let i=0;i<400;i++){const c=i<200?[255,0,0]:[0,0,255];data.set([...c,255],i*4)}
const pal=imagePalette(data,2);ok("palette finds red/blue",pal.length===2&&pal[0].share>0.4);
console.log(`${pass} passed, ${fail} failed`);if(fail)process.exit(1);
