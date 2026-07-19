import fs from "node:fs";
const env=fs.readFileSync(".env.local","utf-8");
for(const line of env.split("\n")){const m=line.match(/^([A-Z0-9_]+)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,"");}
const key=process.env.SENDGRID_API_KEY;
console.log("FROM_EMAIL cfg =", process.env.SENDGRID_FROM_EMAIL);
console.log("key prefix =", key?.slice(0,6), "len", key?.length);
const h={Authorization:`Bearer ${key}`};
async function g(path){const r=await fetch("https://api.sendgrid.com/v3"+path,{headers:h});return [r.status, await r.text()];}
const [s1,vs]=await g("/verified_senders");
console.log("\n== verified_senders", s1, "==\n", vs.slice(0,800));
const [s2,dom]=await g("/whitelabel/domains");
console.log("\n== whitelabel/domains", s2, "==\n", dom.slice(0,1200));
process.exit(0);
