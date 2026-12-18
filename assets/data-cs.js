/* 计算机篇：第 10–18 章课程数据 */
var R = String.raw;

window.COURSE_CS = {
  chapters: [
    {
      n: 10, id: "ch10", part: "cs", minutes: 85,
      title: "Python 与工程基础",
      short: "NumPy、稀疏矩阵、图遍历与可复现实验",
      tags: ["Python", "NumPy", "工程"],
      intro: R`从这一章开始进入计算机篇。你不需要很会写大型软件，但必须能把数学变成能跑、能检查、能复现的代码。本章讲四件事：用 NumPy 广播做向量化计算；用邻接表/CSR 存稀疏图；用 BFS/DFS 与随机游走理解图上的传播；用固定种子、日志和形状检查保证实验可复现。`,
      goals: ["用 NumPy 广播写出无循环的成对距离与归一化", "解释 LIL/COO/CSR/CSC 的用途并计算 CSR 存储", "手写 BFS/DFS 与一步随机游走，知道它们与 GNN 传播的关系"],
      lessons: [
        {
          id: "ch10-l1", title: "Python 科学计算环境与 NumPy 广播",
          question: "怎样不写循环，一次算出所有节点对的距离？",
          intuition: R`NumPy 的核心是 ndarray：同一 dtype 的多维数组，底层用 C 连续内存，运算比 Python 循环快得多。广播（broadcasting）让形状不同的数组按规则自动对齐：从右往左比较维度，维度相等或其中一个是 1 就可以扩展。例如 $(n,1,d)-(1,n,d)$ 会自动变成 $(n,n,d)$，一次得到所有点对差向量。`,
          points: [
            R`环境：Python 3.10+、NumPy、SciPy、PyTorch；建议用 Conda/venv 锁版本，记录 `+"`requirements.txt`"+R` 或 `+"`environment.yml`"+R`。`,
            R`广播规则：右对齐比较维度；相等或有一方为 1 时兼容；结果维度取两者较大值。`,
            R`向量化：用切片、布尔掩码、`+"`np.einsum`"+R`、矩阵乘代替 Python for 循环；注意 dtype 与内存布局（C 连续/转置视图）。`
          ],
          formula: R`\|x_i-x_j\|_2^2=\sum_{k=1}^d (x_{ik}-x_{jk})^2,\qquad (n,1,d)-(1,n,d)\longrightarrow(n,n,d)`,
          formulaNote: R`对 $n$ 个 $d$ 维点，先取 `+"`X[:,None,:]`"+R` 形状 $(n,1,d)$，再减 `+"`X[None,:,:]`"+R` 形状 $(1,n,d)$，广播成 $(n,n,d)$；平方后沿最后一维求和即得距离平方矩阵。`,
          example: {
            title: "用广播一次算完所有点对距离",
            body: R`$X=\begin{pmatrix}0&0\\3&4\\1&0\end{pmatrix}$（3 个二维点）。`+"`X[:,None,:] - X[None,:,:]`"+R` 的 $(i,j)$ 块是 $x_i-x_j$。$(0,0)$ 与 $(3,4)$ 的差 $(-3,-4)$ 平方和 25，距离 5；$(0,0)$ 与 $(1,0)$ 距离 1；$(3,4)$ 与 $(1,0)$ 差 $(2,4)$，距离 $\sqrt{20}\approx4.472$。整个距离矩阵为 $\begin{pmatrix}0&5&1\\5&0&\sqrt{20}\\1&\sqrt{20}&0\end{pmatrix}$，没有写任何 for 循环。`
          },
          pitfall: R`滥用广播导致隐式大数组。$(n,1,d)-(1,n,d)$ 会产生 $n\times n\times d$ 的临时张量；$n=10^4,d=128$ 时约 100 GB，直接内存溢出。此时应分块或改用矩阵乘公式 $\|x_i\|^2+\|x_j\|^2-2x_i^\top x_j$。`,
          exercise: {
            q: R`$A$ 形状 $(4,1)$，$B$ 形状 $(1,5)$，$A-B$ 结果的形状是什么？共有多少个元素？`,
            hint: R`右对齐：4 对 1 扩展成 5，1 对 5 扩展成 4。`,
            answer: R`形状 $(4,5)$，共 20 个元素；$(A-B)_{ij}=A_i-B_j$。`
          }
        },
        {
          id: "ch10-l2", title: "数据结构与稀疏矩阵",
          question: "一个百万节点的图，邻接表、稠密矩阵和 CSR 各要多少内存？",
          intuition: R`图的边数通常远小于 $n^2$，用 $n\times n$ 稠密矩阵会浪费大量内存。邻接表是每个节点存一个邻居列表；COO 用三个数组（行、列、值）记录非零元；CSR 按行压缩：`+"`indptr`"+R` 记录每行的起止位置，`+"`indices`"+R` 按行存列号，`+"`data`"+R` 存值。CSR 适合矩阵乘法和消息传递（按行聚合）。`,
          points: [
            R`邻接表：空间 $O(n+m)$，遍历某节点邻居 $O(d_v)$，判断两点是否相邻需要查找（除非配合哈希集合）。`,
            R`COO：三元组列表，构造方便、可重复坐标；转 CSR 时按行排序并累计。`,
            R`CSR：`+"`indptr`"+R` 长度 $n+1$（第 $i$ 行非零元在 `+"`indices[indptr[i]:indptr[i+1]]`"+R`），空间 $O(n+m)$，行切片快；CSC 是列压缩，适合按列聚合。`
          ],
          formula: R`\text{nnz}=\text{indptr}[n],\qquad \text{memory}\approx(\text{nnz}+n+1)\times4\ \text{bytes}\ (\text{int32})`,
          formulaNote: R`对无向图存双向边，`+"`nnz`"+R` 约为 $2m$（加自环再加 $n$）；相比稠密矩阵的 $n^2\times4$ 字节，稀疏存储在大图上节省几个数量级。`,
          example: {
            title: "一条路径在三种存法下的样子",
            body: R`4 节点路径 $0-1-2-3$。邻接表：`+"`[[1],[0,2],[1,3],[2]]`"+R`。稠密邻接矩阵是 $4\times4$ 的 0/1 矩阵，共 16 个数。CSR（无向边按行排序）：`+"`indptr=[0,1,3,5,6]`"+R`，`+"`indices=[1,0,2,1,3,2]`"+R`，`+"`data=[1,1,1,1,1,1]`"+R`。第 2 行的邻居是 `+"`indices[indptr[2]:indptr[3]] = indices[3:5] = [1,3]`"+R`。`
          },
          pitfall: R`在 PyTorch 里直接用 `+"`A @ X`"+R` 且 $A$ 是稠密 $n\times n$ 张量。即使 $A$ 里大部分是 0，稠密矩阵乘仍按 $O(n^2d)$ 计算并占 $O(n^2)$ 显存；应使用 `+"`torch.sparse`"+R` 或 PyG 的 `+"`SparseTensor`"+R` / 消息传递接口。`,
          exercise: {
            q: R`一个无向图有 $n=1000$、$m=5000$，用 int32 CSR 存双向边（不存自环），`+"`indptr`"+R`、`+"`indices`"+R`、`+"`data`"+R` 各有多少元素？总共约多少字节？`,
            hint: R``+"`indptr`"+R` 长 $n+1$，`+"`indices`"+R` 与 `+"`data`"+R` 长 $2m$。`,
            answer: R``+"`indptr`"+R` 1001 个，`+"`indices`"+R` 10000 个，`+"`data`"+R` 10000 个；共 21001 个 int32，约 84 KB（稠密矩阵要 $10^6\times4=4$ MB）。`
          }
        },
        {
          id: "ch10-l3", title: "图遍历与随机游走",
          question: "BFS、DFS 和随机游走分别在图上做什么？",
          intuition: R`BFS 用队列按“跳数”由近到远访问，天然求无权图最短路和连通分量；DFS 用栈/递归一条路走到底，适合找环、拓扑排序。随机游走每步按转移概率随机选邻居，它是 DeepWalk、node2vec、GraphSAGE 邻居采样等方法的基础。三者的共同点是都在图上沿着边传播信息，只是顺序和概率不同。`,
          points: [
            R`BFS：队列，访问时标记；每个节点最多入队一次，时间 $O(n+m)$；第一次访问即最短距离。`,
            R`DFS：栈或递归，时间 $O(n+m)$；可用于连通分量、环检测、拓扑排序（有向无环图）。`,
            R`随机游走：转移矩阵 $P=D^{-1}A$；$t$ 步分布 $p_0P^t$；DeepWalk 把游走序列当“句子”喂给 Word2Vec，node2vec 用参数控制偏 DFS/BFS 的游走。`
          ],
          formula: R`P_{uv}=\begin{cases}1/d_u,&u\sim v\\0,&\text{otherwise}\end{cases},\qquad p_t=p_0P^t`,
          formulaNote: R`每行转移概率和为 1。对无向图，平稳分布是 $\pi_v=d_v/(2m)$；对非连通图，每个连通分量内部各自平稳。`,
          example: {
            title: "广度优先搜索的队列变化",
            body: R`图有边 $0-1,0-2,1-3,2-3,3-4$。从 0 开始 BFS：队列 $[0]$，距离 $d(0)=0$；弹出 0，发现 1、2，$d=1$，队列 $[1,2]$；弹出 1，发现未访问的 3，$d(3)=2$，队列 $[2,3]$；弹出 2，邻居 0 已访问、3 已访问；弹出 3，发现 4，$d(4)=3$；队列 $[4]$。最终 $d=(0,1,1,2,3)$。每个顶点只入队一次，所以是 $O(n+m)$。`
          },
          pitfall: R`在 BFS 中“弹出时再标记访问”。若在入队时不标记，同一节点可能被多个邻居重复入队，时间复杂度退化；正确做法是发现未访问节点时立即标记并入队。`,
          exercise: {
            q: R`路径 $0-1-2$，从 0 出发做随机游走，两步后到达 2 的概率是多少？`,
            hint: R`第一步必到 1，第二步从 1 以 $1/2$ 选 0 或 2。`,
            answer: R`$1\times\frac12=\frac12$。`
          }
        },
        {
          id: "ch10-l4", title: "实验工程规范：让结果可复现",
          question: "为什么同样的代码，别人跑不出你的数？",
          intuition: R`图实验的随机性藏在很多地方：权重初始化、数据划分、负采样、Dropout、邻居采样、CUDA 非确定性算子。可复现不是“设一个 seed”就完事，而是固定所有来源、记录完整配置、把日志和检查点保存下来；同时用形状断言、单元测试和小规模过拟合测试尽早发现问题。`,
          points: [
            R`固定随机种子（Python、NumPy、PyTorch、CUDA），并记录版本（Python/PyTorch/PyG/CUDA/驱动）。`,
            R`配置与日志：用 YAML/JSON 保存超参数；每次运行输出到独立目录（时间戳+哈希），保存 `+"`config.yaml`"+R`、`+"`metrics.jsonl`"+R`、`+"`stdout.log`"+R`、checkpoint。`,
            R`调试顺序：先在 1 个小 batch 上过拟合（训练 loss 应接近 0），再检查 shape/标签/划分，再做消融；每次只改一个因素。`
          ],
          formula: R`\text{复现}=\text{代码版本}\oplus\text{数据划分}\oplus\text{随机种子}\oplus\text{环境版本}\oplus\text{超参数}`,
          formulaNote: R`这里的 $\oplus$ 表示“缺一不可”。论文只报一个准确率而不给划分/种子/超参数时，别人很难复现；你自己的仓库至少应提供生成划分的脚本或固定划分文件。`,
          example: {
            title: "一个失败的复现实验长什么样",
            body: R`复现某 HGNN 论文，准确率只有 55%，而论文报 78%。逐项排查发现：论文用的是 50%/25%/25% 固定划分，你用的是随机 80%/20% 且没有验证集早停；论文在文本特征上用 LLM 编码，你用了随机初始化；论文报告的是 10 个种子的均值，你挑了一个 seed。修正划分、特征与种子后，准确率回到 77% 左右。这个案例说明“复现失败”多数不是模型写错，而是实验协议不一致。`
          },
          pitfall: R`把测试集当验证集调参、或用测试节点的文本/边做预处理。这会造成信息泄漏，指标虚高；所有归一化、特征编码、超参数选择都应只在训练集/验证集上完成。`,
          exercise: {
            q: R`列出三项你认为复现图实验时最容易被忽略的记录项。`,
            hint: R`从环境、划分、种子、预处理、硬件中想。`,
            answer: R`示例：① 数据划分文件/生成种子；② 软件版本（PyTorch/PyG/CUDA）；③ 文本编码器与预处理细节（是否用到测试文本、是否缓存）；其他如负采样数量、早停指标、硬件与混合精度也常被忽略。`
          }
        }
      ]
    },
    {
      n: 11, id: "ch11", part: "cs", minutes: 85,
      title: "机器学习与 PyTorch 基础",
      short: "监督学习、指标、PyTorch、反向传播",
      tags: ["机器学习", "PyTorch", "基础"],
      intro: R`这一章把“模型怎样学习”讲具体：定义损失、用梯度下降更新参数、划分训练/验证/测试、用准确率和 F1 评估；然后落到 PyTorch 的张量、自动求导和反向传播。所有例子都能手算，建议边读边在 Python 里敲一遍。`,
      goals: ["写出一维梯度下降并解释学习率的影响", "在类别不平衡时正确使用混淆矩阵、Precision/Recall/F1、Macro-F1", "理解 PyTorch 计算图与自动求导，能手算一个单隐藏单元的反向传播"],
      lessons: [
        {
          id: "ch11-l1", title: "监督学习、损失与梯度下降",
          question: "模型怎样 一点点变好？梯度下降在改什么？",
          intuition: R`监督学习给定输入 $x$ 和标签 $y$，模型输出预测 $\hat y=f_\theta(x)$，损失 $\ell(\hat y,y)$ 衡量错得多远。训练就是找使平均损失最小的参数 $\theta$。梯度下降沿负梯度方向小步走：$\theta\leftarrow\theta-\eta\nabla_\theta\ell$，$\eta$ 是学习率。学习率太大来回震荡甚至发散，太小收敛很慢。`,
          points: [
            R`常见损失：回归用均方误差 MSE，分类用交叉熵，图任务还可加对比/重构损失。`,
            R`梯度下降：全批量用全部数据算梯度；SGD 用小批量估计；Adam 用一阶/二阶动量自适应调整每维步长。`,
            R`学习率是第一超参数：先做学习率扫描（如 $10^{-4}$ 到 $10^{-1}$ 对数网格），看训练损失是否稳定下降。`
          ],
          formula: R`\theta_{t+1}=\theta_t-\eta\nabla_\theta\mathcal L(\theta_t),\qquad \mathcal L_{\mathrm{MSE}}=\frac1n\sum_{i=1}^n(\hat y_i-y_i)^2`,
          formulaNote: R`对一维二次损失 $\ell(\theta)=(\theta-3)^2$，梯度 $2(\theta-3)$；若 $\eta<1$ 收敛，$\eta=1$ 一步到位，$\eta>1$ 发散或震荡（可用互动实验感受）。`,
          example: {
            title: "一步梯度下降到底改了多少",
            body: R`设 $\ell(\theta)=(\theta-3)^2$，初始 $\theta_0=0$，学习率 $\eta=0.1$。梯度 $\ell'(\theta)=2(\theta-3)$，在 0 处为 $-6$。更新 $\theta_1=0-0.1\times(-6)=0.6$。下一步梯度 $2(0.6-3)=-4.8$，$\theta_2=0.6+0.48=1.08$。可见参数向 3 靠近，每步缩短 20% 的距离；若 $\eta=0.1$，离 3 的距离依次 $3\to2.4\to1.92\to\cdots$。`
          },
          pitfall: R`用测试集监控训练并据此调学习率。应该用验证集调参、早停；测试集只在最后评估一次，否则报告指标会乐观偏倚。`,
          exercise: {
            q: R`$\ell(\theta)=(\theta-2)^2$，$\theta_0=0$，$\eta=0.25$。求 $\theta_1$ 和 $\theta_2$。`,
            hint: R`梯度 $2(\theta-2)$。`,
            answer: R`$\theta_1=0-0.25\times(-4)=1$；$\theta_2=1-0.25\times(-2)=1.5$；继续会收敛到 2。`
          }
        },
        {
          id: "ch11-l2", title: "评估指标与数据划分",
          question: "准确率 95% 就说明模型好吗？为什么还要 F1？",
          intuition: R`把预测和真实标签交叉列表，得到混淆矩阵 TP/FP/FN/TN。准确率是“预测对的占多少”；Precision 是“预测为正的里真的有多少”，Recall 是“真的正中找回了多少”，F1 是两者的调和平均。类别不平衡时，全猜多数类也能高准确率，但 Recall=0；所以必须看每类指标、Macro-F1 和混淆矩阵。`,
          points: [
            R`数据划分：训练集拟合参数、验证集选超参数/早停、测试集最终报告；图数据还要注意边/超边泄漏与节点划分方式。`,
            R`Precision $=TP/(TP+FP)$，Recall $=TP/(TP+FN)$，$F1=2PR/(P+R)$。`,
            R`Macro-F1：先对每个类别算 F1 再平均，对少数类更敏感；Micro-F1 与准确率类似，受大类主导；AUC-ROC 衡量排序能力，不依赖阈值。`
          ],
          formula: R`P=\frac{TP}{TP+FP},\qquad R=\frac{TP}{TP+FN},\qquad F1=\frac{2PR}{P+R},\qquad \text{Acc}=\frac{TP+TN}{TP+FP+FN+TN}`,
          formulaNote: R`当 $P$ 和 $R$ 都高时 F1 才高；只有一个高另一个低，调和平均会被拉低。Macro-F1 对大/小类等权，更常用于不平衡分类。`,
          example: {
            title: "全猜负类为什么准确率高但没用",
            body: R`测试集 100 个样本，95 个负类、5 个正类。模型全部预测负类：TP=0，FP=0，FN=5，TN=95。准确率 $95/100=0.95$，但正类 Precision/Recall/F1 都是 0（分母为 0 时记 0）；负类 F1≈0.974；Macro-F1≈(0+0.974)/2≈0.487。若只看准确率会误以为模型很好，看 Macro-F1 和正类召回就暴露了问题。`
          },
          pitfall: R`在不平衡数据上只报准确率，或用测试集做早停。应同时报告准确率、Macro-F1、每类 Precision/Recall/混淆矩阵；类别极不平衡时考虑类别权重或重采样（但只在训练集做）。`,
          exercise: {
            q: R`某二分类器 TP=30，FP=10，FN=20，TN=40。求 Precision、Recall、F1。`,
            hint: R`分别代入公式。`,
            answer: R`$P=30/(30+10)=0.75$；$R=30/(30+20)=0.60$；$F1=2\times0.75\times0.60/(0.75+0.60)=0.90/1.35\approx0.667$。`
          }
        },
        {
          id: "ch11-l3", title: "PyTorch 基础：张量、模块与自动求导",
          question: "PyTorch 怎样自动算出梯度？张量形状在模型里怎么流动？",
          intuition: R`PyTorch 的 `+"`Tensor`"+R` 像 NumPy 数组，但可以放在 GPU 上并记录计算历史。设置 `+"`requires_grad=True`"+R` 后，每一步运算都会构建计算图；调用 `+"`loss.backward()`"+R` 就沿图反向算出所有叶子张量的梯度，存进 .grad 属性里。`+"`nn.Module`"+R` 把层和参数组织起来，`+"`optimizer.step()`"+R` 按梯度更新参数。`,
          points: [
            R`张量：`+"`torch.tensor`"+R`、`+"`torch.randn`"+R`、`+"`torch.zeros`"+R`；形状、dtype、device 是三个必须检查的属性。`,
            R`自动求导：前向 `+"`y = f(x)`"+R`，`+"`loss.backward()`"+R`，读 `+"`x.grad`"+R`；推理/评测用 `+"`torch.no_grad()`"+R` 关闭图构建节省显存。`,
            R``+"`nn.Module`"+R`：`+"`__init__`"+R` 定义层，`+"`forward`"+R` 定义计算；`+"`optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)`"+R`；`+"`optimizer.zero_grad()`"+R` 清空上一步梯度。`
          ],
          formula: R`\hat y=W_2\,\sigma(W_1x+b_1)+b_2,\qquad \frac{\partial \ell}{\partial W_2}=\frac{\partial\ell}{\partial\hat y}\,h^\top`,
          formulaNote: R`两层 MLP 的前向：$x\in\mathbb R^{d_0}$，$W_1\in\mathbb R^{d_1\times d_0}$，$W_2\in\mathbb R^{d_2\times d_1}$；$h=\sigma(W_1x+b_1)\in\mathbb R^{d_1}$，输出 $\hat y\in\mathbb R^{d_2}$。反向时梯度形状与对应参数一致。`,
          example: {
            title: "一次前向传播里张量形状怎么变",
            body: R`批量 $n=32$ 个节点、每个节点 $d=16$ 维特征，$X$ 形状 $(32,16)$。第一层 `+"`nn.Linear(16,64)`"+R` 输出 $(32,64)$，ReLU 不改变形状；第二层 `+"`nn.Linear(64,7)`"+R` 输出 $(32,7)$（7 类 logits）。交叉熵损失 `+"`F.cross_entropy(logits, y)`"+R` 得到标量（对 batch 平均）。如果写成 `+"`nn.Linear(64,7)`"+R` 却输入 $(32,16)$，会立刻报维度不匹配——形状检查能定位大多数实现错误。`
          },
          pitfall: R`忘记 `+"`optimizer.zero_grad()`"+R`。PyTorch 默认累加梯度；不清零会让这一步梯度包含上一步的残留，训练完全错乱。另外评测时忘写 `+"`model.eval()`"+R` 会导致 Dropout/BatchNorm 行为不对。`,
          exercise: {
            q: R`$X$ 形状 $(10,8)$，`+"`nn.Linear(8,4)`"+R` 后接 `+"`nn.Linear(4,3)`"+R`，输出的形状是什么？参数量是多少（不计偏置）？`,
            hint: R`线性层 $y=xW^\top$，权重形状 $(out,in)$。`,
            answer: R`输出形状 $(10,3)$；权重参数量 $8\times4+4\times3=32+12=44$（若计偏置再加 $4+3=7$）。`
          }
        },
        {
          id: "ch11-l4", title: "反向传播与计算图",
          question: "损失怎么一层层把“责任”分给每个参数？",
          intuition: R`反向传播是链式法则在计算图上的高效实现：前向保存中间变量，反向从损失开始，每经过一个节点就把上游梯度乘以该节点的局部导数，再分发给它的输入。因为每个中间变量的梯度只需算一次并复用，所以比逐参数数值求导快得多。`,
          points: [
            R`计算图：叶节点是输入/参数，内部节点是运算；前向计算值，反向传播 $\frac{\partial\ell}{\partial u}=\sum_v \frac{\partial\ell}{\partial v}\frac{\partial v}{\partial u}$。`,
            R`常见局部导数：加法梯度原样分发；乘法 $z=xy$ 对 $x$ 的梯度是 $y$；ReLU 对正输入梯度 1、负输入 0；Sigmoid 导数 $\sigma(1-\sigma)$。`,
            R`梯度检查：用数值差分 $\frac{\ell(\theta+\epsilon)-\ell(\theta-\epsilon)}{2\epsilon}$ 对照自动求导，确保实现正确。`
          ],
          formula: R`\frac{\partial\ell}{\partial z}=\frac{\partial\ell}{\partial y}\cdot\frac{\partial y}{\partial z},\qquad \frac{\partial\ell}{\partial W}=\sum_{i}\frac{\partial\ell}{\partial y_i}\,x_i^\top`,
          formulaNote: R`若 $y=Wx$ 对同一批 $n$ 个样本，$\partial\ell/\partial W$ 是每个样本外积之和；矩阵乘时自动并成 $\delta X^\top$ 的形式。`,
          example: {
            title: "一个隐藏单元的手算反向传播",
            body: R`单隐藏单元：$h=\sigma(wx+b)$，$\hat y=h$，损失 $\ell=\frac12(\hat y-y)^2$。设 $x=2$、$w=0.5$、$b=0$，则 $z=wx+b=1$，$h=\sigma(1)\approx0.731$。若目标 $y=1$，$\ell\approx\frac12(0.269)^2\approx0.036$。反向：$\frac{\partial\ell}{\partial h}=h-y=-0.269$；$\frac{\partial h}{\partial z}=h(1-h)\approx0.197$；所以 $\frac{\partial\ell}{\partial z}\approx-0.053$；$\frac{\partial\ell}{\partial w}=\frac{\partial\ell}{\partial z}x\approx-0.106$，$\frac{\partial\ell}{\partial b}\approx-0.053$。梯度为负，梯度下降会增大 $w,b$ 使输出更接近 1。`
          },
          pitfall: R`把反向传播当成“每个参数单独求导”。那样每次参数更新都要做一次前向，复杂度是“参数量 × 前向成本”；反向传播复用中间梯度，时间只约为前向的 2 倍。`,
          exercise: {
            q: R`$z=3x+2$，$x=1$，$\ell=z^2$。求 $\frac{\partial\ell}{\partial x}$。`,
            hint: R`链式：$\partial\ell/\partial z=2z$，$\partial z/\partial x=3$。`,
            answer: R`$z=5$，$\partial\ell/\partial z=10$，$\partial\ell/\partial x=10\times3=30$。`
          }
        }
      ]
    },
    {
      n: 12, id: "ch12", part: "cs", minutes: 90,
      title: "图神经网络",
      short: "消息传递、GCN、SAGE/GAT/GIN、过平滑与任务头",
      tags: ["GNN", "消息传递", "核心"],
      intro: R`图神经网络（GNN）的核心思想只有一句话：每个节点反复从邻居那里收集消息，再更新自己的表示。不同的 GNN 差别在于怎么聚合（sum/mean/max/attention）、怎么归一化、有没有残差。本章手算消息传递、GCN 的度归一化、SAGE/GAT/GIN 的区别，以及深层的过平滑问题和不同任务头。`,
      goals: ["写出消息传递框架并手算 sum/mean/max 聚合", "解释 GCN 的归一化矩阵为什么能防止高度节点“爆炸”", "说出过平滑的成因和缓解方法，区分节点/边/图任务头"],
      lessons: [
        {
          id: "ch12-l1", title: "消息传递框架",
          question: "一层 GNN 到底对节点做了什么？",
          intuition: R`每个节点 $v$ 保留自己的向量 $h_v$，同时向每个邻居 $u$ 发一个消息（通常是 $h_u$ 过一层线性变换）；然后用自己的向量和邻居消息的聚合结果更新自己。堆叠 $L$ 层后，节点能“看到”距离 $L$ 以内的子图。求和、平均、最大都是对邻居顺序不敏感的对称函数，因此整个层对节点重编号等变。`,
          points: [
            R`消息函数 $\psi$：把邻居特征和中心特征映射成消息；聚合 $\bigoplus$：sum/mean/max/attention；更新 $\phi$：把旧特征和聚合结果映射成新特征。`,
            R`层数 = 感受野半径：1 层看到 1 跳邻居，$L$ 层看到 $L$ 跳；但太深会过平滑。`,
            R`自环：把自己也当作一种邻居，使更新时保留自身信息；不加自环时节点可能忽略自己的特征。`
          ],
          formula: R`m_v^{(l)}=\bigoplus_{u\in\mathcal N(v)\cup\{v\}}\psi^{(l)}\big(h_v^{(l)},h_u^{(l)}\big),\qquad h_v^{(l+1)}=\phi^{(l)}\big(h_v^{(l)},m_v^{(l)}\big)`,
          formulaNote: R`实际实现常简化为 $h_v'=\phi\big(h_v,\sum_{u\in\mathcal N(v)}h_u\big)$。$\mathcal N(v)\cup\{v\}$ 表示加入自环后的“邻居集合”。`,
          example: {
            title: "同一个邻居集合，不同聚合给出不同结果",
            body: R`节点 $v$ 的特征 $h_v=3$，邻居特征为 $\{1,1,2,4\}$（四个邻居）。sum 聚合得 $1+1+2+4=8$，mean 得 $8/4=2$，max 得 4。若把 self 也加入：集合变成 $\{3,1,1,2,4\}$，sum=11，mean=2.2，max=4。sum 能保留“邻居个数”信息，mean 只反映平均值，max 强调最突出的特征；GIN 使用 sum，GraphSAGE 常用 mean/max，GAT 用 attention 加权。`
          },
          pitfall: R`在邻居聚合时用普通集合去重。邻居特征里有两个相同的 1，sum/mean 都必须把它们都算进去；用 `+"`set()`"+R` 去重会改变度数和平均值，丢失结构信息。`,
          exercise: {
            q: R`邻居特征 $[2,4,6]$，中心 $h_v=1$。求包含自身的 sum、mean、max 聚合结果（不含可学习参数）。`,
            hint: R`集合为 $\{1,2,4,6\}$，共 4 个数。`,
            answer: R`sum $=13$；mean $=13/4=3.25$；max $=6$。`
          }
        },
        {
          id: "ch12-l2", title: "GCN：归一化邻接矩阵与谱解释",
          question: "GCN 的 $D^{-1/2}AD^{-1/2}$ 到底在做什么？为什么高度节点需要归一化？",
          intuition: R`如果把邻居特征直接相加，度大的节点会收到很大的总和，特征尺度失控；如果直接平均，又会让度大节点不易传播出去。GCN 用对称归一化 $D^{-1/2}AD^{-1/2}$：每条边 $u-v$ 的权重被缩放成 $1/\sqrt{d_ud_v}$。既抑制高度节点，又保持矩阵对称（谱特征值在 $[-1,1]$）。实际使用还要加自环 $\tilde A=A+I$。`,
          points: [
            R`GCN 层：$H'=\sigma(\tilde D^{-1/2}\tilde A\tilde D^{-1/2}H W)$，$\tilde A=A+I$，$\tilde D=\operatorname{diag}(\sum_j\tilde A_{ij})$。`,
            R`谱解释：$D^{-1/2}AD^{-1/2}$ 对称，特征值在 $[-1,1]$；乘特征矩阵相当于在谱域做一次低通滤波，使相邻节点表示更平滑。`,
            R`展开来看，节点更新为 $h_v'=\sigma\big(W(\sum_{u\sim v}\frac{h_u}{\sqrt{\tilde d_v\tilde d_u}}+\frac{h_v}{\tilde d_v})\big)$，其中自环项权重是 $(\tilde D^{-1/2}\tilde A\tilde D^{-1/2})_{vv}=1/\tilde d_v$，普通邻居项权重是 $1/\sqrt{\tilde d_v\tilde d_u}$。注意自环也参与了 $\tilde d_v$ 的计算。`
          ],
          formula: R`H'=\sigma\big(\tilde D^{-1/2}\tilde A\tilde D^{-1/2}HW\big),\qquad \tilde A=A+I`,
          formulaNote: R`若节点 $v$ 的度 $\tilde d_v$ 很大，它的每个邻居消息都乘 $1/\sqrt{\tilde d_v\tilde d_u}$，总权重被压到约 $\sqrt{\tilde d_v}$ 级别而不是 $\tilde d_v$；度小节点的邻居消息相对更重要。`,
          example: {
            title: "度大的节点为什么需要除 $\sqrt d$",
            body: R`星形图中心 0 连三个叶子。加自环后 $\tilde d_0=4$，叶子 $\tilde d=2$。GCN 权重：中心-叶子边 $1/\sqrt{4\times2}=1/\sqrt8\approx0.354$，叶子自环 $1/2=0.5$，中心自环 $1/4=0.25$。中心收到三个叶子的总权重约 $3\times0.354=1.06$，再加自身 0.25，总约 1.31；若不加归一化直接求和，中心收到三个叶子加自身共 4 份，数值尺度是叶子（2 份）的 2 倍。归一化让不同度节点的更新幅度更均衡。`
          },
          pitfall: R`把 $D^{-1/2}AD^{-1/2}$ 和 $D^{-1}A$ 混淆。前者对称，是 GCN 的传播矩阵；后者行和为 1，是随机游走转移矩阵。二者特征值范围不同，直接替换可能让深层网络不稳定。`,
          exercise: {
            q: R`2 节点图一条边，加自环后 $\tilde A=\begin{pmatrix}1&1\\1&1\end{pmatrix}$，$\tilde D=\begin{pmatrix}2&0\\0&2\end{pmatrix}$。求 $\tilde D^{-1/2}\tilde A\tilde D^{-1/2}$。`,
            hint: R`每个元素除以 $\sqrt{\tilde d_i\tilde d_j}$。`,
            answer: R`所有元素除以 $\sqrt{2\times2}=2$，矩阵为 $\begin{pmatrix}1/2&1/2\\1/2&1/2\end{pmatrix}$。`
          }
        },
        {
          id: "ch12-l3", title: "GraphSAGE、GAT 与 GIN",
          question: "同样做邻居聚合，SAGE、GAT、GIN 的设计重点有什么不同？",
          intuition: R`GraphSAGE 面向大规模图，用采样邻居 + 拼接（concat）自己的表示与聚合邻居，使模型能泛化到未见过节点；GAT 用注意力给每个邻居不同权重，权重由中心与邻居特征共同决定；GIN 用 sum 聚合 + MLP，被证明在表达能力上等价于 1-WL，是最常用“最强消息传递”基线。`,
          points: [
            R`GraphSAGE：对每个邻居采样固定数量，聚合后与自身特征拼接，再经线性层/非线性；支持 mean/LSTM/pooling 聚合。`,
            R`GAT：$e_{vu}=\mathrm{LeakyReLU}(a^\top[Wh_v\|Wh_u])$，$\alpha_{vu}=\operatorname{softmax}_u(e_{vu})$，$h_v'=\sigma(\sum_u\alpha_{vu}Wh_u)$；多头注意力拼接/平均。`,
            R`GIN：$h_v^{(k)}=\mathrm{MLP}^{(k)}\big((1+\epsilon^{(k)})h_v^{(k-1)}+\sum_{u\in\mathcal N(v)}h_u^{(k-1)}\big)$；sum 聚合保持多重集信息，MLP 提供单射近似，因此与 1-WL 等价。`
          ],
          formula: R`\text{SAGE: }h_v'=\sigma\big(W\cdot[h_v\ \|\ \operatorname{AGG}\{h_u\}]\big),\qquad \text{GAT: }\alpha_{vu}=\operatorname{softmax}_u\frac{\exp(e_{vu})}{\sum_{w}\exp(e_{vw})}`,
          formulaNote: R`SAGE 的拼接 `+"`‖`"+R` 让自身和邻居信息分开保留；GAT 的注意力权重对所有邻居归一化；GIN 用 sum 而不是 mean，因此能区分“两个相同邻居”和“一个邻居”这样的多重集差异。`,
          example: {
            title: "同一组节点，SAGE、GAT、GIN 各自关注什么",
            body: R`节点 $v$ 有三个邻居，特征 $[1,2,10]$，自身特征 $0$。SAGE（mean 聚合）：邻居平均 $(1+2+10)/3\approx4.33$，与自身拼接成 $[0,4.33]$，模型能看到“自身”和“平均邻居”两部分。GAT：如果注意力由特征决定，特征 10 的邻居可能获得更大权重（例如 0.8），输出约为 $0.1\times1+0.1\times2+0.8\times10=8.3$，突出重要邻居。GIN（sum）：邻居和 $13$，加上自身项（若 $\epsilon=0$ 则仍 13），sum 保留“有 3 个邻居且其中一个是 10”的多重集信息，而 mean 会把它平均成 4.33。`
          },
          pitfall: R`把 GIN 的 sum 换成 mean 后仍声称“与 1-WL 等价”。mean 会把多重集压缩成平均值，两个相同邻居与一个邻居可能得到一样的结果，表达力会下降；GIN 的理论等价性依赖 sum 聚合。`,
          exercise: {
            q: R`邻居特征 $\{1,1\}$ 与 $\{1,2\}$ 的 sum、mean、max 分别是什么？哪种聚合能区分这两组？`,
            hint: R`逐项算。`,
            answer: R`$\{1,1\}$：sum=2，mean=1，max=1；$\{1,2\}$：sum=3，mean=1.5，max=2。三种都能区分这两组；但 $\{1,1\}$ 与 $\{1\}$ 只有 sum 和 max 不同（sum 2 vs 1，max 1 vs 1），mean 都是 1 无法区分，所以 sum 保留多重集信息最完整。`
          }
        },
        {
          id: "ch12-l4", title: "过平滑、过挤压与任务头",
          question: "为什么加深 GNN 反而变差？不同任务该怎样输出？",
          intuition: R`每层消息传递都在把邻居表示平均过来；层数多了，所有节点的表示会趋同，叫做过平滑（over-smoothing），就像反复平均后只剩全图均值。过挤压（over-squashing）则指远处节点信息要挤过很少的边（瓶颈）才能传到一个节点，长程依赖丢失。任务头按任务类型设计：节点分类用节点表示，链路/超边预测用成对/成组打分，图分类用 readout（sum/mean/attention）把节点表示汇总成图向量。`,
          points: [
            R`过平滑：深层后节点表示差异（方差）指数衰减，无法区分节点；缓解：残差连接、跳跃连接（JK-Net）、PairNorm、DropEdge、限制层数（2–4 层常够）。`,
            R`过挤压：与图的瓶颈（割边/小割）和感受野指数增长有关；缓解：图重连、全局节点/虚拟节点、多跳特征、Graph Transformer。`,
            R`任务头：节点分类 softmax；链路预测 $s(u,v)=h_u^\top h_v$（内积或 MLP）；超边预测聚合成员表示；图分类 readout 后接 MLP。`
          ],
          formula: R`h_v^{(l+1)}=\alpha h_v^{(l)}+(1-\alpha)\operatorname{mean}_{u\in\mathcal N(v)}h_u^{(l)},\qquad h_G=\bigoplus_{v\in V}h_v`,
          formulaNote: R`残差/APPNP 式更新中的 $\alpha\in(0,1)$ 保留一部分自身表示，减缓趋同；readout 的 $\bigoplus$ 可选 sum/mean/attention，sum 对图大小敏感，mean 对大小不敏感但可能丢规模信息。`,
          example: {
            title: "反复平均三步就趋同",
            body: R`路径 4 节点初始特征 $[1,0,0,0]$。每步用“自身+邻居平均”（两端只有 2 个项，内部 3 个项）。第 1 步：$[0.5,0.5,0,0]$；第 2 步：$[0.375,0.333,0.333,0.125]$；第 3 步：$[0.333,0.32,0.32,0.167]$……继续下去会趋于全图均值 $0.25$。特征差异在几步内就大幅缩小。这就是过平滑的数值表现。`
          },
          pitfall: R`把 GNN 层数当成“越深越强”。在消息传递 GNN 中，2–4 层往往最好；超过 8 层即使加残差也常退化。需要长程信息时应考虑图重连、全局注意力或层次化池化，而不是盲加层。`,
          exercise: {
            q: R`图分类任务中，readout 用 sum 和 mean 各有什么优缺点？`,
            hint: R`考虑图的大小和节点数变化。`,
            answer: R`sum 保留图规模信息但对节点数敏感（大图读出更大，难与其他图比较）；mean 对节点数不敏感、更稳定，但会丢失规模/节点数信息，小图大图可能读出相同均值。实践中可两者拼接或加 attention readout。`
          }
        }
      ]
    },
    {
      n: 13, id: "ch13", part: "cs", minutes: 95,
      title: "超图神经网络",
      short: "两阶段消息传递、谱传播、模型家族与评测",
      tags: ["HGNN", "超图", "核心"],
      intro: R`超图神经网络（HGNN）把 GNN 的邻居聚合推广到超边：先把顶点消息汇总到超边，再把超边消息发回顶点，称为两阶段消息传递。本章手算两条超边的两阶段平均、谱传播公式，比较 HyperGCN、HNHN、UniGNN、HyperGAT 的设计差异，最后讲超边预测的负采样与评测。`,
      goals: ["手算两阶段超图消息传递", "写出 HGNN 的谱传播矩阵并解释每项归一化", "区分代表 HGNN 变体的思路，会构造超边负样本并计算 Hits@k/MRR"],
      lessons: [
        {
          id: "ch13-l1", title: "两阶段与一阶段超图消息传递",
          question: "超图上的消息怎样从顶点到超边、再从超边回到顶点？",
          intuition: R`一条超边连接多个顶点，不能像普通边那样一对一传消息。两阶段做法：第一步，每个超边收集所有成员顶点的特征并聚合（如平均），得到超边表示；第二步，每个顶点收集它所属的所有超边的表示并聚合，更新自己。这样一条超边成了一个“中转站”，同一条超边内的顶点通过它交换信息。`,
          points: [
            R`两阶段：$m_e=\operatorname{AGG}_{v\in e}(h_v)$（顶点→超边），$h_v'=\operatorname{AGG}_{e\ni v}(m_e)$（超边→顶点），再加线性/非线性/残差。`,
            R`归一化：顶点→超边常按超边大小 $|e|$ 平均；超边→顶点按顶点度 $d_v$ 平均；谱版使用 $D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2}$。`,
            R`一阶段（如 HyperGCN 的简化）：把每条超边压成普通边（选代表/星形），再用普通 GNN；计算简单但可能丢高阶信息。`
          ],
          formula: R`m_e=\frac{1}{|e|}\sum_{v\in e}h_v,\qquad h_v'=\frac{1}{d_v}\sum_{e\ni v}m_e,\qquad X'=\sigma\big(D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2}X\Theta\big)`,
          formulaNote: R`$H$ 把顶点特征汇总到超边（$H^\top X$ 得每个超边的和），$H^\top$ 把超边特征发回顶点（$H M$）；$D_e^{-1}$ 按超边大小归一化，$D_v^{-1/2}$ 两侧做对称归一化控制尺度。`,
          example: {
            title: "两条超边的两阶段平均",
            body: R`顶点 1,2,3,4 的标量特征 $[1,2,3,4]$，超边 $e_1=\{1,2,3\}$、$e_2=\{2,3,4\}$。第一阶段：$m_{e_1}=(1+2+3)/3=2$，$m_{e_2}=(2+3+4)/3=3$。第二阶段按顶点所属超边平均：顶点 1 只属于 $e_1$，$h_1'=2$；顶点 2、3 属于两条，$h_2'=h_3'=(2+3)/2=2.5$；顶点 4 只属于 $e_2$，$h_4'=3$。一轮后特征从 $[1,2,3,4]$ 变成 $[2,2.5,2.5,3]$，超边内成员被拉近。`
          },
          pitfall: R`只用 $HH^\top$ 做一次矩阵乘而不做两阶段归一化。$HH^\top$ 的对角元是顶点度，会导致高度顶点自权重过大；直接 $HH^\top X$ 相当于把“共同超边数”当权重，数值尺度随度增长，深层很容易爆炸。`,
          exercise: {
            q: R`顶点特征 $[2,4,6]$，只有一条超边 $e=\{1,2,3\}$。做一轮两阶段平均后各顶点的新特征是多少？`,
            hint: R`先算超边平均，再把同一个超边值发回每个顶点。`,
            answer: R`$m_e=(2+4+6)/3=4$；三个顶点的新特征都是 $4$（如果只做一步无残差，会立刻同化）。`
          }
        },
        {
          id: "ch13-l2", title: "谱解释与单条超边的数值",
          question: "HGNN 的传播矩阵对应超图上的什么算子？",
          intuition: R`Zhou 的超图拉普拉斯 $\mathcal L=I-D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2}$ 可以看成超图上的“归一化拉普拉斯”。HGNN 的一层传播 $X'=\sigma(D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2}X\Theta)$ 相当于先做一步谱平滑（乘 $I-\mathcal L/2$ 之类的传播算子再乘参数），因此和 GCN 一样是低通滤波。取 $W=I$ 时，单条超边的传播矩阵能直接手算。`,
          points: [
            R`传播算子 $P=D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2}$；$W=\operatorname{diag}(w_e)$ 可学习或固定，$W=I$ 时为无权。`,
            R`$P$ 对称，特征值在 $[0,1]$（无自环时）；加上残差/自环可调整谱范围。`,
            R`与普通图 GCN 对比：普通图 $P=D^{-1/2}AD^{-1/2}$ 是点对点传播；超图 $P$ 通过 $H,H^\top$ 两步完成“顶点→超边→顶点”。`
          ],
          formula: R`P=D_v^{-1/2}HWD_e^{-1}H^\top D_v^{-1/2},\qquad X^{(l+1)}=\sigma(PX^{(l)}\Theta^{(l)})`,
          formulaNote: R`$P$ 的第 $(u,v)$ 个元素是 $\sum_{e\ni u,v}\frac{w_e}{\sqrt{d_ud_v}\,\delta_e}$：两个顶点共享的超边越多、超边越小，传播权重越大；没有共同超边的两个顶点之间为 0。`,
          example: {
            title: "一条 2-超边的传播矩阵",
            body: R`顶点 1,2，只有一条超边 $e=\{1,2\}$，$W=I$。$d_1=d_2=1$，$\delta_e=2$。$H=\begin{pmatrix}1\\1\end{pmatrix}$，$D_v=I$，$D_e=[2]$，所以 $P=H D_e^{-1}H^\top=\frac12\begin{pmatrix}1&1\\1&1\end{pmatrix}$。特征值为 1 和 0：特征向量 $(1,1)$ 被保留（全图平均/常数模式），$(1,-1)$ 被压成 0（差异模式被这一步滤掉）。`
          },
          pitfall: R`把 $P$ 的特征值范围当成和普通图 $D^{-1/2}AD^{-1/2}$ 完全相同。无自环、无权时超图 $P$ 是投影型传播，特征值在 $[0,1]$；加自环或权重后范围会变。做多层传播时要注意归一化，否则可能过平滑更快。`,
          exercise: {
            q: R`超图只有一条超边 $\{1,2,3\}$，$W=I$。写出 $P$ 并说明它作用在任意向量 $x$ 上得到什么。`,
            hint: R`$d_v=1$，$\delta_e=3$，$H$ 是三行一列全 1。`,
            answer: R`$P=\frac13\mathbf 1\mathbf 1^\top$；作用在 $x$ 上得到每个分量都等于 $(x_1+x_2+x_3)/3$ 的向量，即所有顶点取同一均值，差异被完全抹去。`
          }
        },
        {
          id: "ch13-l3", title: "HyperGCN、HNHN、UniGNN 与 HyperGAT",
          question: "不同 HGNN 变体各自想解决什么缺陷？",
          intuition: R`HGNN 的基本两阶段平均很简洁，但超边大小差异大时会被大超边主导，且不同任务需要的非线性/注意力不同。HyperGCN 把超边压成普通图并利用谱性质；HNHN 用可学习的超边/顶点激活控制信息流；UniGNN 把超图展开成二部图统一消息传递；HyperGAT 在超边和顶点两个方向都用注意力，能关注更重要的成员。`,
          points: [
            R`HyperGCN：对每条超边构造一个“中介”表示，把超图转成普通图后用 GCN；避免团展开的 $O(\sum|e|^2)$ 边爆炸，但压缩方式可能丢对称性/信息。`,
            R`HNHN：使用超边和顶点的非线性激活函数（含可学习参数）调节两阶段消息强度，处理不同大小超边和异配。`,
            R`UniGNN：把超图展开为二部图（顶点节点+超边节点），统一用消息传递框架；HyperGAT：在两阶段用 attention 代替平均，分别学习成员重要性和超边重要性。`
          ],
          formula: R`\text{HyperGAT: }\alpha_{ve}=\operatorname{softmax}_{v\in e}\big(a^\top[Wh_v\|Wm_e]\big),\qquad m_e'=\sum_{v\in e}\alpha_{ve}Wh_v`,
          formulaNote: R`HyperGAT 的注意力让模型在大超边中突出关键成员，而不是被所有成员平均；反向顶点聚合也可用注意力。具体实现会加入多头、残差、LayerNorm 等。`,
          example: {
            title: "把一条 4-超边压成星形丢掉了什么",
            body: R`一条 4-超边 $\{1,2,3,4\}$。星形/中介压缩可能选一个代表节点（如 1）连 2、3、4，或加一个中介节点 $e$ 连四个顶点。前者把 1 放在中心，如果边内成员本该完全对称，这个选择就人为打破了对称性：节点 1 获得与 2、3、4 不同的位置；后者保留对称但增加节点数。HyperGCN 类方法需要谨慎选择中介，UniGNN 的二部图展开则不破坏成员对称性（但仍需处理超边节点特征）。`
          },
          pitfall: R`以为“超图模型越复杂一定越好”。在小数据集上，简单两阶段 HGNN 往往与复杂变体持平；差异主要来自归一化、特征、训练技巧。论文至少应与 HGNN、HyperGCN、HNHN 等强基线在相同划分下比较。`,
          exercise: {
            q: R`UniGNN 的二部图展开后，顶点节点和超边节点各是什么角色？消息传递一次会经过几跳？`,
            hint: R`顶点—超边—顶点。`,
            answer: R`顶点节点保留原顶点特征，超边节点表示一条超边（初始可由成员聚合或学习）；消息传递一次从顶点到超边（一跳）再到顶点（第二跳），完成一次两阶段聚合。`
          }
        },
        {
          id: "ch13-l4", title: "训练与评测：超边预测与负采样",
          question: "怎样训练和评估“预测两个节点之间是否有边/一条超边是否存在”？",
          intuition: R`链路预测/超边预测是自监督任务：从图中取正样本（真实存在的边或超边），再用损坏方式构造负样本（替换部分顶点、随机组合），训练模型让正样本得分高于负样本。评测用 Hits@k（正确样本进前 k 名的比例）、MRR（正确样本排名倒数的平均）等排序指标。关键是负采样不能泄漏，也不能只采“太容易”的负样本。`,
          points: [
            R`负采样：对一条超边随机替换一个或多个顶点；确保负样本不是图中真实存在的超边；训练/验证/测试的负样本分开生成。`,
            R`链路预测指标：Hits@k、MRR、AUC；节点分类：Accuracy、Macro-F1；超边分类：Micro/Macro-F1。`,
            R`训练技巧：BCE/InfoNCE 损失、正负样本比例、温度、按超边大小分层评测；划分时防止测试超边里的顶点/边泄漏到训练消息传递中。`
          ],
          formula: R`\text{Hits@}k=\frac1{|Q|}\sum_{q\in Q}\mathbf 1[\operatorname{rank}(q)\le k],\qquad \text{MRR}=\frac1{|Q|}\sum_{q\in Q}\frac1{\operatorname{rank}(q)}`,
          formulaNote: R`$Q$ 是查询集合（正样本）；rank 是正样本在“候选正+负样本”中的位置（越小越好）。Hits@10 高但 MRR 低，说明正样本虽然常在前 10，但排名靠后。`,
          example: {
            title: "给一条 3-超边构造负样本",
            body: R`正超边 $e=\{1,2,3\}$。损坏一个顶点：保留 1、2，把 3 替换成随机顶点 5，得负超边 $\{1,2,5\}$；若图里没有这条超边，就是有效负样本。若替换成 4 而 $\{1,2,4\}$ 恰好是真实超边，就必须丢弃或重采。评测排序：给测试正超边 $e$ 和若干负超边打分，把正超边按分数从高到低排名第 2，则 Hits@1=0、Hits@3=1，MRR 贡献 $1/2=0.5$。`
          },
          pitfall: R`负采样时替换后产生真实超边（假负例），或训练和测试用同一批负样本。假负例会教模型把真实边判负；测试集重用训练负样本会让结果虚高。应检查负样本不存在于图中，并在划分后独立生成。`,
          exercise: {
            q: R`某测试集有 4 条正超边，排名分别为 1、2、3、10。求 Hits@3 和 MRR。`,
            hint: R`Hits@3 数排名 ≤3 的个数；MRR 是倒数的平均。`,
            answer: R`Hits@3 $=3/4=0.75$；MRR $=\frac14(1+\frac12+\frac13+\frac1{10})=\frac14\times1.933\approx0.483$。`
          }
        }
      ]
    },
    {
      n: 14, id: "ch14", part: "cs", minutes: 80,
      title: "Transformer 与图/超图 Transformer",
      short: "注意力、位置编码、tokenization 与 O(n²) 瓶颈",
      tags: ["Transformer", "注意力", "图 Transformer"],
      intro: R`Transformer 可以看成“每个 token 对序列中所有 token 做一次带权平均”，权重由 Query-Key 相似度决定。它天然适合处理长程依赖，但缺少图结构先验。图 Transformer 通过三种 tokenization、位置编码和结构偏置把图结构注入注意力；超图 Transformer 进一步用共同超边数等偏置。本章还会算清 $O(n^2)$ 注意力在大图上的显存瓶颈。`,
      goals: ["写出缩放点积注意力并手算三个 token 的加权平均", "解释位置编码、残差、LayerNorm 和多头的作用", "比较三种图 tokenization 方案，估算 n=10^4 的注意力显存"],
      lessons: [
        {
          id: "ch14-l1", title: "从 Attention 到 Self-Attention",
          question: "Query、Key、Value 是什么？注意力怎样做加权平均？",
          intuition: R`把每个 token 的特征经三个线性变换得到 Query（我在找什么）、Key（我能提供什么）、Value（我实际携带的内容）。用 Query 与所有 Key 的点积衡量相关性，除以 $\sqrt{d_k}$ 防止数值过大，再经 Softmax 变成权重，对所有 Value 加权求和。Self-attention 就是 Q、K、V 都来自同一组 token。`,
          points: [
            R`缩放点积：$\mathrm{Attention}(Q,K,V)=\operatorname{softmax}\left(\dfrac{QK^\top}{\sqrt{d_k}}\right)V$。`,
            R`缩放 $\sqrt{d_k}$：点积方差随维度增大，除以 $\sqrt{d_k}$ 让 logits 保持在合理范围，避免 softmax 饱和。`,
            R`复杂度：$n$ 个 token，注意力矩阵 $n\times n$，时间和显存 $O(n^2d)$；对长序列/大图是主要瓶颈。`
          ],
          formula: R`\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`,
          formulaNote: R`权重矩阵每一行是对一个 query 在所有 key 上的分布，行和为 1；输出每个 token 都是所有 value 的凸组合。`,
          example: {
            title: "三个 token 的加权平均",
            body: R`三个 token，假设相似度得分（已缩放）为 $s=[2,1,0]$，Value 向量简化为标量 $[10,20,30]$。Softmax：$e^2\approx7.39$，$e^1\approx2.72$，$e^0=1$，和 11.11，权重约 $[0.665,0.245,0.090]$。输出 $=0.665\times10+0.245\times20+0.090\times30=6.65+4.90+2.70=14.25$。第一个 token 对第一个 value 关注最多，但并非只看它。`
          },
          pitfall: R`把注意力权重直接当成“解释重要性”的因果依据。注意力权重高只表示该 head 在当前层的加权大，不等于模型决策原因；多头、多层叠加后解释更复杂。`,
          exercise: {
            q: R`得分 $[0,0]$ 经 softmax 后的权重是多少？Value 为 $[4,8]$，输出是多少？`,
            hint: R`两个得分相同，权重各 $1/2$。`,
            answer: R`权重 $[0.5,0.5]$；输出 $0.5\times4+0.5\times8=6$。`
          }
        },
        {
          id: "ch14-l2", title: "多头、残差、LayerNorm 与位置编码",
          question: "为什么 Transformer 需要多头、残差、LayerNorm 和位置编码？",
          intuition: R`多头注意力把表示分成 $h$ 个子空间，每个头独立算注意力再拼接，能同时关注不同关系（邻居、同社区、语法等）。残差连接 $x+\operatorname{SubLayer}(x)$ 让深层网络容易训练、梯度直通；LayerNorm 对每个 token 的特征做归一化稳定分布。自注意力对 token 顺序完全不敏感，必须加位置编码才能区分“谁在前谁在后”。`,
          points: [
            R`Multi-Head：$\operatorname{head}_i=\mathrm{Attention}(QW_i^Q,KW_i^K,VW_i^V)$，输出拼接后线性变换；不同头可学到不同模式。`,
            R`残差 + LayerNorm：$x'=\mathrm{LN}(x+\mathrm{Attention}(x))$，$x''=\mathrm{LN}(x'+F(x'))$（Pre-LN 变体把 LN 放前面更稳定）。`,
            R`位置编码：正弦/余弦固定编码、可学习绝对编码、相对位置/RoPE；图没有线性顺序，图 Transformer 常用结构编码（拉普拉斯特征向量、随机游走距离）替代或补充。`
          ],
          formula: R`\mathrm{LN}(x)=\gamma\odot\frac{x-\mu}{\sqrt{\sigma^2+\epsilon}}+\beta,\qquad \mathrm{PE}(pos,2i)=\sin\left(\frac{pos}{10000^{2i/d}}\right)`,
          formulaNote: R`LayerNorm 对单个 token 的特征维度求均值 $\mu$ 和方差 $\sigma^2$，再学习缩放 $\gamma$ 和偏移 $\beta$；位置编码的每个维度是不同频率的正弦/余弦，使不同位置有可区分的模式。`,
          example: {
            title: "没有位置编码，模型分不清 token 顺序",
            body: R`句子“猫追狗”和“狗追猫”包含相同的三个 token，只是顺序不同。自注意力对集合做加权平均，若没有位置编码，把输入顺序置换后，每个 token 收到的注意力权重只是跟着置换，模型无法判断谁在前。加入位置编码后，每个位置的向量不同，“猫在第 1 位”和“猫在第 3 位”的表示不同，顺序信息才被保留。`
          },
          pitfall: R`给图 Transformer 加“按节点编号的位置编码”。节点编号是任意的，模型会记住编号而不是结构；图位置编码必须来自结构且在同构下一致（如拉普拉斯特征向量需注意符号/特征值重数，或使用随机游走结构编码）。`,
          exercise: {
            q: R`多头注意力有 8 个头，每个头维度 64，输入维度 512。拼接后的维度是多少？若加输出投影，投影矩阵形状是什么？`,
            hint: R`拼接 8 个 64 维。`,
            answer: R`拼接维度 $8\times64=512$；输出投影矩阵形状 $512\times512$。`
          }
        },
        {
          id: "ch14-l3", title: "Graph Transformer：tokenization 与结构偏差",
          question: "图没有序列顺序，怎样把图变成 Transformer 能吃的 token 序列？",
          intuition: R`Graph Transformer 的第一件事是 tokenization：把什么当作 token。常见三种：节点作为 token（最常用，邻接/距离作为注意力偏置）；边作为 token（适合链路预测、分子）；子图/元路径作为 token（适合层次化结构）。第二件事是结构编码：把节点距离、最短路径、共同邻居、拉普拉斯特征向量等作为注意力偏置或额外特征，弥补自注意力没有图结构先验的缺陷。`,
          points: [
            R`节点 tokenization：每个节点一个初始向量（特征+结构编码），注意力矩阵加结构偏置 $B_{ij}$（如 $-\lambda\cdot$ 最短路径距离或邻接掩码）。`,
            R`边 tokenization：每条边/超边一个 token，与端点交互；适合边级预测，但边数大时 token 数爆炸。`,
            R`结构编码：绝对（拉普拉斯特征向量）、相对（最短路径/随机游走 landing probabilities）、图距离；注意同构一致性和 $O(n^2)$ 成本。`
          ],
          formula: R`\operatorname{Attn}_{ij}=\operatorname{softmax}_j\left(\frac{q_i^\top k_j}{\sqrt{d_k}}+b_{ij}\right),\qquad h_i'=\sum_j\operatorname{Attn}_{ij}v_j`,
          formulaNote: R`$b_{ij}$ 是由图结构计算的偏置，例如 $b_{ij}=-\gamma\,d_{\mathrm{sp}}(i,j)$ 或可学习的边类型偏置；它让注意力在相同特征下更偏向结构相近/相连的 token。`,
          example: {
            title: "同一张图的三种 token 化",
            body: R`图有 4 个节点、边 $12,23,34$。节点 token 化：4 个 token，每个节点一个向量，结构偏置用最短路距离（相邻为 1、隔一个为 2）。边 token 化：3 条边作为 3 个 token，每条边携带两端特征；预测某条边是否存在时可直接读边 token，但节点分类需要再把边信息聚合回节点。子图 token 化：把每个节点的 1-跳邻域（或一个社区）当作 token，适合图级任务但 token 内部细节被压缩。`
          },
          pitfall: R`以为“用了 Transformer 就一定比 GNN 强”。在节点数少、结构局部性强的同配图上，GNN 的归纳偏置往往更样本高效；Graph Transformer 需要大量数据/预训练，且 $O(n^2)$ 注意力在大图上不可行。`,
          exercise: {
            q: R`一张图有 $n=500$ 个节点，用节点 tokenization 做全注意力，注意力矩阵有多少个元素？若每个元素 fp32，占多少 MB？`,
            hint: R`矩阵 $n\times n$，每个 4 字节。`,
            answer: R`$500^2=250{,}000$ 个元素，约 $250000\times4=1{,}000{,}000$ 字节 $\approx0.95$ MB（单头单层；多头/多层要乘倍）。`
          }
        },
        {
          id: "ch14-l4", title: "超图 Transformer 与可扩展性",
          question: "超图 attention 怎样利用“共同超边”？大图上的 $O(n^2)$ 怎么办？",
          intuition: R`超图 Transformer（如 HGraphormer）把节点作为 token，同时在注意力里加入“两个顶点共同属于多少条超边”的结构偏置：共同超边越多，注意力越倾向于在它们之间分配；还可以用超边作为额外 token 或两阶段注意力。可扩展性是核心问题：$n$ 个 token 的全注意力需要 $n^2$ 矩阵，$n=10^4$ 时就是 $10^8$ 个元素（fp32 约 0.4 GB，单头单层），多头多层直接爆显存；因此常采用稀疏注意力（只在邻居/共同超边内算）、线性注意力、分块/采样或层次化 pooling。`,
          points: [
            R`结构偏置：$b_{ij}=f(\#\{e:i,j\in e\},\ |e|,\ d_i,d_j)$，可学习或固定；共同超边多表示结构更相关。`,
            R`稀疏/局部注意力：只在同一超边内或 1–2 跳邻域内计算注意力，复杂度降到 $O(\sum_e|e|^2)$ 或 $O(n\cdot k)$。`,
            R`层次化：先做超边池化得到超边 token，再做节点-超边联合注意力；大图用 minibatch 采样子超图训练。`
          ],
          formula: R`b_{ij}=\phi\big(c_{ij}\big),\qquad c_{ij}=|\{e\in E:i\in e,\ j\in e\}|`,
          formulaNote: R`$c_{ij}$ 是共同超边数，可由 $HH^\top$ 非对角元得到；$\phi$ 可以是线性投影、可学习 embedding 或分箱查表。`,
          example: {
            title: "用“共同超边数”做顶点对偏置",
            body: R`超边 $e_1=\{1,2,3\}$、$e_2=\{1,2,4\}$。$c_{12}=2$（1、2 同属两条超边），$c_{13}=c_{14}=c_{23}=c_{24}=1$，$c_{34}=0$。若偏置 $b_{ij}=0.5\,c_{ij}$，则节点 1 对节点 2 的注意力 logit 比节点 3 高 0.5，在特征相同的情况下会分更多注意力给 2。若再用 $|e|$ 加权（小超边更具体），共同出现在小超边里的关系会被加强。`
          },
          pitfall: R`在大超图上直接套全注意力。$n=10^4$、8 头、4 层的注意力矩阵若每层都保存，显存需求可达几十 GB；必须用稀疏化/分块/采样，或退回两阶段 HGNN。`,
          exercise: {
            q: R`$n=10^4$，单头单层注意力矩阵 fp32 占多少 GB（按 $10^9$ 字节 = 1 GB）？$n=10^5$ 时呢？`,
            hint: R`$n^2\times4$ 字节。`,
            answer: R`$n=10^4$：$10^8\times4=4\times10^8$ 字节 $=0.4$ GB；$n=10^5$：$10^{10}\times4=4\times10^{10}$ 字节 $=40$ GB（单头单层，还没算多头和多层）。`
          }
        }
      ]
    },
    {
      n: 15, id: "ch15", part: "cs", minutes: 80,
      title: "预训练、微调、提示与上下文学习",
      short: "自监督目标、LoRA、Graph Prompt、ICL 与 LLM+Graph",
      tags: ["预训练", "适配", "LLM"],
      intro: R`基础模型的力量来自“预训练 + 适配”：先在大规模无标签图上用自监督目标学习通用表示，再用少量标签微调、提示或上下文示例迁移到下游任务。本章比较 GAE/掩码/对比三类预训练目标，手算 LoRA 参数量，解释 Graph Prompt 与图上下文学习，最后梳理 LLM+Graph 的三条路线。`,
      goals: ["区分 GAE、掩码自编码、对比学习三种预训练目标", "计算 LoRA 的可训练参数量并解释它为何省显存", "解释 Graph Prompt 的三种形式和图上下文学习的基本流程"],
      lessons: [
        {
          id: "ch15-l1", title: "自监督预训练目标",
          question: "没有标签时，图基础模型到底在学什么？",
          intuition: R`自监督学习从数据本身构造监督信号。GAE 用邻接矩阵重构：给定节点表示，预测两点是否有边；掩码自编码（GraphMAE）随机遮住部分节点特征，让模型从邻居恢复；对比学习（GraphCL/GRACE）把同一图的不同增强视图作为正样本、其他节点/图为负样本，用 InfoNCE 拉近正样本、推远负样本。`,
          points: [
            R`GAE：编码器输出 $Z$，解码器 $\hat A=\sigma(ZZ^\top)$，损失是带掩码的 BCE/BCEWithLogits，通常只监督正边和采样的负边。`,
            R`掩码自编码：随机选节点子集 $\mathcal M$ 遮住特征（或替换为 mask token），解码器重建原特征，损失只算被遮住节点（MSE/余弦）。`,
            R`对比：对图做增强（节点丢弃、边扰动、特征掩码）得两个视图，InfoNCE 分母包含正样本和负样本；图级对比以整图为一个样本，节点级对比以节点/子图为正样本。`
          ],
          formula: R`\mathcal L_{\mathrm{GAE}}=-\sum_{(u,v)\in E^+}\log\sigma(z_u^\top z_v)-\sum_{(u,v)\in E^-}\log\big(1-\sigma(z_u^\top z_v)\big)`,
          formulaNote: R`GAE 的重构损失只看被选中的正边和负边，不计算整个 $n\times n$ 矩阵；负边通常随机采样，比例是超参数。`,
          example: {
            title: "一条边上的自监督损失",
            body: R`设节点表示 $z_u=(1,0)$、$z_v=(0.8,0.6)$。正边得分 $s=z_u^\top z_v=0.8$，$\sigma(0.8)\approx0.690$，正边损失 $-\log0.690\approx0.371$。若另采一个负边 $(u,w)$，$z_w=(0,1)$，得分 $0$，$\sigma(0)=0.5$，负边损失 $-\log(1-0.5)=\log2\approx0.693$。总损失约 1.064。训练会让 $z_u,z_v$ 更接近（得分更大），让 $z_u,z_w$ 更远。`
          },
          pitfall: R`对比学习里误把同一条边的两个端点都当负样本。正样本定义要明确：同一节点的两个增强视图为正，其他节点为负；若 batch 内出现同一节点的重复样本，需去重或小心处理，否则会把正样本当负样本。`,
          exercise: {
            q: R`正边得分 $s=1$，负边得分 $s'=-1$。用上面的 sigmoid BCE 公式，算正负边损失。`,
            hint: R`$\sigma(1)\approx0.731$，$\sigma(-1)\approx0.269$。`,
            answer: R`正边损失 $-\log0.731\approx0.313$；负边损失 $-\log(1-0.269)=-\log0.731\approx0.313$；总约 0.626。`
          }
        },
        {
          id: "ch15-l2", title: "微调与参数高效微调（LoRA）",
          question: "全量微调太贵，LoRA 怎样只训练很少的参数？",
          intuition: R`全量微调更新预训练模型的全部参数，显存要存梯度、优化器状态，动辄几十 GB。LoRA（Low-Rank Adaptation）冻结原权重 $W_0$，只学习一个低秩更新 $\Delta W=BA$，其中 $B\in\mathbb R^{d\times r}$、$A\in\mathbb R^{r\times k}$，$r\ll\min(d,k)$。前向变成 $W_0x+BAx$。这样可训练参数从 $dk$ 降到 $r(d+k)$，通常只有千分之几。`,
          points: [
            R`LoRA：$W=W_0+\frac{\alpha}{r}BA$；$A$ 随机初始化、$B$ 初始化为 0，使训练开始时 $\Delta W=0$。`,
            R`参数量：全量 $dk$，LoRA $r(d+k)$；$d=k=768,r=8$ 时从 589,824 降到 12,288（约 2.1%）。`,
            R`优点：冻结主干省显存、可合并回原权重（推理无额外延迟）、多个任务可共享主干存不同 LoRA；缺点是低秩假设可能不适合需要大幅改变表示的任务。`
          ],
          formula: R`W=W_0+\frac{\alpha}{r}BA,\qquad \#\text{params}_{\mathrm{LoRA}}=r(d+k)`,
          formulaNote: R`$\alpha$ 是缩放系数，常取 $r$ 或 $2r$；$\frac{\alpha}{r}$ 让不同秩的更新尺度可比。`+"`B`"+R` 和 `+"`A`"+R` 的形状分别为 $(d,r)$ 和 $(r,k)$，乘起来是 $(d,k)$，与 $W_0$ 同形状。`,
          example: {
            title: "LoRA 的参数量为什么能降两个数量级",
            body: R`一个大矩阵 $100\times100$（$d=k=100$）全量参数 10,000。取秩 $r=2$，LoRA 参数 $2\times(100+100)=400$，只有 4%。若 $d=k=768$、$r=8$：全量 589,824，LoRA $8\times1536=12,288$，约 2.1%。训练时主干 $W_0$ 不需要梯度和优化器状态，只有 $A,B$ 需要，所以显存大幅下降。`
          },
          pitfall: R`把 LoRA 的秩设得越大越好。增大 $r$ 会增加参数和过拟合风险；很多任务 $r=4$ 或 $8$ 已足够。另外合并权重 $W_0+\frac{\alpha}{r}BA$ 后若要切换不同任务，需保存/恢复原权重或使用多适配器。`,
          exercise: {
            q: R`矩阵 $d=512,k=512$，LoRA 秩 $r=16$。全量参数量、LoRA 参数量、占比各是多少？`,
            hint: R`全量 $dk$；LoRA $r(d+k)$。`,
            answer: R`全量 $512^2=262{,}144$；LoRA $16\times1024=16{,}384$；占比 $16384/262144=6.25\%$。`
          }
        },
        {
          id: "ch15-l3", title: "Graph Prompt Learning 与图上下文学习",
          question: "不更新（或只更新极少）主干参数，怎样让预训练模型适配新任务？",
          intuition: R`Prompt 的思想是把任务信息编码进输入，而不是改模型权重。图 prompt 常见三种：特征 prompt（给节点特征加可学习向量）、子图 prompt（在输入图中加入任务相关的子图/token）、token 对 prompt（给节点对/边加提示 token，用于链路预测）。图上下文学习（ICL）则连 prompt 都不优化：在上下文里给几个带标签的示例图/节点，让模型在前向时“照例子”做预测。`,
          points: [
            R`特征/向量 prompt（如 GPF）：给节点特征加一个可学习向量 $p$，冻结 GNN，只训练 $p$ 和任务头。`,
            R`子图 prompt：把任务相关的子图/虚拟节点拼到输入图；token 对 prompt（如 GPPT）：把节点表示与任务 token 配对，转成链路预测形式。`,
            R`图上下文学习（如 GILT）：从支持集选若干带标签示例，组成上下文，模型不更新参数；关键是示例选择、顺序和上下文长度。`
          ],
          formula: R`x_v^{\mathrm{prompt}}=x_v+p,\qquad \hat y=f_{\theta}(G,\{(x_i,y_i)\}_{i=1}^{k})`,
          formulaNote: R`第一式是特征 prompt：可学习向量 $p$ 与每个节点特征相加（或拼接）；第二式是上下文学习：模型以 $k$ 个示例为条件预测新样本，参数 $\theta$ 不变。`,
          example: {
            title: "GPF 的一个向量如何改变节点特征",
            body: R`节点原特征 $x_v=(0.2,0.8)$，学习到的 prompt 向量 $p=(0.5,-0.1)$，则新特征 $x_v+p=(0.7,0.7)$。如果冻结的 GNN 对第一维更敏感，这个 prompt 把两类节点推向不同的决策区域；训练只更新 $p$（2 维）和分类头，而不动 GNN 的几十万参数。`
          },
          pitfall: R`把 prompt 当成“改标签”。Prompt 改变的是输入条件/特征，不改变标签定义；另外特征 prompt 的可学习向量对所有节点相同，如果任务需要节点特异的信息，单向量可能不够，需要 token 对或其他形式。`,
          exercise: {
            q: R`特征 prompt 的向量 $p$ 维度是 32，冻结 GNN 参数量 100 万，任务头 32×3。只训练 $p$ 和任务头，可训练参数量是多少？`,
            hint: R`$p$ 32 个，任务头 $32\times3$ 个权重（加 3 个偏置）。`,
            answer: R`$32+96+3=131$ 个参数（若任务头不计偏置则 128 个），不到全量的 0.02%。`
          }
        },
        {
          id: "ch15-l4", title: "LLM + Graph：三条路线",
          question: "大语言模型和图/超图怎样结合？各有什么优缺点？",
          intuition: R`三条常见路线。第一条 LLM-Enhanced GNN：用 LLM 把节点文本编码成向量（或生成节点描述），喂给 GNN；结构仍由 GNN 处理，文本语义由 LLM 提供。第二条 GNN-Enhanced LLM：用 GNN 把图结构压缩成 token/文本（邻居摘要、子图描述），让 LLM 在上下文中推理。第三条 LLM-as-encoder/decoder 的统一模型：把图序列化成 token 序列直接微调/提示 LLM。选择取决于数据有没有文本、图规模、算力与是否需要解释性。`,
          points: [
            R`LLM→GNN：离线缓存 LLM 文本 embedding（避免每 epoch 重跑），与结构特征拼接/对齐；优点是语义强，缺点是 LLM 特征维度高、可能有噪声且成本高。`,
            R`GNN→LLM：用 GNN 学结构表示，再投影到 LLM 的 token 空间（如 GraphGPT 的图 token 对齐）或把子图转成文本；优点是保留结构，缺点是对齐难、长图超上下文。`,
            R`统一模型/上下文：把图/超图 token 化后与文本一起输入 Transformer；数据量、tokenization 和位置编码是核心难点。`
          ],
          formula: R`h_v^{\mathrm{fused}}=\operatorname{MLP}\big([\,h_v^{\mathrm{GNN}}\ \|\ h_v^{\mathrm{LLM}}\,]\big),\qquad \mathcal L_{\mathrm{align}}=\|g(h^{\mathrm{GNN}})-h^{\mathrm{LLM}}\|_2^2`,
          formulaNote: R`拼接融合是最简单做法；也可以用对比损失把 GNN 表示与 LLM 文本表示对齐到同一空间，使结构语义相互补充。`,
          example: {
            title: "一个文本属性超图该走哪条路线",
            body: R`假设你有 10 万节点的论文超图（节点是论文摘要，超边是共同作者/共同关键词），要做节点分类和跨域迁移。若算力有限、文本已有预训练 embedding：走 LLM→GNN，一次性编码摘要并缓存，用 HGNN 处理超边结构，最实际。若任务需要解释推荐理由：走 GNN→LLM，把目标节点的邻居/超边摘要成文本让 LLM 生成解释。若论文要探索统一基础模型且有大量图文对：走统一 token 化路线，但需要处理 10 万节点的上下文长度问题。`
          },
          pitfall: R`在每个训练 epoch 重新调用 LLM 编码所有节点文本。这会让训练时间爆炸、成本极高；正确做法是离线编码一次、缓存到磁盘，训练 GNN 时只读取向量（必要时缓存不同层的文本摘要）。`,
          exercise: {
            q: R`某数据集 100 万节点，每个节点文本编码一次需 0.005 秒，若每个 epoch 都重新编码 100 个 epoch，共需多少时间？离线编码一次呢？`,
            hint: R`100 万 × 0.005 秒 = 5000 秒每次。`,
            answer: R`一次编码 $10^6\times0.005=5000$ 秒 $\approx1.39$ 小时；100 个 epoch 重复编码约 139 小时；离线缓存只需约 1.39 小时，节省约 100 倍。`
          }
        }
      ]
    },
    {
      n: 16, id: "ch16", part: "cs", minutes: 90,
      title: "GFM 与 HFM：架构、模型与思想",
      short: "GFM 定义、分类、代表模型、Hyper-FM/HYPER/DMCL",
      tags: ["基础模型", "GFM", "HFM"],
      intro: R`前面各章分别讲了图、超图、GNN/HGNN、Transformer 和预训练。这一章把它们拼成“基础模型”：什么是图基础模型（GFM）？它要跨什么范围泛化？三模块（骨干、预训练、适配）如何配合？然后重点读三个超图基础模型：Hyper-FM（多域预训练+域多样性）、HYPER（知识超图位置对编码+关系图）、DMCL-HFM（节点/超边双掩码对比）。`,
      goals: ["用自己的话定义 GFM 并解释三范围、两路线、五家族", "说出 Hyper-FM 的数据与训练设计，以及域多样性缩放律的直觉", "解释 HYPER 的位置对编码、关系图与 DMCL 的双掩码对比损失"],
      lessons: [
        {
          id: "ch16-l1", title: "什么是图基础模型",
          question: "一个模型要满足什么条件，才配叫“图基础模型”？",
          intuition: R`普通 GNN 通常在一个数据集上训练、在一个任务上测试；图基础模型（GFM）先在大规模、多图/多域数据上预训练，再通过微调、提示或上下文学习适配到多种下游图任务。它追求的是跨图、跨任务、甚至跨领域的泛化能力，而不是单数据集刷点。评价 GFM 要看预训练数据规模与多样性、适配方式和 OOD 迁移，而不仅是同域准确率。`,
          points: [
            R`三模块：骨干架构（GNN/Transformer/混合）、预训练策略（重构/对比/生成）、适配机制（微调/LoRA/prompt/ICL）。`,
            R`泛化范围：跨任务（节点/边/图级）、跨图（不同规模/结构）、跨领域（引文/电商/电影等）。`,
            R`与“多任务 GNN”的区别：GFM 的预训练数据来自多个图/域，目标是学到可迁移的通用表示；很多工作会报告零样本/少样本迁移与缩放律。`
          ],
          formula: R`\text{GFM}=\big(\text{Backbone},\ \text{Pretraining objective},\ \text{Adaptation}\big),\qquad \theta^*=\arg\min_\theta\sum_{d}\lambda_d\mathcal L_{\mathrm{pre}}(\theta;\mathcal D_d)`,
          formulaNote: R`预训练在多个图/域 $\mathcal D_d$ 上联合优化（可用域权重 $\lambda_d$）；下游适配只更新少量参数或直接提示。`,
          example: {
            title: "一个模型打三份工 vs 三个模型各打一份工",
            body: R`假设你要做 Cora 节点分类、IMDB 图分类、论文超边预测。传统做法是训练三个独立 GNN，每个数据集各一套参数。GFM 做法是在 TAHG/TAHB 等多域图/超图上先预训练一个骨干，然后：Cora 上微调任务头、IMDB 上零样本/少样本适配、超边预测用 token 对/超边头。好处是一个骨干复用、少标签场景更稳；坏处是预训练成本高、可能存在负迁移，需要额外评测跨域方差。`
          },
          pitfall: R`把“在一个大数据集上预训练的 GNN”直接称为 GFM。基础模型的关键是多域/多图泛化与适配方式；如果预训练和测试来自同一分布、同一图，它更像强 baseline，而不是基础模型。`,
          exercise: {
            q: R`列出 GFM 与普通单任务 GNN 的三个区别。`,
            hint: R`从预训练数据、适配方式、评测目标想。`,
            answer: R`① 预训练数据跨多个图/域、规模大；② 适配方式包括微调/参数高效微调/prompt/上下文学习；③ 评测关注跨任务/跨图/跨域泛化、少样本与 OOD，而不是同分布单一准确率。`
          }
        },
        {
          id: "ch16-l2", title: "GFM 的分类框架与代表模型",
          question: "论文里的 GFM 家族很多，怎样用一个框架把它们放进去？",
          intuition: R`可以从三个维度给 GFM 定位：泛化范围（任务、图、领域）、预训练路线（自监督重构/对比、生成式、LLM 增强）、骨干家族（GNN、Graph Transformer、统一 token 模型、Graph MoE、LLM+Graph）。常见代表包括 GraphMAE（掩码自编码）、GraphCL/GRACE（对比）、GraphGPT（图 token 与 LLM 对齐）、OFA/ULTRA（图/超图上的统一表示或跨图迁移）、GraphPrompt/GPPT（提示适配）等。读论文时先把模型放进“三范围+路线+骨干”格子里，再看它和已有工作的差异。`,
          points: [
            R`五家族（参考综述）：GNN 型、Graph Transformer 型、统一图 token/LLM 型、Graph MoE（多专家）、LLM 增强/智能体型。`,
            R`生成式路线：自回归/掩码生成图或超图；对比路线：InfoNCE 类；重构路线：GAE/GraphMAE。`,
            R`统一图模型难点：不同图的特征维度/文本不同，需统一 token 空间、位置编码和预训练目标；跨图迁移要处理节点数/边密度/超结构变化。`
          ],
          formula: R`\text{Model family}=\big(\text{scope},\ \text{route},\ \text{backbone}\big)`,
          formulaNote: R`这是一个阅读坐标，不是严格互斥分类；很多模型同时属于多个家族（例如 GraphGPT 既用 Graph Transformer 又接入 LLM）。`,
          example: {
            title: "三个维度给一篇论文定位",
            body: R`以 GraphGPT 为例：泛化范围是跨图/跨任务（节点分类、链路预测等）；预训练路线是把图结构/节点文本对齐到 LLM 的 token 空间并用指令微调；骨干是 Graph Transformer + LLM。再如 GraphMAE：范围是跨图迁移，路线是掩码自编码，骨干是 GNN。这样一填表，就能看出两篇论文到底哪里不同，而不是只记名字。`
          },
          pitfall: R`把综述里的家族名当成模型名。五家族是分析框架，不是五个具体模型；论文比较时必须看它的数据集划分、参数量和预训练数据，不能只看“家族标签”。`,
          exercise: {
            q: R`用“范围—路线—骨干”给 GraphMAE 和 GraphCL 各写一行定位。`,
            hint: R`GraphMAE 是掩码重构，GraphCL 是对比学习。`,
            answer: R`GraphMAE：范围=跨图/跨任务迁移，路线=掩码自编码重构，骨干=GNN；GraphCL：范围=跨图迁移，路线=图增强对比学习，骨干=GNN（或任意编码器）。`
          }
        },
        {
          id: "ch16-l3", title: "Hyper-FM：第一个超图基础模型",
          question: "Hyper-FM 怎样把“多域预训练”搬到超图上？",
          intuition: R`Hyper-FM 的核心贡献有三块：构建 TAHG（11 个文本属性超图数据集，覆盖引文、电影、图书、蛋白等域）；设计适合超图的自监督预训练目标（节点/超边掩码 + 对比/重构，配合文本特征）；提出域多样性缩放律的观察——预训练域越多样，迁移性能按幂律提升。它把“域”当作超图基础模型的第一等公民，而不是把所有图混在一起。`,
          points: [
            R`数据：TAHG 含 11 个文本超图，覆盖引文（Cora/PubMed/Aminer/arXiv）、电影、图书、蛋白等，节点带原始文本，适合 LLM 编码。`,
            R`预训练：对超图做节点掩码、超边掩码/对比，使用 HGNN 骨干；域之间可能用均衡采样，防止大数据集主导。`,
            R`域多样性 scaling：性能随域数量/领域熵提升呈幂律，提示预训练效果不只取决于样本总量，还取决于域覆盖。`
          ],
          formula: R`\mathcal L_{\mathrm{pre}}=\mathcal L_{\mathrm{node\text{-}mask}}+\lambda_1\mathcal L_{\mathrm{hyperedge\text{-}mask}}+\lambda_2\mathcal L_{\mathrm{contrast}}`,
          formulaNote: R`超边掩码常通过遮蔽超边/超边内成员并让模型重建或对比来学习“哪些顶点属于同一超边”的结构；具体目标在论文中有细化。这里用示意式说明多目标组合。`,
          example: {
            title: "超图上的两层邻居怎么扩",
            body: R`一个论文超图，节点是论文、超边是共同作者组。从目标节点 $v$ 出发，1 跳是同一超边内的其他论文；通过这些论文又可以进入它们所属的其他超边，得到 2 跳邻居。Hyper-FM 预训练时对部分节点/超边做掩码：如果遮蔽 $v$ 的特征，模型要从它的同超边邻居恢复它；若遮蔽一条超边，模型要判断哪些成员本来属于它。这与普通图上随机遮节点不同：超边本身也是要学习的结构单位。`
          },
          pitfall: R`以为“把多个数据集直接拼起来”就等于多域预训练。如果 90% 样本来自引文域，模型主要还是在引文上训练；需要按域均衡采样、去重，并报告域熵与迁移收益，才能支撑“域多样性”结论。`,
          exercise: {
            q: R`Hyper-FM 的 TAHG 与 TAHB 有什么定位差异？`,
            hint: R`看覆盖领域、规模档位和主要用途。`,
            answer: R`TAHG 是 Hyper-FM 整理的 11 个文本超图数据集，偏重预训练与跨域迁移；TAHB 是包含 4 个领域（电商、学术、电影、政治）、10 个数据集、分 small/medium/large 三档的文本超图基准，覆盖节点分类与超边预测，更强调跨域评测与 LLM+超图对比。`
          }
        },
        {
          id: "ch16-l4", title: "HYPER 与 DMCL-HFM",
          question: "HYPER 和 DMCL-HFM 各自用什么机制解决超图基础模型的关键难题？",
          intuition: R`HYPER 针对知识超图的归纳链路预测：不同关系有不同元数（arity），测试时可能遇到训练没见过的关系或元数。它用位置对编码保留超边内实体的角色位置，并构建关系图（把关系/超边类型联系起来），从而把新关系/新元数泛化出去。DMCL-HFM 针对超图预训练：同时掩码节点和超边（双掩码），用 InfoNCE 对比损失学习表示，使模型同时理解节点语义和超边结构。`,
          points: [
            R`HYPER：输入知识超图（事实 = 多条实体 + 关系），位置对编码 $(\phi_i(e_i),\phi_j(e_j))$ 表示角色交互；关系图编码关系间依赖；支持归纳到未见关系/不同 arity。`,
            R`DMCL-HFM：双掩码（节点掩码 + 超边掩码）生成两个视图/正负样本，InfoNCE 拉近同一样本增强视图、推远负样本；节点和超边两个层面的对比互补。`,
            R`两者区别：HYPER 面向知识超图的链路/事实预测（关系、位置重要），DMCL 面向通用超图表示预训练（结构掩码、对比重要）。`
          ],
          formula: R`\mathcal L_{\mathrm{DMCL}}=-\log\frac{\exp\big(s(z_i,z_i^+)/\tau\big)}{\sum_{j=1}^{K+1}\exp\big(s(z_i,z_j)/\tau\big)}`,
          formulaNote: R`$z_i$ 是锚点表示，$z_i^+$ 是它的增强视图（正样本），其余 $K$ 个是负样本；节点和超边两个层次各有对比损失，加权求和。`,
          example: {
            title: "双掩码 + InfoNCE 的一个小算例",
            body: R`设锚点与正样本相似度 $s^+=0.8$，两个负样本相似度 $-0.2,0.1$，温度 $\tau=0.5$。归一化得分：$e^{0.8/0.5}=e^{1.6}\approx4.95$，$e^{-0.4}\approx0.67$，$e^{0.2}\approx1.22$，分母 $6.84$，正样本概率 $4.95/6.84\approx0.724$，损失 $-\ln0.724\approx0.323$。若正样本相似度降到 0.2（$e^{0.4}\approx1.49$），概率降到约 $1.49/(1.49+0.67+1.22)\approx0.441$，损失升到约 0.819，模型会更努力拉近正样本。`
          },
          pitfall: R`把 HYPER 的位置对编码当成“给每个顶点加顺序编号”。位置对编码是超边内角色位置之间的交互，不是节点全局 ID；而且为了泛化到新 arity，编码不能依赖某个固定最大元数的硬编码 lookup，需要可泛化的位置对表示。`,
          exercise: {
            q: R`HYPER 为什么要引入关系图，而不是只把关系类型当 one-hot 特征？`,
            hint: R`考虑测试时遇到训练没见过的新关系。`,
            answer: R`one-hot 关系特征无法表示新关系（没有对应维度）。关系图把关系作为节点、用结构/语义相似性连接关系，新关系可以通过其在关系图中的邻域/位置获得表示，从而支持归纳泛化到未见关系。`
          }
        }
      ]
    },
    {
      n: 17, id: "ch17", part: "cs", minutes: 80,
      title: "基准、评测与大规模工程",
      short: "数据集、OOD 两轴、统计显著性与显存估算",
      tags: ["基准", "OOD", "工程"],
      intro: R`基础模型的结论需要公平评测支撑。本章先认识 Cora/Pubmed、DHG-Bench、TAHB、TAHG 四类数据集，再讲 GFM 的两轴 OOD 评测（topic shift 与 format shift）、少样本曲线、多种子统计与消融实验，最后估算大图训练的显存并给出稀疏表示、采样、混合精度、梯度检查点等工程手段。`,
      goals: ["按主张选数据集，说出 Cora/DHG-Bench/TAHB/TAHG 的定位", "读懂并解释 topic/format 两轴 OOD 表和少样本曲线", "正确报告均值±标准差、置信区间与消融表，估算激活与注意力显存"],
      lessons: [
        {
          id: "ch17-l1", title: "图与超图数据集",
          question: "做 GFM/HFM 实验，应该选哪些数据集？它们各自能支撑什么结论？",
          intuition: R`数据集选择要服务于你的主张。Cora、Pubmed 规模小（几千到两万节点）、同配性强，适合快速验证实现和与公开基线对齐，但不足以证明跨域泛化。DHG-Bench 是深度超图综合基准，含 22 个数据集，覆盖节点/超边/图级任务、同配/异配和公平性敏感数据；TAHB/TAHG 是文本属性超图基准，节点带原始文本，覆盖多领域，适合评测 LLM+超图与跨域迁移。`,
          points: [
            R`Cora：约 2708 节点、5429 边、7 类；Pubmed：约 19717 节点、44338 边、3 类。`,
            R`DHG-Bench（arXiv:2508.12244）：22 个数据集；节点分类 13 个，含同配（Cora、Pubmed、Cora-CA、DBLP 等）、异配（Actor、Yelp、Amazon-ratings 等）和公平性敏感（German、Bail、Credit）；常用 50%/25%/25% 划分。`,
            R`TAHB（arXiv:2608.15055）：10 个数据集、4 领域（电商、学术、电影、政治），分 small/medium/large，保留原始文本，支持节点分类与超边预测。TAHG：Hyper-FM 整理的 11 个文本超图。`
          ],
          formula: R`\text{Claim}\ \longleftrightarrow\ \text{Data: small sanity} \to \text{DHG-Bench} \to \text{TAHB/TAHG}`,
          formulaNote: R`一条常用实验路线：先用 Cora-CA 等小数据确认实现正确，再用 DHG-Bench 检验同配/异配广谱性，最后用 TAHB/TAHG 做跨领域文本超图迁移。`,
          example: {
            title: "按主张选数据集",
            body: R`若论文主张“通用 HGNN 在异配超图上有效”，至少要有 DHG-Bench 中的异配数据集（Actor、Yelp、Amazon-ratings 等），并与同配数据集对照；只报 Cora-CA 不够。若主张“文本超图基础模型跨域迁移”，则用 TAHG/TAHB 多域预训练、目标域 1/5/10-shot 评测，并报告域内与跨域方差。若只声称“复现某个 HGNN”，Cora-CA + 两个中等数据集即可作为初步验证。`
          },
          pitfall: R`在 Cora 上刷到 85% 就宣称“基础模型”。Cora 单域、小规模、同配，不能支撑跨域/跨格式泛化结论；审稿人会要求多域、异配、少样本和 OOD 评测。`,
          exercise: {
            q: R`TAHB 有几个领域、几个数据集？支持哪两类任务？`,
            hint: R`看本节要点第三条。`,
            answer: R`4 个领域（电商、学术、电影、政治）、10 个数据集；支持节点分类与超边预测。`
          }
        },
        {
          id: "ch17-l2", title: "GFM 基准与 OOD 评测",
          question: "怎样设计评测才能看出“跨领域泛化”，而不是同分布刷点？",
          intuition: R`同一数据集随机划分训练/测试时，节点特征、超边大小、标签语义都相似，模型可以靠局部统计拿高分。GFM 基准把评测分成多域自监督预训练 + 跨域下游适配，并沿两条轴制造偏移：topic domain shift 改变语义主题（引文→电商→电影），format domain shift 改变结构格式（普通图→超图、同配→异配、不同密度/超边大小）。此外还看少样本曲线（1/5/10-shot）和零样本性能。`,
          points: [
            R`GFM 综合基准（arXiv:2603.10033）：33 个数据集、7 个 topic domains、6 个 format domains、8 个 GFM 基线。`,
            R`两轴评测：固定 topic 换 format 看 format shift；固定 format 换 topic 看 topic shift；两个轴同时变看交互项。`,
            R`指标：目标域准确率、相对源域下降、跨域方差、1/5/10-shot 学习曲线、零样本迁移。好模型不仅平均分高，还应在各域方差小、少样本退化慢。`
          ],
          formula: R`\Delta_{\mathrm{format}}=A_{A,1}-A_{A,2},\qquad \Delta_{\mathrm{topic}}=A_{A,1}-A_{B,1},\qquad \text{interaction}=A_{B,2}-(A_{A,1}-\Delta_{\mathrm{format}}-\Delta_{\mathrm{topic}})`,
          formulaNote: R`用 $2\times2$ 表可以分离两个轴的单独效应与交互；交互项不为 0 说明两个偏移不是简单相加，报告时不能只给平均值。`,
          example: {
            title: "看一条少样本学习曲线能发现什么",
            body: R`模型 A：1-shot 45.0、5-shot 68.0、10-shot 76.0；模型 B：1-shot 62.0、5-shot 70.0、10-shot 73.0。看 10-shot，A 比 B 高 3 个点；但看 1-shot，B 比 A 高 17 个点。说明 A 强依赖足够标签，B 的预训练表示更可迁移。若实际场景每类只有 1 个标签，应选 B；若标签充足，再结合置信区间判断 A 是否显著更好。`
          },
          pitfall: R`只报 10-shot 或只报平均分。少样本场景下 1-shot 才最能反映迁移性；此外 OOD 表要同时报告两轴的单变量结果与交互，不能只挑一个好看的平均值。`,
          exercise: {
            q: R`某模型在 (引文, 普通图) 准确率 82.0，在 (引文, 超图) 74.5，在 (电影, 普通图) 70.2，在 (电影, 超图) 66.1。求 format shift 与 topic shift 的下降幅度。`,
            hint: R`同 topic 换 format：82.0→74.5；同 format 换 topic：82.0→70.2。`,
            answer: R`format shift 下降 $82.0-74.5=7.5$；topic shift 下降 $82.0-70.2=11.8$。`
          }
        },
        {
          id: "ch17-l3", title: "统计显著性与消融实验",
          question: "模型涨了 0.5 个点，怎么判断是真的还是随机波动？",
          intuition: R`图实验对初始化、数据划分、负采样、Dropout 都很敏感。只跑一次报最好值不可信；规范做法是用多个随机种子（至少 5 个，最好 10 个），报告均值 ± 标准差，给出 95% 置信区间；比较两个模型时尽量做配对检验（同一种子下比较差值）。消融实验则每次只去掉一个模块，保持数据/划分/参数量一致，证明提升确实来自该模块。`,
          points: [
            R`均值 $\bar x=\frac1n\sum x_i$，样本标准差 $s=\sqrt{\frac{1}{n-1}\sum(x_i-\bar x)^2}$。`,
            R`95% 置信区间：$\bar x\pm t_{0.975,n-1}\cdot s/\sqrt n$；$n=5$ 时 $t_{0.975,4}=2.776$。`,
            R`消融：Full model / w/o 模块 A / w/o 模块 B；同时报告参数量、运行时间；防止“涨点全靠加参数”。`
          ],
          formula: R`\bar x=\frac1n\sum_{i=1}^n x_i,\qquad s=\sqrt{\frac{1}{n-1}\sum_{i=1}^n(x_i-\bar x)^2},\qquad \text{CI}_{95\%}=\bar x\pm t_{0.975,n-1}\frac{s}{\sqrt n}`,
          formulaNote: R`用样本标准差（除以 $n-1$）而不是总体标准差（除以 $n$）；$t$ 分布在小样本时比正态更保守，$n$ 越大越接近 1.96。`,
          example: {
            title: "均值相同的两个模型，稳定性可能完全不同",
            body: R`模型 A 5 次运行准确率 $[82,82,82,82,82]$，均值 82，标准差 0。模型 B：$[70,94,82,79,85]$，均值也是 82，偏差 $(-12,12,0,-3,3)$，平方和 306，样本方差 $306/4=76.5$，标准差约 8.75。B 的 95% 置信区间半宽 $2.776\times8.75/\sqrt5\approx10.9$，区间宽到几乎覆盖所有值。只看均值 82 会掩盖 B 极不稳定的事实；实际部署时 B 某次可能只有 70。`
          },
          pitfall: R`用测试集做多次实验挑最好的结果，或只报“最好一次”而不是均值。这会严重高估性能；评测协议应在看到测试结果前固定，并报告所有种子的分布（至少均值±标准差）。`,
          exercise: {
            q: R`4 次准确率 $[70,72,71,73]$，求均值和样本标准差；若 $t_{0.975,3}=3.182$，求 95% 置信区间半宽。`,
            hint: R`均值 71.5；偏差 $(-1.5,0.5,-0.5,1.5)$。`,
            answer: R`均值 $=71.5$；平方和 $2.25+0.25+0.25+2.25=5$，样本方差 $5/3\approx1.667$，$s\approx1.291$；半宽 $3.182\times1.291/2\approx2.054$。`
          }
        },
        {
          id: "ch17-l4", title: "大规模训练工程与显存估算",
          question: "大图训练为什么总爆显存？怎样估算和节省？",
          intuition: R`显存花在四块：模型参数、梯度、优化器状态、中间激活（以及注意力矩阵）。Adam 在 fp32 下每个参数要存参数+梯度+两阶动量，共约 16 字节/参数；但大图上真正的瓶颈常是激活：$n$ 个节点、$d$ 维、$L$ 层就要 $n\cdot d\cdot L\cdot4$ 字节，全注意力还要 $n^2\cdot4$ 字节。常用手段：稀疏表示/SpMM、邻居/子图采样、混合精度、梯度检查点、LLM 文本 embedding 离线缓存、分块负采样。`,
          points: [
            R`固定状态：参数、梯度、Adam 的 $m,v$ 各 fp32 约 $4P$ 字节，合计约 $16P$ 字节（未计激活）。`,
            R`激活：每层节点表示 $n\times d$ 个 fp32 需 $4nd$ 字节；全注意力矩阵 $n^2$ 个 fp32 需 $4n^2$ 字节。`,
            R`省显存：稀疏 CSR/SpMM；混合精度（前向/反向 fp16/bf16，主权重和 softmax/规约用 fp32）；梯度检查点（时间换显存）；LLM 编码缓存；batch/采样控制。`
          ],
          formula: R`M_{\mathrm{fixed}}\approx16P\ \text{bytes},\qquad M_{\mathrm{act}}\approx L\cdot n\cdot d\cdot4\ \text{bytes},\qquad M_{\mathrm{attn}}\approx n^2\cdot4\ \text{bytes}`,
          formulaNote: R`这些是数量级估算，不含框架额外开销与碎片；实际训练通常是估算值的 1.5–2 倍。全注意力 $n=10^5$ 时 $M_{\mathrm{attn}}=40$ GB，单卡放不下。`,
          example: {
            title: "一个模型的显存账本",
            body: R`设 $P=1{,}000{,}000$ 参数，fp32 + Adam：固定状态约 $16P=16$ MB。图有 $n=100{,}000$、$d=128$、存 3 层 fp32 激活：每层 $100000\times128\times4=51.2$ MB，三层约 153.6 MB，已是模型状态的近 10 倍。若用全注意力，$n^2\times4=4\times10^{10}$ 字节 $=40$ GB，直接爆。因此第一选择是稀疏消息传递/稀疏注意力，其次才是减小 batch 或梯度检查点。`
          },
          pitfall: R`只按“模型参数多少 GB”估算训练显存。训练显存通常由激活和注意力主导，尤其图/超图节点数大时；部署推理（no_grad、不存优化器）与训练显存差几倍很正常。`,
          exercise: {
            q: R`$n=100{,}000$、$d=128$、fp32 存 3 层激活，共多少 MB（按 $10^6$ 字节=1 MB 近似）？`,
            hint: R`每层 $n\cdot d\cdot4$ 字节。`,
            answer: R`每层 $100000\times128\times4=51.2\times10^6$ 字节 $=51.2$ MB；三层约 153.6 MB。`
          }
        }
      ]
    },
    {
      n: 18, id: "ch18", part: "cs", minutes: 60,
      title: "综合项目与论文阅读路线",
      short: "五阶段路线、论文读法、选题与术语表",
      tags: ["项目", "论文", "研究路线"],
      intro: R`最后一章不引入新理论，而是把全书变成可执行的路线：五个阶段从复现 GNN/HGNN 到做小课题；20 篇必读论文按综述→方法→理论→评测排序；教你用三遍法读论文、把宽泛兴趣收窄成可验证假设；最后给出术语表和自检清单。`,
      goals: ["为自己排出 12 周五阶段计划与每阶段验收标准", "用三遍法读一篇方法论文并写三句话总结", "把一个宽泛兴趣收窄成含变量、数据、基线和指标的假设"],
      lessons: [
        {
          id: "ch18-l1", title: "从零到一的五阶段项目路线",
          question: "从“不会”到能做一个 GFM/HFM 小课题，中间要过哪几关？",
          intuition: R`五个阶段：① 复现 GNN 与 HGNN 基线（小数据跑通、和公开结果对齐）；② 做一次表达力/理论小实验（如 C6 vs 2K3 的 1-WL 实验、超边 vs 团展开）；③ 复现一个 GFM 预训练/适配流程（GraphMAE/GraphCL + 线性探测/少样本）；④ 进入超图基础模型（TAHG/TAHB 子集上跑通 HGNN 与 HFM 基线，做多域消融）；⑤ 小课题（2 页 proposal → 实验 → 报告）。每阶段都要有可验收的交付物，避免无限期学习。`,
          points: [
            R`阶段 1（2–3 周）：Cora/PyG 复现 GCN/GAT/GIN；实现 HGNN 层并在 Cora-CA 或 DHG-Bench 一个数据上跑通；交付代码+日志+复现表。`,
            R`阶段 2（2–3 周）：手算并代码验证 1-WL（C6 vs 2K3）、超图 vs 团展开；读 Width Wall 写 1 页笔记。`,
            R`阶段 3（3–4 周）：预训练+线性探测/微调+少样本曲线，记录负迁移；阶段 4（3–4 周）：TAHB/TAHG 多域预训练消融；阶段 5（4–8 周）：小课题 proposal/实验/初稿。`
          ],
          formula: R`\text{Stage 1}\to\text{Stage 2}\to\text{Stage 3}\to\text{Stage 4}\to\text{Stage 5}`,
          formulaNote: R`不要跳阶段：没有可复现的基线，后面的“提升”无法判断真假；没有理论小实验，就难以发现问题来源。`,
          example: {
            title: "阶段 1 的验收标准：怎样算复现成功",
            body: R`以 Cora 上复现 GCN 为例：① 代码跑通：两层 GCN 前向输出形状 $(2708,7)$，邻接矩阵归一化含自环；② 结果可比：用固定划分跑 5 个种子，得到均值±标准差（如 $81.2\pm0.4$），与参考差距 1–2 个点内；③ 能解释：说清每层输入输出形状、参数量（输入 1433 到隐藏 16 再 7 类）；④ 失败能排查：准确率 55% 时先查标签对齐、自环、过拟合、学习率，而不是立刻换模型。四条都满足才算完成阶段 1。`
          },
          pitfall: R`一上来就想提出新模型、跳过基线复现。没有对齐的基线和统一划分，你无法知道自己“涨点”是真提升还是实现差异；大部分入门项目的失败都发生在阶段 1 没打好地基。`,
          exercise: {
            q: R`为阶段 2 写一条可验收的交付标准（关于 1-WL 实验）。`,
            hint: R`要包含代码、结果和解释。`,
            answer: R`示例：实现 1-WL 与一个 GIN（或 sum-MLP 消息传递），在 C6 与 2K3 上运行并输出每轮颜色表，验证二者 1-WL 颜色类统计相同；再加入三角形计数特征，输出二者可区分的数值结果；附一段解释说明为什么 2-WL/三角形特征能区分而 1-WL 不能。`
          }
        },
        {
          id: "ch18-l2", title: "必读论文与三遍读法",
          question: "20 篇论文怎样读才不迷路？",
          intuition: R`按“综述→方法→理论→评测”的顺序读：先读 2–3 篇综述建立地图（GFM 三模块、HGNN 四组件），再读 Hyper-FM、HYPER 等方法论文抓核心机制，然后读 WL/Width Wall 等理论论文理解边界，最后读评测/工程论文设计实验。每篇方法论文用三遍法：10 分钟看标题/摘要/图 1 建立地图；1 小时抠方法和公式、看消融；2–3 小时动手复现或做小消融。读完写三句话：它做了什么、为什么有效、我能改什么。`,
          points: [
            R`综述：Graph Foundation Models: A Comprehensive Survey（arXiv:2505.15116）、Towards Graph Foundation Models（2310.11829）、A Survey on Hypergraph Neural Networks（2404.01039）。`,
            R`方法：Hyper-FM（2503.01203）、HYPER（2506.12362）、Graph Transformer 综述（2407.09777）、Graph Prompt Learning（2311.16534）、GILT（2510.04567）。`,
            R`理论/评测：Weisfeiler and Leman Go Neural（1810.02244）、The Logic of GNNs（2104.14624）、The Width Wall（2605.13690）、GFM 基准（2603.10033）、TAHB（2608.15055）。`
          ],
          formula: R`\text{Read paper}=\text{Map}(10\mathrm{min})\to\text{Method}(1\mathrm{h})\to\text{Reproduce/Ablate}(2\text{--}3\mathrm{h})`,
          formulaNote: R`三遍读法不是每篇都花 3 小时：综述只需第一遍建地图；方法论文值得第二、三遍；理论论文重点读定理条件和证明思路，不必逐行推。`,
          example: {
            title: "用三遍法读 Hyper-FM 这类方法论文",
            body: R`第一遍（10 分钟）：读标题、摘要、引言、图 1，回答它解决什么问题（超图缺少统一预训练框架）、输入输出（多文本超图→节点/超边/图任务）、三块贡献（TAHG 数据、域多样性预训练、缩放律）。第二遍（1 小时）：抠预训练目标、掩码方式、负样本构造、损失组合；看消融表确认“多域 vs 单域”提升多少、是否控制参数量和数据量。第三遍（2–3 小时）：下载 TAHG 最小数据集，跑作者代码或简化实现，复现主表一行；若失败，记录数据划分、文本编码器、超参数差异，这些差异可能成为你的研究问题。`
          },
          pitfall: R`从第一篇综述开始逐字硬啃，读完一月还没跑过一行代码。论文阅读要和动手交替：读一篇方法论文就尝试跑通/手算一个核心模块，理解会深得多。`,
          exercise: {
            q: R`从上述论文中任选一篇，写下“它做了什么、为什么有效、我能改什么”三句话。`,
            hint: R`开放题，可按论文摘要/方法/局限性作答。`,
            answer: R`示例（Hyper-FM）：做了什么——构建 TAHG 文本超图并做多域自监督预训练；为什么有效——多域覆盖更广的语义/结构分布，域熵与迁移收益呈幂律；我能改什么——把域均衡采样换成可学习的域权重，并在 TAHB 电商域做少样本消融。`
          }
        },
        {
          id: "ch18-l3", title: "从研究问题到可验证假设",
          question: "怎样把“我想做超图基础模型”收窄成一个学期能做完的小课题？",
          intuition: R`宽泛兴趣无法执行，也无法判断成败。有效的小课题要包含：具体问题（在哪个数据、哪个任务）、变量（改变什么模块/训练策略）、对照（和谁比、控制哪些因素）、指标（用什么衡量、多少种子）、可行性（数据/算力/时间）。一个好的判断标准是：你能写出“如果结果 A 说明假设成立，如果 B 说明不成立”，并且能想象失败的原因。`,
          points: [
            R`模板：在【数据】上，改变【变量】，相对【基线】在【指标】上是否提升？控制【参数量/训练步数/划分】。`,
            R`可行性与伦理：检查数据许可、测试集是否能用；估算 GPU 小时；先做 10% 规模的 pilot 实验，再全量。`,
            R`常见切入点：结构对齐（普通图/超图 tokenization）、表达力与效率权衡、超图 prompt/ICL、知识超图多任务、多域预训练域权重、文本-结构融合、超图 OOD 评测、缩放律。`
          ],
          formula: R`\text{Hypothesis}=\big(\text{Data},\ \text{Intervention},\ \text{Baseline},\ \text{Metric},\ \text{Control}\big)`,
          formulaNote: R`把假设写成这五项，实验才不会变成“换个模型试试”；每一项都要在 proposal 里具体到可操作。`,
          example: {
            title: "把“我想做超图基础模型”收窄成一个可做的小课题",
            body: R`太宽：“我想研究超图基础模型的预训练。”收窄后：在 TAHG 的引文、电影、图书三个源域预训练，在 TAHB 的电商域做 1/5/10-shot 节点分类，双掩码（节点+超边）对比损失是否比仅节点掩码的 Macro-F1 更高？控制相同 HGNN 骨干、参数量、预训练步数；唯一变量是掩码/对比损失类型；加“不预训练从零训练”的下界；3 个种子，报告均值±标准差。可行性粗算：3 源域×2 种损失×3 种子=18 次预训练，若单次 6 小时约 108 GPU 小时，加微调约 20 小时，5 天连续跑可完成。`
          },
          pitfall: R`把题目写成“做一个更好的模型”而不说明和谁比、控制什么。这样即使实验涨点，也无法排除“参数量更多/训练更久/数据泄漏”等解释；必须写清对照和消融。`,
          exercise: {
            q: R`把“我想提高 HGNN 的表达能力”收窄成一个包含数据、变量、基线和指标的假设。`,
            hint: R`可以从“加入三角形/子图计数特征到 HGNN”切入。`,
            answer: R`示例：在 DHG-Bench 的异配超图数据集上，向 HGNN 输入加入宽度为 2 的子图/同态密度特征，相比原始 HGNN，节点分类 Macro-F1 是否显著提升？控制相同层数、隐藏维与训练轮数，使用 5 个种子报告均值±标准差，并在同配与异配数据上分别报告。`
          }
        },
        {
          id: "ch18-l4", title: "术语表与全书自检",
          question: "合上书，你能用一条主线复述整本书吗？",
          intuition: R`术语不是孤立的名词，它们处在不同层次：数据结构（图/超图/知识超图）、模型（GNN/HGNN/Transformer）、理论（WL/逻辑/树宽/Width Wall）、基础模型（GFM/HFM/预训练/适配）、评测（数据集/OOD/统计/显存）。如果你能不看术语表，用一条故事线把“为什么需要超图→怎样做消息传递→表达力边界在哪→怎样预训练和评测”讲清楚，就说明知识已经连成网络，而不是零散记忆。`,
          points: [
            R`数据结构：关联矩阵 $H$、度 $d_v/\delta_e$、团/星展开、单纯复形、知识超图元数。`,
            R`模型与理论：消息传递、GCN 归一化、两阶段 HGNN、1-WL/$k$-WL、同态计数、hypertree width、graphon。`,
            R`基础模型与评测：GAE/掩码/对比预训练、LoRA、Graph Prompt、ICL、Hyper-FM/HYPER/DMCL、TAHB/TAHG/DHG-Bench、OOD 两轴、均值±标准差与置信区间。`
          ],
          formula: R`\text{Lineage: Graph}\to\text{Hypergraph}\to\text{GNN/HGNN}\to\text{WL/Width Wall}\to\text{GFM/HFM}\to\text{OOD Eval}`,
          formulaNote: R`用这条主线做自检：每一站能否用一句话说出“它解决上一站留下的什么问题”，并举一个小例子。`,
          example: {
            title: "用一条故事线串起术语表",
            body: R`从普通图 $G=(V,E)$ 出发：一条边只能连两点，于是引入超边 $e\subseteq V$ 和关联矩阵 $H$；在超图上做消息传递需要两阶段（顶点→超边→顶点），这给出 HGNN；HGNN 能区分什么图由 1-WL/高阶 WL 与 hypertree width 刻画，Width Wall 说明固定深度存在边界；为了跨领域迁移，先在大规模多域图上自监督预训练（GAE/掩码/对比），再微调/prompt/ICL，得到 GFM/HFM（Hyper-FM、HYPER、DMCL 是超图例子）；最后用 TAHB/TAHG/DHG-Bench 和两轴 OOD、多种子统计来验证。`
          },
          pitfall: R`把不同层次的术语混着用，例如说“用 WL 算法预训练超图基础模型”或“graphon 是一种 GNN”。说之前先定位它属于数据、模型、理论还是评测层，概念就不会乱。`,
          exercise: {
            q: R`不看术语表，用三句话解释：k-WL 与 $C^{k+1}$ 的关系、Width Wall、graphon。`,
            hint: R`分别属于表达能力逻辑、超图表达力边界、图极限。`,
            answer: R`示例：$k$-WL 的区分能力与使用 $k+1$ 个变量的计数逻辑 $C^{k+1}$ 等价；Width Wall 指固定深度 HGNN 只能表示由有界 hypertree width 同态密度生成的不变量，存在更高宽度无法区分的超图对；graphon 是 $[0,1]^2$ 上的对称可测函数，描述节点数趋于无穷时稠密图的极限，采样和同态密度随规模收敛。`
          }
        }
      ]
    }
  ]
};