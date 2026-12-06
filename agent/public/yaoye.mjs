#!/usr/bin/env node
// 瑶叶营销研究院 · Agent 客户端（零依赖，Node 18+）
// 同一个文件三种用法：
//   node yaoye.mjs login                 用访问密码登录（只在本机保存派生钥匙）
//   node yaoye.mjs <命令> ...            命令行查库，例：node yaoye.mjs search "春节 团圆"
//   node yaoye.mjs mcp                   本机 MCP（stdio），给 Claude Code / Codex / Cursor / Grok 等接入
//   node yaoye.mjs serve                 远程 MCP（HTTP，POST /mcp），部署到服务器用
// 库内容加密存放在 GitHub Pages；本文件只在内存里解密，不写明文到磁盘。
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const VERSION = "1.0.0";
const DEFAULT_BASE = "https://yaoyepro.github.io/yaoye-institute/";
const HOME = process.env.YAOYE_HOME || path.join(os.homedir(), ".yaoye");
const CONF = path.join(HOME, "config.json");
const CACHE = path.join(HOME, "cache");
const SELF = fileURLToPath(import.meta.url);
const BANNED = ["赋能", "抓手", "闭环", "打通", "链路", "破圈", "全方位", "多维度", "深度融合", "助力", "引领", "极致", "底层逻辑", "打造"];
const SOFT = ["心智", "沉浸式", "情绪价值"];
const SETUP = "还没登录瑶叶库。请在终端运行 `node yaoye.mjs login` 输入访问密码，或设置环境变量 YAOYE_PASSWORD / YAOYE_KEY。";

// ---------- 配置与解密 ----------
function readConf() {
  try { return JSON.parse(fs.readFileSync(CONF, "utf8")); } catch { return {}; }
}
function baseUrl() {
  let b = process.env.YAOYE_BASE || readConf().base || DEFAULT_BASE;
  if (/^https?:/.test(b) && !b.endsWith("/")) b += "/";
  return b;
}
const sha = (s) => crypto.createHash("sha256").update(s, "utf8").digest("hex");
function makeHash(pw) {
  let h = sha(`yaoye-institute:${pw}`);
  for (let i = 0; i < 20000; i++) h = sha(h);
  return h;
}
async function rawGet(rel) {
  const b = baseUrl();
  if (!/^https?:/.test(b)) return fs.readFileSync(path.join(b, rel));
  let err;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(b + rel.split("/").map(encodeURIComponent).join("/"), { headers: { "user-agent": `yaoye-agent/${VERSION}` } });
      if (r.status === 404) throw Object.assign(new Error(`库里没有 ${rel}`), { fatal: true });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${rel}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { err = e; if (e.fatal) break; await new Promise((r) => setTimeout(r, 600 * (i + 1))); }
  }
  throw err;
}
async function deriveKey(pw) {
  const html = (await rawGet("index.html")).toString("utf8");
  const m = html.match(/data-salt="([^"]+)"[^>]*data-it="(\d+)"/);
  if (!m) throw new Error("没在首页找到加密参数，确认 YAOYE_BASE 指向研究院站点");
  return crypto.pbkdf2Sync(Buffer.from(makeHash(pw), "ascii"), Buffer.from(m[1], "base64"), Number(m[2]), 32, "sha256");
}
let KEY = null;
async function key() {
  if (KEY) return KEY;
  if (process.env.YAOYE_KEY) KEY = Buffer.from(process.env.YAOYE_KEY, "hex");
  else if (process.env.YAOYE_PASSWORD) KEY = await deriveKey(process.env.YAOYE_PASSWORD);
  else if (readConf().key) KEY = Buffer.from(readConf().key, "hex");
  else throw new Error(SETUP);
  return KEY;
}
function open(buf, k) {
  if (buf.subarray(0, 4).toString("latin1") !== "YYE1") return buf;
  const iv = buf.subarray(4, 16), tag = buf.subarray(buf.length - 16), ct = buf.subarray(16, buf.length - 16);
  const d = crypto.createDecipheriv("aes-256-gcm", k, iv);
  d.setAuthTag(tag);
  try { return Buffer.concat([d.update(ct), d.final()]); } catch { throw new Error("解密失败：密码不对或站点已换密码，请重新 `node yaoye.mjs login`"); }
}

