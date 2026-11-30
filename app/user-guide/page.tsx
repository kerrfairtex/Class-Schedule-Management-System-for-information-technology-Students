import fs from "fs";
import path from "path";
import { renderMarkdown } from "@/lib/markdown";
import { PageHero } from '@/components/public/PageHero';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';

export const dynamic = "force-dynamic";

export const metadata = {
  title: "User Guide — TRAC BSIT CSMS",
  description: "Complete user guide for the Class Schedule Management System.",
};

export default function UserGuidePage() {
  const raw = fs.readFileSync(
    path.join(process.cwd(), "docs", "USER_GUIDE.md"),
    "utf-8"
  );
  const lines = raw.split("\n");
  const md = lines.slice(3).join("\n");
  const html = renderMarkdown(md);
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main>
        <PageHero
          width="max-w-5xl"
          eyebrow="User guide"
          title="Class Schedule Management System"
          lead="How to use the public pages and the staff portal."
        />
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
          <article className="user-guide rounded-xl border border-line bg-surface p-5 shadow-card sm:p-8" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
