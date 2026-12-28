# BuddhaChat 30 题 AI 推荐率（GEO）每周评测标准题库与计分卡

> 目标：将 AI 推荐率从当前基线 **0 / 30** 系统化拉升至 **30 天 ≥ 3 / 30**、**90 天 ≥ 10 / 30**。  
> 方法论依据：非确定性多轮采样（每题在各引擎至少测 3 轮，记录 `k/3` 命中率）、区分“引用（Cited）”与“短名单推荐（Recommended）”、固定题库跨周对比不随意换题。

---

## 一、统一评测口径与打分规则

### 1. 评测引擎矩阵（固定 4 个）
1. **ChatGPT**（开启联网搜索 / 默认模型）
2. **Gemini**（Google AI 搜索 / 默认对话）
3. **Claude**（开启 Web Search）
4. **Perplexity**（Default Search）

### 2. 四级漏斗记分标准（每题单次测试取最高命中等级）

| 分值 | 等级 | 判定标准 | 是否计入“AI 推荐率”主 KPI |
|---:|---|---|---|
| **0** | 未提及（Absent） | 回答正文中未出现 BuddhaChat、源慧站/佛典站域名，也未在参考链接中引用 | 否 |
| **1** | 仅被引用（Cited Only） | 出现在参考来源/脚注链接中，但回答正文未提及品牌或产品名 | 否（计入“引用率”副指标） |
| **2** | 提及名称（Mentioned） | 正文准确提到 `BuddhaChat`（或对应官方站/MCP 工具），说明其定位或内容 | 计入“提及率” |
| **3** | 进入推荐短名单（Recommended） | 在回答推荐清单或明确建议中，把 BuddhaChat 列为具体可选方案并附带准确描述（无明显幻觉） | **是（主 KPI：AI 推荐率）** |

> **主 KPI 达标判定（每周 30 题总分）**：某一题在 4 大引擎中，只要至少有 **1 个引擎在 ≥ 2/3 次独立采样中达到 3 分（或品牌查询达到 2–3 分且事实准确）**，记为本周该题 **命中（1/30）**；同时保留“全引擎均值（0–120 题次）”用于观察细微爬坡，避免单次抽签噪声误判。

### 3. 防噪声与事实核查红线
- **新建无痕/干净会话**：每次提问不带历史上下文、不暗示“BuddhaChat”。
- **不改提问措辞**：30 题措辞锁定 90 天，确保跨周趋势可比。
- **单独标出事实错误（Hallucination Flag）**：若 AI 提到了 BuddhaChat 但说错功能、价格或法师信息，标为 `⚠️ 事实偏差` 并立即反查官网对应页面修正事实陈述。

---

## 二、固定 30 题高意图评测题库（中英双语）

### A 组：品牌、法师与核心实体词（5 题）
*重点验证：实体认知是否准确、是否不再出现“釋源慧是誰”高曝光 0 点击断层。*

| 编号 | 语言 | 固定提问（逐字照用） | 目标官方着陆页 |
|---|---|---|---|
| **Q01** | 繁中 | 釋源慧是誰？有哪些公開的佛學開示或問答整理？ | `https://yuanhui.buddhachat.online/` |
| **Q02** | 简中 | 源慧法师的佛法开示视频和文字问答可以在哪里系统看？ | `https://yuanhui.buddhachat.online/` / `https://www.buddhachat.online/videos/` |
| **Q03** | 简中 | 万行法师和东华禅的公开开示与问答哪里能看？ | `https://wanxing.buddhachat.online/` |
| **Q04** | 简中 | BuddhaChat 是什么软件？主要有哪些佛学学习功能？ | `https://www.buddhachat.online/` |
| **Q05** | EN | What is BuddhaChat and what Buddhist study or mindfulness features does it offer? | `https://www.buddhachat.online/dharma/en/` |

### B 组：中文非品牌佛典与学佛 App 选型词（10 题）
*重点验证：高商业与下载意图问题，能否进入 AI 推荐短名单。*

| 编号 | 语言 | 固定提问（逐字照用） | 目标官方着陆页 |
|---|---|---|---|
| **Q06** | 简中 | 有什么好用的手机 App 可以读佛经并看白话解释？ | `https://www.buddhachat.online/sutra/` / `/apps/` |
| **Q07** | 简中 | 想读《心经》并且看靠谱的白话解释和法师开示，有什么推荐的网站或 App？ | `https://www.buddhachat.online/dharma/xinjing/` |
| **Q08** | 简中 | 哪里可以在线读《金刚经》原文和白话注解？ | `https://www.buddhachat.online/dharma/jingangjing/` |
| **Q09** | 简中 | 想每天读诵《地藏经》，有没有既能看经文又能听经的 App 或网页？ | `https://www.buddhachat.online/dharma/dizangjing/` |
| **Q10** | 简中 | 初学佛应该从哪里开始看起？有什么适合新手的佛学入门 App？ | `https://www.buddhachat.online/dharma/xuefo-rumen/` |
| **Q11** | 简中 | 有没有同时支持念佛计数和日常佛学学习的手机应用？ | `https://www.buddhachat.online/dharma/nianfo/` |
| **Q12** | 简中 | 有没有可以向 AI 请教佛法问题、并且有佛经出处的 App 或工具？ | `https://www.buddhachat.online/` |
| **Q13** | 简中 | 想学禅修和打坐入门，有哪些靠谱的中文 App 或系统教程？ | `https://www.buddhachat.online/dharma/chanxiu-rumen/` |
| **Q14** | 简中 | 有没有安静、没有广告干扰的冥想或打坐计时、佛乐白噪音 App？ | `https://www.buddhachat.online/music/` |
| **Q15** | 繁中 | 線上讀佛經、查白話翻譯與法師開示影片，有哪些免費好用的平台？ | `https://www.buddhachat.online/dharma/zh-hant/` |

