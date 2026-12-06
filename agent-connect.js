// 瑶叶营销研究院 · 「给 Agent 用」弹窗
// 输对访问密码后，浏览器里已有站点钥匙；这里用它签一把 Agent 密钥（yy_编号.签名），
// 拼成一段可直接发给 Agent 的话：Agent 自己接 MCP、自己读出方案流程、自己出方案。
// 密钥只在本机生成，不经过任何服务器。远程 MCP 用同一把站点钥匙验签。
(function () {
  var ORIGIN = "https://eqfty125fiwk.meoo.zone";
  var MCP = ORIGIN + "/mcp";
  var GUIDE = ORIGIN + "/agent/public/llms.txt";
  var ID_KEY = "yy-agent-id";

  var css = "" +
    ".yyc-mask{position:fixed;inset:0;z-index:999;background:rgba(10,10,12,.55);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:4vh 16px}" +
    ".yyc-mask[hidden]{display:none}" +
    ".yyc{width:min(1080px,100%);background:#f5f5f7;border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.35);overflow:hidden;color:#1d1d1f}" +
    ".yyc-h{display:flex;align-items:center;justify-content:space-between;padding:16px 24px;font-size:15px;color:#6e6e73;background:#fff}" +
    ".yyc-x{border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:#1d1d1f;padding:4px 8px}" +
    ".yyc-b{margin:16px;border-radius:24px;background:#0c0c0e;color:#f5f5f7;padding:40px;display:grid;grid-template-columns:1.05fr 1fr;gap:36px}" +
    "@media (max-width:860px){.yyc-b{grid-template-columns:1fr;padding:24px}}" +
    ".yyc-ey{font:600 12px/1 ui-monospace,Consolas,monospace;letter-spacing:.18em;color:#7cc0ff}.yyc-ey:before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:#2997ff;margin-right:10px}" +
    ".yyc h2{font-size:44px;line-height:1.1;margin:18px 0 14px;font-weight:800;letter-spacing:-.02em;color:#fff}" +
    ".yyc-lead{font-size:17px;line-height:1.7;color:#c7c7cc;margin:0 0 22px}" +
    ".yyc-steps{list-style:none;padding:0;margin:0;display:grid;gap:12px}" +
    ".yyc-steps li{display:flex;gap:14px;align-items:flex-start;font-size:15px;line-height:1.6;color:#e5e5ea}" +
    ".yyc-steps b{flex:none;width:30px;height:30px;border-radius:9px;background:#1c1c1f;color:#7cc0ff;display:grid;place-items:center;font-size:14px}" +
    ".yyc-card{background:#151518;border:1px solid #2a2a2e;border-radius:20px;padding:24px;min-width:0}" +
    ".yyc-go{border:0;border-radius:999px;background:#2997ff;color:#fff;font-size:17px;font-weight:700;padding:14px 26px;cursor:pointer}" +
    ".yyc-go:hover{background:#0a84ff}" +
    ".yyc-note{font-size:14px;line-height:1.7;color:#a1a1a6;margin:14px 0 0}.yyc-note a{color:#7cc0ff}" +
    ".yyc-lab{display:flex;align-items:center;justify-content:space-between;margin:20px 0 8px;font:600 13px/1 ui-monospace,Consolas,monospace;color:#7cc0ff;letter-spacing:.06em}" +
    ".yyc-cp{border:0;border-radius:999px;background:#2997ff;color:#fff;font-size:13px;font-weight:700;padding:7px 14px;cursor:pointer}" +
    ".yyc-cp.ghost{background:#2c2c30}" +
    ".yyc pre{margin:0;white-space:pre-wrap;word-break:break-all;background:#0a0a0b;border:1px solid #2f3b4a;border-radius:14px;padding:14px 16px;font:13px/1.65 ui-monospace,Consolas,monospace;color:#e5e5ea;max-height:300px;overflow:auto}" +
    ".yyc-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}" +
    ".yyc-tabs button{border:0;border-radius:999px;background:#26262a;color:#e5e5ea;font-size:14px;padding:8px 14px;cursor:pointer}" +
    ".yyc-tabs button.on{background:#f5f5f7;color:#111;font-weight:700}" +
    ".yyc-how{margin:0 0 6px;padding-left:20px;font-size:14px;line-height:1.7;color:#e5e5ea}" +
    ".yyc-warn{font-size:14px;line-height:1.7;color:#ffd60a;margin:12px 0 0}" +
    ".yyc-cta{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;background:#1d1d1f;color:#fff;font-size:15px;font-weight:600;padding:12px 22px;cursor:pointer;margin-top:18px}" +
    ".yyc-cta:hover{background:#000}";

  function prompt(k) {
    return "你现在可以使用我的私人营销库「瑶叶营销研究院」。里面有 1349 条带真实案例和出处的创意手法、8 类 34 招创意框架、39 个品牌的长期打法研究，以及一套出营销方案的完整流程（品牌提案型 / 纯营销型，重点是 Big Idea 和多个可选的创意方向）。以后我让你做营销方案、创意、Big Idea、节日营销、品牌提案时，请先用这个库。\n\n" +
      "【访问信息】\n" +
      "- 说明书（请先读）：" + GUIDE + "\n" +
      "- MCP 地址（Streamable HTTP）：" + MCP + "\n" +
      "- 请求头：Authorization: Bearer " + k + "\n" +
      "- 密钥：" + k + "\n\n" +
      "【请你现在做】\n" +
      "1. 把它加为 MCP 服务器，名字叫 yaoye（地址和请求头见上）。你能自己改配置就直接改；改不了，就一步一步告诉我在哪里点、贴什么。\n" +
      "2. 如果新工具要重启后才出现，这次对话先用 HTTP 直接调用，例如：\n" +
      "curl -sS " + MCP + " -H 'Content-Type: application/json' -H 'Authorization: Bearer " + k + "' --data '{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"yaoye_get_doc\",\"arguments\":{\"name\":\"workflow\"}}}'\n" +
      "3. 调用 yaoye_get_doc（name=workflow）读完出方案的流程，然后回复我「已连接瑶叶营销研究院」，并用两三句话说你会怎么帮我出方案。\n\n" +
      "【以后出方案的规则】\n" +
      "- 按 workflow 做：先问我 4 件事（品牌和产品、人群和目标、要不要联网找新案例、交付方式和格式），我已经说过的不再问。\n" +
      "- 我选「联网」，你就用自己的浏览器或搜索去找近两年的营销案例（优先 ego 浏览器，没有就用其他浏览器或搜索工具），每条附链接；选「不联网」就只用瑶叶库。\n" +
      "- 先查库（yaoye_search_methods、yaoye_get_moves、yaoye_get_skill、yaoye_get_brand），再给我至少 5 个创意方向让我挑，我选定后再写全案；交付前用 yaoye_score 自检。\n" +
      "- 每个方向都要附瑶叶库里的手法编号和原案例链接；不要编造案例、数据和用户原话。\n" +
      "- 这把密钥只用于访问这个库，不要写进公开的文件或代码仓库。";
  }

  var H = function (k) { return "Authorization: Bearer " + k; };
  var AGENTS = [
    ["Claude Code", ["在终端运行下面这行（已带好密钥），然后重开 Claude Code。", "输入 /mcp，看到 yaoye 为已连接即可。"],
      function (k) { return "claude mcp add --transport http -s user yaoye " + MCP + ' --header "' + H(k) + '"'; }, "终端命令"],
    ["Codex", ["打开 ~/.codex/config.toml（Windows：C:\\Users\\你的用户名\\.codex\\config.toml），把下面几行加到文件末尾。", "重开 Codex，输入 /mcp 确认 yaoye 在列表里。"],
      function (k) { return '[mcp_servers.yaoye]\nurl = "' + MCP + '"\nhttp_headers = { "Authorization" = "Bearer ' + k + '" }'; }, "config.toml"],
    ["Cursor", ["Cursor 设置 → Tools & MCP → New MCP Server，会打开 mcp.json。", "把下面的内容贴进去保存，回到设置里看到 yaoye 亮绿灯即可。"],
      function (k) { return JSON.stringify({ mcpServers: { yaoye: { url: MCP, headers: { Authorization: "Bearer " + k } } } }, null, 2); }, "mcp.json"],
    ["Grok Build", ["在终端运行下面这行（已带好密钥）。", "运行 grok mcp list-tools yaoye，应看到 9 个 yaoye_ 工具。"],
      function (k) { return "grok mcp add yaoye " + MCP + ' -H "' + H(k) + '"'; }, "终端命令"],
    ["Google Antigravity", ["Agent 面板右上角「…」→ MCP Servers → Manage MCP Servers → View raw config。", "把下面的 yaoye 一段并进 mcpServers，保存后刷新。"],
      function (k) { return JSON.stringify({ mcpServers: { yaoye: { serverUrl: MCP, headers: { Authorization: "Bearer " + k } } } }, null, 2); }, "mcp_config.json"],
    ["Hermes Agent", ["打开 ~/.hermes/config.yaml，把下面几行并进 mcp_servers。", "重启 Hermes 后生效。"],
      function (k) { return 'mcp_servers:\n  yaoye:\n    url: "' + MCP + '"\n    headers:\n      Authorization: "Bearer ' + k + '"'; }, "config.yaml"],
    ["GitHub Copilot", ["VS Code：命令面板运行 MCP: Open User Configuration，打开 mcp.json。", "贴入下面内容保存，在 Copilot Chat 的 Agent 模式里点工具图标确认 yaoye 已启用。"],
      function (k) { return JSON.stringify({ servers: { yaoye: { type: "http", url: MCP, headers: { Authorization: "Bearer " + k } } } }, null, 2); }, "mcp.json"],
    ["Factory Droid", ["在终端运行下面这行（已带好密钥）。", "运行 droid mcp list，看到 yaoye「已连接，9 个工具」即可。"],
      function (k) { return "droid mcp add yaoye " + MCP + ' --type http --header "' + H(k) + '" --no-oauth'; }, "终端命令"],
    ["Devin", ["Settings → MCP Marketplace → Add custom MCP，传输方式选 HTTP。", "Server URL 填下面的地址，Headers 填下面的请求头，保存后在会话里让它列出 yaoye 工具。"],
      function (k) { return "Server URL: " + MCP + "\nHeader: " + H(k); }, "填写内容"],
    ["DeepSeek Harness", ["在它的 MCP 配置里添加一个远程（HTTP / streamable-http）服务器，贴入下面的 JSON。", "保存后新开一个会话生效。"], null, "MCP 配置"],
    ["WorkBuddy", ["设置 → MCP（或「连接器 / 扩展」）→ 添加自定义 MCP，选择粘贴 JSON 配置，贴入下面内容。", "确认 yaoye 已启用，然后新建一个任务（旧对话里不会生效）。"], null, "MCP 配置"],
    ["千问办公", ["桌面客户端：左侧「扩展」→「连接器」→ 右上角「+ 添加」→「粘贴 JSON 配置」，粘贴后点「导入」。", "到「已安装 → 自定义」确认已启用，然后新建一个任务（旧对话里不会生效）。"], null, "JSON 配置"],
    ["其他 Agent", ["最省事：把上面「直接发给 Agent」那段整段发给它，让它自己接。", "要手动配：在它的 MCP 设置里添加远程服务器，类型 Streamable HTTP，贴入下面的 JSON。"], null, "通用 MCP 配置"]
  ];
  var JSONCFG = function (k) { return JSON.stringify({ mcpServers: { yaoye: { type: "streamable-http", url: MCP, headers: { Authorization: "Bearer " + k } } } }, null, 2); };

  function u8(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function b64url(u) { var s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function siteKey() {
    var stores = [];
    try { stores.push(sessionStorage, localStorage); } catch (e) {}
    for (var j = 0; j < stores.length; j++) for (var i = 0; i < stores[j].length; i++) {
      var n = stores[j].key(i); if (n && n.indexOf("yy-key:") === 0) return u8(stores[j].getItem(n));
    }
    return null;
  }
  function agentId() {
    var id = null; try { id = localStorage.getItem(ID_KEY); } catch (e) {}
    if (!/^[A-Za-z0-9]{12}$/.test(id || "")) {
      var c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(12)); id = "";
      for (var i = 0; i < 12; i++) id += c[r[i] % c.length];
      try { localStorage.setItem(ID_KEY, id); } catch (e) {}
    }
    return id;
  }
  function makeKey(raw) {
    var id = agentId();
    return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
      .then(function (k) { return crypto.subtle.sign("HMAC", k, new TextEncoder().encode("yaoye-agent:" + id)); })
      .then(function (sig) { return "yy_" + id + "." + b64url(new Uint8Array(sig)).slice(0, 32); });
  }
  function copy(text, btn) {
    var done = function () { var t = btn.textContent; btn.textContent = "已复制"; setTimeout(function () { btn.textContent = t; }, 1400); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var a = document.createElement("textarea"); a.value = text; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); done(); } catch (e) {} a.remove(); }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var mask;
  function build() {
    mask = document.createElement("div"); mask.className = "yyc-mask"; mask.hidden = true;
    mask.innerHTML = '<div class="yyc" role="dialog" aria-modal="true" aria-label="给 Agent 用">' +
      '<div class="yyc-h"><span>使用方法 · 给 Agent 用</span><button class="yyc-x" type="button" aria-label="关闭">×</button></div>' +
      '<div class="yyc-b"><div>' +
      '<div class="yyc-ey">FOR AGENTS · MCP / HTTP</div><h2>让 Agent 替你出方案</h2>' +
      '<p class="yyc-lead">不用下载 Skill，也不用懂配置。复制一段话发给你的 Agent（Claude Code、Codex、Cursor、Grok、千问办公等），它会自己接上瑶叶库、读出方案流程，按你的 brief 出方案。</p>' +
      '<ol class="yyc-steps"><li><b>1</b><span>点右边「生成给 Agent 的提示词」，复制那一段。</span></li>' +
      '<li><b>2</b><span>发给你的 Agent。它会接上 MCP，回复「已连接瑶叶营销研究院」。</span></li>' +
      '<li><b>3</b><span>直接说需求，例如「给三顿半做一个春节欢聚的纯营销方案」。它会先问你要不要联网、要什么格式，再给你至少 5 个创意方向挑。</span></li></ol>' +
      '</div><div class="yyc-card" id="yyc-card">' +
      '<button class="yyc-go" type="button" id="yyc-go">生成给 Agent 的提示词</button>' +
      '<p class="yyc-note">生成后复制「直接发给 Agent」那一段，整段发给 Agent。里面已经带好密钥、接入方式和使用规则。</p>' +
      '<p class="yyc-note">给 Agent 的说明书在 <a href="' + GUIDE + '" target="_blank" rel="noopener">llms.txt</a>。密钥等同于研究院的访问权限，只交给你信任的 Agent。</p>' +
      '<div id="yyc-out" hidden></div></div></div></div>';
    document.body.appendChild(mask);
    mask.addEventListener("click", function (e) { if (e.target === mask || e.target.closest(".yyc-x")) close(); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && !mask.hidden) close(); });
    mask.querySelector("#yyc-go").addEventListener("click", generate);
  }
  function generate() {
    var out = mask.querySelector("#yyc-out"), raw = siteKey();
    out.hidden = false;
    if (!raw || !window.crypto || !crypto.subtle) {
      out.innerHTML = '<p class="yyc-warn">这里拿不到访问凭证。请在线上地址打开研究院（' + ORIGIN + ' 或 https://yaoyepro.github.io/yaoye-institute/），输入访问密码后再点一次。</p>';
      return;
    }
    makeKey(raw).then(function (k) {
      var tabs = AGENTS.map(function (a, i) { return '<button type="button" data-i="' + i + '"' + (i === 0 ? ' class="on"' : "") + ">" + esc(a[0]) + "</button>"; }).join("");
      out.innerHTML = '<div class="yyc-lab"><span>直接发给 AGENT（推荐）</span><button class="yyc-cp" type="button" data-c="p">复制</button></div><pre id="yyc-p">' + esc(prompt(k)) + "</pre>" +
        '<div class="yyc-lab" style="color:#a1a1a6"><span>或者：选择你的 AGENT，按步骤手动接入</span></div><div class="yyc-tabs">' + tabs + '</div><div id="yyc-tab"></div>' +
        '<div class="yyc-lab" style="color:#a1a1a6"><span>AGENT 密钥</span><button class="yyc-cp ghost" type="button" data-c="k">复制</button></div><pre id="yyc-k">' + esc(k) + "</pre>";
      var show = function (i) {
        var a = AGENTS[i], cfg = (a[2] || JSONCFG)(k);
        out.querySelector("#yyc-tab").innerHTML = '<ol class="yyc-how">' + a[1].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
          '<div class="yyc-lab" style="color:#a1a1a6"><span>' + esc(a[0] + " · " + a[3]) + '</span><button class="yyc-cp ghost" type="button" data-c="t">复制</button></div><pre id="yyc-t">' + esc(cfg) + "</pre>";
      };
      show(0);
      out.querySelector(".yyc-tabs").addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        out.querySelectorAll(".yyc-tabs button").forEach(function (x) { x.classList.toggle("on", x === b); });
        show(+b.dataset.i);
      });
      out.onclick = function (e) {
        var b = e.target.closest(".yyc-cp"); if (!b) return;
        copy(out.querySelector("#yyc-" + b.dataset.c).textContent, b);
      };
      mask.querySelector("#yyc-go").textContent = "已生成 · 再看一次";
    });
  }
  function open(e) { if (e) e.preventDefault(); if (!mask) build(); mask.hidden = false; document.documentElement.style.overflow = "hidden"; }
  function close() { mask.hidden = true; document.documentElement.style.overflow = ""; }
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  document.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("[data-agent-connect]"); if (t) open(e); });
  window.yaoyeAgentConnect = open;
  if (location.hash === "#agent-connect") open();
})();
