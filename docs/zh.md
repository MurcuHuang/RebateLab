# RebateLab 中文导览

[在线工作台](https://murcuhuang.github.io/RebateLab/) · [模型评测](results.md) · [英文客户简报](briefing.pdf) · [技术架构](architecture.md) · [客户开发方案](field-guide.md)

一家虚构广告代理商申诉季度返利。2B 模型认为有重复入账，4B 模型认为漏了一张发票。系统独立核对结算记录，由分析师确认凭证。所有金额、公司、政策和销售假设均为模拟数据。没有使用雇主资料，也没有实际付款。

## 两分钟体验

1. 在 **Review desk** 点击 **Compare 4B replay**。两个模型对同一段英文给出不同判断，但账本不变。
2. 打开 **Include late invoice**。9 月 29 日交付、10 月 2 日入账的发票让季度净额从 396,000 美元变成 408,000 美元。模拟政策按整季金额计算，返利从 7,920 美元变为 12,240 美元。点击 **Policy** 和 **Decision trace** 查看依据。
3. 在 **Evidence lab** 选择 **Below tier**，把最后一笔金额从 399999 美分改成 400000 美分。净额恰好跨过 40 万美元，费率上升，但申请金额仍不匹配。试着改动申诉话术，金额不会改变。
4. 在 **Evaluation** 查看两个模型一致判错的 A46 和 A48。各自答对 42/48 条，只说明这批五语合成样本上的表现。原始预测、引用和耗时均可下载。
5. 在 **Pilot case** 切换 Agency、Network、Platform，调整业务量和辅助处理比例。用 **Briefing** 向客户解释什么条件下应当暂缓采购。

## 如何复核

使用 Node 24.14 以上的 24 系列版本。运行 `npm ci`、`npm test`、`npm run report`、`npm run local`，打开 http://127.0.0.1:8787 。在线演示使用真实本地推理记录回放，刷新会重置。连接本地服务后，复核记录保存在 SQLite 中。模型推理默认关闭。

Kimi K3.1 Pro 适配器使用严格 JSON Schema，已用本地 HTTP 模拟服务做契约测试，未进行付费推理。仓库报告中的模型性能来自 Ollama 上的两个 Qwen3.5 模型。收益按场景假设计算，不能写成真实客户业绩。详细步骤见[评测方法](methods.md)和[独立审查清单](review.md)。
