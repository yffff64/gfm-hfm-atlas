/* 互动实验：不依赖任何框架，全部用原生 DOM + SVG 实现 */
window.Labs = (function () {
  const fmt = (x, d = 2) => Number(x).toFixed(d);

  /* ---------- 1. Softmax 与温度 ---------- */
  function mountSoftmax(root) {
    const logits = [2.0, 1.0, 0.1];
    const labels = ["类别 A", "类别 B", "类别 C"];
    root.innerHTML = `
      <div class="lab-grid two">
        <div class="lab-stage">
          <div class="lab-readout" data-tau>τ = 1.00</div>
          <div class="bars" data-bars></div>
          <div class="lab-formula">p<sub>i</sub> = e<sup>z<sub>i</sub>/τ</sup> / Σ<sub>j</sub> e<sup>z<sub>j</sub>/τ</sup>，z = (2.0, 1.0, 0.1)</div>
        </div>
        <div class="lab-side">
          <label class="slider-label">温度 τ <output data-tau-out>1.00</output></label>
          <input type="range" min="0.1" max="3" step="0.05" value="1" data-tau-slider />
          <div class="mini-stats">
            <div><span>最大类别概率</span><strong data-pmax>0.659</strong></div>
            <div><span>分布熵 H (nat)</span><strong data-ent>0.869</strong></div>
          </div>
          <p class="lab-hint">τ → 0 时退化为 argmax；τ 很大时趋近均匀分布。熵最大为 ln 3 ≈ 1.099。</p>
        </div>
      </div>`;
    const slider = root.querySelector("[data-tau-slider]");
    const bars = root.querySelector("[data-bars]");
    const out = root.querySelector("[data-tau-out]");
    const tauLabel = root.querySelector("[data-tau]");
    const pmax = root.querySelector("[data-pmax]");
    const ent = root.querySelector("[data-ent]");
    bars.innerHTML = logits.map((z, i) => `
      <div class="bar-row">
        <span class="bar-label">${labels[i]}<em>z=${z.toFixed(1)}</em></span>
        <div class="bar-track"><div class="bar-fill" data-fill="${i}"></div></div>
        <span class="bar-val" data-val="${i}">–</span>
      </div>`).join("");
    function update() {
      const tau = parseFloat(slider.value);
      const m = Math.max(...logits.map(z => z / tau));
      const ex = logits.map(z => Math.exp(z / tau - m));
      const sum = ex.reduce((a, b) => a + b, 0);
      const p = ex.map(e => e / sum);
      const H = -p.reduce((a, x) => a + (x > 0 ? x * Math.log(x) : 0), 0);
      out.textContent = tau.toFixed(2);
      tauLabel.textContent = "τ = " + tau.toFixed(2);
      p.forEach((x, i) => {
        root.querySelector(`[data-fill="${i}"]`).style.width = (x * 100).toFixed(1) + "%";
        root.querySelector(`[data-val="${i}"]`).textContent = x.toFixed(3);
      });
      pmax.textContent = Math.max(...p).toFixed(3);
      ent.textContent = H.toFixed(3);
    }
    slider.addEventListener("input", update);
    update();
  }

  /* ---------- 2. 超图 vs 团展开 ---------- */
  function mountExpansion(root) {
    const modes = {
      hyper1: { label: "超图 · 一条 3-超边", note: "一条超边 e={A,B,C} 表示 A、B、C 同属一场会议/一篇论文。关联矩阵 H 的一列有三个 1。", matrix: "H = [[1],[1],[1]]" },
      graph1: { label: "团展开 · 单条", note: "团展开把 {A,B,C} 变成三角形三条边 AB、AC、BC。单看这张普通图，和右边“三次两人会面”完全一样。", matrix: "A_c = [[0,1,1],[1,0,1],[1,1,0]]" },
      hyper2: { label: "超图 · 两条重叠超边", note: "e1={A,B,C} 与 e2={A,B,D} 是两场不同的会议/两条不同的论文合作。A、B 同属两条超边，C 与 D 只各属一条。", matrix: "H = [[1,1],[1,1],[1,0],[0,1]]" },
      graph2: { label: "团展开 · 两条重叠", note: "团展开只留下两两是否有边：AB、AC、BC、AD、BD。它分不清这是两场三人会议，还是若干次两人会面；超边身份丢失。", matrix: "A_c = HHᵀ - Dᵥ" }
    };
    let mode = "hyper1";
    root.innerHTML = `
      <div class="seg" data-seg>
        <button data-mode="hyper1">超图单条</button>
        <button data-mode="graph1">团展开单条</button>
        <button data-mode="hyper2">超图两条</button>
        <button data-mode="graph2">团展开两条</button>
      </div>
      <div class="lab-grid two">
        <div class="lab-stage">
          <svg viewBox="0 0 320 250" class="lab-svg" data-svg></svg>
          <div class="node-legend"><span class="dot"></span>节点：A/B/C/D 四个人（或论文/学生）</div>
        </div>
        <div class="lab-side">
          <div class="lab-readout" data-title></div>
          <p class="lab-note" data-note></p>
          <code class="matrix-line" data-matrix></code>
        </div>
      </div>`;
    const svg = root.querySelector("[data-svg]");
    const title = root.querySelector("[data-title]");
    const note = root.querySelector("[data-note]");
    const matrix = root.querySelector("[data-matrix]");
    const pos = { A: [65, 70], B: [170, 70], C: [55, 190], D: [235, 175] };
    function line(a, b, cls = "", delay = 0) {
      return `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" class="edge ${cls}" style="animation-delay:${delay}ms"/>`;
    }
    function polygon(pts, cls, label, lx, ly) {
      const p = pts.map(k => pos[k].join(",")).join(" ");
      return `<polygon points="${p}" class="hyper-poly ${cls}"/><text x="${lx}" y="${ly}" class="svg-label">${label}</text>`;
    }
    function node(k, dim = false) {
      const [x, y] = pos[k];
      return `<g class="svg-node ${dim ? "dim" : ""}"><circle cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y + 5}" text-anchor="middle">${k}</text></g>`;
    }
    function render() {
      root.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
      let html = "";
      if (mode === "hyper1") {
        html += polygon(["A", "B", "C"], "h1", "e1 = {A,B,C}", 160, 140);
        html += node("A") + node("B") + node("C") + node("D", true);
      } else if (mode === "graph1") {
        html += line("A", "B") + line("B", "C") + line("C", "A");
        html += node("A") + node("B") + node("C") + node("D", true);
      } else if (mode === "hyper2") {
        html += polygon(["A", "B", "C"], "h1", "e1 = {A,B,C}", 95, 135);
        html += polygon(["A", "B", "D"], "h2", "e2 = {A,B,D}", 200, 130);
        html += node("A") + node("B") + node("C") + node("D");
      } else {
        html += line("A", "B", "thick") + line("A", "C") + line("B", "C") + line("A", "D") + line("B", "D");
        html += node("A") + node("B") + node("C") + node("D");
      }
      svg.innerHTML = html;
      const info = modes[mode];
      title.textContent = info.label;
      note.textContent = info.note;
      matrix.textContent = info.matrix;
    }
    root.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => { mode = b.dataset.mode; render(); }));
    render();
  }

  /* ---------- 3. 1-WL 颜色细化 ---------- */
  function mountWL(root) {
    root.innerHTML = `
      <div class="lab-controls">
        <button class="btn primary" data-round>运行一轮 1-WL</button>
        <button class="btn" data-tri>加入三角形计数特征</button>
        <button class="btn ghost" data-reset>重置</button>
        <span class="round-pill" data-round-label>第 0 轮</span>
      </div>
      <div class="lab-grid two">
        <div class="lab-stage">
          <div class="graph-pair">
            <div class="graph-card"><div class="graph-title">C<sub>6</sub>（6-圈）</div><svg viewBox="0 0 220 220" class="lab-svg small" data-c6></svg><div class="graph-meta" data-c6meta>6 个节点同色</div></div>
            <div class="graph-card"><div class="graph-title">2K<sub>3</sub>（两个三角形）</div><svg viewBox="0 0 220 220" class="lab-svg small" data-k3></svg><div class="graph-meta" data-k3meta>6 个节点同色</div></div>
          </div>
        </div>
        <div class="lab-side">
          <p class="lab-note" data-wlnote>1-WL 每轮把“自身颜色 + 邻居颜色多重集”压成新颜色。C6 和 2K3 都是 2-正则图，从全同色开始，每轮都只有 1 个颜色类。</p>
          <div class="mini-stats">
            <div><span>C6 颜色类</span><strong data-c6class>1 类 / 6 点</strong></div>
            <div><span>2K3 颜色类</span><strong data-k3class>1 类 / 6 点</strong></div>
            <div><span>能否区分</span><strong data-distinguish>不能</strong></div>
          </div>
        </div>
      </div>`;
    const svgC6 = root.querySelector("[data-c6]");
    const svgK3 = root.querySelector("[data-k3]");
    let round = 0, triMode = false;
    const n = 6;
    const posC6 = Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 3;
      return [110 + 72 * Math.cos(a), 110 + 72 * Math.sin(a)];
    });
    const posK3 = (offset) => {
      const c = [offset, 110], r = 44;
      return [0, 1, 2].map(i => {
        const a = -Math.PI / 2 + i * 2 * Math.PI / 3;
        return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
      });
    };
    function drawGraph(svg, pos, edges, color, pulse) {
      let html = "";
      edges.forEach(([a, b]) => { html += `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" class="edge"/>`; });
      pos.forEach(([x, y], i) => {
        html += `<g class="svg-node ${pulse ? "pulse" : ""}" style="animation-delay:${i * 60}ms"><circle cx="${x}" cy="${y}" r="15" fill="${color}" stroke="${o(color)}"/><text x="${x}" y="${y + 4}" text-anchor="middle">${i + 1}</text></g>`;
      });
      svg.innerHTML = html;
    }
    function o(hex) { return hex === "#cbd5e1" ? "#64748b" : hex === "#93c5fd" ? "#2563eb" : "#7c3aed"; }
    function render(pulse = false) {
      const c6Color = triMode ? "#93c5fd" : "#cbd5e1";
      const k3Color = triMode ? "#c084fc" : "#cbd5e1";
      const c6Edges = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]];
      const k3Edges = [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]];
      drawGraph(svgC6, posC6, c6Edges, c6Color, pulse);
      drawGraph(svgK3, [...posK3(58), ...posK3(162)], k3Edges, k3Color, pulse);
      root.querySelector("[data-round-label]").textContent = "第 " + round + " 轮";
      root.querySelector("[data-c6meta]").textContent = triMode ? "每个点 0 个三角形 → 蓝" : "6 个节点同色";
      root.querySelector("[data-k3meta]").textContent = triMode ? "每个点 1 个三角形 → 紫" : "6 个节点同色";
      root.querySelector("[data-c6class]").textContent = triMode ? "1 类（蓝色 6 点）" : "1 类 / 6 点";
      root.querySelector("[data-k3class]").textContent = triMode ? "1 类（紫色 6 点）" : "1 类 / 6 点";
      root.querySelector("[data-distinguish]").textContent = triMode ? "能（三角形数不同）" : "不能";
      const note = root.querySelector("[data-wlnote]");
      if (triMode) {
        note.textContent = "加入显式的三角形计数特征后：C6 的每个点在 0 个三角形里，2K3 的每个点在 1 个三角形里。两边的初始颜色不同，1-WL 立刻能区分它们。纯 1-WL 没有这种高阶结构特征。";
      } else if (round === 0) {
        note.textContent = "1-WL 每轮把“自身颜色 + 邻居颜色多重集”压成新颜色。C6 和 2K3 都是 2-正则图，从全同色开始，每轮都只有 1 个颜色类。";
      } else {
        note.textContent = `第 ${round} 轮后，C6 中每个点的邻居多重集都是 {A,A}，2K3 中也是 {A,A}；两个图仍各省 1 个颜色类（6 个点），1-WL 无法区分。`;
      }
    }
    root.querySelector("[data-round]").addEventListener("click", () => { if (triMode) return; round += 1; render(true); });
    root.querySelector("[data-tri]").addEventListener("click", () => { triMode = true; render(true); });
    root.querySelector("[data-reset]").addEventListener("click", () => { round = 0; triMode = false; render(false); });
    render();
  }

  /* ---------- 4. 领域熵 ---------- */
  function mountEntropy(root) {
    const presets = {
      skewed: { label: "偏斜 (0.8, 0.1, 0.1)", p: [0.8, 0.1, 0.1], note: "挂了 3 个领域的名字，但 80% 的数据来自第一个，有效多样性低。" },
      balanced: { label: "均衡 (1/3, 1/3, 1/3)", p: [1/3, 1/3, 1/3], note: "三个领域完全均衡，领域熵达到最大值 ln 3 ≈ 1.099。" },
      two: { label: "两个领域 (0.5, 0.5, 0)", p: [0.5, 0.5, 0], note: "只有两个领域，但分布均衡；熵 ln 2 ≈ 0.693，高于偏斜的三领域分布。" }
    };
    let key = "skewed";
    root.innerHTML = `
      <div class="seg" data-seg">
        ${Object.keys(presets).map(k => `<button data-k="${k}">${presets[k].label}</button>`).join("")}
      </div>
      <div class="lab-grid two">
        <div class="lab-stage">
          <div class="bars" data-bars></div>
          <div class="lab-formula">H(p) = − Σ p<sub>k</sub> ln p<sub>k</sub>，最大 ln 3 ≈ 1.099</div>
        </div>
        <div class="lab-side">
          <div class="lab-readout big" data-h>0.639</div>
          <div class="lab-sub">领域熵 H(p)（自然对数）</div>
          <p class="lab-note" data-note></p>
          <div class="mini-stats"><div><span>相对最大熵</span><strong data-ratio>58.2%</strong></div></div>
        </div>
      </div>`;
    const bars = root.querySelector("[data-bars]");
    bars.innerHTML = [1,2,3].map((_, i) => `
      <div class="bar-row">
        <span class="bar-label">领域 ${i + 1}</span>
        <div class="bar-track"><div class="bar-fill" data-fill="${i}"></div></div>
        <span class="bar-val" data-val="${i}">–</span>
      </div>`).join("");
    function render() {
      const preset = presets[key];
      const p = preset.p;
      root.querySelectorAll("[data-k]").forEach(b => b.classList.toggle("active", b.dataset.k === key));
      p.forEach((x, i) => {
        root.querySelector(`[data-fill="${i}"]`).style.width = (x * 100).toFixed(1) + "%";
        root.querySelector(`[data-val="${i}"]`).textContent = (x * 100).toFixed(1) + "%";
      });
      const H = -p.reduce((a, x) => a + (x > 0 ? x * Math.log(x) : 0), 0);
      root.querySelector("[data-h]").textContent = H.toFixed(3);
      root.querySelector("[data-ratio]").textContent = (H / Math.log(3) * 100).toFixed(1) + "%";
      root.querySelector("[data-note]").textContent = preset.note;
    }
    root.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => { key = b.dataset.k; render(); }));
    render();
  }

  /* ---------- 5. 消息传递聚合 ---------- */
  function mountAggregate(root) {
    let agg = "sum", includeSelf = false;
    root.innerHTML = `
      <div class="lab-controls">
        <div class="seg" data-seg>
          <button data-agg="sum" class="active">sum</button>
          <button data-agg="mean">mean</button>
          <button data-agg="max">max</button>
        </div>
        <label class="check"><input type="checkbox" data-self> 包含自身特征 h<sub>v</sub>=3</label>
      </div>
      <div class="lab-grid two">
        <div class="lab-stage">
          <div class="star-wrap">
            <div class="star-center"><span>?</span><small>中心节点 v</small></div>
            <div class="neighbor-chips">
              <span class="chip">1</span><span class="chip">1</span><span class="chip">2</span><span class="chip">4</span>
            </div>
          </div>
          <div class="lab-formula" data-formula></div>
        </div>
        <div class="lab-side">
          <div class="lab-sub">聚合结果</div>
          <div class="lab-readout big" data-result>8</div>
          <p class="lab-note" data-note></p>
        </div>
      </div>`;
    function render() {
      root.querySelectorAll("[data-agg]").forEach(b => b.classList.toggle("active", b.dataset.agg === agg));
      const vals = includeSelf ? [3, 1, 1, 2, 4] : [1, 1, 2, 4];
      let result, formula, note;
      if (agg === "sum") {
        result = vals.reduce((a, b) => a + b, 0);
        formula = `sum = ${vals.join(" + ")} = ${result}`;
        note = "sum 保留邻居个数和重复特征：{1,1,2,4} 的和是 8，{1} 的和是 1，两者明显不同。";
      } else if (agg === "mean") {
        result = vals.reduce((a, b) => a + b, 0) / vals.length;
        formula = `mean = (${vals.join(" + ")}) / ${vals.length} = ${fmt(result, 2)}`;
        note = "mean 只看平均，会压缩掉个数信息：{1,1} 与 {1} 的平均都是 1，无法区分。";
      } else {
        result = Math.max(...vals);
        formula = `max = max(${vals.join(", ")}) = ${result}`;
        note = "max 只突出最显著的特征，对“有几个邻居”不敏感。";
      }
      root.querySelector("[data-result]").textContent = Number.isInteger(result) ? result : fmt(result, 2);
      root.querySelector("[data-formula]").textContent = formula;
      root.querySelector("[data-note]").textContent = note;
    }
    root.querySelectorAll("[data-agg]").forEach(b => b.addEventListener("click", () => { agg = b.dataset.agg; render(); }));
    root.querySelector("[data-self]").addEventListener("change", e => { includeSelf = e.target.checked; render(); });
    render();
  }

  /* ---------- 6. 过平滑模拟器 ---------- */
  function mountOversmooth(root) {
    const N = 8, MAX_STEP = 12;
    const states = [[1,0,0,0,0,0,0,0]];
    for (let s = 1; s <= MAX_STEP; s++) {
      const prev = states[s - 1];
      const cur = prev.map((x, i) => {
        const left = i > 0 ? prev[i - 1] : null;
        const right = i < N - 1 ? prev[i + 1] : null;
        const arr = [x];
        if (left !== null) arr.push(left);
        if (right !== null) arr.push(right);
        return arr.reduce((a, b) => a + b, 0) / arr.length;
      });
      states.push(cur);
    }
    let step = 0;
    root.innerHTML = `
      <div class="lab-controls">
        <button class="btn" data-prev>← 上一步</button>
        <input type="range" min="0" max="${MAX_STEP}" value="0" data-step class="wide-range" />
        <button class="btn primary" data-next>前进一步 →</button>
        <span class="round-pill" data-step-label>step 0</span>
      </div>
      <div class="lab-grid two">
        <div class="lab-stage">
          <div class="smooth-bars" data-bars></div>
          <div class="axis-note">节点 0 … 7（路径图 P8，每轮自身+邻居平均）</div>
        </div>
        <div class="lab-side">
          <div class="mini-stats">
            <div><span>方差 Var(x)</span><strong data-var>0.1094</strong></div>
            <div><span>最大 - 最小</span><strong data-range>1.000</strong></div>
            <div><span>是否接近均匀</span><strong data-uniform>否</strong></div>
          </div>
          <p class="lab-note" data-note>初始只有节点 0 的特征为 1。每做一轮邻居平均，差异就向周围扩散并被压小。</p>
        </div>
      </div>`;
    const barsEl = root.querySelector("[data-bars]");
    barsEl.innerHTML = Array.from({ length: N }, (_, i) => `<div class="sbar-col"><div class="sbar" data-bar="${i}"></div><span>${i}</span></div>`).join("");
    function render() {
      const x = states[step];
      const max = Math.max(...x), min = Math.min(...x);
      const mean = x.reduce((a, b) => a + b, 0) / N;
      const variance = x.reduce((a, b) => a + (b - mean) ** 2, 0) / N;
      x.forEach((v, i) => {
        const bar = root.querySelector(`[data-bar="${i}"]`);
        bar.style.height = Math.max(2, v * 180) + "px";
        bar.title = `节点 ${i}: ${v.toFixed(4)}`;
      });
      root.querySelector("[data-var]").textContent = variance.toFixed(4);
      root.querySelector("[data-range]").textContent = (max - min).toFixed(3);
      root.querySelector("[data-uniform]").textContent = variance < 0.002 ? "是（几乎趋同）" : "否";
      root.querySelector("[data-step]").value = step;
      root.querySelector("[data-step-label]").textContent = "step " + step;
      const note = root.querySelector("[data-note]");
      if (step === 0) note.textContent = "初始只有节点 0 的特征为 1。每做一轮邻居平均，差异就向周围扩散并被压小。";
      else if (step < 4) note.textContent = "差异开始向邻居扩散。注意所有柱子的总和始终守恒（每轮都是平均），但最大最小值之差在缩小。";
      else if (step < 10) note.textContent = "方差快速下降：节点表示越来越像。深堆消息传递层时，这种效应会让节点不可区分。";
      else note.textContent = "接近均匀 0.125：只剩零阶（常数）模式，节点间的差异信息几乎全部丢失——这就是过平滑。";
    }
    root.querySelector("[data-prev]").addEventListener("click", () => { step = Math.max(0, step - 1); render(); });
    root.querySelector("[data-next]").addEventListener("click", () => { step = Math.min(MAX_STEP, step + 1); render(); });
    root.querySelector("[data-step]").addEventListener("input", e => { step = parseInt(e.target.value, 10); render(); });
    render();
  }

  /* ---------- 7. 超图两阶段传播 ---------- */
  function mountHGCN(root) {
    let stage = 0;
    const x = [1, 2, 3, 4];
    const edge = [ (1 + 2 + 3) / 3, (2 + 3 + 4) / 3 ]; // [2, 3]
    const out = [ edge[0], (edge[0] + edge[1]) / 2, (edge[0] + edge[1]) / 2, edge[1] ]; // [2,2.5,2.5,3]
    root.innerHTML = `
      <div class="lab-controls">
        <button class="btn primary" data-step1>① 节点 → 超边</button>
        <button class="btn primary" data-step2>② 超边 → 节点</button>
        <button class="btn ghost" data-reset>重置</button>
        <span class="round-pill" data-stage-label>原始特征</span>
      </div>
      <div class="hg-flow">
        <div class="hg-col">
          <div class="hg-col-title">顶点 V（原始）</div>
          <div class="hg-chips" data-v1></div>
        </div>
        <div class="hg-arrow" data-arrow1>→</div>
        <div class="hg-col">
          <div class="hg-col-title">超边 E（第一阶段）</div>
          <div class="hg-chips" data-e></div>
          <div class="hg-meta">e1={1,2,3} · e2={2,3,4}</div>
        </div>
        <div class="hg-arrow" data-arrow2>→</div>
        <div class="hg-col">
          <div class="hg-col-title">顶点 V′（第二阶段）</div>
          <div class="hg-chips" data-v2></div>
        </div>
      </div>
      <div class="lab-formula" data-calc></div>`;
    const v1 = root.querySelector("[data-v1]");
    const eEl = root.querySelector("[data-e]");
    const v2 = root.querySelector("[data-v2]");
    const calc = root.querySelector("[data-calc]");
    const label = root.querySelector("[data-stage-label]");
    function chips(el, values, active) {
      el.innerHTML = values.map((val, i) => `<span class="chip ${active ? "solid" : ""}"><small>${i + 1}</small>${val}</span>`).join("");
    }
    function render() {
      chips(v1, x, true);
      if (stage >= 1) chips(eEl, edge.map(v => fmt(v, 0)), true); else eEl.innerHTML = `<span class="chip ghost-chip">?</span><span class="chip ghost-chip">?</span>`;
      if (stage >= 2) chips(v2, out.map(v => Number.isInteger(v) ? v : fmt(v, 1)), true); else v2.innerHTML = x.map(() => `<span class="chip ghost-chip">?</span>`).join("");
      root.querySelector("[data-arrow1]").classList.toggle("on", stage >= 1);
      root.querySelector("[data-arrow2]").classList.toggle("on", stage >= 2);
      if (stage === 0) {
        label.textContent = "原始特征"; calc.textContent = "顶点特征 x = [1, 2, 3, 4]";
      } else if (stage === 1) {
        label.textContent = "阶段 ①"; calc.textContent = "e1 平均 = (1+2+3)/3 = 2；e2 平均 = (2+3+4)/3 = 3";
      } else {
        label.textContent = "阶段 ②"; calc.textContent = "顶点1: e1→2；顶点2,3: (e1+e2)/2=2.5；顶点4: e2→3";
      }
    }
    root.querySelector("[data-step1]").addEventListener("click", () => { stage = 1; render(); });
    root.querySelector("[data-step2]").addEventListener("click", () => { stage = 2; render(); });
    root.querySelector("[data-reset]").addEventListener("click", () => { stage = 0; render(); });
    render();
  }

  /* ---------- 8. LoRA 参数量 ---------- */
  function mountLoRA(root) {
    root.innerHTML = `
      <div class="lora-grid">
        <div class="lab-side">
          <label class="slider-label">d（输出维） <output data-dout>768</output></label>
          <input type="range" min="256" max="1024" step="64" value="768" data-d />
          <label class="slider-label">k（输入维） <output data-kout>768</output></label>
          <input type="range" min="256" max="1024" step="64" value="768" data-k />
          <label class="slider-label">LoRA 秩 r <output data-rout>8</output></label>
          <input type="range" min="1" max="64" step="1" value="8" data-r />
        </div>
        <div class="lab-stage">
          <div class="stat-cards">
            <div class="stat-card"><span>全量微调 dk</span><strong data-full>589,824</strong></div>
            <div class="stat-card accent"><span>LoRA r(d+k)</span><strong data-lora>12,288</strong></div>
            <div class="stat-card"><span>LoRA 占比</span><strong data-pct>2.1%</strong></div>
          </div>
          <div class="compare-bar"><div class="compare-full"></div><div class="compare-lora" data-lorabar></div></div>
          <div class="lab-formula" data-loraformula></div>
        </div>
      </div>`;
    const ds = root.querySelector("[data-d]"), ks = root.querySelector("[data-k]"), rs = root.querySelector("[data-r]");
    const nf = new Intl.NumberFormat("en-US");
    function render() {
      const d = +ds.value, k = +ks.value, r = +rs.value;
      const full = d * k, lora = r * (d + k), pct = lora / full * 100;
      root.querySelector("[data-dout]").textContent = d;
      root.querySelector("[data-kout]").textContent = k;
      root.querySelector("[data-rout]").textContent = r;
      root.querySelector("[data-full]").textContent = nf.format(full);
      root.querySelector("[data-lora]").textContent = nf.format(lora);
      root.querySelector("[data-pct]").textContent = pct.toFixed(1) + "%";
      root.querySelector("[data-lorabar]").style.width = Math.min(100, pct) + "%";
      root.querySelector("[data-loraformula]").textContent = `LoRA = ${r} × (${d} + ${k}) = ${nf.format(lora)}；全量 = ${d} × ${k} = ${nf.format(full)}`;
    }
    [ds, ks, rs].forEach(s => s.addEventListener("input", render));
    render();
  }

  /* ---------- 9. OOD 两轴评测 ---------- */
  function mountOOD(root) {
    let mode = "format";
    const cells = [
      { id: "A1", row: "A", col: 1, val: 82.0, label: "引文 × 普通图" },
      { id: "A2", row: "A", col: 2, val: 74.5, label: "引文 × 超图" },
      { id: "B1", row: "B", col: 1, val: 70.2, label: "电影 × 普通图" },
      { id: "B2", row: "B", col: 2, val: 66.1, label: "电影 × 超图" }
    ];
    root.innerHTML = `
      <div class="seg" data-seg>
        <button data-m="format">只看 format shift</button>
        <button data-m="topic">只看 topic shift</button>
        <button data-m="interaction">看交互项</button>
        <button data-m="none">清除高亮</button>
      </div>
      <div class="lab-grid two">
        <div class="lab-stage">
          <table class="ood-table">
            <thead><tr><th></th><th>format 1 · 普通图</th><th>format 2 · 超图</th></tr></thead>
            <tbody>${["A","B"].map(r => `<tr><th>${r === "A" ? "topic A · 引文" : "topic B · 电影"}</th>${[1,2].map(c => {
              const cell = cells.find(x => x.row === r && x.col === c);
              return `<td data-cell="${cell.id}"><strong>${cell.val.toFixed(1)}</strong></td>`;
            }).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="lab-side">
          <div class="lab-readout" data-title>format shift</div>
          <p class="lab-note" data-note></p>
          <div class="mini-stats" data-stats></div>
        </div>
      </div>`;
    function render() {
      root.querySelectorAll("[data-m]").forEach(b => b.classList.toggle("active", b.dataset.m === mode));
      root.querySelectorAll("[data-cell]").forEach(td => td.classList.remove("hl"));
      const stats = root.querySelector("[data-stats]");
      const title = root.querySelector("[data-title]");
      const note = root.querySelector("[data-note]");
      if (mode === "format") {
        root.querySelector('[data-cell="A1"]').classList.add("hl");
        root.querySelector('[data-cell="A2"]').classList.add("hl");
        title.textContent = "format shift：同 topic，换图格式";
        stats.innerHTML = `<div><span>82.0 → 74.5</span><strong>下降 7.5</strong></div>`;
        note.textContent = "保持 topic A（引文）不变，只把普通图换成超图，准确率从 82.0 降到 74.5，format shift 单独造成 7.5 个点下降。";
      } else if (mode === "topic") {
        root.querySelector('[data-cell="A1"]').classList.add("hl");
        root.querySelector('[data-cell="B1"]').classList.add("hl");
        title.textContent = "topic shift：同 format，换语义主题";
        stats.innerHTML = `<div><span>82.0 → 70.2</span><strong>下降 11.8</strong></div>`;
        note.textContent = "保持 format 1（普通图）不变，把引文换成电影，准确率从 82.0 降到 70.2，topic shift 单独造成 11.8 个点下降。";
      } else if (mode === "interaction") {
        root.querySelectorAll("[data-cell]").forEach(td => td.classList.add("hl"));
        title.textContent = "交互项：两轴同时变化";
        stats.innerHTML = `<div><span>简单相加预测</span><strong>82.0 − 7.5 − 11.8 = 62.7</strong></div><div><span>实际值</span><strong>66.1</strong></div><div><span>交互项</span><strong>+3.4</strong></div>`;
        note.textContent = "两个轴同时变化时，实际值 66.1 比“两轴下降简单相加”的 62.7 高 3.4 个点，说明偏移之间存在交互，不能只用单轴效应解释。";
      } else {
        title.textContent = "选择一种偏移查看";
        stats.innerHTML = "";
        note.textContent = "表是 2×2 的 topic × format 准确率矩阵。点击上方按钮高亮对应格子。";
      }
    }
    root.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { mode = b.dataset.m; render(); }));
    render();
  }

  /* ---------- 10. 显存估算器 ---------- */
  function mountMemory(root) {
    root.innerHTML = `
      <div class="mem-grid">
        <div class="lab-side">
          <label class="slider-label">节点数 n <output data-nout>100,000</output></label>
          <input type="range" min="4" max="8" step="1" value="5" data-n />
          <label class="slider-label">隐藏维 d <output data-dout>128</output></label>
          <input type="range" min="6" max="9" step="1" value="7" data-d />
          <label class="slider-label">层数 L <output data-lout>3</output></label>
          <input type="range" min="1" max="8" step="1" value="3" data-l />
          <div class="seg small" data-seg>
            <button data-dtype="4" class="active">fp32 (4B)</button>
            <button data-dtype="2">fp16/bf16 (2B)</button>
          </div>
        </div>
        <div class="lab-stage">
          <div class="stat-cards">
            <div class="stat-card"><span>节点激活显存</span><strong data-act>153.6 MB</strong></div>
            <div class="stat-card danger"><span>全注意力矩阵 n²</span><strong data-attn>40.0 GB</strong></div>
            <div class="stat-card"><span>每层节点表示</span><strong data-per>51.2 MB</strong></div>
          </div>
          <p class="lab-note" data-memnote></p>
        </div>
      </div>`;
    const ns = [10000, 50000, 100000, 200000], ds = [64, 128, 256, 512];
    let bytes = 4;
    const nIn = root.querySelector("[data-n]"), dIn = root.querySelector("[data-d]"), lIn = root.querySelector("[data-l]");
    function render() {
      const n = ns[+nIn.value - 4], d = ds[+dIn.value - 6], L = +lIn.value;
      root.querySelector("[data-nout]").textContent = n.toLocaleString("en-US");
      root.querySelector("[data-dout]").textContent = d;
      root.querySelector("[data-lout]").textContent = L;
      const per = n * d * bytes / 1e6; // MB
      const act = per * L;
      const attn = n * n * bytes / 1e9; // GB
      root.querySelector("[data-act]").textContent = act >= 1000 ? (act / 1000).toFixed(2) + " GB" : act.toFixed(1) + " MB";
      root.querySelector("[data-per]").textContent = per.toFixed(1) + " MB";
      root.querySelector("[data-attn]").textContent = attn >= 1 ? attn.toFixed(2) + " GB" : (attn * 1000).toFixed(1) + " MB";
      const note = root.querySelector("[data-memnote]");
      if (attn > 16) note.textContent = "全注意力矩阵已超过 16 GB，单张消费级显卡放不下；大图必须用稀疏消息传递/稀疏注意力，或者采样。";
      else if (act > 500) note.textContent = "节点激活已经超过 500 MB，深层/多头时还要乘倍；考虑梯度检查点、减小 batch 或混合精度。";
      else note.textContent = "当前规模显存压力较小；但注意这只是节点激活与单头单层注意力的估算，实际还要加梯度、优化器状态和临时张量。";
    }
    [nIn, dIn, lIn].forEach(s => s.addEventListener("input", render));
    root.querySelectorAll("[data-dtype]").forEach(b => b.addEventListener("click", () => {
      bytes = +b.dataset.dtype;
      root.querySelectorAll("[data-dtype]").forEach(x => x.classList.toggle("active", x === b));
      render();
    }));
    render();
  }

  const MOUNTS = {
    softmax: mountSoftmax, expansion: mountExpansion, wl: mountWL, entropy: mountEntropy,
    aggregate: mountAggregate, oversmooth: mountOversmooth, hgcn: mountHGCN, lora: mountLoRA,
    ood: mountOOD, memory: mountMemory
  };

  return {
    mount(id, root) {
      root.innerHTML = "";
      if (MOUNTS[id]) MOUNTS[id](root);
    }
  };
})();