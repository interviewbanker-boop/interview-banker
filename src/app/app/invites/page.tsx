"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { CopyIcon, MailIcon, MessageCircleIcon, CheckCircleIcon, UsersIcon, StarIcon } from "@/components/icons";

interface InviteRecord { id:string; email:string; name:string; status:"accepted"|"pending"|"expired"; dateInvited:string; dateAccepted?:string; rewardDays:number; }
const mockInviteCode = "IBKR2024XYZ9K3";
const mockInvites: InviteRecord[] = [
  { id:"1", email:"alex@example.com", name:"Alex Chen", status:"accepted", dateInvited:"2026-06-20", dateAccepted:"2026-06-25", rewardDays:30 },
  { id:"2", email:"sarah@example.com", name:"Sarah Kim", status:"accepted", dateInvited:"2026-06-15", dateAccepted:"2026-06-18", rewardDays:30 },
  { id:"3", email:"mike@example.com", name:"Mike Johnson", status:"pending", dateInvited:"2026-06-27", rewardDays:0 },
  { id:"4", email:"emma@example.com", name:"Emma Wilson", status:"pending", dateInvited:"2026-06-26", rewardDays:0 },
  { id:"5", email:"david@example.com", name:"David Park", status:"expired", dateInvited:"2026-05-01", rewardDays:0 },
  { id:"6", email:"lisa@example.com", name:"Lisa Brown", status:"accepted", dateInvited:"2026-06-10", dateAccepted:"2026-06-14", rewardDays:30 },
];

