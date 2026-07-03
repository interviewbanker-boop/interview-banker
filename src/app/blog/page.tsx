"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";
import { BLOG_ARTICLES, BLOG_CATEGORIES, type BlogArticle, type BlogComment } from "@/lib/blogData";
import { SearchIcon, ChevronLeftIcon, ChevronRightIcon, SparklesIcon, ArrowRightIcon } from "@/components/icons";

function ThumbsUpIcon({ size = 14 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>;
}
function ThumbsDownIcon({ size = 14 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10zM17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>;
}

const ITEMS_PER_PAGE = 6;

export default function BlogPage() {
  const [articles] = useState<BlogArticle[]>(BLOG_ARTICLES);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedArticle, setSelectedArticle] = useState<BlogArticle | null>(null);
  const [newComment, setNewComment] = useState("");
  const [commentAuthor, setCommentAuthor] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const filtered = articles.filter((a) => {
    if (activeCategory !== "All" && a.category !== activeCategory) return false;
    if (search && !a.title.toLowerCase().includes(search.toLowerCase()) && !a.excerpt.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const displayed = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const addComment = () => {
    if (!newComment.trim() || !selectedArticle) return;
    const comment: BlogComment = {
      id: "c" + Date.now(), author: commentAuthor || "Anonymous",
      text: newComment, date: new Date().toISOString().split("T")[0], likes: 0, dislikes: 0, replies: [],
    };
    selectedArticle.comments.push(comment);
    setNewComment(""); setCommentAuthor("");
  };

  const addReply = (commentId: string) => {
    if (!replyText.trim() || !selectedArticle) return;
    const findAndReply = (comments: BlogComment[]): boolean => {
      for (const c of comments) {
        if (c.id === commentId) { c.replies.push({ id: "r" + Date.now(), author: commentAuthor || "Anonymous", text: replyText, date: new Date().toISOString().split("T")[0], likes: 0, dislikes: 0, replies: [] }); return true; }
        if (findAndReply(c.replies)) return true;
      }
      return false;
    };
    findAndReply(selectedArticle.comments);
    setReplyText(""); setReplyTo(null);
  };

  // Single article view
  if (selectedArticle) {
    return (
      <>
        <Header navItems={navItems} />
        <main className="pt-24 pb-16">
          <div className="container-page max-w-3xl">
            <button onClick={() => setSelectedArticle(null)} className="text-sm text-primary hover:underline mb-6">← Back to Blog</button>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">{selectedArticle.category}</span>
              <span className="text-xs text-muted-foreground">{selectedArticle.readTime} read</span>
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">{selectedArticle.title}</h1>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mb-8">
              <span>{selectedArticle.author}</span><span>·</span><span>{selectedArticle.authorRole}</span><span>·</span><span>{selectedArticle.date}</span>
            </div>
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden mb-8 bg-muted">
              <Image src={selectedArticle.image} alt={selectedArticle.title} fill className="object-cover" />
            </div>
            <div className="prose prose-gray max-w-none text-sm leading-relaxed space-y-4">
              {selectedArticle.content.split("\n\n").map((p, i) => {
                if (p.startsWith("## ")) return <h2 key={i} className="text-xl font-bold mt-8 mb-4">{p.slice(3)}</h2>;
                if (p.startsWith("**") && p.endsWith("**")) return <h2 key={i} className="text-xl font-bold mt-8 mb-4">{p.slice(2, -2)}</h2>;
                if (p.startsWith("- ") || p.startsWith("* ")) {
                  return <ul key={i} className="list-disc pl-5 space-y-2 my-3">{p.split("\n").filter(l => l.startsWith("- ") || l.startsWith("* ")).map((l, j) => <li key={j}>{l.slice(2).replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")}</li>)}</ul>;
                }
                return <p key={i} dangerouslySetInnerHTML={{ __html: p.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />;
              })}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-border">
              {selectedArticle.tags.map(t => <span key={t} className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-full">{t}</span>)}
            </div>

            {/* Comments */}
            <div className="mt-10 pt-8 border-t border-border">
              <h3 className="text-lg font-bold mb-6">Comments ({selectedArticle.comments.length})</h3>
              {selectedArticle.comments.map(c => (
                <div key={c.id} className="mb-4 pb-4 border-b border-border last:border-0">
                  <div className="flex items-center gap-2 mb-1"><span className="text-sm font-semibold">{c.author}</span><span className="text-xs text-muted-foreground">{c.date}</span></div>
                  <p className="text-sm text-muted-foreground mb-2">{c.text}</p>
                  <div className="flex items-center gap-3">
                    <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-green-600" onClick={() => { c.likes++; }}><ThumbsUpIcon size={12}/> {c.likes}</button>
                    <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-500" onClick={() => { c.dislikes++; }}><ThumbsDownIcon size={12}/> {c.dislikes}</button>
                    <button className="text-xs text-muted-foreground hover:text-primary" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
                  </div>
                  {replyTo === c.id && (
                    <div className="mt-3 ml-4 flex gap-2">
                      <input placeholder="Your reply..." value={replyText} onChange={e => setReplyText(e.target.value)} className="flex-1 text-xs border border-border rounded-lg px-3 py-1.5" />
                      <button onClick={() => addReply(c.id)} className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg">Reply</button>
                    </div>
                  )}
                  {c.replies.map(r => (
                    <div key={r.id} className="ml-6 mt-2 pl-4 border-l-2 border-border">
                      <div className="flex items-center gap-2 mb-1"><span className="text-sm font-semibold">{r.author}</span><span className="text-xs text-muted-foreground">{r.date}</span></div>
                      <p className="text-sm text-muted-foreground">{r.text}</p>
                    </div>
                  ))}
                </div>
              ))}

              {/* Add Comment */}
              <div className="mt-6 bg-muted/30 rounded-xl p-4">
                <h4 className="text-sm font-semibold mb-3">Leave a Comment</h4>
                <input placeholder="Your name" value={commentAuthor} onChange={e => setCommentAuthor(e.target.value)} className="w-full text-sm border border-border rounded-lg px-3 py-2 mb-2" />
                <textarea placeholder="Write your comment..." value={newComment} onChange={e => setNewComment(e.target.value)} className="w-full text-sm border border-border rounded-lg px-3 py-2 h-20 resize-none mb-2" />
                <button onClick={addComment} disabled={!newComment.trim()} className="text-sm bg-gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 disabled:opacity-50">Post Comment</button>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Blog listing
  return (
    <>
      <Header navItems={navItems} />
      <main className="pt-16">
        <section className="py-16 bg-gradient-hero">
          <div className="container-page text-center">
            <h1 className="text-4xl font-bold text-foreground">Finance Career Blog</h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-xl mx-auto">Expert insights, interview strategies, and career advice from finance professionals</p>
          </div>
        </section>

        <section className="border-b border-border bg-white sticky top-16 z-30">
          <div className="container-page py-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {BLOG_CATEGORIES.map(cat => (
                <button key={cat} onClick={() => { setActiveCategory(cat); setPage(1); }}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${activeCategory === cat ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent"}`}>{cat}</button>
              ))}
            </div>
            <div className="relative">
              <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input type="text" placeholder="Search articles..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-8 pr-3 py-2 text-sm border border-border rounded-lg w-48 focus:outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
          </div>
        </section>

        <section className="py-12 bg-muted/30">
          <div className="container-page">
            {displayed.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">No articles found</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayed.map(a => (
                  <button key={a.id} onClick={() => setSelectedArticle(a)} className="text-left group bg-white rounded-2xl overflow-hidden border border-border hover:shadow-lg transition-all">
                    <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                      <Image src={a.image} alt={a.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                      <span className="absolute top-3 left-3 text-[10px] bg-white/90 backdrop-blur-sm text-foreground px-2.5 py-1 rounded-full font-medium">{a.category}</span>
                    </div>
                    <div className="p-5">
                      <h3 className="font-semibold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">{a.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-2">{a.excerpt}</p>
                      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{a.author}</span><span>·</span><span>{a.date}</span><span>·</span><span>{a.readTime}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-2">
                <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="w-9 h-9 rounded-lg border border-border flex items-center justify-center disabled:opacity-30 hover:bg-accent"><ChevronLeftIcon size={16} /></button>
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)} className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${page === i + 1 ? "bg-primary text-white" : "hover:bg-accent"}`}>{i + 1}</button>
                ))}
                <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="w-9 h-9 rounded-lg border border-border flex items-center justify-center disabled:opacity-30 hover:bg-accent"><ChevronRightIcon size={16} /></button>
              </div>
            )}
          </div>
        </section>

        {/* Write for Us CTA */}
        <section className="py-12 bg-white border-t border-border">
          <div className="container-page text-center max-w-xl mx-auto">
            <SparklesIcon size={24} className="text-primary mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Share Your Knowledge</h2>
            <p className="text-sm text-muted-foreground mb-6">Are you a finance professional with insights to share? Contribute to our blog and help the next generation of bankers.</p>
            <Link href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}`} className="inline-flex items-center gap-2 bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity">
              Submit Your Article
              <ArrowRightIcon size={16} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