// 磁盘只缓存密文；manifest 版本变了就重新下载
let VER = null;
async function version() {
  if (VER) return VER;
  VER = JSON.parse(open(await rawGet("agent/manifest.json"), await key()).toString("utf8")).version;
  return VER;
}
const MEM = new Map();
async function getFile(rel, { cache = true } = {}) {
  const k = await key();
  let buf;
  const f = path.join(CACHE, rel.replace(/[\\/]/g, "__"));
  if (cache && /^https?:/.test(baseUrl())) {
    const v = await version();
    try { const c = fs.readFileSync(f); if (fs.readFileSync(f + ".v", "utf8") === v) buf = c; } catch {}
    if (!buf) {
      buf = await rawGet(rel);
      try { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(f, buf); fs.writeFileSync(f + ".v", v); } catch {}
    }
  } else buf = await rawGet(rel);
  return open(buf, k).toString("utf8");
}
async function data(name) {
  if (!MEM.has(name)) MEM.set(name, JSON.parse(await getFile(`agent/${name}.json`)));
  return MEM.get(name);
}

// ---------- 工具 ----------
const cut = (s, n) => (s && s.length > n ? s.slice(0, n) + "…" : s || "");
const words = (q) => String(q || "").split(/[\s,，、;；|/]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
const W = { name: 6, topic: 4, group: 3, recipe: 2, case: 2, why: 1, borrow: 1 };

async function searchMethods({ query, limit = 15, move, topic }) {
  const rows = await data("methods");
  const ws = words(query);
  const lim = Math.min(Math.max(Number(limit) || 15, 1), 50);
  const out = [];
  for (const r of rows) {
    if (move && !(r.move === move || r.move2 === move || (move.length === 1 && (r.move || "").startsWith(move)))) continue;
    if (topic && !(r.id.startsWith(topic + ":") || r.skill === topic || r.topic.includes(topic))) continue;
    let s = 0, hit = 0;
    for (const w of ws) {
      let ws_ = 0;
      for (const [f, wt] of Object.entries(W)) if ((r[f] || "").toLowerCase().includes(w)) ws_ += wt;
      if (ws_) { hit++; s += ws_; }
    }
    if (ws.length && !hit) continue;
    out.push([hit * 100 + s + (r.case ? 1 : 0) + (r.links.length ? 1 : 0), r]);
  }
  out.sort((a, b) => b[0] - a[0]);
  const top = out.slice(0, lim).map(([, r]) => r);
  if (!top.length) return `没搜到「${query || ""}」。换场景或动作词再试（例：欢聚 → 聚会 / 团圆 / 一起吃饭），或去掉 move/topic 限定。`;
  return [`共 ${out.length} 条匹配，列前 ${top.length} 条（用 yaoye_get_method 看全文）：`, ...top.map((r) =>
    `\n■ ${r.id}｜${r.name}｜招 ${r.move}${r.move2 ? "+" + r.move2 : ""}｜${r.topic}${r.group ? " · " + r.group : ""}` +
    (r.recipe ? `\n  配方：${cut(r.recipe, 140)}` : "") + (r.case ? `\n  案例：${cut(r.case, 160)}` : "") +
    (r.links[0] ? `\n  出处：${r.links[0]}` : ""))].join("\n");
}
async function getMethod({ id }) {
  const r = (await data("methods")).find((x) => x.id === id);
  if (!r) return `没有手法 ${id}。编号形如「专题:编号」，先用 yaoye_search_methods 搜。`;
  return [`# ${r.id} ${r.name}`, `专题：${r.topic}${r.group ? " · " + r.group : ""}${r.skill ? `（Skill：${r.skill}）` : ""}`,
    `招：${r.move}${r.move2 ? "，次招 " + r.move2 : ""}`, r.recipe && `配方：${r.recipe}`, r.case && `案例：${r.case}`,
    r.why && `为什么有效：${r.why}`, r.borrow && `换个品牌：${r.borrow}`, r.links.length && `出处：\n${r.links.map((u) => "- " + u).join("\n")}`]
    .filter(Boolean).join("\n");
}
async function getMoves({ code } = {}) {
  const d = await data("moves");
  if (code) {
    const m = d.moves.find((x) => x.code.toLowerCase() === String(code).toLowerCase());
    if (!m) return `没有招 ${code}。代码形如 J1、W2、Q3。`;
    const L = { define: "定义", one: "一句话", why: "为什么有效", when: "什么时候用", how: "怎么做", compare: "对读", try: "借用", limit: "小心" };
    return [`# ${m.code} ${m.name}（${m.role}，库里 ${m.count} 条手法）`, ...Object.entries(L).filter(([k]) => m[k])
      .map(([k, n]) => `**${n}**：${Array.isArray(m[k]) ? m[k].join("；") : typeof m[k] === "object" ? JSON.stringify(m[k]) : m[k]}`)].join("\n\n");
  }
  return [d.oneline, "", ...d.roles.map((r) => `## ${r.code} ${r.name}：${r.essence || r.verb || ""}\n` +
    d.moves.filter((m) => r.codes.includes(m.code)).map((m) => `- ${m.code} ${m.name}：${m.one}（${m.count} 条）`).join("\n")),
    "", "看某一招全文：yaoye_get_moves code=W1"].join("\n");
}
async function listTopics({ keyword } = {}) {
  const ws = words(keyword);
  const ts = (await data("topics")).filter((t) => !ws.length || ws.every((w) => `${t.slug} ${t.title} ${t.category} ${t.sub} ${t.summary}`.toLowerCase().includes(w)));
  return ts.length ? ts.map((t) => `- ${t.slug}｜${t.title}｜${t.category}/${t.sub}${t.methods ? `｜${t.methods} 条手法` : ""}${t.skill_md ? "｜有 Skill" : ""}\n  ${cut(t.summary, 90)}`).join("\n")
    : `没有含「${keyword}」的专题。不带关键词可列全部。`;
}
async function getSkill({ slug }) {
  const t = (await data("topics")).find((x) => x.slug === slug);
  const rel = (t && t.skill_md) || `skills/${slug}/SKILL.md`;
  try { return await getFile(rel); } catch (e) { return `读不到 ${slug} 的 SKILL.md（${e.message}）。用 yaoye_list_topics 看有哪些专题带 Skill。`; }
}
async function listBrands({ category } = {}) {
  const bs = (await data("brands")).filter((b) => !category || b.category === category || b.category_name.includes(category));
  return bs.map((b) => `- ${b.category}/${b.slug}｜${b.name}${b.alias ? `（${b.alias}）` : ""}｜${b.category_name}\n  ${b.oneline}\n  主线：${b.lines.join("、")}\n  长期打法：${b.plays.join("、")}`).join("\n")
    || "没有这个品类。可用：phone / beauty / sport / food / baby。";
}
async function getBrand({ category, slug }) {
  const bs = await data("brands");
  const q = String(slug || category || "").toLowerCase();
  const b = bs.find((x) => x.category === category && x.slug === slug) || bs.find((x) => [x.slug, x.name, x.alias].some((v) => v && v.toLowerCase() === q))
    || bs.find((x) => [x.name, x.alias].some((v) => v && v.toLowerCase().includes(q)));
  if (!b) return `没有这个品牌。用 yaoye_list_brands 看清单。`;
  return JSON.stringify(JSON.parse(await getFile(b.path)), null, 1);
}
async function getDoc({ name = "workflow" } = {}) {
  const d = await data("docs");
  return d[name] || `没有文档 ${name}。可用：${Object.keys(d).join("、")}`;
}

// 机械检查：创意占比、方向卡、主招、案例链接、空词
function score({ text, file, type = "B" }) {
  if (!text && file) text = fs.readFileSync(file, "utf8");
  if (!text) return "请给方案全文（text）或文件路径（file）。";
  type = String(type).toUpperCase() === "A" ? "A" : "B";
  const need = type === "A" ? 0.5 : 0.7;
  const len = (s) => s.replace(/```[\s\S]*?```/g, "").replace(/\s+/g, "").length;
  const parts = text.split(/^(?=## )/m);
  let body = 0, cre = 0;
  const creSecs = [];
  for (const p of parts) {
    const h = p.startsWith("## ") ? p.split("\n")[0] : "";
    if (/附录/.test(h)) continue;
    body += len(p);
    if (/创意/.test(h)) { cre += len(p); creSecs.push(p); }
  }
  const ratio = body ? cre / body : 0;
  const cards = creSecs.join("\n").split(/^(?=### )/m).filter((s) => /^### 方向\s*\d/.test(s));
  const res = [], moves = [];
  for (const c of cards) {
    const title = c.split("\n")[0].replace(/^### /, "");
    const mv = (c.match(/主招[^\n]*?\b([JSHZTWQL]\d)\b/) || [])[1];
    if (mv) moves.push(mv);
    const miss = ["Big Idea", "名场面", "怎么打", "怎么落地", "借鉴"].filter((k) => !c.includes(k));
    const links = (c.match(/https?:\/\/[^\s)）>」]+/g) || []).length;
    res.push({ title, mv, miss, links });
  }
  const dup = moves.filter((m, i) => moves.indexOf(m) !== i);
  const banned = BANNED.map((w) => [w, text.split(w).length - 1]).filter(([, n]) => n);
  const soft = SOFT.map((w) => [w, text.split(w).length - 1]).filter(([, n]) => n);
  const dash = text.split("——").length - 1;
  const ok = (b) => (b ? "✅" : "❌");
  const checks = [
    [`创意章占正文 ${(ratio * 100).toFixed(0)}%（要求 ≥ ${need * 100}%；按 H2 标题含「创意」计，不含附录）`, ratio >= need],
    [`方向卡 ${cards.length} 张（要求 ≥ 5；按创意章里「### 方向 N」计）`, cards.length >= 5],
    [`每张卡都有主招：${res.filter((r) => r.mv).length}/${cards.length}`, cards.length > 0 && res.every((r) => r.mv)],
    [`主招不重复${dup.length ? "，重复：" + [...new Set(dup)].join("、") : ""}`, cards.length > 0 && !dup.length],
    [`每张卡都有借鉴与链接：${res.filter((r) => r.links && !r.miss.includes("借鉴")).length}/${cards.length}`, cards.length > 0 && res.every((r) => r.links && !r.miss.includes("借鉴"))],
    [`空词 ${banned.length ? banned.map(([w, n]) => `${w}×${n}`).join("、") : "0"}`, !banned.length],
    [`破折号「——」${dash} 处`, !dash],
  ];
  const lines = [`# yaoye_score（${type} 型）`, "", ...checks.map(([t, b]) => `${ok(b)} ${t}`)];
  if (res.length) {
    lines.push("", "| 方向 | 主招 | 缺项 | 链接数 |", "| --- | --- | --- | --- |",
      ...res.map((r) => `| ${r.title} | ${r.mv || "—"} | ${r.miss.join("、") || "无"} | ${r.links} |`));
  }
  if (soft.length) lines.push("", `提醒：${soft.map(([w, n]) => `${w}×${n}`).join("、")} 要有具体解释，否则也算空词。`);
  const pass = checks.every(([, b]) => b);
  lines.push("", pass ? "机械检查全部通过。接着按 rubric 六维打分。" : "有未通过项：先改，再按 rubric 打分。");
  return lines.join("\n");
}

const TOOLS = [
  { name: "yaoye_get_doc", fn: getDoc, desc: "读瑶叶出方案的总控流程与模板。先读 workflow（出方案的完整步骤），再按需读 template-brand（品牌提案型）、template-creative（纯营销型）、direction-card、insight、research、rubric、writing、delivery、library。",
    props: { name: { type: "string", description: "文档名，默认 workflow" } } },
  { name: "yaoye_search_methods", fn: searchMethods, desc: "在瑶叶库 1349 条创意手法里按关键词搜（每条有配方、真实案例、为什么有效、换个品牌怎么用、出处链接、所属招）。关键词用场景和动作，空格分隔，例：「春节 回家」「聚会 朋友」。",
    props: { query: { type: "string", description: "关键词，空格分隔" }, limit: { type: "number", description: "返回条数，默认 15，最多 50" }, move: { type: "string", description: "只看某一招，如 W1、Q3；或一类，如 W" }, topic: { type: "string", description: "只看某个专题（专题 key 或 Skill slug）" } }, req: ["query"] },
  { name: "yaoye_get_method", fn: getMethod, desc: "读一条手法全文（配方、案例、为什么有效、换个品牌、全部出处链接）。",
    props: { id: { type: "string", description: "手法编号，形如 专题:编号" } }, req: ["id"] },
  { name: "yaoye_get_moves", fn: getMoves, desc: "瑶叶创意框架：8 类 34 招。不给 code 返回总表；给 code（如 W1）返回该招全文。每个创意方向用一个不同的主招。",
    props: { code: { type: "string", description: "招代码，如 J1、W1、Q3" } } },
  { name: "yaoye_list_topics", fn: listTopics, desc: "列出瑶叶专题与方法 Skill（节日、品牌策略、创意专题等），可按关键词筛。",
    props: { keyword: { type: "string", description: "关键词，如 春节、节日、品牌" } } },
  { name: "yaoye_get_skill", fn: getSkill, desc: "读某个专题或方法 Skill 的 SKILL.md 全文（例：春节读 yaoye-cny-creative）。",
    props: { slug: { type: "string", description: "Skill slug，来自 yaoye_list_topics" } }, req: ["slug"] },
  { name: "yaoye_list_brands", fn: listBrands, desc: "瑶叶品牌研究清单：39 个品牌，品类 phone / beauty / sport / food / baby，含一句话定位、主线、长期打法。",
    props: { category: { type: "string", description: "品类代码或中文名，可空" } } },
  { name: "yaoye_get_brand", fn: getBrand, desc: "读一个品牌的完整研究：定位、主线（人群 → 卖点 → Big Idea → 营销 → 传播）、长期打法、可借做法、关键案例。",
    props: { category: { type: "string", description: "品类代码，如 food" }, slug: { type: "string", description: "品牌 slug、中文名或别名" } }, req: ["slug"] },
  { name: "yaoye_score", fn: score, desc: "交付前机械检查方案：创意章占比（A ≥ 50%，B ≥ 70%）、方向卡数 ≥ 5、主招不重复、每张卡有借鉴和链接、空词与破折号。",
    props: { text: { type: "string", description: "方案 Markdown 全文" }, file: { type: "string", description: "或本机文件路径（仅本机 MCP）" }, type: { type: "string", enum: ["A", "B"], description: "A 品牌提案型 / B 纯营销型" } } },
];
const INSTRUCTIONS = "瑶叶营销研究院的出方案工具。写营销方案、品牌提案、Big Idea、创意方向时：先调 yaoye_get_doc 读 workflow 并照做（不需要另装 Skill）。先问用户 4 件事：品牌和产品、人群和目标、要不要联网找新案例（选联网就用你自己的浏览器或搜索找近两年案例并附链接）、交付方式和格式；查库用 yaoye_search_methods / yaoye_get_moves / yaoye_get_skill / yaoye_get_brand；先给 ≥ 5 个创意方向让用户挑，选定后写全案；交付前用 yaoye_score 自检。";

async function callTool(name, args = {}, { remote = false } = {}) {
  const t = TOOLS.find((x) => x.name === name);
  if (!t) throw new Error(`没有工具 ${name}`);
  if (remote && name === "yaoye_score") delete args.file;
  return String(await t.fn(args));
}

// ---------- MCP（JSON-RPC） ----------
async function rpc(msg, opts) {
  const { id, method, params = {} } = msg;
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  if (id === undefined || id === null) return null; // 通知不回
  try {
    switch (method) {
      case "initialize":
        return ok({ protocolVersion: params.protocolVersion || "2025-06-18", capabilities: { tools: {} },
          serverInfo: { name: "yaoye", title: "瑶叶营销研究院", version: VERSION }, instructions: INSTRUCTIONS });
      case "ping": return ok({});
      case "tools/list":
        return ok({ tools: TOOLS.map((t) => ({ name: t.name, description: t.desc, inputSchema: { type: "object", properties: t.props, ...(t.req ? { required: t.req } : {}) } })) });
      case "tools/call":
        try { return ok({ content: [{ type: "text", text: await callTool(params.name, params.arguments || {}, opts) }] }); }
        catch (e) { return ok({ content: [{ type: "text", text: `出错：${e.message}` }], isError: true }); }
      case "resources/list": return ok({ resources: [] });
      case "prompts/list": return ok({ prompts: [] });
      default: return { jsonrpc: "2.0", id, error: { code: -32601, message: `不支持 ${method}` } };
    }
  } catch (e) { return { jsonrpc: "2.0", id, error: { code: -32603, message: e.message } }; }
}
function stdio() {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return; }
    const out = Array.isArray(msg) ? (await Promise.all(msg.map((m) => rpc(m)))).filter(Boolean) : await rpc(msg);
    if (out && (!Array.isArray(out) || out.length)) process.stdout.write(JSON.stringify(out) + "\n");
  });
  process.stderr.write(`瑶叶 MCP ${VERSION} 已启动（stdio）\n`);
}
// 可选：同时托管已加密的研究院网站（YAOYE_WWW 指向 publish_pages.py 的输出目录），与 GitHub Pages 一样凭密码进入
const WWW = process.env.YAOYE_WWW ? path.resolve(process.env.YAOYE_WWW) : "";
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/octet-stream", ".md": "text/plain; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg" };
function www(req, res, u) {
  let rel;
  try { rel = decodeURIComponent(u.pathname); } catch { rel = u.pathname; }
  let f = path.resolve(WWW, "." + rel);
  if (f !== WWW && !f.startsWith(WWW + path.sep)) { res.writeHead(403); return res.end(); }
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); } catch {}
  fs.stat(f, (err, st) => {
    // 大图不打进镜像（Meoo 源码包限 100MB），转到 GitHub Pages 上同一张明文图
    if ((err || !st.isFile()) && process.env.YAOYE_ASSET_ORIGIN && /\.(webp|jpe?g)$/i.test(rel)) {
      res.writeHead(302, { location: process.env.YAOYE_ASSET_ORIGIN.replace(/\/$/, "") + u.pathname, "cache-control": "public, max-age=86400" });
      return res.end();
    }
    if (err || !st.isFile()) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }); return res.end("页面不存在"); }
    const ext = path.extname(f).toLowerCase();
    // 加密文件（json/md 等）一律当二进制下发；HTML 不缓存，换密码后立即生效
    const mime = MIME[ext] && !(ext === ".md" && !rel.startsWith("/agent/public/")) ? MIME[ext] : "application/octet-stream";
    res.writeHead(200, { "content-type": mime, "content-length": st.size, "cache-control": ext === ".html" ? "no-cache" : "public, max-age=3600",
      "x-robots-tag": "noindex, nofollow", "referrer-policy": "no-referrer" });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(f).pipe(res);
  });
}
// 网页上「给 Agent 用」生成的自助密钥：yy_<12 位编号>.<签名>，签名 = HMAC(站点钥匙, "yaoye-agent:"+编号)。
// 浏览器输对访问密码后本来就有站点钥匙，所以能自己签发；服务端用同一把钥匙验，不需要数据库。
// 改访问密码 = 全部作废；单独作废某个编号：YAOYE_REVOKED=编号1,编号2
async function agentKeyOk(t) {
  const m = /^yy_([A-Za-z0-9]{12})\.([A-Za-z0-9_-]{32})$/.exec(t || "");
  if (!m) return false;
  if ((process.env.YAOYE_REVOKED || "").split(",").map((x) => x.trim()).includes(m[1])) return false;
  let k;
  try { k = await key(); } catch { return false; }
  const want = Buffer.from(crypto.createHmac("sha256", k).update("yaoye-agent:" + m[1]).digest("base64url").slice(0, 32));
  const got = Buffer.from(m[2]);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
function serve() {
  const tokens = (process.env.YAOYE_TOKENS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const port = Number(process.env.PORT || 9000);
  const guide = () => { try { return fs.readFileSync(path.join(path.dirname(SELF), "llms.txt"), "utf8"); } catch { return "瑶叶营销研究院 MCP：POST /mcp"; } };
  http.createServer(async (req, res) => {
    const u = new URL(req.url, "http://x");
    const send = (code, body, type = "application/json; charset=utf-8") => { res.writeHead(code, { "content-type": type, "cache-control": "no-store" }); res.end(body); };
    if (req.method === "GET" && u.pathname === "/health") return send(200, JSON.stringify({ ok: true, version: VERSION, key: !!(process.env.YAOYE_KEY || process.env.YAOYE_PASSWORD), tokens: tokens.length }));
    if (u.pathname === "/api/mcp") u.pathname = "/mcp";
    if (u.pathname !== "/mcp" && (req.method === "GET" || req.method === "HEAD") && WWW) return www(req, res, u);
    if (req.method === "GET" && (u.pathname === "/" || u.pathname === "/llms.txt")) return send(200, guide(), "text/plain; charset=utf-8");
    if (u.pathname !== "/mcp") return send(404, JSON.stringify({ error: "not found" }));
    if (req.method !== "POST") { res.writeHead(405, { allow: "POST" }); return res.end(); }
    const auth = (req.headers.authorization || "").replace(/^Bearer\s+/i, "") || req.headers["x-yaoye-key"] || u.searchParams.get("key") || "";
    if (!tokens.includes(auth) && !(await agentKeyOk(auth))) return send(401, JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "缺少或无效的瑶叶密钥（Authorization: Bearer <密钥>）" } }));
    let raw = "";
    for await (const c of req) { raw += c; if (raw.length > 2e6) return send(413, "{}"); }
    let msg;
    try { msg = JSON.parse(raw); } catch { return send(400, JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON 解析失败" } })); }
    const out = Array.isArray(msg) ? (await Promise.all(msg.map((m) => rpc(m, { remote: true })))).filter(Boolean) : await rpc(msg, { remote: true });
    if (!out || (Array.isArray(out) && !out.length)) { res.writeHead(202); return res.end(); }
    send(200, JSON.stringify(out));
  }).listen(port, "0.0.0.0", () => console.error(`瑶叶远程 MCP ${VERSION}：http://0.0.0.0:${port}/mcp（${tokens.length} 个密钥）`));
  if (!process.env.YAOYE_KEY && !process.env.YAOYE_PASSWORD) console.error("警告：没设 YAOYE_KEY，库内容无法解密，网页自助密钥也无法验证。");
}

// ---------- 命令行 ----------
function parse(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true; }
    else pos.push(argv[i]);
  }
  return [pos, opt];
}
function ask(q) {
  return new Promise((r) => { const rl = readline.createInterface({ input: process.stdin, output: process.stderr }); rl.question(q, (a) => { rl.close(); r(a.trim()); }); });
}
async function login(pw, opt) {
  pw = pw || process.env.YAOYE_PASSWORD || (await ask("瑶叶访问密码："));
  if (opt.base) process.env.YAOYE_BASE = opt.base;
  KEY = await deriveKey(pw);
  const m = JSON.parse(open(await rawGet("agent/manifest.json"), KEY).toString("utf8"));
  fs.mkdirSync(HOME, { recursive: true });
  fs.writeFileSync(CONF, JSON.stringify({ ...readConf(), base: baseUrl(), key: KEY.toString("hex") }, null, 1), { mode: 0o600 });
  return `登录成功：库版本 ${m.version}，${m.methods} 条手法、${m.moves} 招、${m.brands} 个品牌。钥匙存在 ${CONF}（只存派生钥匙，不存密码）。`;
}
async function installSkill(dir) {
  if (!dir) return "用法：node yaoye.mjs install-skill <skills 目录>，例：~/.claude/skills、~/.codex/skills、~/.grok/skills、.cursor/skills";
  dir = path.resolve(dir.replace(/^~(?=$|[\\/])/, os.homedir()), "yaoye-proposal");
  const d = await data("docs");
  fs.mkdirSync(path.join(dir, "references"), { recursive: true });
  const cli = path.join(dir, "yaoye.mjs");
  fs.copyFileSync(SELF, cli);
  try { fs.copyFileSync(path.join(path.dirname(SELF), "llms.txt"), path.join(dir, "llms.txt")); } catch {}
  const note = `\n> 本机命令行：\`node "${cli.replace(/\\/g, "/")}" <命令>\`（下文的 \`node yaoye.mjs\` 都指它）。\n`;
  fs.writeFileSync(path.join(dir, "SKILL.md"), d.workflow.replace(/(\n# [^\n]+\n)/, `$1${note}`));
  let n = 0;
  for (const [k, v] of Object.entries(d)) if (k !== "workflow") { fs.writeFileSync(path.join(dir, "references", `${k}.md`), v); n++; }
  return `已安装总控 Skill 到 ${dir}（SKILL.md + ${n} 份参考 + yaoye.mjs）。`;
}
const HELP = `瑶叶营销研究院 · Agent 客户端 ${VERSION}

登录    node yaoye.mjs login [密码] [--base 站点地址]
查库    node yaoye.mjs search "<关键词>" [--limit 15] [--move W1] [--topic <专题>]
        node yaoye.mjs method <专题:编号>
        node yaoye.mjs moves [招代码]
        node yaoye.mjs topics [关键词]
        node yaoye.mjs skill <slug>
        node yaoye.mjs brands [品类]
        node yaoye.mjs brand <品类> <品牌>   或   brand <品牌名>
        node yaoye.mjs doc [workflow|template-brand|template-creative|direction-card|insight|research|rubric|writing|delivery|library]
自检    node yaoye.mjs score <方案.md> --type A|B
安装    node yaoye.mjs install-skill <skills 目录>
服务    node yaoye.mjs mcp      本机 MCP（stdio）
        node yaoye.mjs serve    远程 MCP（HTTP，需 YAOYE_KEY 或 YAOYE_PASSWORD，及 YAOYE_TOKENS）
状态    node yaoye.mjs status`;

async function main() {
  const [[cmd, ...a], opt] = parse(process.argv.slice(2));
  if (cmd === "mcp") return stdio();
  if (cmd === "serve") return serve();
  const run = {
    login: () => login(a[0], opt),
    status: async () => { const m = JSON.parse(await getFile("agent/manifest.json", { cache: false })); return `已登录 ${baseUrl()}：库版本 ${m.version}，${m.methods} 条手法、${m.moves} 招、${m.brands} 个品牌。`; },
    search: () => searchMethods({ query: a.join(" "), limit: opt.limit, move: opt.move, topic: opt.topic }),
    method: () => getMethod({ id: a[0] }),
    moves: () => getMoves({ code: a[0] }),
    topics: () => listTopics({ keyword: a.join(" ") }),
    skill: () => getSkill({ slug: a[0] }),
    brands: () => listBrands({ category: a[0] }),
    brand: () => getBrand(a.length > 1 ? { category: a[0], slug: a[1] } : { slug: a[0] }),
    doc: () => getDoc({ name: a[0] }),
    score: () => score({ file: a[0], type: opt.type }),
    "install-skill": () => installSkill(a[0] || opt.dir),
  }[cmd];
  if (!run) return console.log(HELP);
  try { console.log(await run()); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
main();
