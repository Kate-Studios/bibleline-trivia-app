const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const questions = require("../questions.seed.json");

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

initializeApp({
  projectId: "demo-bibleline",
});

const db = getFirestore();

async function seed() {
  if (questions.length !== 20) {
    throw new Error("Unexpected question count.");
  }

  const batch = db.batch();

  for (const question of questions) {
    const ref = db.collection("questions").doc(question.id);
    batch.set(ref, question);
  }

  await batch.commit();

  console.log(`Seeded ${questions.length} emulator questions.`);
}

seed().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});