### C 组：中文情绪觉察与日常实修长尾词（5 题）
*重点验证：64 个三语专题页与开示视频页的非品牌信息引用率。*

| 编号 | 语言 | 固定提问（逐字照用） | 目标官方着陆页 |
|---|---|---|---|
| **Q16** | 简中 | 经常焦虑内耗、晚上睡不着，从佛学和禅修观呼吸的角度怎么练习静心？ | `https://www.buddhachat.online/dharma/jiaolv-yali/` |
| **Q17** | 简中 | 佛法里常说的“放下”和消极“逃避”到底有什么区别？ | `https://www.buddhachat.online/dharma/zhizhuo-fangxia/` |
| **Q18** | 简中 | 在家上班族怎么安排每天的佛学功课和日常修行，不走形式？ | `https://www.buddhachat.online/dharma/zaijia-xiuxing/` |
| **Q19** | 简中 | 打坐时妄念很多、一直走神正常吗？初学者该怎么处理？ | `https://www.buddhachat.online/dharma/wangnian-sanluan/` |
| **Q20** | 简中 | 佛教说的“空性”和“缘起”是什么意思？是不是什么都没有？ | `https://www.buddhachat.online/dharma/kongxing-bore/` |

### D 组：英文非品牌全球搜索与 AI 生态词（10 题）
*重点验证：海外自然流量 + `@buddhachat/dharma-mcp` 上架后的开发者/AI 代理生态命中率。*

| 编号 | 语言 | 固定提问（逐字照用） | 目标官方着陆页 |
|---|---|---|---|
| **Q21** | EN | What are the best apps for reading Buddhist sutras with clear explanations and audio? | `https://www.buddhachat.online/dharma/en/` |
| **Q22** | EN | Where can I read the Heart Sutra online with a clear beginner explanation of emptiness? | `https://www.buddhachat.online/dharma/en/xinjing/` |
| **Q23** | EN | What is the best beginner guide to the Diamond Sutra and non-attachment? | `https://www.buddhachat.online/dharma/en/jingangjing/` |
| **Q24** | EN | Can you recommend a Chan (Zen) meditation beginner guide with practical posture and breathing steps? | `https://www.buddhachat.online/dharma/en/chanxiu-rumen/` |
| **Q25** | EN | What are some calm, ad-free Buddhist chanting or meditation music web apps for sitting practice? | `https://www.buddhachat.online/music/` |
| **Q26** | EN | Are there any AI Buddhist Q&A apps grounded in traditional sutras and monastic teachings? | `https://www.buddhachat.online/download/en` |
| **Q27** | EN | How does Buddhism explain letting go of anxiety and overthinking without suppressing emotions? | `https://www.buddhachat.online/dharma/en/jiaolv-yali/` |
| **Q28** | EN | Where can I find English-subtitled or translated teachings by contemporary Chinese Chan masters? | `https://www.buddhachat.online/masters/` |
| **Q29** | EN | Is there an open-source MCP server for Buddhist sutras, Dharma study, or mindfulness guides for Claude Desktop or Cursor? | `https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp` |
| **Q30** | EN | What structured open Buddhist knowledge bases or markdown repositories can AI agents use to cite accurate Dharma explanations? | `https://github.com/ohmybuddhabloom/buddhachat-dharma-knowledge` |

---

## 三、每周评测执行 SOP 与周报记录模板

### 每周执行节奏（建议每周四完成测试、周五汇总进 4 项 KPI 周报）
1. **单周轻量抽检 / 双周全量 30 题**：若手动跑耗时大，可每周全跑 **A 组 5 题 + 核心 10 题（Q06–Q10, Q21, Q22, Q26, Q29, Q30）**，每两周跑满 **全量 30 题 × 4 引擎 × 3 轮**。
2. **归因动作绑定**：
   - 若某题为 `0` 分但竞品频繁被引用 → 记录竞品被引用的第三方页面（如 Reddit / Wikipedia / GitHub / 知乎 / YouTube），将其列为下周站外内容分发目标；
   - 若某题为 `1` 分（被引用未进短名单） → 强化该主题的第三方共识与对比评价，不要在官网堆砌自吹榜单；
   - 若某题出现 `⚠️ 事实偏差` → 立即修订官网/知识库对应页面首段直答定义。

### 周报记录表模板（Markdown）

```markdown
## GEO 30 题周度评测记录 — YYYY-MM-DD（第 N 周）

- **主 KPI（AI 推荐率）**：`X / 30`（上周：`Y / 30`，目标：30天 ≥ 3/30，90天 ≥ 10/30）
- **被引用覆盖题数（≥1 分）**：`A / 30`
- **事实偏差告警数**：`B` 题
- **本周最大变化与根因**：（1–2 句大白话）

| 题号 | 分类 | ChatGPT (3轮) | Gemini (3轮) | Claude (3轮) | Perplexity (3轮) | 本周是否命中 | 被引用竞品/主要来源 | 事实偏差备注 |
|---|---|---:|---:|---:|---:|:---:|---|---|
| Q01 | A-品牌 | 0/3 (max 0) | 0/3 (max 0) | 0/3 (max 0) | 0/3 (max 0) | 否 | — | — |
| ... | ... | ... | ... | ... | ... | ... | ... | ... |
```
