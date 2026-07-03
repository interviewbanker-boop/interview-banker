// GET /api/users/average-24h
// Returns 24-hour average user count for phase switching in live counter
import { NextResponse } from "next/server";

export async function GET() {
  // In production: query Firestore for actual active users in last 24 hours
  // const snapshot = await db.collection("users")
  //   .where("lastActive", ">", new Date(Date.now() - 24*60*60*1000))
  //   .count().get();
  // const average24h = snapshot.data().count;

  // For now: return simulated data (below threshold = startup phase)
  // When real data is connected and 24h avg exceeds 100, the counter switches automatically
  const simulated = {
    average24h: 45, // Below 100 = stay in startup phase
    currentUsers: 0,
    timestamp: new Date().toISOString(),
    note: "Replace with real Firestore query for production",
  };

  return NextResponse.json(simulated);
}
