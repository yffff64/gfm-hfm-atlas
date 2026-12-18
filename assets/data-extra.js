/* 公式、互动实验、自测题、论文清单、术语表与项目路线 */
var R = String.raw;

window.EXTRAS = {
  roadmap: [
    {
      n: 1, title: "复现 GNN 与 HGNN 基线", weeks: "2–3 周", stages: "数学篇 1–4 章 + 计算机篇 10–13 章",
      goal: "把小模型跑对，能用日志和形状检查解释每一步。",
      deliverable: "代码仓库 + 训练日志 + 一张与公开结果可比的复现表（Cora 上 GCN/GAT/GIN，Cora-CA 或 DHG-Bench 上一个 HGNN）。"
    },
    {
      n: 2, title: "做一次表达力 / 理论小实验", weeks: "2–3 周", stages: "第 5–7 章 + 第 12 章",
      goal: "用最小实验理解 WL、团展开信息损失与超图表达能力边界。",
      deliverable: "C6 vs 2K3 的 1-WL 颜色表与 GIN 实验；一条 3-超边 vs 三条二元边的对比；Width Wall 一页笔记。"
    },
    {
      n: 3, title: "复现一个 GFM 预训练 / 适配流程", weeks: "3–4 周", stages: "第 15 章 + 第 11 章",
      goal: "跑通自监督预训练、线性探测/微调、少样本评测。",
      deliverable: "预训练 checkpoint、1/5/10-shot 学习曲线、负迁移分析（预训练 vs 从零训练）。"
    },
    {
      n: 4, title: "进入超图基础模型", weeks: "3–4 周", stages: "第 16 章 + 第 9 章",
      goal: "在多域文本超图上复现 Hyper-FM / HYPER / DMCL 思路的简化版。",
      deliverable: "多域数据管线、域熵—性能关系图、多域 vs 单域预训练消融表。"
    },
    {
      n: 5, title: "做一个自己的小课题", weeks: "4–8 周", stages: "第 17–18 章",
      goal: "从方法/理论/评测空白中选一个切口，完成可验证假设。",
      deliverable: "2 页 proposal + 技术报告/论文初稿 + 可复现代码 + 多种子统计。"
    }
  ],

  labs: [
    {
      id: "softmax", title: "Softmax 与温度实验室", chapterId: "ch02", chapterLabel: "第 2 章 · 概率统计与信息论",
      subtitle: "拖动温度 τ，看概率分布怎样从“平均”变“尖锐”", tags: ["概率", "信息论", "Transformer"],
      description: "把一组得分 z 通过 softmax(z/τ) 变成概率。温度 τ 越小，分布越集中；τ 越大，分布越接近均匀。",
      howto: ["拖动温度滑块，观察三根概率条的变化。", "记录 τ=1 时最大概率类别的概率。", "看熵的数值：什么时候熵最大？"],
      insight: "τ 控制分布的不确定性（熵）。交叉熵和对比学习里的 InfoNCE 都使用同样的温度机制。"
    },
    {
      id: "expansion", title: "超图 vs 团展开", chapterId: "ch04", chapterLabel: "第 4 章 · 超图与谱方法",
      subtitle: "一条 3-超边和三条普通边，真的等价吗？", tags: ["超图", "团展开", "信息损失"],
      description: "在同一条超边 {A,B,C} / 两条重叠超边 {A,B,C}、{A,B,D} 两种模式下切换，比较超图与团展开后的普通图。",
      howto: ["先选“一条 3-超边”，看三角形区域。", "切到“三条 2-边”，观察视觉上变成了同一个三角形。", "再选“两条重叠超边”，思考团展开后能否分辨 {A,B,C} 和 {A,B,D} 是两场不同的会议。"],
      insight: "团展开把“同属一条超边”压成两两有边，会丢失超边身份和分组；星展开/二部图保留超边节点。"
    },
    {
      id: "wl", title: "1-WL 颜色细化实验室", chapterId: "ch06", chapterLabel: "第 6 章 · 数理逻辑、WL 与同态计数",
      subtitle: "C6 和 2K3：1-WL 为什么分不开？", tags: ["WL", "表达能力", "图同构"],
      description: "对 6-圈 C6 和两个三角形 2K3 运行 1-WL：每轮用“自身颜色 + 邻居颜色多重集”生成新颜色。再加入三角形特征，看高阶信息如何区分它们。",
      howto: ["点击“运行一轮”逐步细化，观察两边颜色类的统计。", "继续运行直到颜色不再变化。", "点击“加入三角形计数特征”，看两边颜色是否被区分。"],
      insight: "1-WL 只能做局部颜色细化；2K3 的每个点都处于一个三角形中，C6 没有。2-WL 或显式三角形计数能看到这个高阶差异。"
    },
    {
      id: "entropy", title: "领域熵实验室", chapterId: "ch09", chapterLabel: "第 9 章 · 高阶结构与知识超图数学",
      subtitle: "领域越多就越多样吗？用熵来看比例", tags: ["信息论", "领域多样性", "预训练"],
      description: "切换几种领域比例，观察条形图和熵 H(p) 的变化。",
      howto: ["依次点击三种预设比例。", "比较“3 个领域 (0.8,0.1,0.1)”与“2 个领域 (0.5,0.5,0)”的熵。", "想一想：如果预训练数据挂了很多域名但 90% 样本来自其中一个，有效多样性高吗？"],
      insight: "熵只看比例分布，不看“领域个数”。均衡的 K 个领域熵最大（ln K）；偏斜分布熵低。"
    },
    {
      id: "aggregate", title: "消息传递聚合实验室", chapterId: "ch12", chapterLabel: "第 12 章 · 图神经网络",
      subtitle: "sum、mean、max 对同一组邻居给出什么？", tags: ["GNN", "消息传递", "聚合"],
      description: "中心节点的邻居特征是 {1,1,2,4}，切换 sum / mean / max，观察聚合结果与是否包含自身。",
      howto: ["切换聚合方式，比较结果。", "打开“包含自身特征”，观察结果变化。", "思考：如果邻居是 {1,1} 和 {1}，哪种聚合能区分它们？"],
      insight: "sum 保留多重集和邻居个数信息；mean 会压缩掉个数；max 只突出最大特征。GIN 的理论表达力依赖 sum。"
    },
    {
      id: "oversmooth", title: "过平滑模拟器", chapterId: "ch12", chapterLabel: "第 12 章 · 图神经网络",
      subtitle: "反复平均，节点特征怎样趋同？", tags: ["GNN", "过平滑", "深层网络"],
      description: "在 8 节点路径上，从一端特征为 1、其余为 0 出发，每轮用“自身 + 邻居平均”更新，观察方差和柱状图。",
      howto: ["点击“前进一步”或拖动步数滑块。", "观察柱状图怎样趋于同一个高度。", "看方差何时接近 0：这解释了为什么深层 GNN 会过平滑。"],
      insight: "消息传递反复低通滤波，差异（零和子空间）被衰减；残差、跳跃连接、PairNorm 可以缓解。"
    },
    {
      id: "hgcn", title: "超图两阶段消息传递实验室", chapterId: "ch13", chapterLabel: "第 13 章 · 超图神经网络",
      subtitle: "顶点 → 超边 → 顶点，手算一轮传播", tags: ["HGNN", "超图", "消息传递"],
      description: "超边 e1={1,2,3}、e2={2,3,4}，顶点特征 [1,2,3,4]。分两步计算超边特征与顶点新特征。",
      howto: ["点击“① 节点→超边”，看两条超边的平均特征。", "点击“② 超边→节点”，看每个顶点如何从所属超边平均得到新特征。", "对比原始特征，观察同一超边内成员是否被拉近。"],
      insight: "两阶段平均让共享超边的顶点交换信息；谱版会加 D_v、D_e 的归一化来控制尺度，避免高度顶点主导。"
    },
    {
      id: "lora", title: "LoRA 参数量计算器", chapterId: "ch15", chapterLabel: "第 15 章 · 预训练、微调、提示与上下文学习",
      subtitle: "d×k 的大矩阵，用低秩 BA 更新能省多少？", tags: ["LoRA", "参数高效微调", "基础模型"],
      description: "调整 d、k 与秩 r，比较全量微调参数量 dk 与 LoRA 参数量 r(d+k)。",
      howto: ["保持 d=k=768，拖动 r 从 1 到 64。", "观察 LoRA 参数占比。", "思考：秩 r 越大越好吗？参数量和表达能力如何权衡？"],
      insight: "LoRA 冻结 W0，只训练 B(d×r) 和 A(r×k)；rank 越大参数越多，但常见任务 r=4–16 已很有效。"
    },
    {
      id: "ood", title: "OOD 两轴评测实验室", chapterId: "ch17", chapterLabel: "第 17 章 · 基准、评测与大规模工程",
      subtitle: "topic shift 与 format shift 怎样拆开看？", tags: ["OOD", "评测", "基础模型"],
      description: "2×2 表：topic A/B（引文/电影）× format 1/2（普通图/超图）。点击按钮高亮单轴变化与交互项。",
      howto: ["点击“只看 format shift”，比较高亮的两个格子。", "点击“只看 topic shift”，比较高亮的两个格子。", "点击“看交互项”，比较实际下降与两轴简单相加的差异。"],
      insight: "两轴同时变化时，下降不一定等于单独下降之和；交互项反映格式与语义偏移的耦合。评测应同时报告单轴与交互。"
    },
    {
      id: "memory", title: "显存估算器", chapterId: "ch17", chapterLabel: "第 17 章 · 基准、评测与大规模工程",
      subtitle: "节点激活与全注意力矩阵，哪个先爆？", tags: ["显存", "工程", "大规模训练"],
      description: "输入节点数 n、隐藏维 d、层数 L 与精度，估算节点激活显存和全注意力矩阵显存。",
      howto: ["保持 n=100000，切换 d 和层数，看激活显存。", "观察全注意力矩阵 n² 的显存（GB）。", "把精度切到 fp16/bf16，看两项怎样减半。"],
      insight: "大图训练中激活和注意力往往比模型参数更占显存；全注意力 O(n²) 在 n=10^5 时已不可行，需要稀疏消息传递/稀疏注意力。"
    }
  ],

  formulas: [
    { group: "线性代数与图", name: "拉普拉斯与能量", tex: R`L=D-A,\qquad x^\top Lx=\sum_{\{u,v\}\in E}(x_u-x_v)^2`, note: "拉普拉斯的关键恒等式：边差平方和。", chapter: "ch01" },
    { group: "线性代数与图", name: "归一化拉普拉斯", tex: R`L_{\mathrm{sym}}=I-D^{-1/2}AD^{-1/2}`, note: "特征值在 [0,2]，去度偏差。", chapter: "ch01" },
    { group: "线性代数与图", name: "瑞利商", tex: R`R_L(x)=\frac{x^\top Lx}{x^\top x}\in[\lambda_{\min},\lambda_{\max}]`, note: "最小化得到最平滑的非零向量。", chapter: "ch01" },
    { group: "线性代数与图", name: "矩阵梯度", tex: R`\nabla_x\|Ax-b\|_2^2=2A^\top(Ax-b)`, note: "最小二乘与线性回归的核心梯度。", chapter: "ch01" },
    { group: "线性代数与图", name: "模-k 乘积", tex: R`(\mathcal T\times_k M)_{i_1,\dots,j,\dots,i_K}=\sum_{i_k}\mathcal T_{i_1,\dots,i_k,\dots,i_K}M_{j,i_k}`, note: "张量沿第 k 维与矩阵相乘。", chapter: "ch01" },

    { group: "概率与信息论", name: "贝叶斯公式", tex: R`P(A\mid B)=\frac{P(B\mid A)P(A)}{\sum_j P(B\mid A_j)P(A_j)}`, note: "先验 × 似然 / 证据。", chapter: "ch02" },
    { group: "概率与信息论", name: "Softmax", tex: R`p_i=\frac{e^{z_i/\tau}}{\sum_j e^{z_j/\tau}}`, note: "温度 τ 控制分布的尖锐程度。", chapter: "ch02" },
    { group: "概率与信息论", name: "交叉熵", tex: R`\mathcal L_{\mathrm{CE}}=-\sum_i y_i\log p_i`, note: "真实分布为 one-hot 时等于 -log p_正确类。", chapter: "ch02" },
    { group: "概率与信息论", name: "熵与 KL", tex: R`H(p)=-\sum_i p_i\log p_i,\qquad \mathrm{KL}(p\|q)=\sum_i p_i\log\frac{p_i}{q_i}`, note: "KL 非负、不对称；与交叉熵差一个 H(p)。", chapter: "ch02" },
    { group: "概率与信息论", name: "InfoNCE", tex: R`\mathcal L=-\log\frac{\exp(s(q,k^+)/\tau)}{\sum_j\exp(s(q,k_j)/\tau)}`, note: "对比学习：正确样本的 softmax 概率的负对数。", chapter: "ch02" },
    { group: "概率与信息论", name: "Hoeffding 不等式", tex: R`\Pr\big(|\hat R_n-R|\ge\epsilon\big)\le2e^{-2n\epsilon^2}`, note: "有限样本估计均值的置信幅度 ~ 1/√n。", chapter: "ch08" },

    { group: "超图与谱方法", name: "超图关联矩阵与度", tex: R`H_{v,e}=\mathbf 1[v\in e],\qquad d_v=\sum_e H_{v,e},\qquad \delta_e=\sum_v H_{v,e}`, note: "顶点度与超边大小。", chapter: "ch04" },
    { group: "超图与谱方法", name: "Zhou 超图拉普拉斯", tex: R`\mathcal L=I-D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2}`, note: "谱在 [0,2]，0 特征值重数 = 连通分量数。", chapter: "ch04" },
    { group: "超图与谱方法", name: "HGNN 传播", tex: R`X'=\sigma\big(D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2}X\Theta\big)`, note: "顶点→超边→顶点两阶段传播。", chapter: "ch04" },
    { group: "超图与谱方法", name: "团展开与星展开", tex: R`A_c=HWH^\top-D_v,\qquad A_{\mathrm{star}}=\begin{pmatrix}0&H\\H^\top&0\end{pmatrix}`, note: "团展开丢超边身份；星展开保留但增节点。", chapter: "ch04" },
    { group: "超图与谱方法", name: "超图 Cheeger 不等式（示意）", tex: R`\lambda_2\le 2h(G)\le 2\sqrt{\lambda_2}`, note: "第二特征值与最小割同阶；常数随归一化方式变化。", chapter: "ch04" },

    { group: "表达能力与理论", name: "k-WL 与计数逻辑", tex: R`k\text{-WL}\equiv C^{k+1}`, note: "区分图的能力等价。", chapter: "ch06" },
    { group: "表达能力与理论", name: "GNN 与 1-WL", tex: R`\text{GNN}_{\mathrm{MP}}\le 1\text{-WL},\qquad \text{GIN (sum+MLP)}=1\text{-WL}`, note: "消息传递不超过 1-WL；GIN 达到 1-WL 极限。", chapter: "ch06" },
    { group: "表达能力与理论", name: "Dell–Grohe–Rattan 定理", tex: R`G\equiv_k H\iff\forall F:\ \operatorname{tw}(F)\le k,\ \operatorname{hom}(F,G)=\operatorname{hom}(F,H)`, note: "k-WL 恰好对应树宽 ≤ k 同态计数。", chapter: "ch06" },
    { group: "表达能力与理论", name: "graphon 同态密度", tex: R`t(F,W)=\int_{[0,1]^{|V(F)|}}\prod_{\{i,j\}\in E(F)}W(x_i,x_j)\,dx`, note: "大图上模式 F 的期望频率。", chapter: "ch07" },
    { group: "表达能力与理论", name: "Width Wall（示意）", tex: R`\text{HGNN}_{\text{depth }L}\subseteq\operatorname{Inv}\{\hom(F,\cdot):\operatorname{htw}(F)\le k(L)\}`, note: "固定深度 HGNN 只表达有界 hypertree width 不变量。", chapter: "ch07" },
    { group: "表达能力与理论", name: "Hodge 拉普拉斯", tex: R`L_k=B_{k+1}B_{k+1}^\top+B_k^\top B_k`, note: "$L_0=B_1B_1^\\top=D-A$；$L_1$ 同时含旋度。", chapter: "ch09" },

    { group: "GNN 与 Transformer", name: "消息传递", tex: R`h_v^{(l+1)}=\phi\Big(h_v^{(l)},\bigoplus_{u\in\mathcal N(v)}\psi\big(h_v^{(l)},h_u^{(l)}\big)\Big)`, note: "对称聚合保证置换等变。", chapter: "ch12" },
    { group: "GNN 与 Transformer", name: "GCN 层", tex: R`H'=\sigma\big(\tilde D^{-1/2}\tilde A\tilde D^{-1/2}HW\big),\qquad \tilde A=A+I`, note: "对称归一化抑制高度节点。", chapter: "ch12" },
    { group: "GNN 与 Transformer", name: "GAT 注意力", tex: R`\alpha_{vu}=\frac{\exp(\mathrm{LeakyReLU}(a^\top[Wh_v\|Wh_u]))}{\sum_{k\in\mathcal N(v)}\exp(\mathrm{LeakyReLU}(a^\top[Wh_v\|Wh_k]))}`, note: "邻居权重由中心—邻居特征共同决定。", chapter: "ch12" },
    { group: "GNN 与 Transformer", name: "GIN", tex: R`h_v'=\mathrm{MLP}\Big((1+\epsilon)h_v+\sum_{u\in\mathcal N(v)}h_u\Big)`, note: "sum 聚合 + MLP，与 1-WL 等价。", chapter: "ch12" },
    { group: "GNN 与 Transformer", name: "缩放点积注意力", tex: R`\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`, note: "每行权重和为 1；复杂度 O(n²d)。", chapter: "ch14" },
    { group: "GNN 与 Transformer", name: "LayerNorm", tex: R`\mathrm{LN}(x)=\gamma\odot\frac{x-\mu}{\sqrt{\sigma^2+\epsilon}}+\beta`, note: "按 token 的特征维归一化，再缩放平移。", chapter: "ch14" },
    { group: "GNN 与 Transformer", name: "LoRA", tex: R`W=W_0+\frac{\alpha}{r}BA,\qquad \#\text{params}=r(d+k)`, note: "冻结 W0，只训练低秩 BA。", chapter: "ch15" },

    { group: "预训练与评测", name: "GAE 重构损失", tex: R`\mathcal L_{\mathrm{GAE}}=-\sum_{(u,v)\in E^+}\log\sigma(z_u^\top z_v)-\sum_{(u,v)\in E^-}\log\big(1-\sigma(z_u^\top z_v)\big)`, note: "只监督正边和采样负边，不算全 n×n 矩阵。", chapter: "ch15" },
    { group: "预训练与评测", name: "领域熵", tex: R`H(p)=-\sum_{k=1}^K p_k\log p_k\in[0,\log K]`, note: "均衡时最大；只看领域个数会被比例误导。", chapter: "ch09" },
    { group: "预训练与评测", name: "均值、标准差与置信区间", tex: R`\bar x=\frac1n\sum x_i,\quad s=\sqrt{\frac{\sum(x_i-\bar x)^2}{n-1}},\quad \bar x\pm t_{0.975,n-1}\frac{s}{\sqrt n}`, note: "至少 5 个种子，报告分布而不只是最好值。", chapter: "ch17" },
    { group: "预训练与评测", name: "显存估算", tex: R`M_{\mathrm{act}}\approx L\cdot n\cdot d\cdot4,\qquad M_{\mathrm{attn}}\approx n^2\cdot4`, note: "fp32 字节数；全注意力在 n=10^5 时约 40 GB。", chapter: "ch17" }
  ],

  quiz: [
    { chapter: "ch01", q: "设 $u=(1,2,2)$，$v=(2,0,1)$，$u^\\top v$ 等于多少？", options: ["4", "6", "8", "2"], answer: 0, explain: "$1\\times2+2\\times0+2\\times1=4$。" },
    { chapter: "ch01", q: "拉普拉斯矩阵 $L=D-A$ 满足下面哪个恒等式？", options: ["$x^\\top Lx=\\sum_{(u,v)\\in E}(x_u-x_v)^2$", "$x^\\top Lx=\\sum_v d_v x_v$", "$L$ 的所有特征值为正", "$L=A^{-1}D$"], answer: 0, explain: "这是拉普拉斯最关键的能量恒等式。" },
    { chapter: "ch02", q: "三分类得分为 $(0,0,0)$，Softmax 输出是什么？", options: ["$(1,0,0)$", "$(1/3,1/3,1/3)$", "$(0,0,0)$", "$(0.5,0.5,0)$"], answer: 1, explain: "得分相同则概率均分。" },
    { chapter: "ch02", q: "KL 散度 $\\mathrm{KL}(p\\|q)$ 的性质是？", options: ["对称且满足三角不等式", "总是负数", "非负但一般不对称", "等于熵"], answer: 2, explain: "KL 非负、一般不对称，也不满足三角不等式。" },
    { chapter: "ch03", q: "一棵有 10 个节点的树有多少条边？", options: ["10", "9", "11", "20"], answer: 1, explain: "树满足 $|E|=|V|-1=9$。" },
    { chapter: "ch03", q: "关于同态，下列说法正确的是？", options: ["同态必须是双射", "同态保持边，但允许不同顶点映到同一点", "同态要求保留非边", "同态只能从团到团"], answer: 1, explain: "同态只要求边的保持，不要求单射或非边保持。" },
    { chapter: "ch04", q: "超图关联矩阵 $H$ 的尺寸是？", options: ["$|V|\\times|V|$", "$|E|\\times|E|$", "$|V|\\times|E|$", "$|V|\\times|V|\\times|E|$"], answer: 2, explain: "行是顶点、列是超边。" },
    { chapter: "ch04", q: "团展开相比星展开的主要缺点是？", options: ["节点数增加太多", "会丢失“哪些顶点同属一条超边”的分组信息", "不能处理普通图", "无法计算邻接矩阵"], answer: 1, explain: "团展开把超边压成两两连边，丢失超边身份；星展开保留超边节点。" },
    { chapter: "ch05", q: "GNN 的图级输出对节点重编号应该是？", options: ["协变", "不变", "等变", "随机"], answer: 1, explain: "图级预测不应随节点编号改变，所以是不变；节点级表示是等变。" },
    { chapter: "ch05", q: "路径 $P_4$（1-2-3-4）的自同构轨道是？", options: ["$\\{1,2\\},\\{3,4\\}$", "$\\{1,4\\},\\{2,3\\}$", "$\\{1\\},\\{2\\},\\{3\\},\\{4\\}$", "全部四个点一个轨道"], answer: 1, explain: "翻转 $(14)(23)$ 把 1 和 4、2 和 3 互换。" },
    { chapter: "ch06", q: "1-WL 更新时邻居颜色应该记成？", options: ["普通集合（去重）", "多重集（保留重复次数）", "只有最大颜色", "只记邻居个数"], answer: 1, explain: "必须用多重集，否则会丢失度数和重复邻居信息。" },
    { chapter: "ch06", q: "消息传递 GNN 与 1-WL 的关系是？", options: ["GNN 严格强于 1-WL", "GNN 不超过 1-WL；GIN（sum+MLP）等价于 1-WL", "两者无关", "1-WL 是连续神经网络的子集"], answer: 1, explain: "在标准聚合+MLP 设置下，GNN 表达力 ≤ 1-WL，GIN 达到 1-WL。" },
    { chapter: "ch07", q: "树的树宽是多少？", options: ["0", "1", "2", "等于节点数"], answer: 1, explain: "树分解的袋子大小至多 2，宽度 2-1=1。" },
    { chapter: "ch07", q: "graphon 是什么？", options: ["一种图神经网络", "对称可测函数 $W:[0,1]^2\\to[0,1]$，描述稠密图的极限", "一种稀疏矩阵格式", "一个固定的小图"], answer: 1, explain: "graphon 是图极限对象，SBM 是阶梯状 graphon。" },
    { chapter: "ch08", q: "训练集全是白天照片、测试集是夜间照片，这主要属于？", options: ["标签偏移", "协变量偏移", "概念偏移", "无偏移"], answer: 1, explain: "$P(X)$ 变了而 $P(Y\\mid X)$ 基本不变，属于协变量偏移。" },
    { chapter: "ch08", q: "幂律 $L=aC^{-\\alpha}$ 在 log–log 坐标下是？", options: ["指数曲线", "开口向上的抛物线", "斜率为 $-\\alpha$ 的直线", "水平线"], answer: 2, explain: "$\\log L=\\log a-\\alpha\\log C$，是直线。" },
    { chapter: "ch09", q: "单纯复形的边界算子满足？", options: ["$\\partial_{k-1}\\partial_k=1$", "$\\partial_{k-1}\\partial_k=0$", "$\\partial_k$ 总是可逆", "只对三角形成立"], answer: 1, explain: "边界的边界为空：$\\partial^2=0$。" },
    { chapter: "ch09", q: "关于知识超图的位置对编码，正确的是？", options: ["它只是给节点一个全局 ID", "它编码超边内不同角色位置之间的交互，使交换位置可被区分", "它只用于普通图分类", "它会去掉关系类型"], answer: 1, explain: "位置对编码保留角色位置，例如区分（张三，论文A，2024）与（张三，2024，论文A）。" },
    { chapter: "ch10", q: "无向图 $n=1000$、$m=5000$，用 int32 CSR 存双向边（不含自环），`indices` 有多少个元素？", options: ["5000", "10000", "1000", "1001"], answer: 1, explain: "每条无向边存两个方向，$2m=10000$。" },
    { chapter: "ch10", q: "BFS 中一个顶点最多入队几次（前提是发现时立即标记）？", options: ["度数次", "一次", "两次", "不确定"], answer: 1, explain: "发现未访问节点就标记并入队，因此每个顶点最多入队一次。" },
    { chapter: "ch11", q: "某二分类器 TP=30，FP=10，FN=20，TN=40，Recall 是多少？", options: ["0.75", "0.60", "0.667", "0.50"], answer: 1, explain: "$R=TP/(TP+FN)=30/50=0.60$。" },
    { chapter: "ch11", q: "PyTorch 中为什么每次迭代要调用 `optimizer.zero_grad()`？", options: ["为了清空数据集", "PyTorch 默认累加梯度，不清零会混入上一步梯度", "为了切换 GPU", "为了关闭自动求导"], answer: 1, explain: "梯度默认累加，需手动清零。" },
    { chapter: "ch12", q: "GCN 中加自环后的归一化矩阵是？", options: ["$D^{-1}A$", "$\\tilde D^{-1/2}\\tilde A\\tilde D^{-1/2}$", "$I-D^{-1/2}AD^{-1/2}$", "$H H^\\top$"], answer: 1, explain: "$\\tilde A=A+I$，$\\tilde D$ 是其度矩阵。" },
    { chapter: "ch12", q: "GIN 使用 sum 聚合而不是 mean，主要是因为？", options: ["计算更快", "sum 保留多重集和邻居个数信息，mean 会压缩掉", "sum 不需要参数", "mean 不能求导"], answer: 1, explain: "sum 能区分 {1,1} 与 {1}，mean 不能；这是 GIN 与 1-WL 等价的关键。" },
    { chapter: "ch13", q: "超边 $e=\\{1,2,3\\}$，顶点特征 $[2,4,6]$，做一轮两阶段平均（无残差）后顶点 1 的特征是？", options: ["2", "4", "6", "12"], answer: 1, explain: "超边平均为 4，再发回所有成员，顶点 1 也变成 4。" },
    { chapter: "ch13", q: "超边预测中，负样本要求是？", options: ["可以是图中真实存在的超边", "应是图中不存在的超边，且与训练负样本分开", "只能用全 0 向量", "必须是大小为 1 的超边"], answer: 1, explain: "假负例会教模型把真实结构判负；测试负样本也要独立生成。" },
    { chapter: "ch14", q: "缩放点积注意力中除以 $\\sqrt{d_k}$ 的作用是？", options: ["增加参数", "控制点积方差，避免 softmax 饱和", "把输出变成整数", "替代 LayerNorm"], answer: 1, explain: "维度大时点积方差增大，缩放使 logits 保持合理范围。" },
    { chapter: "ch14", q: "$n=10^4$，单头单层注意力矩阵 fp32 约多少 GB（$10^9$ 字节=1 GB）？", options: ["0.4 GB", "4 GB", "40 GB", "0.04 GB"], answer: 0, explain: "$10^8\\times4=4\\times10^8$ 字节 $=0.4$ GB。" },
    { chapter: "ch15", q: "矩阵 $d=k=768$，LoRA 秩 $r=8$，LoRA 参数量是？", options: ["6,144", "12,288", "589,824", "1,536"], answer: 1, explain: "$r(d+k)=8\\times1536=12,288$。" },
    { chapter: "ch15", q: "关于 LoRA，下列说法错误的是？", options: ["冻结原权重 $W_0$", "学习低秩更新 $BA$", "训练开始时可令 $B=0$ 使 $\\Delta W=0$", "LoRA 必须更新主干全部参数"], answer: 3, explain: "LoRA 的优势正是冻结主干、只训练低秩矩阵。" },
    { chapter: "ch16", q: "Hyper-FM 观察到的“域多样性缩放律”主要说明？", options: ["只要数据量大就行", "预训练性能随域数量/多样性提升呈幂律，域覆盖很重要", "单一领域预训练一定最好", "超图不需要文本"], answer: 1, explain: "Hyper-FM 强调多域覆盖与域多样性，而不仅是样本总量。" },
    { chapter: "ch16", q: "HYPER 中位置对编码的直接目的是？", options: ["给节点编号", "编码超边内不同角色位置之间的交互，支持角色区分与新元数泛化", "压缩邻接矩阵", "替代所有图神经网络"], answer: 1, explain: "位置对编码让模型区分同一组实体在不同角色排列下的事实。" },
    { chapter: "ch17", q: "4 次准确率 $[70,72,71,73]$ 的样本标准差约是多少？", options: ["1.291", "1.118", "2.0", "0.5"], answer: 0, explain: "均值 71.5，平方和 5，样本方差 5/3≈1.667，标准差≈1.291。" },
    { chapter: "ch17", q: "$n=100{,}000$，$d=128$，fp32 存 3 层节点激活约多少 MB（$10^6$ 字节=1 MB）？", options: ["15.36 MB", "153.6 MB", "1.536 GB", "51.2 MB"], answer: 1, explain: "每层 51.2 MB，三层 153.6 MB。" },
    { chapter: "ch18", q: "读方法论文的“三遍法”中，第一遍（10 分钟）主要做什么？", options: ["逐行推导证明", "读标题、摘要、图 1，建立问题—方法地图", "复现全部实验", "背下所有公式"], answer: 1, explain: "第一遍抓地图：解决什么问题、输入输出、核心贡献。" }
  ],

  papers: [
    { n: 1, title: "Graph Foundation Models: A Comprehensive Survey", id: "arXiv:2505.15116", theme: "GFM 综述", stage: "地图", why: "GFM 三模块、泛化范围与理论章节，适合作为全局地图。" },
    { n: 2, title: "Towards Graph Foundation Models: A Survey and Beyond", id: "arXiv:2310.11829", theme: "GFM 早期综述", stage: "地图", why: "最早的 GFM 定义、涌现与同质化讨论。" },
    { n: 3, title: "Graph Foundation Models: State of the Art and Future Directions", id: "PVLDB 2026", theme: "GFM 五家族分类", stage: "地图", why: "按五大家族梳理 GFM 技术路线。" },
    { n: 4, title: "Hypergraph Foundation Model (Hyper-FM)", id: "arXiv:2503.01203", theme: "Hyper-FM / TAHG / 域多样性", stage: "方法", why: "第一篇系统做超图基础模型的工作：TAHG 数据、多域预训练与缩放律。" },
    { n: 5, title: "HYPER: A Foundation Model for Inductive Link Prediction with Knowledge Hypergraphs", id: "arXiv:2506.12362", theme: "知识超图 / 位置对编码 / 关系图", stage: "方法", why: "知识超图归纳链路预测；位置对编码与关系图支持新关系/新元数。" },
    { n: 6, title: "A Survey on Hypergraph Neural Networks", id: "arXiv:2404.01039", theme: "HGNN 入门综述", stage: "地图", why: "HGNN 的输入、结构、消息传递、训练四组件，适合先读。" },
    { n: 7, title: "Recent Advances in Hypergraph Neural Networks", id: "arXiv:2503.07959", theme: "HGNN 进展", stage: "地图", why: "谱 HGNN、空间 HGNN、动态/异质超图的最新梳理。" },
    { n: 8, title: "Graph Transformers: A Survey", id: "arXiv:2407.09777", theme: "Graph Transformer", stage: "方法", why: "Graph Transformer 架构、位置编码与表达力总览。" },
    { n: 9, title: "A Survey of Graph Transformers", id: "arXiv:2502.16533", theme: "Graph Transformer 分类", stage: "方法", why: "从 tokenization 与理论角度分类 Graph Transformer。" },
    { n: 10, title: "Comparing Graph Transformers via Positional Encodings", id: "arXiv:2402.14202", theme: "位置编码与表达力", stage: "理论", why: "比较 APE 与 RPE 的区分能力，理解位置编码的作用。" },
    { n: 11, title: "Weisfeiler and Leman Go Neural", id: "arXiv:1810.02244", theme: "GNN 与 1-WL、k-GNN", stage: "理论", why: "GNN 与 1-WL 等价、k-GNN 的经典论文。" },
    { n: 12, title: "The Logic of Graph Neural Networks", id: "arXiv:2104.14624", theme: "计数逻辑与 GNN", stage: "理论", why: "用 $C^{k+1}$ 计数逻辑刻画 WL 与 GNN 的表达能力。" },
    { n: 13, title: "The Power of the Weisfeiler-Leman Algorithm", id: "arXiv:2105.05911", theme: "WL 综述", stage: "理论", why: "WL 算法全景综述，补齐 k-WL/FWL/逻辑对应。" },
    { n: 14, title: "The Width Wall", id: "arXiv:2605.13690", theme: "超图表达力层级", stage: "理论", why: "用 hypertree width 与同态密度证明固定深度 HGNN 的表达力边界。" },
    { n: 15, title: "On the spectrum of hypergraphs", id: "arXiv:1711.09356", theme: "超图谱理论", stage: "理论", why: "超图归一化拉普拉斯谱与 Cheeger 型结果。" },
    { n: 16, title: "Normalized Laplacian eigenvalues of hypergraphs", id: "arXiv:2303.13145", theme: "超图 Cheeger 不等式", stage: "理论", why: "超图归一化拉普拉斯特征值与 Cheeger 不等式。" },
    { n: 17, title: "Graph Prompt Learning: A Comprehensive Survey and Beyond", id: "arXiv:2311.16534", theme: "图 prompt", stage: "方法", why: "Graph Prompt 的分类、方法与 ProG 库。" },
    { n: 18, title: "A Survey of Pre-training on Graphs", id: "arXiv:2202.07893", theme: "图预训练", stage: "方法", why: "GAE/GAM/MCM/对比学习等图预训练策略总览。" },
    { n: 19, title: "GILT: An LLM-Free, Tuning-Free Graph Foundational Model for In-Context Learning", id: "arXiv:2510.04567", theme: "图上下文学习", stage: "方法", why: "不微调、不用 LLM 的图上下文学习路线。" },
    { n: 20, title: "Evaluating Progress in Graph Foundation Models", id: "arXiv:2603.10033", theme: "GFM 两轴 OOD 基准", stage: "评测", why: "topic domain 与 format domain 两轴 OOD 评测，设计自己的实验时应参考。" }
  ],

  glossary: [
    { term: "GFM", cat: "基础模型", def: "图基础模型：在多图/多域数据上预训练，再通过微调、提示或上下文学习适配下游任务的模型。" },
    { term: "HFM", cat: "基础模型", def: "超图基础模型：面向超图/知识超图的基础模型，如 Hyper-FM、HYPER、DMCL-HFM。" },
    { term: "Backbone / Pretraining / Adaptation", cat: "基础模型", def: "基础模型三模块：骨干架构、预训练策略、下游适配机制。" },
    { term: "LLM-Enhanced GNN", cat: "基础模型", def: "用 LLM 编码节点文本或知识，再把表示喂给 GNN/分类器；结构仍由图模型处理。" },
    { term: "GNN-Enhanced LLM", cat: "基础模型", def: "用 GNN 编码图结构/子图，再投影成 token 或文本交给 LLM 推理。" },
    { term: "Unified Graph Model", cat: "基础模型", def: "把不同图/超图统一 token 化到共享空间，用统一预训练目标训练的模型。" },
    { term: "Graph MoE", cat: "基础模型", def: "多专家 + 路由机制，按图/节点/任务异构性选择专家。" },
    { term: "Graph Prompt Learning", cat: "基础模型", def: "冻结（或几乎不更新）主干，通过学习特征向量、子图或 token 对让模型适配任务。" },
    { term: "ICL", cat: "基础模型", def: "上下文学习：把少量带标签示例放进输入上下文，不更新模型参数即可预测。" },
    { term: "GAE", cat: "预训练", def: "图自编码器：用节点表示重构邻接矩阵（正边 + 采样负边）。" },
    { term: "GraphMAE", cat: "预训练", def: "掩码自编码器：遮住节点特征，让解码器从邻居结构重建。" },
    { term: "InfoNCE", cat: "预训练", def: "对比学习损失：正确样本（正样本）在 softmax 中的负对数似然，温度 τ 控制难度。" },
    { term: "LoRA", cat: "适配", def: "低秩适配：冻结主干 W0，只训练低秩矩阵 BA，参数量 r(d+k)。" },
    { term: "WL / k-WL / FWL", cat: "理论", def: "Weisfeiler–Leman 颜色细化算法及其高阶/面向 k 元组的变体，用于衡量 GNN 表达力。" },
    { term: "C^k", cat: "理论", def: "k 变量计数逻辑；$k$-WL 的区分能力与 $C^{k+1}$ 等价。" },
    { term: "Homomorphism density", cat: "理论", def: "同态密度 $t(F,G)=\\mathrm{hom}(F,G)/|V(G)|^{|V(F)|}$，归一化的模式出现频率。" },
    { term: "Treewidth", cat: "理论", def: "树分解中最大袋子大小减 1，衡量图有多像树；树为 1，n-团为 n-1。" },
    { term: "Hypertree width", cat: "理论", def: "超图版本的树宽度量，基于 join tree 组织超边；Width Wall 用它刻画 HGNN 表达力边界。" },
    { term: "Width Wall", cat: "理论", def: "固定深度 HGNN 只能表示由有界 hypertree width 同态密度生成的不变量，存在表达力上限。" },
    { term: "Graphon", cat: "理论", def: "对称可测函数 $W:[0,1]^2\\to[0,1]$，描述节点数趋于无穷时稠密图的极限。" },
    { term: "OOD", cat: "评测", def: "分布外泛化：测试分布与训练分布不同（topic/format/标签/任务偏移）。" },
    { term: "Covariate / Label shift", cat: "评测", def: "协变量偏移是 $P(X)$ 变、$P(Y\\mid X)$ 不变；标签偏移是 $P(Y)$ 变、$P(X\\mid Y)$ 不变。" },
    { term: "TAHB / TAHG / DHG-Bench", cat: "评测", def: "文本属性超图基准（10 数据/4 领域）、Hyper-FM 的 11 个文本超图、以及 22 数据集的深度超图综合基准。" },
    { term: "Message passing", cat: "模型", def: "GNN 核心：邻居发消息、对称聚合、更新自身表示；层数对应感受野跳数。" },
    { term: "Over-smoothing / Over-squashing", cat: "模型", def: "过平滑：深层消息传递让节点表示趋同；过挤压：远距离信息挤过图瓶颈丢失。" },
    { term: "Clique / Star expansion", cat: "超图", def: "把超图转普通图的两种方式：团展开把超边内两两连边（丢分组）；星展开新增超边节点（保留分组）。" },
    { term: "Hodge Laplacian", cat: "超图", def: "$L_k=B_{k+1}B_{k+1}^\\top+B_k^\\top B_k$，统一节点/边/面上的扩散与环流；$L_0$ 是普通图拉普拉斯。" },
    { term: "Position pair encoding", cat: "超图", def: "HYPER 等模型对超边内位置对 $(i,j)$ 编码，保留角色/位置信息，支持新关系与新元数泛化。" },
    { term: "Domain entropy", cat: "预训练", def: "领域分布 $p$ 的熵 $-\\sum p_k\\log p_k$，衡量预训练数据的领域多样性（最大 ln K）。" },
    { term: "Scaling law", cat: "预训练", def: "性能/损失随模型、数据、域数量按幂律变化的经验规律，log–log 图上近似直线。" }
  ]
};