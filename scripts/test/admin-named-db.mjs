import fs from "node:fs";
const env=fs.readFileSync(".env.local","utf-8");
for(const line of env.split("\n")){const m=line.match(/^([A-Z0-9_]+)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,"");}
const admin=(await import("firebase-admin")).default;
const {getFirestore}=await import("firebase-admin/firestore");
const app=admin.initializeApp();
const db=getFirestore(app,"interviewbanker");   // <-- named database
try{
  await db.collection("_diagnostic").doc("ping").set({at:Date.now(),test:"named-db"});
  const s=await db.collection("_diagnostic").doc("ping").get();
  console.log("✅ NAMED-DB WRITE+READ OK:",JSON.stringify(s.data()));
}catch(e){console.log("❌ FAILED code",e.code,e.message);}
process.exit(0);
