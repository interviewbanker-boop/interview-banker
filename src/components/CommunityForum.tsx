"use client";

import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/useAuth";
import { loadSettings } from "@/lib/plans";
import {
  getPosts, createPost, deletePost, incrementView,
  getRepliesForPost, createReply, updateReply, deleteReply,
  voteOnItem, getUserVoteMap, createFlag, checkRateLimit,
  SORT_OPTIONS, COMMUNITY_CATEGORIES,
  type CommunityPost,
} from "@/lib/communityData";

// ── Simple Icons (to avoid adding new deps) ────────────────
const Icon = {
  MessageCircle: ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  Heart: ({ size = 16, filled }: { size?: number; filled?: boolean }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  ),
  Eye: ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  Flag: ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>
    </svg>
  ),
  Search: ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  Plus: ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
  ),
  ArrowLeft: ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
  ),
  Trash: ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
  ),
};

// ── Time formatter ──────────────────────────────────────────
function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

type ViewState = { mode: "list" } | { mode: "detail"; postId: string } | { mode: "new" };

// ── Main Component ──────────────────────────────────────────
export default function CommunityForum() {
  const { user } = useAuth();
  const isGuest = user?.isGuest || !user;
  const userId = user?.id || "guest";
  // Public-facing display name: username from settings, not real name
  const userName = (() => {
    if (isGuest) return "Guest";
    try { const s = loadSettings(); return s.username || user?.name?.split(" ")[0] || "User"; }
    catch { return user?.name?.split(" ")[0] || "User"; }
  })();

  const [view, setView] = useState<ViewState>({ mode: "list" });
  const [posts, setPosts] = useState<CommunityPost[]>(() => getPosts());
  const [voteMap, setVoteMap] = useState<Map<string, number>>(() => isGuest ? new Map() : getUserVoteMap(userId));
  const [sort, setSort] = useState<string>("newest");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PER_PAGE = 20;
  const [msg, setMsg] = useState("");

  const refresh = useCallback(() => {
    setPosts(getPosts());
    if (!isGuest) setVoteMap(getUserVoteMap(userId));
  }, [isGuest, userId]);

  // ── Filtered + sorted posts ──────────────────────────────
  const filtered = useMemo(() => {
    let list = [...posts];
    if (category !== "All") list = list.filter(p => p.category === category);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p => p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q));
    }
    switch (sort) {
      case "most_liked": list.sort((a, b) => b.likeCount - a.likeCount); break;
      case "most_replies": list.sort((a, b) => b.replyCount - a.replyCount); break;
      case "unanswered": list = list.filter(p => p.replyCount === 0); break;
      default: list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return list;
  }, [posts, category, search, sort]);

  // ── Auth gate helper ─────────────────────────────────────
  const requireAuth = (action: string): boolean => {
    if (!isGuest) return true;
    setMsg(`Sign in to ${action}.`);
    return false;
  };

  // ── Post actions ─────────────────────────────────────────
  const handleVote = async (targetId: string, targetType: "post" | "reply", value: 1 | -1) => {
    if (!requireAuth("vote")) return;
    const result = voteOnItem(userId, targetId, targetType, value);
    setVoteMap(prev => { const n = new Map(prev); if (result.liked) n.set(targetId, 1); else if (result.disliked) n.set(targetId, -1); else n.delete(targetId); return n; });
    refresh();
  };

  // ── New post ─────────────────────────────────────────────
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newCategory, setNewCategory] = useState("General");

  const handleCreatePost = async () => {
    if (!requireAuth("create a post")) return;
    if (!newTitle.trim() || !newBody.trim()) { setMsg("Title and body are required."); return; }
    const rate = checkRateLimit(userId);
    if (!rate.allowed) { setMsg(`Slow down — wait ${rate.waitSeconds}s.`); return; }
    // Server-side auth gate
    try {
      const res = await fetch("/api/community", { method: "POST", headers: { "Content-Type": "application/json", "x-user-id": userId, "x-user-name": userName }, body: JSON.stringify({ action: "create_post" }) });
      if (!res.ok) { setMsg("Sign in required to post."); return; }
    } catch {}
    createPost({ title: newTitle.trim(), body: newBody.trim(), authorId: userId, authorName: userName, category: newCategory, tags: [newCategory.toLowerCase()] });
    setNewTitle(""); setNewBody(""); setNewCategory("General");
    setMsg("Post created!");
    setTimeout(() => setMsg(""), 2000);
    setView({ mode: "list" });
    refresh();
  };

  // ── Delete post ──────────────────────────────────────────
  const handleDeletePost = (postId: string) => {
    if (!confirm("Delete this post and all replies?")) return;
    deletePost(postId, userId);
    refresh();
    if (view.mode === "detail" && view.postId === postId) setView({ mode: "list" });
  };

  // ── Flag ─────────────────────────────────────────────────
  const handleFlag = (targetId: string, targetType: "post" | "reply") => {
    if (!requireAuth("flag content")) return;
    const reason = prompt("Why are you flagging this? (spam, harassment, off-topic, other)");
    if (!reason) return;
    createFlag({ targetId, targetType, reason, flaggedBy: userId });
    setMsg("Flagged for review. Thank you.");
    setTimeout(() => setMsg(""), 2000);
  };

  // ── View post detail ─────────────────────────────────────
  const currentPost = view.mode === "detail" ? posts.find(p => p.id === view.postId) : null;
  const currentReplies = view.mode === "detail" ? getRepliesForPost(view.postId) : [];

  // ── Reply to post ────────────────────────────────────────
  const [replyBody, setReplyBody] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);

  const handleReply = async () => {
    if (!requireAuth("reply")) return;
    if (!replyBody.trim() || view.mode !== "detail") return;
    const rate = checkRateLimit(userId);
    if (!rate.allowed) { setMsg(`Slow down — wait ${rate.waitSeconds}s.`); return; }
    try {
      const res = await fetch("/api/community", { method: "POST", headers: { "Content-Type": "application/json", "x-user-id": userId, "x-user-name": userName }, body: JSON.stringify({ action: "create_reply" }) });
      if (!res.ok) { setMsg("Sign in required to reply."); return; }
    } catch {}
    createReply({ postId: view.postId, body: replyBody.trim(), authorId: userId, authorName: userName, parentReplyId: replyToId });
    setReplyBody(""); setReplyToId(null);
    setMsg("Reply posted!");
    setTimeout(() => setMsg(""), 2000);
    refresh();
  };

  // ── Render: List view ────────────────────────────────────
  if (view.mode === "list") {
    return (
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h3 className="font-semibold text-lg">Community Forum</h3>
          <button
            onClick={() => requireAuth("create a post") && setView({ mode: "new" })}
            className="flex items-center gap-1.5 bg-gradient-brand text-white px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <Icon.Plus size={14} /> New Post
          </button>
        </div>

        {/* Search + Sort + Filter */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Icon.Search size={14} /></span>
            <input
              type="text" placeholder="Search posts…" value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-3 py-2 text-xs border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }} className="text-xs border border-border rounded-lg px-3 py-2 bg-white">
            {SORT_OPTIONS.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
          <select value={category} onChange={e => { setCategory(e.target.value); setPage(1); }} className="text-xs border border-border rounded-lg px-3 py-2 bg-white">
            <option value="All">All Categories</option>
            {COMMUNITY_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {msg && <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700 mb-3">{msg}</div>}

        {/* Post list */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            <p className="font-medium mb-1">No posts yet</p>
            <p className="text-xs">Be the first to start a discussion!</p>
          </div>
        ) : (
          <>
          <div className="text-xs text-muted-foreground mb-2">Showing {Math.min(PER_PAGE, filtered.length)} of {filtered.length.toLocaleString()} posts</div>
          <div className="space-y-2">
            {filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(post => (
              <div key={post.id} className="bg-white border border-border rounded-xl p-4 hover:border-primary/30 transition-colors cursor-pointer"
                onClick={() => { incrementView(post.id); setView({ mode: "detail", postId: post.id }); }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm text-foreground hover:text-primary transition-colors line-clamp-1">
                      {post.title}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{post.body}</p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{post.category}</span>
                      <span className="text-[10px] text-muted-foreground">{post.authorName}</span>
                      <span className="text-[10px] text-muted-foreground">{timeAgo(post.createdAt)}</span>
                      {post.editedAt && <span className="text-[10px] text-muted-foreground italic">(edited)</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground shrink-0">
                    <span className="flex items-center gap-1"><Icon.Heart size={12} filled={voteMap.get(post.id) === 1} />{post.likeCount}</span>
                    <span className="flex items-center gap-1"><Icon.MessageCircle size={12} />{post.replyCount}</span>
                    <span className="flex items-center gap-1"><Icon.Eye size={12} />{post.viewCount}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Pagination */}
          {Math.ceil(filtered.length / PER_PAGE) > 1 && (
            <div className="flex items-center justify-center gap-1 mt-4">
              {page > 1 && <button onClick={() => setPage(page - 1)} className="text-xs px-3 py-1.5 rounded-lg border border-border hover:bg-accent transition-colors">← Prev</button>}
              {Array.from({ length: Math.min(5, Math.ceil(filtered.length / PER_PAGE)) }, (_, i) => {
                const totalPages = Math.ceil(filtered.length / PER_PAGE);
                let p: number;
                if (totalPages <= 5) p = i + 1;
                else if (page <= 3) p = i + 1;
                else if (page >= totalPages - 2) p = totalPages - 4 + i;
                else p = page - 2 + i;
                if (p < 1 || p > totalPages) return null;
                return <button key={p} onClick={() => setPage(p)} className={page === p ? "w-8 h-8 rounded-lg bg-primary text-white text-xs font-medium" : "w-8 h-8 rounded-lg hover:bg-accent text-xs font-medium text-muted-foreground"}>{p}</button>;
              })}
              {page < Math.ceil(filtered.length / PER_PAGE) && <button onClick={() => setPage(page + 1)} className="text-xs px-3 py-1.5 rounded-lg border border-border hover:bg-accent transition-colors">Next →</button>}
            </div>
          )}
          </>
        )}
      </div>
    );
  }

  // ── Render: New post composer ────────────────────────────
  if (view.mode === "new") {
    return (
      <div>
        <button onClick={() => setView({ mode: "list" })} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4">
          <Icon.ArrowLeft size={14} /> Back to discussions
        </button>
        <h3 className="font-semibold text-lg mb-4">New Discussion</h3>
        {msg && <div className={cn("rounded-lg p-3 text-xs mb-3", msg.includes("created") ? "bg-green-50 border border-green-200 text-green-700" : "bg-red-50 border border-red-200 text-red-700")}>{msg}</div>}
        <div className="bg-white border border-border rounded-2xl p-6 space-y-4">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Title</label>
            <input type="text" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="What's your question?" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Category</label>
            <select value={newCategory} onChange={e => setNewCategory(e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-white">
              {COMMUNITY_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Body <span className="text-muted-foreground/50">(Markdown supported)</span></label>
            <textarea value={newBody} onChange={e => setNewBody(e.target.value)} rows={8} placeholder="Describe your question in detail…&#10;&#10;You can use **bold**, *italic*, and `code`." className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y" />
          </div>
          <div className="flex gap-3">
            <button onClick={handleCreatePost} disabled={!newTitle.trim() || !newBody.trim()} className="bg-gradient-brand text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">Post Discussion</button>
            <button onClick={() => setView({ mode: "list" })} className="text-sm text-muted-foreground hover:text-foreground">Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Render: Post detail ──────────────────────────────────
  if (view.mode === "detail" && currentPost) {
    const topReplies = currentReplies.filter(r => !r.parentReplyId);
    const childReplies = (parentId: string) => currentReplies.filter(r => r.parentReplyId === parentId);

    return (
      <div>
        <button onClick={() => { refresh(); setView({ mode: "list" }); }} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4">
          <Icon.ArrowLeft size={14} /> Back to discussions
        </button>
        {msg && <div className={cn("rounded-lg p-3 text-xs mb-3", msg.includes("posted") || msg.includes("liked") ? "bg-green-50 border border-green-200 text-green-700" : "bg-red-50 border border-red-200 text-red-700")}>{msg}</div>}

        {/* Post */}
        <div className="bg-white border border-border rounded-2xl p-6 mb-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h2 className="text-lg font-bold text-foreground">{currentPost.title}</h2>
              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                <span className="bg-muted px-2 py-0.5 rounded-full">{currentPost.category}</span>
                <span>{currentPost.authorName}</span>
                <span>{timeAgo(currentPost.createdAt)}</span>
                {currentPost.editedAt && <span className="italic">(edited)</span>}
              </div>
              <div className="mt-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap">{currentPost.body}</div>
              <div className="flex items-center gap-4 mt-4">
                <button onClick={(e) => { e.stopPropagation(); handleVote(currentPost.id, "post", 1); }} className={cn("flex items-center gap-1 text-xs font-medium transition-colors", voteMap.get(currentPost.id) === 1 ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                  <Icon.Heart size={14} filled={voteMap.get(currentPost.id) === 1} /> {currentPost.likeCount}
                </button>
                <button onClick={(e) => { e.stopPropagation(); handleVote(currentPost.id, "post", -1); }} className={cn("flex items-center gap-1 text-xs font-medium transition-colors", voteMap.get(currentPost.id) === -1 ? "text-red-500" : "text-muted-foreground hover:text-red-500")}>
                  ▼ {currentPost.dislikeCount}
                </button>
                {currentPost.authorId === userId && (
                  <button onClick={() => handleDeletePost(currentPost.id)} className="text-xs text-muted-foreground hover:text-red-500 transition-colors"><Icon.Trash size={12} /> Delete</button>
                )}
                {currentPost.authorId !== userId && (
                  <button onClick={() => handleFlag(currentPost.id, "post")} className="text-xs text-muted-foreground hover:text-amber-500 transition-colors"><Icon.Flag size={12} /> Report</button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Replies */}
        <h4 className="font-semibold text-sm mb-3">{currentReplies.length} Repl{currentReplies.length === 1 ? "y" : "ies"}</h4>
        {currentReplies.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-xs">No replies yet. Be the first to respond!</div>
        )}

        {topReplies.map(reply => (
          <div key={reply.id} className="mb-3">
            <div className="bg-white border border-border rounded-xl p-4 ml-0">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                <span className="font-medium text-foreground">{reply.authorName}</span>
                <span>{timeAgo(reply.createdAt)}</span>
                {reply.editedAt && <span className="italic">(edited)</span>}
                {reply.authorId === currentPost.authorId && <span className="bg-primary/10 text-primary text-[9px] px-1.5 py-0.5 rounded-full font-medium">OP</span>}
              </div>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{reply.body}</p>
              <div className="flex items-center gap-3 mt-2">
                <button onClick={() => handleVote(reply.id, "reply", 1)} className={cn("flex items-center gap-1 text-xs transition-colors", voteMap.get(reply.id) === 1 ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                  <Icon.Heart size={12} filled={voteMap.get(reply.id) === 1} /> {reply.likeCount}
                </button>
                <button onClick={() => { setReplyToId(reply.id); document.getElementById("reply-input")?.focus(); }} className="text-xs text-muted-foreground hover:text-primary transition-colors">Reply</button>
                {reply.authorId === userId && <button onClick={() => { const b = prompt("Edit your reply:", reply.body); if (b && b.trim()) { updateReply(reply.id, userId, b.trim()); refresh(); } }} className="text-xs text-muted-foreground hover:text-foreground">Edit</button>}
                {reply.authorId === userId && <button onClick={() => { if (confirm("Delete this reply?")) { deleteReply(reply.id, userId); refresh(); } }} className="text-xs text-muted-foreground hover:text-red-500"><Icon.Trash size={10} /></button>}
                {reply.authorId !== userId && <button onClick={() => handleFlag(reply.id, "reply")} className="text-xs text-muted-foreground hover:text-amber-500"><Icon.Flag size={10} /></button>}
              </div>
            </div>
            {/* Nested replies (1 level deep) */}
            {childReplies(reply.id).map(child => (
              <div key={child.id} className="bg-muted/20 border border-border rounded-xl p-4 ml-6 mt-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <span className="font-medium text-foreground">{child.authorName}</span>
                  <span>{timeAgo(child.createdAt)}</span>
                  {child.authorId === currentPost.authorId && <span className="bg-primary/10 text-primary text-[9px] px-1.5 py-0.5 rounded-full font-medium">OP</span>}
                </div>
                <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{child.body}</p>
                <div className="flex items-center gap-3 mt-2">
                  <button onClick={() => handleVote(child.id, "reply", 1)} className={cn("flex items-center gap-1 text-xs transition-colors", voteMap.get(child.id) === 1 ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                    <Icon.Heart size={12} filled={voteMap.get(child.id) === 1} /> {child.likeCount}
                  </button>
                  {child.authorId === userId && <button onClick={() => { if (confirm("Delete this reply?")) { deleteReply(child.id, userId); refresh(); } }} className="text-xs text-muted-foreground hover:text-red-500"><Icon.Trash size={10} /></button>}
                </div>
              </div>
            ))}
          </div>
        ))}

        {/* Reply composer */}
        <div className="bg-white border border-border rounded-2xl p-5 mt-4">
          {isGuest ? (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-2">Sign in to reply</p>
              <Link href={`/auth/login?redirect=${encodeURIComponent("/app/resources?tab=community")}`} className="text-sm text-primary font-medium hover:underline">Sign In →</Link>
            </div>
          ) : (
            <>
              {replyToId && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  Replying to a comment
                  <button onClick={() => setReplyToId(null)} className="text-primary hover:underline">Cancel</button>
                </div>
              )}
              <textarea id="reply-input" value={replyBody} onChange={e => setReplyBody(e.target.value)} rows={4} placeholder="Write your reply…" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y mb-3" />
              <button onClick={handleReply} disabled={!replyBody.trim()} className="bg-gradient-brand text-white px-5 py-2 rounded-lg text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">Post Reply</button>
            </>
          )}
        </div>
      </div>
    );
  }

  return null;
}
