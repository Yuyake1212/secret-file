const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

initializeApp();

const db = getFirestore();
const REGION = "asia-northeast1";
const INACTIVE_MS = 24 * 60 * 60 * 1000;

// Any meaningful change to room data refreshes the room's activity timestamp.
// This lets the scheduled cleanup distinguish active rooms from abandoned ones.
async function touchRoom(roomId) {
  if (!roomId) return;
  const roomRef = db.collection("rooms").doc(roomId);
  try {
    await roomRef.update({ updatedAt: Timestamp.now() });
  } catch (error) {
    if (error.code !== 5) throw error; // Ignore a room already removed.
  }
}

exports.touchRoomOnMemberChange = onDocumentWritten(
  { document: "rooms/{roomId}/members/{memberId}", region: REGION },
  (event) => touchRoom(event.params.roomId)
);

exports.touchRoomOnSecretChange = onDocumentWritten(
  { document: "rooms/{roomId}/secrets/{secretId}", region: REGION },
  (event) => touchRoom(event.params.roomId)
);

exports.touchRoomOnGameChange = onDocumentWritten(
  { document: "rooms/{roomId}/game/{gameDoc}", region: REGION },
  (event) => touchRoom(event.params.roomId)
);

exports.touchRoomOnVoteChange = onDocumentWritten(
  { document: "rooms/{roomId}/game/{gameDoc}/votes/{voteId}", region: REGION },
  (event) => touchRoom(event.params.roomId)
);

exports.touchRoomOnAdminChange = onDocumentWritten(
  { document: "rooms/{roomId}/admin/{adminDoc}", region: REGION },
  (event) => touchRoom(event.params.roomId)
);

// Runs daily. A room is removed only after 24 hours without room activity.
// recursiveDelete is important: deleting a parent Firestore document alone
// does NOT remove its members, secrets, game data, votes, or admin subcollections.
exports.deleteInactiveRooms = onSchedule(
  {
    schedule: "every 60 minutes",
    timeZone: "Asia/Tokyo",
    region: REGION,
    timeoutSeconds: 540,
    memory: "512MiB",
  },
  async () => {
    const cutoff = Timestamp.fromMillis(Date.now() - INACTIVE_MS);
    const snapshot = await db.collection("rooms")
      .where("updatedAt", "<", cutoff)
      .get();

    let deleted = 0;
    for (const roomDoc of snapshot.docs) {
      // Re-read immediately before deletion so a room that became active
      // after the query was formed is not accidentally removed.
      const latest = await roomDoc.ref.get();
      if (!latest.exists) continue;
      const updatedAt = latest.get("updatedAt");
      const createdAt = latest.get("createdAt");
      const lastActivity = updatedAt || createdAt;
      if (!lastActivity || lastActivity.toMillis() >= cutoff.toMillis()) continue;

      await db.recursiveDelete(roomDoc.ref);
      deleted += 1;
      console.log("Deleted inactive room:", roomDoc.id);
    }
    console.log(`Inactive room cleanup complete. Deleted: ${deleted}`);
  }
);
