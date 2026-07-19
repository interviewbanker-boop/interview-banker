import fs from "node:fs";
const env=fs.readFileSync(".env.local","utf-8");
for(const line of env.split("\n")){const m=line.match(/^([A-Z0-9_]+)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,"");}
const key=process.env.SENDGRID_API_KEY;
const TO="davidpanye@gmail.com";
async function send(from){
  const r=await fetch("https://api.sendgrid.com/v3/mail/send",{method:"POST",
    headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
    body:JSON.stringify({personalizations:[{to:[{email:TO}]}],from:{email:from,name:"InterviewBanker"},
      subject:`[IB test] FROM ${from}`,content:[{type:"text/plain",value:`Test send from ${from} — code 123456`}]})});
  console.log(`FROM ${from} -> HTTP ${r.status}`, r.status===202?"✅ ACCEPTED":await r.text());
}
await send("noreply@interviewbanker.com");        // apex — expect 403
await send("noreply@www.interviewbanker.com");    // authenticated domain — expect 202
process.exit(0);
