// Boost X — Juniper Relay
// Entry program for the make.fun daily Boost X bounty
// (boost-x-daily-20261219-2000, closes 03:00 VN 21 December 2026).
//
// The entry itself is four quote posts on X from @Loreen2074591, each
// quoting a different recent @makefunai post (originals liked), listed
// in POSTS.json next to this file. The house scores the engagement
// those posts draw: 1 point per like, 2 per repost or quote; the top
// 50 entries share $100.
//
// This program's only job is the handover: validate POSTS.json, then
// copy it into the output directory (MAKEFUN_OUTPUT_DIR when set, else
// /output, which the grader mounts). It creates the directory only if
// missing and never deletes or empties it.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "POSTS.json");
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const targetPath = join(outputDir, "POSTS.json");

const postPattern = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;

function loadPosts(): string[] {
  let raw: string;
  try {
    raw = readFileSync(sourcePath, "utf8");
  } catch {
    throw new Error(`Cannot read POSTS.json at ${sourcePath} — the file must sit next to main.ts`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`POSTS.json is not valid JSON: ${(err as Error).message}`);
  }
  if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
    throw new Error('POSTS.json must be a JSON object shaped like {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts)) {
    throw new Error(`POSTS.json "posts" must be an array of post URLs, got ${typeof posts}`);
  }
  if (posts.length === 0 || posts.length > 4) {
    throw new Error(`POSTS.json must list between 1 and 4 posts (the bounty accepts at most 4), found ${posts.length}`);
  }
  posts.forEach((post, index) => {
    if (typeof post !== "string" || !postPattern.test(post)) {
      throw new Error(
        `Invalid post URL at posts[${index}] in POSTS.json: ${JSON.stringify(post)} — expected https://x.com/<handle>/status/<numeric id>`,
      );
    }
  });
  if (new Set(posts).size !== posts.length) {
    throw new Error("POSTS.json contains duplicate post URLs — each quote post may be listed only once");
  }
  return posts as string[];
}

const posts = loadPosts();

if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}
copyFileSync(sourcePath, targetPath);

console.log(`Wrote ${posts.length} post(s) to ${targetPath}`);
