// ============================================================
// InterviewBanker — Extended Mock Data (English)
// ============================================================

import type { BlogPost } from "@/types";

export const allBlogPosts: BlogPost[] = [
  { slug: "/blog/leetcode-flattened-by-ai", title: "AI Will Eventually Flatten LeetCode — But Math Remains the Ultimate Moat", description: "When AI can autocomplete code and recite patterns, mathematical literacy becomes the true differentiator.", author: "Jimmy Lauren", date: "2026-06-06", category: "Interview Prep", image: "https://cms.gankinterview.com/api/media/file/tmp5qsg0ld0.jpg" },
  { slug: "/blog/stop-worshiping-prompts", title: "Stop Worshipping Prompts: The Real Moat of 2026 AI Agents is Harness Engineering", description: "What separates production-grade AI agents isn't clever prompting — it's the control harness architecture.", author: "Jimmy Lauren", date: "2026-06-06", category: "Technology", image: "https://cms.gankinterview.com/api/media/file/tmpbbegedq0.jpg" },
  { slug: "/blog/star-method-reframed", title: "Great at Coding But Failed HR? Reframe STAR Using a Product Marketing Mindset", description: "Treat yourself as the product. The STAR method is about narrative, not bullet points.", author: "Jimmy Lauren", date: "2026-06-06", category: "Interview Prep", image: "https://cms.gankinterview.com/api/media/file/tmpost6c2ot.jpg" },
];

// Question bank items
export interface QuestionBankItem {
  id: number; title: string; source: string; alsoAskedBy: string[];
  type: string; difficulty: string; language: string; tags: string[]; saveCount: number;
}

export const questionBankItems: QuestionBankItem[] = [
  { id: 1, title: "Difference between calloc and realloc in C", source: "Google", alsoAskedBy: ["Meta", "Amazon"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 2, title: "Array pointers vs pointer arrays in C", source: "Amazon", alsoAskedBy: ["ByteDance", "Tencent"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 3, title: "What is a dangling pointer in C/C++?", source: "Google", alsoAskedBy: ["Meta", "Microsoft"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 4, title: "Heap memory in C/C++ programs", source: "Microsoft", alsoAskedBy: ["Amazon", "Apple"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 5, title: "Dynamic memory allocation in C", source: "Netflix", alsoAskedBy: ["ByteDance", "Shopee"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 6, title: "Pointer to pointer in C", source: "Apple", alsoAskedBy: ["Tencent", "Huawei"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 7, title: "Declaration vs definition", source: "Amazon", alsoAskedBy: ["Alibaba", "Shopee"], type: "Concept", difficulty: "Easy", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 8, title: "Fundamental principles of memory operations", source: "Uber", alsoAskedBy: ["Amazon", "ByteDance"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
  { id: 9, title: "Program vs process in C/C++", source: "ByteDance", alsoAskedBy: ["Amazon", "Meta"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["Operating Systems"], saveCount: 0 },
  { id: 10, title: "Static storage in C/C++ programs", source: "Shopee", alsoAskedBy: ["ByteDance", "Google"], type: "Concept", difficulty: "Medium", language: "C/C++", tags: ["C Basics"], saveCount: 0 },
];

export const questionTypes = ["Concept", "Principle", "Design", "Coding", "Algorithm", "Testing", "Debugging", "System Design"];
export const popularCompanies = ["Google, Amazon, ByteDance", "Amazon, ByteDance, Tencent", "Google, ByteDance, Amazon, Microsoft", "Tencent, Amazon, Meta", "ByteDance, Amazon, Meta, Microsoft"];

export const campusStats = { total: 14914, lastUpdated: "2026-06-28", totalPages: 299 };

export const campusFilters = {
  industries: ["Technology", "Finance", "Internet/AI", "Securities", "Energy", "Semiconductor", "Biotech", "Automotive", "Real Estate", "Education", "Defense", "Telecom", "Hardware", "Logistics", "Aerospace", "Metals", "Media", "Consulting", "Food", "Construction", "Environmental", "Other"],
  cities: ["New York", "London", "Hong Kong", "Singapore", "Tokyo", "San Francisco", "Chicago", "Boston", "Shanghai", "Beijing"],
};

export const docsSidebar = [
  { title: "AI Assistant", items: [
    { label: "Quick Start", children: [{ label: "User Guide (Required)", href: "/docs" }, { label: "Installation & Login", href: "/docs/getting-started/installation" }, { label: "First Steps (Required)", href: "/docs/getting-started/first-steps" }] },
    { label: "User Guide", children: [{ label: "Basic Settings", href: "/docs/user-guide/core-features" }, { label: "Keyboard Shortcuts", href: "/docs/user-guide/shortcuts" }, { label: "Stealth Mode", href: "/docs/user-guide/stealth-mode" }, { label: "Custom API & Models", href: "/docs/user-guide/advanced-api-and-models" }, { label: "Knowledge Base", href: "/docs/user-guide/advanced-knowledge-base" }] },
    { label: "Troubleshooting", children: [{ label: "Common Issues", href: "/docs/troubleshooting/common-issues" }, { label: "Platform-Specific", href: "/docs/troubleshooting/platform-specific" }] },
  ]},
];
