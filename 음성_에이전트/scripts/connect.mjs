// 방금 복사한 Cloudflare 토큰을 .env.local에 넣고, DB와 표까지 만들어요.  실행: npm run connect
// 토큰은 화면에 보여 주지 않고, 넣은 다음에는 클립보드에서 지워요.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const envFile = path.resolve(process.argv[2] ?? path.resolve(import.meta.dirname, ".."), ".env.local");
const stop = (message) => { console.error(`\n[멈춤] ${message}`); process.exit(1); };
const base = process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";
const test = process.env.TEST_TOKEN; // 시험할 때만 써요

if (!existsSync(envFile)) stop(`${envFile} 파일이 없어요.`);
const token = (test ?? execFileSync("powershell", ["-NoProfile", "-Command", "Get-Clipboard -Raw"], { encoding: "utf8" })).trim();
if (!/^[\w-]{40,}$/.test(token)) stop("복사한 것이 토큰이 아니에요. Cloudflare 화면에서 토큰 옆의 복사(Copy)를 누르고 다시 실행해 주세요.");

async function get(url) {
  try {
    const res = await fetch(base + url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) });
    const data = await res.json();
    return res.ok && data.success ? data.result : null;
  } catch {
    stop("Cloudflare에 연결하지 못했어요. 인터넷을 확인해 주세요.");
  }
}

if ((await get("/user/tokens/verify"))?.status !== "active") stop("Cloudflare가 이 토큰을 받아 주지 않아요. 토큰을 끝까지 복사했는지 확인해 주세요.");

let text = readFileSync(envFile, "utf8");
let account = parseEnv(text).CLOUDFLARE_ACCOUNT_ID?.trim();
if (!account) {
  const accounts = (await get("/accounts?per_page=50")) ?? [];
  if (accounts.length !== 1) stop(accounts.length ? `Cloudflare 계정이 ${accounts.length}개예요: ${accounts.map((a) => a.name).join(", ")}\n어느 것을 쓸지 Claude에게 알려 주세요.` : "계정 ID를 찾지 못했어요. Claude에게 알려 주세요.");
  account = accounts[0].id;
}

const set = (name, value) => {
  const line = new RegExp(`^${name}=.*$`, "m");
  text = line.test(text) ? text.replace(line, () => `${name}=${value}`) : `${text.replace(/\s*$/, "\n")}${name}=${value}\n`;
};
set("CLOUDFLARE_ACCOUNT_ID", account);
set("CLOUDFLARE_API_TOKEN", token);
writeFileSync(envFile, text);
if (!test) execFileSync("cmd", ["/c", "echo off | clip"]);
console.log("[됨] 토큰을 넣었어요");

await import("./db.mjs");
