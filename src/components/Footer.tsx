import React from "react";
import Link from "next/link";
import { MailIcon, MessageCircleIcon } from "@/components/icons";

export default function Footer() {
  return (
    <footer className="bg-gray-950 text-gray-400 pt-16 pb-8">
      <div className="container-page">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-gray-800">
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <img src="/logo-icon.png" alt="InterviewBanker" className="w-8 h-8 rounded-lg" />
              <span className="font-semibold text-white">InterviewBanker</span>
            </Link>
            <p className="text-sm leading-relaxed">AI-powered interview preparation platform. Land your dream finance job.</p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm">Quick Links</h4>
            <ul className="space-y-2.5 text-sm">
              {[{label:"Blog",href:"/blog"},{label:"Mock Interviews",href:"/mock-interview"},{label:"Interview Prep",href:"/app/interviews"},{label:"Job Board",href:"/campus"},{label:"Get Started",href:"/get-started"},{label:"Documentation",href:"/docs"},{label:"Finance Quiz",href:"/app/self-test"},{label:"Pricing",href:"/pricing"}].map(l=><li key={l.href}><Link href={l.href} className="hover:text-white transition-colors">{l.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm">Support</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/faq" className="inline-flex items-center gap-2 hover:text-white transition-colors"><MessageCircleIcon size={14}/>FAQ</Link></li>
              <li><a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}`} className="inline-flex items-center gap-2 hover:text-white transition-colors"><MailIcon size={14}/>{process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm">Legal</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/legal/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/legal/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© 2026 InterviewBanker. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/legal/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
            <span className="text-gray-700">·</span>
            <Link href="/legal/terms" className="hover:text-white transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
