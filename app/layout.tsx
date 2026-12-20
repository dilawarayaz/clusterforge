import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ClusterForge — AI Clustering Lab",
  description: "Watch AI find hidden groups in data: animated K-Means and DBSCAN, elbow chart, silhouette score, draw-your-own points, and photo colour clustering — all in your browser.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="bg-[#070b18] text-slate-100 antialiased">{children}</body></html>);
}
