// Run from Cloud Shell with Node.js 22+ and an authorized gcloud account.
const { execFileSync } = require("node:child_process");
const { samplingFields } = require("../functions/question-sampling");

const api = "https://firestore.googleapis.com/v1/projects/bibleline-dev/databases/(default)/documents";

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== "--apply")) {
    throw new Error("Run with no arguments for a dry run or --apply to write.");
  }
  const token = execFileSync("gcloud", ["auth", "print-access-token"], { encoding: "utf8" }).trim();
  async function request(url, body) {
    const response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  }

  const writes = [];
  let scanned = 0;
  let pageToken;
  do {
    const url = new URL(api + "/questions");
    url.searchParams.set("pageSize", "200");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const page = await request(url);
    for (const doc of page.documents ?? []) {
      scanned++;
      const id = doc.name.split("/").at(-1);
      const fields = doc.fields ?? {};
      const { sampleKey, sampleScopes } = samplingFields(id, {
        gameType: fields.gameType?.stringValue,
        difficulty: fields.difficulty?.stringValue,
        category: fields.category?.stringValue,
      });
      const oldScopes = fields.sampleScopes?.arrayValue?.values?.map((value) => value.stringValue);
      if (fields.sampleKey?.stringValue === sampleKey &&
        JSON.stringify(oldScopes) === JSON.stringify(sampleScopes)) continue;

      writes.push({
        update: { name: doc.name, fields: {
          sampleKey: { stringValue: sampleKey },
          sampleScopes: { arrayValue: { values: sampleScopes.map((stringValue) => ({ stringValue })) } },
        }},
        updateMask: { fieldPaths: ["sampleKey", "sampleScopes"] },
        currentDocument: { updateTime: doc.updateTime },
      });
    }
    pageToken = page.nextPageToken;
  } while (pageToken);

  if (!scanned) throw new Error("No questions found in bibleline-dev.");
  console.log(`bibleline-dev: ${scanned} questions checked; ${writes.length} need sampling fields.`);
  if (!args.length) return;
  for (let offset = 0; offset < writes.length; offset += 200) {
    await request(api + ":commit", { writes: writes.slice(offset, offset + 200) });
  }
  console.log(`Updated ${writes.length} questions. Run again without --apply to verify.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
