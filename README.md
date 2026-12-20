# ClusterForge — AI Clustering Lab

**Live demo:** https://clusterforge-dilawars-projects-825d5766.vercel.app/

Watch AI find hidden groups in data — with no labels and no training answers.

## Features
- **Animated K-Means (K-Means++ seeding)** — press Play or Step and watch centres move until they converge
- **DBSCAN mode** — finds its own number of groups and marks noise; try it on the moons and rings where K-Means fails
- **5 datasets** — customer segments, blobs, moons, rings, pure noise — or draw your own points on the chart
- **Quality metrics** — silhouette score with a plain-English verdict, inertia, and an elbow chart to pick the best K
- **Photo colour clustering** — upload any image and K-Means extracts its 6 dominant colours with pixel share
- CSV export of points + cluster labels
- 100% client-side: no API keys, no uploads, nothing leaves your browser

## Tech stack
Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS. K-Means++, DBSCAN, silhouette and elbow computations implemented from scratch in `lib/cluster.ts`.

## Run locally
```bash
npm install
npm run dev
```
Then open http://localhost:3000
