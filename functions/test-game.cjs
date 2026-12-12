const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";

const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

initializeApp({ projectId: "demo-bibleline" });

const db = getFirestore();
const adminAuth = getAuth();
const questions = require("../questions.seed.json");

const functionsUrl = "http://127.0.0.1:5001/demo-bibleline/us-central1";
const firestoreUrl =
  "http://127.0.0.1:8080/v1/projects/demo-bibleline/databases/(default)/documents";
const signInUrl =
  "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key";

async function createTestPlayer() {
  const email = `player-${randomUUID()}@example.test`;
  const password = randomUUID();

  const user = await adminAuth.createUser({
    email,
    password,
    displayName: "Test Player",
    emailVerified: true,
  });

  const response = await fetch(signInUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });

  assert.ok(response.ok, `Emulator login failed (${response.status}).`);

  const login = await response.json();
  assert.ok(login.idToken, "Emulator login returned no token.");

  return { uid: user.uid, token: login.idToken };
}

async function call(name, data, token) {
  const headers = { "Content-Type": "application/json" };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${functionsUrl}/${name}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ data }),
  });

  const body = await response.json();

  if (!response.ok) {
    const error = new Error(body.error?.message || `${name} failed.`);
    error.code = body.error?.status;
    throw error;
  }

  return body.result;
}

function playerRequest(path, token, options = {}) {
  return fetch(`${firestoreUrl}/${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
}

async function test() {
  const { uid, token } = await createTestPlayer();

  await assert.rejects(
    () => call("startGame", {}),
    { code: "UNAUTHENTICATED" }
  );
  console.log("Unauthenticated gameplay: PASSED");

  let game = await call("startGame", {
    questionCount: 5,
    gameType: "multiple_choice",
    difficulty: "all",
    category: "all",
  }, token);

  assert.equal(game.totalQuestions, 5);
  assert.equal(game.question.correctAnswer, undefined);
  console.log("Game creation: PASSED");

  let feedback;
  let finalSubmission;

  for (let i = 0; i < 5; i++) {
    const question = questions.find(item => item.id === game.question.id);
    assert.ok(question, `Question ${game.question.id} is missing from the seed.`);

    finalSubmission = {
      gameId: game.gameId,
      questionIndex: i,
      answer: question.correctAnswer,
    };

    feedback = await call("submitAnswer", finalSubmission, token);
    assert.equal(feedback.correct, true);
    assert.equal(feedback.completed, i === 4);

    if (!feedback.completed) {
      const next = await call("nextQuestion", {
        gameId: game.gameId,
        questionIndex: i + 1,
      }, token);

      game = { ...game, ...next };
      assert.equal(game.question.correctAnswer, undefined);
    }
  }

  assert.equal(feedback.score, 5);
  assert.equal(feedback.earnedXP, 55);
  console.log("Private answers in game responses: PASSED");
  console.log("Server scoring: PASSED");
  console.log("XP calculation: PASSED");

  const profileRef = db.collection("users").doc(uid);
  const profile = (await profileRef.get()).data();

  assert.equal(profile.xp, 55);
  assert.equal(profile.streak, 1);
  assert.equal(profile.level, 1);
  console.log("Profile progression: PASSED");

  const history = await profileRef.collection("games").doc(game.gameId).get();

  assert.equal(history.exists, true);
  console.log("Persistent game results: PASSED");

  await call("submitAnswer", finalSubmission, token);
  assert.equal((await profileRef.get()).data().xp, 55);
  console.log("Duplicate reward protection: PASSED");

  assert.equal(
    (await playerRequest("questions/q001", token)).status,
    403,
    "Player was expected to be denied direct access to the question bank."
  );
  console.log("Direct answer-key read blocked: PASSED");

  assert.equal(
    (await playerRequest(`activeGames/${uid}`, token)).status,
    403,
    "Player was expected to be denied direct access to active game data."
  );
  console.log("Direct active-game read blocked: PASSED");

  const historyPath = `users/${uid}/games/${game.gameId}`;

  assert.equal(
    (await playerRequest(historyPath, token)).status,
    200,
    "The owner should be able to read their completed game."
  );
  console.log("Player can read own game history: PASSED");

  const otherPlayer = await createTestPlayer();

  assert.equal(
    (await playerRequest(historyPath, otherPlayer.token)).status,
    403,
    "A different verified player should be denied access to this game."
  );
  console.log("Another verified player cannot read that game: PASSED");

  const xpUpdate = await playerRequest(
    `users/${uid}?updateMask.fieldPaths=xp`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify({
        fields: { xp: { integerValue: "999999" } },
      }),
    }
  );

  assert.equal(xpUpdate.status, 403, "A player should be denied direct XP writes.");
  assert.equal((await profileRef.get()).data().xp, 55);
  console.log("Direct XP changes blocked: PASSED");

  console.log("\nALL BACKEND TESTS PASSED");
}

test().catch(error => {
  console.error("TEST FAILED:", error.message);
  process.exitCode = 1;
});