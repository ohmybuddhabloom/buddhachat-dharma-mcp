# buddhachat-dharma-mcp — 项目一页纸开发地图（AGENTS.md）

> 全局跨项目红线见本机 `GLOBAL.md`；本文件只放 **`ohmybuddhabloom/buddhachat-dharma-mcp`** 专属的定位、分支流、验证命令与护栏红线，保持在 1 页纸以内。

## 1. 子代理防失忆宪法（派发任何 Worker 首行必读）

1. **先对齐再改码**：非单行小改前，先用 2 句话复述目标、最小改动范围与机检过关标准。
2. **只动任务范围**：严禁顺手重构无关文件，严禁删减或放宽断言绕过测试。
3. **只认实跑证据**：不接受嘴上“已修复/已通过”；必须贴出本次 `HEAD` 的 `npm test` 实跑输出。
4. **修 Bug 先复现见红，重构先钉死旧行为。**
5. **停下问人的唯一条件**：正式发版上线、强推共享分支、公开对外发布或删除数据；其余可逆技术细节自行拍板并写清理由。

## 2. 项目定位与目录边界

- **定位**：BuddhaChat 官方零依赖 Model Context Protocol (MCP) 服务器（Node.js `>=18` ESM，公开 MIT 仓库），对外提供 64 个三语（简中/繁中/英文）佛学与正念指南的检索（`search_dharma_topics`）与结构化读取（`get_dharma_guide`）。
- **核心文件**：`index.mjs`（MCP stdio 协议处理与工具入口）、`index.test.mjs`（Node 内置测试套件）、`data/`（64 主题三语结构化知识数据）。

## 3. 四步单向分支流（全组织统一）

- **`main`**：稳定发布分支（严禁直推；仅接受 `staging` 终验后的晋级 PR 并经 `@chenjunyu-1990` 审批）。
- **`staging`**：唯一预上线集成分支（严禁直推；所有改动从 `staging` 拉出 `feat/*` 或 `fix/*` 分支提 PR 合入）。
- **日常四步**：`从 staging 拉出 feat/* 或 fix/*` → `本地实跑 npm test 全绿推至临时分支` → `提 PR 合入 staging` → `终验通过后晋级合并 main`。

## 4. L1/L2 护栏要求与验证命令

```bash
# 运行完整单测（Node >= 18，零第三方依赖）
npm test

# 本地启动 MCP stdio 服务
npm start
```

- **公开仓安全与零依赖红线**：本仓为公开仓，严禁提交任何密钥、内网地址或用户私密数据；保持 `package.json` 零第三方运行时依赖，不无故引入外部包。
- **L1 边界解析 & L2 行为测试**：所有来自 MCP 客户端的 JSON-RPC 请求与工具参数（`query`、`lang`、`slug` 等）必须在 `index.mjs` 入口严格校验并 fail-closed；修改工具协议、检索逻辑或 `data/` 结构时，必须同步在 `index.test.mjs` 补充覆盖并实跑通过。
