import fs from "node:fs";
const env = fs.readFileSync(".env.local","utf-8");
for (const line of env.split("\n")){const m=line.match(/^([A-Z0-9_]+)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,"");}
const admin=(await import("firebase-admin")).default;
const app=admin.initializeApp();
const project="interviewbanker-82083";
const token=await app.options.credential.getAccessToken();
const at=token.access_token;
const r=await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases`,{headers:{Authorization:`Bearer ${at}`}});
console.log("HTTP",r.status);
console.log(await r.text());
process.exit(0);