export default function InvitesPage() {
  const { user: fbUser } = useFirebaseAuth();
  const [copied, setCopied] = useState(false);
  const [invites] = useState<InviteRecord[]>(mockInvites);
  const stats = { total:invites.length, accepted:invites.filter(i=>i.status==="accepted").length, pending:invites.filter(i=>i.status==="pending").length, totalRewardDays:invites.filter(i=>i.status==="accepted").reduce((s,i)=>s+i.rewardDays,0) };

  const copyInviteCode = async () => { try { await navigator.clipboard.writeText(mockInviteCode); } catch { const i=document.createElement("input");i.value=mockInviteCode;document.body.appendChild(i);i.select();document.execCommand("copy");document.body.removeChild(i); } setCopied(true); setTimeout(()=>setCopied(false),2000); };
  const copyInviteLink = async () => { const link=`https://interviewbanker.com/signup?invite=${mockInviteCode}`; try { await navigator.clipboard.writeText(link); } catch { const i=document.createElement("input");i.value=link;document.body.appendChild(i);i.select();document.execCommand("copy");document.body.removeChild(i); } alert("Invite link copied!"); };
  const statusConfig: Record<string,{label:string;className:string}> = { accepted:{label:"Accepted",className:"bg-green-50 text-green-600"}, pending:{label:"Pending",className:"bg-amber-50 text-amber-600"}, expired:{label:"Expired",className:"bg-gray-50 text-gray-500"} };

  return <div className="max-w-4xl space-y-6">
    <div><h1 className="text-2xl font-bold text-foreground">Invite Friends</h1><p className="text-sm text-muted-foreground mt-1">Invite friends to InterviewBanker and earn rewards for both of you</p></div>
    {fbUser?.isGuest && <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">Guest users can use invites too. Sign in to permanently link rewards to your account.</div>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[{label:"Total Invites",value:stats.total,icon:UsersIcon,color:"text-blue-600"},{label:"Accepted",value:stats.accepted,icon:CheckCircleIcon,color:"text-green-600"},{label:"Pending",value:stats.pending,icon:UsersIcon,color:"text-amber-600"},{label:"Days Earned",value:`${stats.totalRewardDays} days`,icon:StarIcon,color:"text-primary"}].map(s=>{const I=s.icon;return<div key={s.label} className="bg-white border border-border rounded-xl p-5"><div className="flex items-center gap-2 mb-2"><I size={16} className={s.color}/><span className="text-xs text-muted-foreground">{s.label}</span></div><div className={`text-2xl font-bold ${s.color}`}>{s.value}</div></div>})}
    </div>
    <div className="bg-gradient-to-r from-primary to-purple-600 text-white rounded-2xl p-8 space-y-6">
      <div><h2 className="text-xl font-bold">Your Invite Code</h2><p className="text-sm opacity-80 mt-1">Share this code with friends — they'll get rewards when they sign up</p></div>
      <div className="bg-white/20 backdrop-blur rounded-xl p-4 flex items-center justify-between"><code className="text-2xl font-mono font-bold tracking-[0.2em]">{mockInviteCode}</code><button onClick={copyInviteCode} className={cn("px-5 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition-all",copied?"bg-green-500 text-white":"bg-white text-primary hover:bg-white/90")}><CopyIcon size={16}/>{copied?"Copied ✓":"Copy"}</button></div>
      <div><p className="font-semibold text-sm mb-3">Share via</p><div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[{label:"WhatsApp",icon:<MessageCircleIcon size={18}/>,action:()=>alert("Share via WhatsApp")},{label:"X/Twitter",icon:<MessageCircleIcon size={18}/>,action:()=>alert("Share via X/Twitter")},{label:"Email",icon:<MailIcon size={18}/>,action:()=>{window.location.href=`mailto:?subject=${encodeURIComponent("Join InterviewBanker")}&body=${encodeURIComponent(`Join InterviewBanker! Use my code: ${mockInviteCode}`)}`}},{label:"Copy Link",icon:<CopyIcon size={18}/>,action:copyInviteLink}].map(i=><button key={i.label} onClick={i.action} className="bg-white/20 hover:bg-white/30 rounded-xl p-3 flex flex-col items-center gap-1.5 transition-colors">{i.icon}<span className="text-xs font-medium">{i.label}</span></button>)}
      </div></div>
    </div>
    <div className="bg-white border border-border rounded-2xl overflow-hidden"><div className="p-6 border-b border-border"><h2 className="text-lg font-semibold">Invite History</h2></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted/30 border-b border-border">{["Name/Email","Status","Invited","Registered","Reward",""].map((h,i)=><th key={i} className={cn("text-xs font-semibold text-muted-foreground p-3",i===0?"text-left":i===5?"text-right":"text-center")}>{h}</th>)}</tr></thead><tbody>{invites.map(inv=>{const s=statusConfig[inv.status];return<tr key={inv.id} className="border-b border-border hover:bg-muted/10 transition-colors"><td className="p-3"><div className="font-medium">{inv.name}</div><div className="text-xs text-muted-foreground">{inv.email}</div></td><td className="p-3 text-center"><span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",s.className)}>{s.label}</span></td><td className="p-3 text-center text-muted-foreground text-xs">{inv.dateInvited}</td><td className="p-3 text-center text-muted-foreground text-xs">{inv.dateAccepted||"—"}</td><td className="p-3 text-center">{inv.rewardDays>0?<span className="text-xs font-bold text-green-600">+{inv.rewardDays} days</span>:<span className="text-xs text-muted-foreground">—</span>}</td><td className="p-3 text-right">{inv.status==="pending"&&<button className="text-xs text-primary font-medium hover:underline">Remind</button>}</td></tr>})}</tbody></table></div>{invites.length===0&&<div className="p-12 text-center text-muted-foreground text-sm">No invites yet. Share your code to get started!</div>}</div>
    <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-2xl p-8 space-y-4"><h2 className="text-xl font-bold text-foreground flex items-center gap-2">Reward Details</h2><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{[{icon:"🎁",title:"Per Successful Invite",desc:"You earn 30 days of Pro membership. No cap on rewards."},{icon:"⭐",title:"Friend Also Gets Rewards",desc:"They receive 7 days of free Pro membership upon signup."},{icon:"💳",title:"Unlimited Invites",desc:"No limit on how many friends you can invite."},{icon:"🏆",title:"Leaderboard Rewards",desc:"Top 10 inviters each month get an extra Premium month."}].map(i=><div key={i.title} className="flex items-start gap-4 bg-white/60 rounded-xl p-4"><span className="text-2xl shrink-0">{i.icon}</span><div><p className="font-semibold text-sm">{i.title}</p><p className="text-xs text-muted-foreground mt-1">{i.desc}</p></div></div>)}</div></div>
  </div>;
}
