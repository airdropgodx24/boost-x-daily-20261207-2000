// Krypton Boost — make.fun entry for "Boost make.fun's newest posts on X"
// (boost-x-daily-20261207-2000).
//
// The entry itself is the posts: up to 4 posts of our own on X, all from one
// public account (@KryptonUnicorn), each a quote of, or a direct reply to, a
// different one of make.fun's newest posts on x.com/makefunai, each carrying
// make.fun (or @makefunai) and one of our play codes in its own words. Their
// addresses are handed in as POSTS.json at the repository root, which the
// house reads from the repo and scores from X (likes + 2 x reposts +
// 2 x quotes per post).
//
// What this program does is deliberately tiny: it hands POSTS.json to the
// grader. It reads POSTS.json from the repository root, checks it is a JSON
// object with a "posts" array of 0-4 https://x.com/<handle>/status/<id>
// addresses, and writes the exact same bytes to /output/POSTS.json, then
// exits 0. Nothing this program writes is scored; the house overwrites
// /output/posts.counts.json with its own reading of the posts.
//
// Node 22, standard library only, no network, no environment secrets, no
// timestamps, no randomness: run it twice and the output bytes are identical.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const POSTS_FILE = "POSTS.json";

const POST_URL = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

function fail(message: string): never {
  console.error(`krypton-boost: ${message}`);
  process.exit(1);
}

// Check the parsed POSTS.json value and return the post addresses.
// A repeated address inside one list is refused here: the house reads a
// repeat once, so listing one twice only wastes a slot.
function checkedPosts(parsed: unknown): string[] {
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    fail('POSTS.json must be a JSON object with a "posts" array');
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    fail('POSTS.json must contain a "posts" array');
  }
  if (posts.length > 4) {
    fail(`POSTS.json lists ${posts.length} posts; at most 4 are allowed`);
  }
  const seen = new Set<string>();
  for (const post of posts) {
    if (typeof post !== "string" || !POST_URL.test(post)) {
      fail(`not a post address: ${JSON.stringify(post)}`);
    }
    if (seen.has(post)) {
      fail(`post listed twice: ${post}`);
    }
    seen.add(post);
  }
  return posts as string[];
}

const sourcePath = join(BOT_DIR, POSTS_FILE);
let raw: Buffer;
try {
  raw = readFileSync(sourcePath);
} catch (err) {
  fail(`could not read ${sourcePath}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!.toString("utf8"));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

const posts = checkedPosts(parsed);

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, POSTS_FILE), raw!);
console.log(`krypton-boost: handed ${posts.length} post(s) to ${OUTPUT_DIR}`);
