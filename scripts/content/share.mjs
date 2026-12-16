import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, copyFileSync, mkdtempSync } from "node:fs";
import { homedir } from "node:os";
import { join, extname } from "node:path";

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const projectName = "altibaseunion-share";
let deploying = false;
async function deploy(items) {
  const folder = exportSite(items);
  try {
    await promisify(execFile)(process.execPath, [
      process.env.npm_execpath, "exec", "--yes", "--package=wrangler@4.118.0", "--",
      "wrangler", "pages", "deploy", folder, "--project-name", projectName, "--branch", "main"
    ], {cwd:base, windowsHide:true, timeout:180000});
  } catch {
    throw Error("배포 결과를 확인할 수 없습니다. Cloudflare 배포 목록과 로그인 상태를 확인하세요. 로컬 폴더: " + folder);
  }
}

const base = join(homedir(), ".altibase-union-share");
const manifest = join(base, "library.json");
const token = () => randomBytes(16).toString("hex");
const limit = 25 * 1024 ** 2;
const types = new Map(Object.entries({
  html: "text/html", pdf: "application/pdf", png: "image/png",
  jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif"
}));
const headers = `/*
  X-Robots-Tag: noindex, nofollow, noarchive, nosnippet
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Cache-Control: no-store
`;

function exportSite(items) {
  const active = items.filter(item => item.active);
  if (active.length > 998) throw Error("직접 업로드 한도 초과 (자료 최대 998개)");
  const folder = mkdtempSync(join(base, "upload-"));
  for (const item of active) {
    const dir = join(folder, item.id);
    mkdirSync(dir);
    copyFileSync(join(base, item.blob), join(dir, item.file));
  }
  writeFileSync(join(folder, "404.html"), "<!doctype html><title>404</title>Not found");
  writeFileSync(join(folder, "_headers"), headers);
  return folder;
}

export async function share(req, res, url, port, send) {
  res.setHeader("Cache-Control", "no-store");
  const host = req.headers.host;
  if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(host) ||
      req.method !== "POST" || req.headers.origin !== "http://" + host ||
      req.headers["x-union-share"] !== "1") return send(res, 403, {});
  const params = url.searchParams;
  const action = params.get("action");
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) return send(res, 413, {error:"파일은 최대 25 MiB입니다."});
    chunks.push(chunk);
  }
  mkdirSync(base, { recursive: true, mode: 0o700 });
  const data = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")) : {project:projectName, items:[]};
  const item = data.items.find(row => row.id === params.get("id"));
  if (action === "list") return send(res, 200, data);
  if (deploying) throw Error("현재 배포 중입니다.");
  if (action === "deploy") {
    if (data.project !== projectName || Buffer.concat(chunks).toString() !== JSON.stringify(data))
      throw Error("공유 전용 주소와 최신 목록을 확인하고 새로고침하세요.");
    deploying = true;
    try {
      await deploy(data.items);
      return send(res, 200, {ok:true});
    } finally {
      deploying = false;
    }
  }
  if (action === "export") return send(res, 200, {folder:exportSite(data.items)});
  if (action === "project") {
    const project = params.get("project") || "";
    if (!/^[a-z0-9](?:[a-z0-9-]{0,56}[a-z0-9])?$/.test(project)) throw Error("pages.dev 앞의 프로젝트 이름만 입력하세요.");
    data.project = project;
  } else if (action === "add" || (action === "replace" && item)) {
    const name = params.get("name") || "";
    const ext = extname(name).slice(1).toLowerCase();
    if (!types.has(ext) || !size || name.length > 255) throw Error("지원하는 형식의 빈 파일이 아닌 자료를 선택하세요.");
    if (item && item.ext !== ext) throw Error("교체 시 기존 확장자를 유지하세요.");
    const blob = token();
    writeFileSync(join(base, blob), Buffer.concat(chunks), {flag:"wx"});
    const fields = {name, ext, blob, active:false, file:ext === "html" ? "index.html" : "file." + ext};
    if (item) Object.assign(item, fields);
    else data.items.push({id:token(), ...fields});
  } else if (item && action === "preview") {
    res.setHeader("Content-Type", types.get(item.ext));
    return res.end(readFileSync(join(base, item.blob)));
  } else if (item && params.get("blob") === item.blob && ["enable","stop"].includes(action)) {
    item.active = action === "enable";
  } else throw Error("목록을 새로고침하세요.");
  writeFileSync(manifest + ".tmp", JSON.stringify(data, null, 2));
  renameSync(manifest + ".tmp", manifest);
  send(res, 200, data);
}
