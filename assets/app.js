/* 应用主逻辑：哈希路由、进度、搜索、自测、论文清单与公式速查 */
(function () {
  "use strict";

  const DATA = {
    chapters: [...window.COURSE_MATH.chapters, ...window.COURSE_CS.chapters],
    roadmap: window.EXTRAS.roadmap,
    labs: window.EXTRAS.labs,
    formulas: window.EXTRAS.formulas,
    quiz: window.EXTRAS.quiz,
    papers: window.EXTRAS.papers,
    glossary: window.EXTRAS.glossary
  };

  const chapterById = {};
  const lessonById = {};
  const lessonSeq = [];
  DATA.chapters.forEach((ch, ci) => {
    chapterById[ch.id] = ch;
    ch._ci = ci;
    ch.lessons.forEach((ls, li) => {
      ls._chapter = ch;
      ls._li = li;
      lessonById[ls.id] = ls;
      lessonSeq.push(ls);
    });
  });
  lessonSeq.forEach((ls, i) => { ls._gi = i; });

  const TOTAL = lessonSeq.length;
  const STORE_KEY = "gfm-hfm-atlas-v1";

  const Store = {
    state: { completed: {}, papers: {}, last: null, theme: "light", quizBest: 0 },
    load() {
      try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) Object.assign(this.state, JSON.parse(raw));
      } catch (e) { /* ignore */ }
      if (!this.state.completed) this.state.completed = {};
      if (!this.state.papers) this.state.papers = {};
    },
    save() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(this.state)); } catch (e) { /* ignore */ }
    },
    isDone(id) { return !!this.state.completed[id]; },
    toggleDone(id) {
      if (this.state.completed[id]) delete this.state.completed[id];
      else this.state.completed[id] = true;
      this.save();
    },
    doneCount() { return lessonSeq.filter(l => this.state.completed[l.id]).length; }
  };
  Store.load();

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function rich(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br>");
  }
  function para(s) { return "<p>" + rich(s) + "</p>"; }

  function renderMath(root) {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(root, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "\\[", right: "\\]", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false }
          ],
          throwOnError: false,
          errorColor: "#b91c1c"
        });
      } catch (e) { /* ignore */ }
    }
  }

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 1800);
  }

  function partLabel(part) { return part === "math" ? "第一部分 · 数学篇" : "第二部分 · 计算机篇"; }
  function partShort(part) { return part === "math" ? "数学篇" : "计算机篇"; }

  function progressBar(pct, cls = "") {
    return `<div class="pbar ${cls}"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></div>`;
  }

  /* ================= Sidebar & shell ================= */
  function buildSidebar() {
    const nav = $("#chapterNav");
    const toolItems = [
      ["#/", "学习总览", "home"],
      ["#/labs", "互动实验", "labs"],
      ["#/formulas", "公式速查", "formulas"],
      ["#/quiz", "自测中心", "quiz"],
      ["#/papers", "论文路线", "papers"],
      ["#/glossary", "术语表", "glossary"]
    ];
    let html = `<div class="nav-group"><div class="nav-label">学习工具</div>`;
    toolItems.forEach(([href, label, icon]) => {
      html += `<a class="nav-tool" href="${href}" data-tool="${icon}">${navIcon(icon)}<span>${label}</span></a>`;
    });
    html += `</div>`;
    ["math", "cs"].forEach(part => {
      const chs = DATA.chapters.filter(c => c.part === part);
      html += `<div class="nav-group"><div class="nav-label">${partLabel(part)}</div>`;
      chs.forEach(ch => {
        const done = ch.lessons.filter(l => Store.isDone(l.id)).length;
        const full = done === ch.lessons.length;
        html += `
          <a class="nav-chapter ${full ? "done" : ""}" href="#/chapter/${ch.id}" data-chapter-nav="${ch.id}">
            <span class="nav-num">${String(ch.n).padStart(2, "0")}</span>
            <span class="nav-ch-text"><span class="nav-ch-title">${esc(ch.title)}</span>
              ${progressBar(done / ch.lessons.length * 100)}</span>
            <span class="nav-check">${full ? "✓" : ""}</span>
          </a>`;
      });
      html += `</div>`;
    });
    nav.innerHTML = html;
  }

  function navIcon(name) {
    const icons = {
      home: '<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5M5.5 10v9h13v-9"/></svg>',
      labs: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>',
      formulas: '<svg viewBox="0 0 24 24"><path d="M5 5h12M5 12h8M5 19h14M17 4l-5 16"/></svg>',
      quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-.9.7-1.5 1.3-1.5 2.5M12 17h.01"/></svg>',
      papers: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/></svg>',
      glossary: '<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/></svg>'
    };
    return icons[name] || "";
  }

  function updateSidebarProgress() {
    const done = Store.doneCount();
    const pct = TOTAL ? done / TOTAL * 100 : 0;
    const label = $("#sideProgressText");
    const bar = $("#sideProgressBar");
    if (label) label.textContent = `${done} / ${TOTAL} 节`;
    if (bar) bar.style.width = pct.toFixed(1) + "%";
    const ring = $("#heroProgress");
    if (ring) ring.textContent = Math.round(pct) + "%";
    $$(".nav-chapter").forEach(a => {
      const ch = chapterById[a.dataset.chapterNav];
      if (!ch) return;
      const d = ch.lessons.filter(l => Store.isDone(l.id)).length;
      const full = d === ch.lessons.length;
      a.classList.toggle("done", full);
      const check = $(".nav-check", a);
      if (check) check.textContent = full ? "✓" : "";
      const barEl = $(".pbar span", a);
      if (barEl) barEl.style.width = (d / ch.lessons.length * 100) + "%";
    });
  }

  function setActiveNav(routeName, chapterId) {
    $$(".nav-tool").forEach(a => a.classList.toggle("active", a.dataset.tool === routeName));
    $$(".nav-chapter").forEach(a => a.classList.toggle("active", a.dataset.chapterNav === chapterId));
  }

  function setTopbar(title) {
    $("#topbarTitle").textContent = title;
  }

  function applyTheme(theme) {
    Store.state.theme = theme;
    Store.save();
    document.documentElement.dataset.theme = theme;
    const btn = $("#themeBtn");
    if (btn) {
      btn.innerHTML = theme === "dark"
        ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>';
      btn.setAttribute("aria-label", theme === "dark" ? "切换到浅色模式" : "切换到深色模式");
    }
  }

  /* ================= Home ================= */
  function viewHome() {
    const done = Store.doneCount();
    const pct = Math.round(done / TOTAL * 100);
    const last = Store.state.last && lessonById[Store.state.last];
    const continueHref = last ? `#/lesson/${last.id}` : "#/lesson/ch01-l1";
    const continueLabel = last ? `继续学习 · 第 ${last._chapter.n} 章` : "开始第 1 张知识卡";
    const continueTitle = last ? `继续学习：第 ${last._chapter.n} 章 · ${last.title}` : "开始第 1 张知识卡";

    const heroGraph = `
      <svg class="hero-graph" viewBox="0 0 520 434" role="img" aria-label="知识地图示意：从数学基础到 GFM/HFM">
        <defs>
          <linearGradient id="hgLine" x1="0" x2="1"><stop offset="0" stop-color="#0f766e" stop-opacity=".15"/><stop offset="1" stop-color="#0f766e" stop-opacity=".55"/></linearGradient>
        </defs>
        <g class="hg-lines">
          <path d="M95 95 C170 80 190 120 250 150" /><path d="M100 210 C165 190 190 175 250 150" />
          <path d="M95 320 C170 300 195 240 250 150" /><path d="M250 150 C320 130 355 110 420 95" />
          <path d="M250 150 C325 175 360 195 425 205" /><path d="M250 150 C310 245 340 290 405 330" />
          <path d="M250 150 C260 225 275 295 300 356" />
        </g>
        <g class="hg-node" transform="translate(60,95)"><circle r="28"/><text y="4">线代</text><text class="hg-sub" y="44">第 1 章</text></g>
        <g class="hg-node" transform="translate(65,210)"><circle r="28"/><text y="4">概率</text><text class="hg-sub" y="44">第 2 章</text></g>
        <g class="hg-node" transform="translate(58,320)"><circle r="28"/><text y="4">图论</text><text class="hg-sub" y="44">第 3 章</text></g>
        <g class="hg-node core" transform="translate(250,150)"><circle r="46"/><text y="-2" class="hg-core-t">GNN /</text><text y="18" class="hg-core-t">HGNN</text><text class="hg-sub" y="68">第 12–13 章</text></g>
        <g class="hg-node warm" transform="translate(435,90)"><circle r="30"/><text y="4">WL</text><text class="hg-sub" y="48">第 6 章</text></g>
        <g class="hg-node warm" transform="translate(450,205)"><circle r="30"/><text y="4">Transformer</text><text class="hg-sub" y="48">第 14 章</text></g>
        <g class="hg-node warm" transform="translate(425,315)"><circle r="30"/><text y="4">预训练</text><text class="hg-sub" y="48">第 15 章</text></g>
        <g class="hg-node final" transform="translate(305,356)"><circle r="34"/><text y="-1" class="hg-final-t">GFM /</text><text y="15" class="hg-final-t">HFM</text><text class="hg-sub" y="52">第 16 章</text></g>
        <g class="hg-pulse"><circle cx="250" cy="150" r="46"/></g>
      </svg>`;

    let html = `
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow"><span class="eyebrow-dot"></span>GFM · HFM · 从零开始</div>
          <h1>图基础模型与<br><em>超图基础模型</em>研习室</h1>
          <p class="lead">把《图基础模型与超图基础模型入门教程》拆成 18 章、${TOTAL} 张可交互知识卡：先建立直觉，再看公式与手算例子，最后用自测和互动实验检验理解。</p>
          <div class="hero-actions">
            <a class="btn primary lg" href="${continueHref}" title="${esc(continueTitle)}">${esc(continueLabel)} <span class="arrow">→</span></a>
            <a class="btn lg" href="#/chapter/ch01">浏览第 1 章</a>
            <a class="btn ghost lg" href="#/quiz">随机自测</a>
          </div>
          <div class="hero-stats">
            <div><strong>18</strong><span>章系统课程</span></div>
            <div><strong>${TOTAL}</strong><span>张知识卡</span></div>
            <div><strong>${DATA.labs.length}</strong><span>个互动实验</span></div>
            <div><strong>${DATA.quiz.length}</strong><span>道自测题</span></div>
            <div><strong>${pct}%</strong><span>当前进度</span></div>
          </div>
          <p class="hero-note">本地优先：学习进度保存在浏览器 localStorage，无需登录；公式由本地 KaTeX 渲染。</p>
        </div>
        <div class="hero-visual">${heroGraph}<div class="hero-progress-chip"><span>学习进度</span><strong id="heroProgress">${pct}%</strong></div></div>
      </section>

      <section class="section">
        <div class="section-head">
          <div><div class="kicker">Roadmap</div><h2>五阶段学习路线</h2></div>
          <a class="link-more" href="#/papers">查看论文清单 →</a>
        </div>
        <div class="roadmap-strip">
          ${DATA.roadmap.map(st => `
            <div class="road-step">
              <div class="road-num">${st.n}</div>
              <div class="road-weeks">${esc(st.weeks)}</div>
              <h3>${esc(st.title)}</h3>
              <p class="road-goal">${esc(st.goal)}</p>
              <div class="road-deliver"><span>交付</span>${esc(st.deliverable)}</div>
            </div>`).join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <div><div class="kicker">Curriculum</div><h2>课程目录</h2></div>
          <div class="section-note">按“数学地基 → 图与超图 → 表达能力 → 学习理论 → 计算机与基础模型”排列</div>
        </div>
        ${["math", "cs"].map(part => `
          <div class="part-block">
            <div class="part-title"><span class="part-index">${part === "math" ? "I" : "II"}</span>${partLabel(part)}<span class="part-sub">${part === "math" ? "读懂图与超图的语言" : "从代码到基础模型"}</span></div>
            <div class="chapter-grid">
              ${DATA.chapters.filter(c => c.part === part).map(ch => {
                const d = ch.lessons.filter(l => Store.isDone(l.id)).length;
                return `<a class="chapter-card" href="#/chapter/${ch.id}">
                  <div class="cc-top"><span class="cc-num">${String(ch.n).padStart(2, "0")}</span><span class="cc-meta">${ch.lessons.length} 节 · 约 ${ch.minutes} 分钟</span></div>
                  <h3>${esc(ch.title)}</h3>
                  <p>${esc(ch.short)}</p>
                  <div class="cc-tags">${ch.tags.slice(0, 3).map(t => `<span>${esc(t)}</span>`).join("")}</div>
                  <div class="cc-progress">${progressBar(d / ch.lessons.length * 100)}<span>${d}/${ch.lessons.length}</span></div>
                </a>`;
              }).join("")}
            </div>
          </div>`).join("")}
      </section>

      <section class="section">
        <div class="section-head"><div><div class="kicker">Toolkit</div><h2>学习工具</h2></div></div>
        <div class="tool-grid">
          <a class="tool-card" href="#/labs"><div class="tool-icon">${navIcon("labs")}</div><h3>互动实验</h3><p>超图 vs 团展开、1-WL、过平滑、LoRA 计算器、OOD 两轴、显存估算等 ${DATA.labs.length} 个可视化实验。</p><span class="tool-link">动手玩 →</span></a>
          <a class="tool-card" href="#/formulas"><div class="tool-icon">${navIcon("formulas")}</div><h3>公式速查</h3><p>${DATA.formulas.length} 条核心公式，按主题分组，可搜索、可一键复制 LaTeX。</p><span class="tool-link">打开速查 →</span></a>
          <a class="tool-card" href="#/quiz"><div class="tool-icon">${navIcon("quiz")}</div><h3>自测中心</h3><p>${DATA.quiz.length} 道单选自测题，即时反馈与解析，按数学篇/计算机篇筛选。</p><span class="tool-link">开始自测 →</span></a>
          <a class="tool-card" href="#/papers"><div class="tool-icon">${navIcon("papers")}</div><h3>论文路线</h3><p>20 篇必读论文的三阶段读法、主题分类与已读勾选，配套五阶段项目计划。</p><span class="tool-link">查看清单 →</span></a>
        </div>
      </section>

      <section class="section howto">
        <div class="howto-card">
          <div class="kicker">How to use</div>
          <h2>建议这样学</h2>
          <div class="howto-grid">
            <div><span class="howto-n">01</span><h3>先读直觉与例子</h3><p>每张知识卡先看“先建立直觉”和“例子”，不要一上来背公式。</p></div>
            <div><span class="howto-n">02</span><h3>手算例题再自测</h3><p>遮住答案自己算一遍，再点开“查看答案”和章节自测。</p></div>
            <div><span class="howto-n">03</span><h3>用互动实验验证</h3><p>在超图、1-WL、过平滑等实验里拖动参数，看数学结论“动起来”。</p></div>
            <div><span class="howto-n">04</span><h3>按五阶段做项目</h3><p>复现基线 → 表达力小实验 → 预训练适配 → 超图基础模型 → 小课题。</p></div>
          </div>
        </div>
      </section>`;
    $("#main").innerHTML = html;
    setTopbar("学习总览");
    setActiveNav("home", null);
  }

  /* ================= Chapter ================= */
  function viewChapter(ch) {
    const ci = ch._ci;
    const prev = DATA.chapters[ci - 1], next = DATA.chapters[ci + 1];
    const done = ch.lessons.filter(l => Store.isDone(l.id)).length;
    const allDone = done === ch.lessons.length;
    const labs = DATA.labs.filter(l => l.chapterId === ch.id);
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><span>${partShort(ch.part)}</span><span>/</span><span>第 ${ch.n} 章</span></div>
      <header class="chapter-hero">
        <div class="chapter-hero-main">
          <div class="eyebrow">${partLabel(ch.part)} · 第 ${ch.n} 章</div>
          <h1>${esc(ch.title)}</h1>
          <p class="lead">${rich(ch.intro)}</p>
          <div class="meta-pills">
            <span class="pill">${ch.lessons.length} 张知识卡</span>
            <span class="pill">约 ${ch.minutes} 分钟</span>
            ${ch.tags.map(t => `<span class="pill soft">${esc(t)}</span>`).join("")}
          </div>
        </div>
        <div class="chapter-hero-side">
          <div class="progress-card">
            <div class="pc-head"><span>本章进度</span><strong>${done}/${ch.lessons.length}</strong></div>
            ${progressBar(done / ch.lessons.length * 100, "big")}
            <button class="btn ${allDone ? "" : "primary"} full" data-action="complete-chapter" data-chapter="${ch.id}">${allDone ? "取消本章完成标记" : "标记本章已完成"}</button>
          </div>
        </div>
      </header>

      <section class="chapter-goals">
        <div class="kicker">Goals</div>
        <h2>读完这一章，你应当能够</h2>
        <ul class="goal-list">${ch.goals.map(g => `<li><span class="goal-check">✓</span><span>${rich(g)}</span></li>`).join("")}</ul>
      </section>

      <section class="section">
        <div class="section-head compact"><div><div class="kicker">Lessons</div><h2>知识卡</h2></div><div class="section-note">建议按顺序阅读，每张卡约 8–15 分钟</div></div>
        <div class="lesson-list">
          ${ch.lessons.map((ls, i) => {
            const isDone = Store.isDone(ls.id);
            return `<a class="lesson-card ${isDone ? "done" : ""}" href="#/lesson/${ls.id}">
              <div class="lc-num">${String(i + 1).padStart(2, "0")}</div>
              <div class="lc-main">
                <h3>${esc(ls.title)}</h3>
                <p>${rich(ls.question)}</p>
              </div>
              <div class="lc-side"><span class="status-dot">${isDone ? "已完成" : "未开始"}</span><span class="lc-arrow">→</span></div>
            </a>`;
          }).join("")}
        </div>
      </section>

      ${labs.length ? `
      <section class="section">
        <div class="section-head compact"><div><div class="kicker">Lab</div><h2>这一章的互动实验</h2></div></div>
        <div class="lab-cards">
          ${labs.map(lab => labCard(lab)).join("")}
        </div>
      </section>` : ""}

      <nav class="chapter-pager">
        ${prev ? `<a class="pager-link prev" href="#/chapter/${prev.id}"><span>← 上一章</span><strong>第 ${prev.n} 章 · ${esc(prev.title)}</strong></a>` : `<span></span>`}
        ${next ? `<a class="pager-link next" href="#/chapter/${next.id}"><span>下一章 →</span><strong>第 ${next.n} 章 · ${esc(next.title)}</strong></a>` : `<span></span>`}
      </nav>`;
    $("#main").innerHTML = html;
    setTopbar(`第 ${ch.n} 章 · ${ch.title}`);
    setActiveNav(null, ch.id);
    $$("[data-action='complete-chapter']").forEach(btn => {
      btn.addEventListener("click", () => {
        const all = ch.lessons.every(l => Store.isDone(l.id));
        ch.lessons.forEach(l => {
          if (all) delete Store.state.completed[l.id];
          else Store.state.completed[l.id] = true;
        });
        Store.save();
        updateSidebarProgress();
        renderRoute();
        toast(all ? "已取消本章完成标记" : "本章全部标记为已完成");
      });
    });
    renderMath($("#main"));
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function labCard(lab) {
    return `<a class="lab-card" href="#/lab/${lab.id}">
      <div class="lab-card-top"><span class="lab-badge">互动实验</span><span class="lab-ch">${esc(lab.chapterLabel.split("·")[0])}</span></div>
      <h3>${esc(lab.title)}</h3>
      <p>${esc(lab.subtitle)}</p>
      <div class="cc-tags">${lab.tags.slice(0, 3).map(t => `<span>${esc(t)}</span>`).join("")}</div>
      <span class="tool-link">进入实验 →</span>
    </a>`;
  }

  /* ================= Lesson ================= */
  function viewLesson(ls) {
    const ch = ls._chapter;
    const li = ls._li;
    const isDone = Store.isDone(ls.id);
    const globalIdx = ls._gi;
    const prev = lessonSeq[globalIdx - 1], next = lessonSeq[globalIdx + 1];
    Store.state.last = ls.id;
    Store.save();

    const ex = ls.example;
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><a href="#/chapter/${ch.id}">第 ${ch.n} 章</a><span>/</span><span>知识卡 ${li + 1}</span></div>
      <div class="lesson-progress">${progressBar((li + 1) / ch.lessons.length * 100)}<span>第 ${ch.n} 章 · ${li + 1} / ${ch.lessons.length}</span></div>
      <article class="lesson-article">
        <header class="lesson-head">
          <div class="eyebrow">第 ${ch.n} 章 · 知识卡 ${String(li + 1).padStart(2, "0")}</div>
          <h1>${esc(ls.title)}</h1>
          <p class="lesson-q">${rich(ls.question)}</p>
        </header>

        <section class="lesson-sec">
          <div class="sec-label"><span>01</span>先建立直觉</div>
          <div class="prose">${para(ls.intuition)}</div>
        </section>

        <section class="lesson-sec">
          <div class="sec-label"><span>02</span>抓住要点</div>
          <ul class="point-list">${ls.points.map(p => `<li>${rich(p)}</li>`).join("")}</ul>
        </section>

        ${ls.formula ? `
        <section class="formula-box">
          <div class="formula-head"><span class="sec-tag">核心公式</span><button class="copy-btn" data-copy-tex="${esc(ls.formula)}">复制 LaTeX</button></div>
          <div class="formula-display">$$${ls.formula}$$</div>
          <p class="formula-note">${rich(ls.formulaNote)}</p>
        </section>` : ""}

        <section class="callout example">
          <div class="callout-head"><span class="callout-icon">例</span><span>例子 · ${esc(ex.title)}</span></div>
          <div class="prose">${para(ex.body)}</div>
        </section>

        <section class="callout warn">
          <div class="callout-head"><span class="callout-icon">!</span><span>易错提醒</span></div>
          <div class="prose">${para(ls.pitfall)}</div>
        </section>

        <section class="callout exercise">
          <div class="callout-head"><span class="callout-icon">?</span><span>自测一下</span></div>
          <div class="prose">${para(ls.exercise.q)}</div>
          <div class="ex-actions">
            <button class="btn small" data-reveal="hint">显示提示</button>
            <button class="btn small primary" data-reveal="answer">查看答案</button>
          </div>
          <div class="reveal-box" data-reveal-box="hint" hidden><div class="reveal-title">提示</div>${para(ls.exercise.hint)}</div>
          <div class="reveal-box" data-reveal-box="answer" hidden><div class="reveal-title">答案</div>${para(ls.exercise.answer)}</div>
        </section>

        <div class="lesson-actions">
          <button class="btn ${isDone ? "" : "primary"} big" data-action="toggle-done" data-lesson="${ls.id}">${isDone ? "✓ 已完成（点击取消）" : "标记本节已完成"}</button>
          <span class="lesson-action-hint">${isDone ? "进度已保存到浏览器" : "完成后会在侧边栏和目录里打勾"}</span>
        </div>
      </article>

      <nav class="lesson-pager">
        ${prev ? `<a class="pager-link prev" href="#/lesson/${prev.id}"><span>← 上一节</span><strong>${esc(prev.title)}</strong></a>` : `<span></span>`}
        ${next ? `<a class="pager-link next" href="#/lesson/${next.id}"><span>下一节 →</span><strong>${esc(next.title)}</strong></a>` : `<span></span>`}
      </nav>`;

    $("#main").innerHTML = html;
    setTopbar(ls.title);
    setActiveNav(null, ch.id);
    renderMath($("#main"));

    $$("[data-reveal]", $("#main")).forEach(btn => {
      btn.addEventListener("click", () => {
        const box = $(`[data-reveal-box="${btn.dataset.reveal}"]`, $("#main"));
        if (!box) return;
        box.hidden = false;
        btn.disabled = true;
        btn.classList.add("muted");
        renderMath(box);
      });
    });

    const doneBtn = $("[data-action='toggle-done']", $("#main"));
    if (doneBtn) {
      doneBtn.addEventListener("click", () => {
        Store.toggleDone(ls.id);
        const now = Store.isDone(ls.id);
        doneBtn.textContent = now ? "✓ 已完成（点击取消）" : "标记本节已完成";
        doneBtn.classList.toggle("primary", !now);
        $(".lesson-action-hint", $("#main")).textContent = now ? "进度已保存到浏览器" : "完成后会在侧边栏和目录里打勾";
        updateSidebarProgress();
        toast(now ? "已完成本节 ✓" : "已取消完成标记");
      });
    }

    $$("[data-copy-tex]", $("#main")).forEach(btn => {
      btn.addEventListener("click", async () => {
        const text = btn.dataset.copyTex;
        try {
          await navigator.clipboard.writeText(text);
          toast("LaTeX 已复制");
        } catch (e) {
          const ta = document.createElement("textarea");
          ta.value = text; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); toast("LaTeX 已复制"); } catch (_) { toast("复制失败，请手动选择"); }
          ta.remove();
        }
      });
    });

    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ================= Labs ================= */
  function viewLabs() {
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><span>互动实验</span></div>
      <header class="page-head">
        <div class="eyebrow">Interactive Labs</div>
        <h1>互动实验</h1>
        <p class="lead">拖动滑块、切换模式，把书里的公式变成看得见的数字和图形。每个实验都对应一个章节，建议先读对应知识卡再来玩。</p>
      </header>
      <div class="lab-cards big">${DATA.labs.map(lab => labCard(lab)).join("")}</div>`;
    $("#main").innerHTML = html;
    setTopbar("互动实验");
    setActiveNav("labs", null);
  }

  function viewLab(lab) {
    const ch = chapterById[lab.chapterId];
    const idx = DATA.labs.indexOf(lab);
    const prev = DATA.labs[idx - 1], next = DATA.labs[idx + 1];
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><a href="#/labs">互动实验</a><span>/</span><span>${esc(lab.title)}</span></div>
      <header class="page-head compact">
        <div class="eyebrow">${esc(lab.chapterLabel)}</div>
        <h1>${esc(lab.title)}</h1>
        <p class="lead">${esc(lab.description)}</p>
        <div class="meta-pills">${lab.tags.map(t => `<span class="pill soft">${esc(t)}</span>`).join("")}<a class="pill link-pill" href="#/chapter/${ch.id}">去读第 ${ch.n} 章 →</a></div>
      </header>
      <div class="lab-shell">
        <div id="lab-root" class="lab-root"></div>
      </div>
      <div class="lab-guide">
        <div class="guide-card"><div class="kicker">How to play</div><h2>怎么玩</h2><ol>${lab.howto.map(s => `<li>${rich(s)}</li>`).join("")}</ol></div>
        <div class="guide-card insight-card"><div class="kicker">Insight</div><h2>背后的结论</h2><p>${rich(lab.insight)}</p></div>
      </div>
      <nav class="lesson-pager">
        ${prev ? `<a class="pager-link prev" href="#/lab/${prev.id}"><span>← 上一个实验</span><strong>${esc(prev.title)}</strong></a>` : `<span></span>`}
        ${next ? `<a class="pager-link next" href="#/lab/${next.id}"><span>下一个实验 →</span><strong>${esc(next.title)}</strong></a>` : `<span></span>`}
      </nav>`;
    $("#main").innerHTML = html;
    setTopbar(lab.title);
    setActiveNav("labs", null);
    const root = $("#lab-root");
    if (root && window.Labs) window.Labs.mount(lab.id, root);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ================= Formulas ================= */
  let formulaQuery = "";
  function viewFormulas() {
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><span>公式速查</span></div>
      <header class="page-head compact">
        <div class="eyebrow">Formula Sheet</div>
        <h1>公式速查</h1>
        <p class="lead">${DATA.formulas.length} 条核心公式，按主题分组。支持搜索，每条都能一键复制 LaTeX 源码。</p>
      </header>
      <div class="filter-bar">
        <div class="search-inline"><span class="search-ico">⌕</span><input type="search" id="formulaSearch" placeholder="搜索公式名称、说明或 LaTeX，例如 KL、超图、LoRA…" value="${esc(formulaQuery)}" /></div>
        <div class="group-chips" id="formulaChips"></div>
      </div>
      <div id="formulaList" class="formula-list"></div>`;
    $("#main").innerHTML = html;
    setTopbar("公式速查");
    setActiveNav("formulas", null);
    const groups = [...new Set(DATA.formulas.map(f => f.group))];
    let activeGroup = "全部";
    function renderChips() {
      $("#formulaChips").innerHTML = ["全部", ...groups].map(g => `<button class="chip-btn ${g === activeGroup ? "active" : ""}" data-g="${esc(g)}">${esc(g)}</button>`).join("");
      $$("[data-g]", $("#formulaChips")).forEach(b => b.addEventListener("click", () => { activeGroup = b.dataset.g; renderChips(); renderList(); }));
    }
    function renderList() {
      const q = formulaQuery.trim().toLowerCase();
      const items = DATA.formulas.filter(f => {
        if (activeGroup !== "全部" && f.group !== activeGroup) return false;
        if (!q) return true;
        return (f.name + " " + f.note + " " + f.tex + " " + f.group).toLowerCase().includes(q);
      });
      if (!items.length) { $("#formulaList").innerHTML = `<div class="empty">没有匹配的公式，换个关键词试试。</div>`; return; }
      const byGroup = {};
      items.forEach(f => { (byGroup[f.group] = byGroup[f.group] || []).push(f); });
      $("#formulaList").innerHTML = Object.keys(byGroup).map(g => `
        <div class="formula-group">
          <h2 class="fg-title">${esc(g)}</h2>
          <div class="formula-grid">
            ${byGroup[g].map(f => `
              <div class="fcard">
                <div class="fcard-head"><h3>${esc(f.name)}</h3><button class="copy-btn" data-copy-tex="${esc(f.tex)}">复制 LaTeX</button></div>
                <div class="fcard-math">$$${f.tex}$$</div>
                <p class="fcard-note">${rich(f.note)}</p>
                <a class="fcard-link" href="#/chapter/${f.chapter}">第 ${chapterById[f.chapter].n} 章 · ${esc(chapterById[f.chapter].title)} →</a>
              </div>`).join("")}
          </div>
        </div>`).join("");
      renderMath($("#formulaList"));
      $$("[data-copy-tex]", $("#formulaList")).forEach(btn => btn.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(btn.dataset.copyTex); toast("LaTeX 已复制"); }
        catch (e) { toast("复制失败，请手动选择"); }
      }));
    }
    $("#formulaSearch").addEventListener("input", e => { formulaQuery = e.target.value; renderList(); });
    renderChips();
    renderList();
  }

  /* ================= Glossary ================= */
  let glossaryQuery = "";
  function viewGlossary() {
    const cats = ["全部", ...new Set(DATA.glossary.map(g => g.cat))];
    let activeCat = "全部";
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><span>术语表</span></div>
      <header class="page-head compact">
        <div class="eyebrow">Glossary</div>
        <h1>术语表</h1>
        <p class="lead">${DATA.glossary.length} 个核心术语，按“基础模型 / 预训练 / 理论 / 评测 / 模型 / 超图”分类。写论文或做报告时拿它对齐概念。</p>
      </header>
      <div class="filter-bar">
        <div class="search-inline"><span class="search-ico">⌕</span><input type="search" id="glossarySearch" placeholder="搜索术语或解释…" value="${esc(glossaryQuery)}" /></div>
        <div class="group-chips" id="glossaryChips"></div>
      </div>
      <div id="glossaryGrid" class="glossary-grid"></div>`;
    $("#main").innerHTML = html;
    setTopbar("术语表");
    setActiveNav("glossary", null);
    function renderChips() {
      $("#glossaryChips").innerHTML = cats.map(c => `<button class="chip-btn ${c === activeCat ? "active" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
      $$("[data-c]", $("#glossaryChips")).forEach(b => b.addEventListener("click", () => { activeCat = b.dataset.c; renderChips(); renderGrid(); }));
    }
    function renderGrid() {
      const q = glossaryQuery.trim().toLowerCase();
      const items = DATA.glossary.filter(g => {
        if (activeCat !== "全部" && g.cat !== activeCat) return false;
        if (!q) return true;
        return (g.term + " " + g.def + " " + g.cat).toLowerCase().includes(q);
      });
      if (!items.length) { $("#glossaryGrid").innerHTML = `<div class="empty">没有匹配的术语。</div>`; return; }
      $("#glossaryGrid").innerHTML = items.map(g => `
        <div class="gcard"><div class="gcard-top"><h3>${esc(g.term)}</h3><span class="gcat">${esc(g.cat)}</span></div><p>${rich(g.def)}</p></div>`).join("");
      renderMath($("#glossaryGrid"));
    }
    $("#glossarySearch").addEventListener("input", e => { glossaryQuery = e.target.value; renderGrid(); });
    renderChips(); renderGrid();
  }

  /* ================= Quiz ================= */
  function viewQuiz() {
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><span>自测中心</span></div>
      <header class="page-head compact">
        <div class="eyebrow">Quiz</div>
        <h1>自测中心</h1>
        <p class="lead">从 ${DATA.quiz.length} 道单选题中随机抽题或做全套，答完立即看到对错与解析。最佳正确率会保存在浏览器。</p>
        <div class="meta-pills"><span class="pill">最佳正确率 <strong id="quizBest">${Store.state.quizBest || 0}%</strong></span><span class="pill soft">共 ${DATA.quiz.length} 题</span></div>
      </header>
      <div id="quizArea"></div>`;
    $("#main").innerHTML = html;
    setTopbar("自测中心");
    setActiveNav("quiz", null);
    initQuiz();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  let quizSession = null;
  function initQuiz() {
    const area = $("#quizArea");
    function start(scope, count) {
      let pool = DATA.quiz.filter(q => scope === "all" || chapterById[q.chapter].part === scope);
      pool = shuffle(pool.slice()).slice(0, Math.min(count, pool.length));
      quizSession = { questions: pool, idx: 0, correct: 0, chosen: null, answered: false, finished: false };
      render();
    }
    function shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    function renderStart() {
      area.innerHTML = `
        <div class="quiz-start">
          <div class="quiz-start-card">
            <h2>选择一组题目</h2>
            <p>建议先做 10 题随机测验，检验一下直觉和公式记忆；想全面复习时再做全部题目。</p>
            <div class="quiz-choices">
              <button class="quiz-choice" data-scope="all" data-count="10"><strong>随机 10 题</strong><span>从全部 ${DATA.quiz.length} 道题中抽 10 道</span></button>
              <button class="quiz-choice" data-scope="math" data-count="10"><strong>数学篇 · 10 题</strong><span>线性代数、概率、图论、超图、WL、泛化等</span></button>
              <button class="quiz-choice" data-scope="cs" data-count="10"><strong>计算机篇 · 10 题</strong><span>Python、PyTorch、GNN、HGNN、Transformer、预训练、评测</span></button>
              <button class="quiz-choice" data-scope="all" data-count="999"><strong>全部 ${DATA.quiz.length} 题</strong><span>一次做完整套题，适合总复习</span></button>
            </div>
          </div>
        </div>`;
      $$(".quiz-choice", area).forEach(b => b.addEventListener("click", () => start(b.dataset.scope, parseInt(b.dataset.count, 10))));
    }
    function render() {
      if (!quizSession) { renderStart(); return; }
      const s = quizSession;
      if (s.finished) {
        const total = s.questions.length;
        const pct = Math.round(s.correct / total * 100);
        if (pct > (Store.state.quizBest || 0)) { Store.state.quizBest = pct; Store.save(); }
        const best = $("#quizBest"); if (best) best.textContent = (Store.state.quizBest || 0) + "%";
        let msg = pct >= 90 ? "非常稳！可以进入下一章的项目实践了。" : pct >= 70 ? "不错，个别知识点回章节里再巩固一下。" : pct >= 50 ? "基础还在，建议重读错题对应的知识卡。" : "别急，先回课程目录挑重点章节再学一遍，再来挑战。";
        area.innerHTML = `
          <div class="quiz-result">
            <div class="qr-ring" style="--p:${pct}"><span>${pct}%</span></div>
            <h2>本组得分：${s.correct} / ${total}</h2>
            <p>${msg}</p>
            <div class="qr-actions"><button class="btn primary" id="quizAgain">再来一组</button><button class="btn" id="quizAll">查看学习总览</button></div>
          </div>`;
        $("#quizAgain").addEventListener("click", () => { quizSession = null; render(); });
        $("#quizAll").addEventListener("click", () => { location.hash = "#/"; });
        return;
      }
      const q = s.questions[s.idx];
      const ch = chapterById[q.chapter];
      area.innerHTML = `
        <div class="quiz-shell">
          <div class="quiz-top"><div class="quiz-progress">${progressBar((s.idx) / s.questions.length * 100)}<span>第 ${s.idx + 1} / ${s.questions.length} 题</span></div><button class="btn ghost small" id="quizQuit">退出本组</button></div>
          <div class="quiz-card">
            <div class="quiz-meta"><a href="#/chapter/${ch.id}" class="qchapter">第 ${ch.n} 章 · ${esc(ch.title)}</a></div>
            <h2 class="quiz-q">${q.q}</h2>
            <div class="quiz-options">
              ${q.options.map((opt, i) => `<button class="quiz-opt" data-opt="${i}"><span class="opt-letter">${"ABCD"[i]}</span><span class="opt-text">${rich(opt)}</span></button>`).join("")}
            </div>
            <div class="quiz-explain" id="quizExplain" hidden></div>
            <div class="quiz-foot"><span class="quiz-hint">点击选项作答</span><button class="btn primary" id="quizNext" hidden>${s.idx === s.questions.length - 1 ? "查看结果" : "下一题 →"}</button></div>
          </div>
        </div>`;
      renderMath(area);
      let answered = false;
      $$(".quiz-opt", area).forEach(btn => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const chosen = parseInt(btn.dataset.opt, 10);
          const ok = chosen === q.answer;
          if (ok) s.correct += 1;
          $$(".quiz-opt", area).forEach((b, i) => {
            b.disabled = true;
            if (i === q.answer) b.classList.add("correct");
            if (i === chosen && !ok) b.classList.add("wrong");
          });
          const exp = $("#quizExplain");
          exp.hidden = false;
          exp.innerHTML = `<div class="exp-title">${ok ? "✓ 回答正确" : "✗ 回答错误"} · 正确答案 ${"ABCD"[q.answer]}</div><p>${rich(q.explain)}</p>`;
          renderMath(exp);
          $("#quizNext").hidden = false;
          $(".quiz-hint", area).textContent = ok ? "答对了，继续！" : "记住这个知识点，继续下一题";
        });
      });
      $("#quizNext").addEventListener("click", () => {
        if (s.idx === s.questions.length - 1) { s.finished = true; render(); }
        else { s.idx += 1; render(); }
      });
      $("#quizQuit").addEventListener("click", () => { quizSession = null; render(); });
    }
    if (!quizSession) renderStart();
    else render();
  }

  /* ================= Papers ================= */
  let paperFilter = "全部";
  function viewPapers() {
    const html = `
      <div class="crumbs"><a href="#/">学习总览</a><span>/</span><span>论文路线</span></div>
      <header class="page-head compact">
        <div class="eyebrow">Reading Roadmap</div>
        <h1>论文路线与必读清单</h1>
        <p class="lead">20 篇必读论文 + 五阶段项目路线。按“地图 → 方法 → 理论 → 评测”读；用三遍法读方法论文，读完写三句话。</p>
      </header>
      <section class="section compact">
        <div class="section-head compact"><div><div class="kicker">Five stages</div><h2>从零到一的五阶段</h2></div></div>
        <div class="timeline">
          ${DATA.roadmap.map(st => `<div class="tl-item"><div class="tl-num">${st.n}</div><div class="tl-body"><div class="tl-head"><h3>${esc(st.title)}</h3><span class="pill soft">${esc(st.weeks)}</span></div><p>${esc(st.goal)}</p><div class="tl-deliver"><strong>交付：</strong>${esc(st.deliverable)}</div></div></div>`).join("")}
        </div>
      </section>
      <section class="section compact">
        <div class="section-head compact"><div><div class="kicker">20 Papers</div><h2>必读论文 20 篇</h2></div><div class="paper-progress" id="paperProgress"></div></div>
        <div class="group-chips" id="paperChips"></div>
        <div id="paperList" class="paper-list"></div>
      </section>`;
    $("#main").innerHTML = html;
    setTopbar("论文路线");
    setActiveNav("papers", null);
    const stages = ["全部", "地图", "方法", "理论", "评测"];
    function renderChips() {
      $("#paperChips").innerHTML = stages.map(s => `<button class="chip-btn ${s === paperFilter ? "active" : ""}" data-s="${s}">${s}</button>`).join("");
      $$("[data-s]", $("#paperChips")).forEach(b => b.addEventListener("click", () => { paperFilter = b.dataset.s; renderChips(); renderList(); }));
    }
    function renderList() {
      const readCount = DATA.papers.filter(p => Store.state.papers[p.n]).length;
      $("#paperProgress").innerHTML = `<span>已读 ${readCount} / ${DATA.papers.length}</span>${progressBar(readCount / DATA.papers.length * 100)}`;
      const items = DATA.papers.filter(p => paperFilter === "全部" || p.stage === paperFilter);
      $("#paperList").innerHTML = items.map(p => {
        const link = /^arXiv:/.test(p.id) ? `https://arxiv.org/abs/${p.id.replace("arXiv:", "")}` : null;
        const read = !!Store.state.papers[p.n];
        return `<div class="paper-card ${read ? "read" : ""}">
          <div class="paper-num">${String(p.n).padStart(2, "0")}</div>
          <div class="paper-main">
            <div class="paper-top"><h3>${esc(p.title)}</h3><span class="stage-badge stage-${p.stage}">${esc(p.stage)}</span></div>
            <div class="paper-meta"><span class="paper-theme">${esc(p.theme)}</span>${link ? ` · <a href="${link}" target="_blank" rel="noopener">${esc(p.id)} ↗</a>` : ` · <span>${esc(p.id)}</span>`}</div>
            <p>${esc(p.why)}</p>
          </div>
          <button class="read-btn ${read ? "on" : ""}" data-paper="${p.n}">${read ? "✓ 已读" : "标记已读"}</button>
        </div>`;
      }).join("");
      $$("[data-paper]", $("#paperList")).forEach(btn => btn.addEventListener("click", () => {
        const n = +btn.dataset.paper;
        if (Store.state.papers[n]) delete Store.state.papers[n]; else Store.state.papers[n] = true;
        Store.save(); renderList();
      }));
    }
    renderChips(); renderList();
  }

  /* ================= Search ================= */
  function buildSearchIndex() {
    const idx = [];
    DATA.chapters.forEach(ch => {
      idx.push({ type: "章节", title: `第 ${ch.n} 章 · ${ch.title}`, sub: ch.short, href: `#/chapter/${ch.id}`, text: (ch.title + " " + ch.short + " " + ch.intro + " " + ch.tags.join(" ") + " " + ch.goals.join(" ")).toLowerCase() });
      ch.lessons.forEach(ls => {
        idx.push({
          type: "知识卡", title: ls.title, sub: `第 ${ch.n} 章`, href: `#/lesson/${ls.id}`,
          text: [ls.title, ls.question, ls.intuition, ls.points.join(" "), ls.formula, ls.formulaNote, ls.example.title, ls.example.body, ls.pitfall, ls.exercise.q].join(" ").toLowerCase()
        });
      });
    });
    DATA.labs.forEach(l => idx.push({ type: "互动实验", title: l.title, sub: l.subtitle, href: `#/lab/${l.id}`, text: (l.title + " " + l.subtitle + " " + l.description + " " + l.tags.join(" ")).toLowerCase() }));
    DATA.formulas.forEach(f => idx.push({ type: "公式", title: f.name, sub: f.group, href: `#/formulas`, text: (f.name + " " + f.note + " " + f.tex).toLowerCase() }));
    DATA.glossary.forEach(g => idx.push({ type: "术语", title: g.term, sub: g.cat, href: `#/glossary`, text: (g.term + " " + g.def).toLowerCase() }));
    DATA.papers.forEach(p => idx.push({ type: "论文", title: p.title, sub: p.id, href: `#/papers`, text: (p.title + " " + p.theme + " " + p.why).toLowerCase() }));
    return idx;
  }
  const SEARCH_INDEX = buildSearchIndex();

  function openSearch() {
    const modal = $("#searchModal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    const input = $("#searchInput");
    input.value = "";
    renderSearchResults("");
    setTimeout(() => input.focus(), 30);
  }
  function closeSearch() {
    const modal = $("#searchModal");
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }
  function renderSearchResults(q) {
    const box = $("#searchResults");
    const query = q.trim().toLowerCase();
    if (!query) {
      box.innerHTML = `<div class="search-empty">输入关键词搜索：章节、知识卡、公式、术语、论文、互动实验。<br><small>例如：WL、超边、LoRA、OOD、拉普拉斯、信息熵</small></div>`;
      return;
    }
    const tokens = query.split(/\s+/).filter(Boolean);
    const scored = SEARCH_INDEX.map(item => {
      let score = 0;
      const hay = item.title.toLowerCase();
      const all = item.text;
      tokens.forEach(t => {
        if (hay.includes(t)) score += 6;
        if (all.includes(t)) score += 1;
      });
      return { item, score };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 14);
    if (!scored.length) { box.innerHTML = `<div class="search-empty">没有找到 “${esc(q)}” 相关内容，换个关键词试试。</div>`; return; }
    box.innerHTML = scored.map(({ item }) => `
      <a class="sr-item" href="${item.href}" data-search-link>
        <span class="sr-type">${item.type}</span>
        <span class="sr-main"><strong>${esc(item.title)}</strong><small>${esc(item.sub || "")}</small></span>
        <span class="sr-arrow">→</span>
      </a>`).join("");
    $$("[data-search-link]", box).forEach(a => a.addEventListener("click", closeSearch));
  }

  /* ================= Router ================= */
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, "").replace(/\/$/, "");
    if (!h) return { name: "home" };
    const parts = h.split("/").map(decodeURIComponent);
    if (parts[0] === "chapter" && parts[1] && chapterById[parts[1]]) return { name: "chapter", id: parts[1] };
    if (parts[0] === "lesson" && parts[1] && lessonById[parts[1]]) return { name: "lesson", id: parts[1] };
    if (parts[0] === "labs") return { name: "labs" };
    if (parts[0] === "lab" && parts[1]) {
      const lab = DATA.labs.find(l => l.id === parts[1]);
      if (lab) return { name: "lab", id: lab.id };
    }
    if (parts[0] === "formulas") return { name: "formulas" };
    if (parts[0] === "quiz") return { name: "quiz" };
    if (parts[0] === "papers") return { name: "papers" };
    if (parts[0] === "glossary") return { name: "glossary" };
    return { name: "home" };
  }

  let currentRoute = { name: "home" };
  function renderRoute() {
    const route = parseHash();
    currentRoute = route;
    closeSearch();
    document.body.classList.remove("sidebar-open");
    $("#sidebar").classList.remove("open");
    $("#backdrop").classList.remove("show");
    switch (route.name) {
      case "chapter": viewChapter(chapterById[route.id]); break;
      case "lesson": viewLesson(lessonById[route.id]); break;
      case "labs": viewLabs(); break;
      case "lab": viewLab(DATA.labs.find(l => l.id === route.id)); break;
      case "formulas": viewFormulas(); break;
      case "quiz": viewQuiz(); break;
      case "papers": viewPapers(); break;
      case "glossary": viewGlossary(); break;
      default: viewHome(); window.scrollTo({ top: 0, behavior: "auto" });
    }
    updateSidebarProgress();
  }

  /* ================= Init ================= */
  function init() {
    buildSidebar();
    // theme
    let theme = Store.state.theme || "light";
    if (!Store.state.theme && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) theme = "dark";
    applyTheme(theme);
    $("#themeBtn").addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

    // mobile menu
    const sidebar = $("#sidebar"), backdrop = $("#backdrop");
    $("#menuBtn").addEventListener("click", () => {
      const open = sidebar.classList.toggle("open");
      backdrop.classList.toggle("show", open);
      document.body.classList.toggle("sidebar-open", open);
    });
    backdrop.addEventListener("click", () => {
      sidebar.classList.remove("open"); backdrop.classList.remove("show"); document.body.classList.remove("sidebar-open");
    });
    $("#chapterNav").addEventListener("click", e => {
      if (e.target.closest("a")) {
        sidebar.classList.remove("open"); backdrop.classList.remove("show"); document.body.classList.remove("sidebar-open");
      }
    });

    // search
    const openFromSide = () => {
      sidebar.classList.remove("open"); backdrop.classList.remove("show"); document.body.classList.remove("sidebar-open");
      openSearch();
    };
    $("#searchBtn").addEventListener("click", openSearch);
    $("#searchBtnSide").addEventListener("click", openFromSide);
    $("#searchClose").addEventListener("click", closeSearch);
    $("#searchModal").addEventListener("click", e => { if (e.target.id === "searchModal") closeSearch(); });
    $("#searchInput").addEventListener("input", e => renderSearchResults(e.target.value));
    document.addEventListener("keydown", e => {
      const tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || (document.activeElement && document.activeElement.isContentEditable);
      if (e.key === "/" && !typing) { e.preventDefault(); openSearch(); }
      if (e.key === "Escape") closeSearch();
    });

    window.addEventListener("hashchange", renderRoute);
    renderRoute();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();