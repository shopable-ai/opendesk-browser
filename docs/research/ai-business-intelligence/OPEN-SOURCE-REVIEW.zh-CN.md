# 闲鱼、拼多多客服与知识库源码核查（R1 静态深审）

观察日期：2026-11-30，Asia/Shanghai。状态：SOURCE_REVIEWED / THIRD_PARTY_NOT_RUN。本文是静态代码、许可证及公开商业资料核查，不是生产可用性、安全认证、完整依赖审计或法律意见。未登录第三方平台、未运行第三方代码、未触碰真实商户数据、未查看 Cookie 或密钥、未复制实现进 OpenDesk。UI 结论来自真实路由/模板/导航代码，不包含视觉运行验收。

## 一、对商业决策真正有用的结论

1. 这些项目证明“客服需要商品上下文、连续消息合并、人工接管、规则优先级、订单与发货异常处理”的工程需求；没有任何一个仓库的 Stars 能证明软件收入、利润、付费客户或市场规模。
2. 现有项目已经大量覆盖通用自动回复。OpenDesk 的新价值应接受“省下多少实际接待时间、减少多少错误承诺”的检验，而不是再复制一个功能更全的管理后台。
3. 最值得借鉴的是确定性业务约束：会话/店铺隔离，人工接管后暂停，发送前再次检查，去抖与过期回复丢弃，额度/营业时间，明确拒绝原因。模型提示词里写“最多优惠10%”不能替代金额校验。
4. 最不宜复制的是私有平台认证、风控求解、批量主动触达与未经授权的履约动作。开源仓库有代码不等于 OpenDesk 已获得平台 API 权限；本轮没有验证闲鱼或拼多多的商家官方接入资格。
5. 旧基线有两个需要纠正的许可判断：Customer-Agent 的 README 仅写 MIT，固定树未发现根 LICENSE；xianyuAIauto 根许可证缺失，但其内嵌 XianyuAutoAgent 目录明确带 GPL-3.0。二者不能直接归入“可随意闭源复制”。
6. xianyu-pilot README 顶部明确旧版停止维护并迁至 pro，尽管同文件后面仍保留“长期维护”宣传。应以前置停维护说明为准；不能因 GitHub archived=false 推断仍活跃维护。

## 二、固定版本、许可证与维护快照

每行 SHA 都来自 GitHub ref，随后所有源码读取绑定该 SHA。pushed_at 是元数据时间，不是发布、运行或质量证据。源码复用优先结论均为“参考规则/测试思想，沿用 OpenDesk 现有 owner 独立实现”；没有批准任何直接代码复制。

| 既有ID | 项目与固定 SHA | 许可实读 | 维护快照及来源关系 | 当前复用判断 |
|---|---|---|---|---|
| XY-01 | shaxiu/XianyuAutoAgent · `540bbc26cf02ee6348d997843942776a9be9460b` · main | 根 LICENSE 为 GPL-3.0 | pushed 2026-06-10；README 引用 cv-cat/XianYuApis | 参考意图/商品/上下文模型；不直接纳入闭源包 |
| XY-02 | zhinianboke/xianyu-auto-reply · `89cfe973954e1ecd3b0dd6c93b1ae8d4a12716a5` · main | 根 LICENSE 为 AGPL-3.0 | pushed 2026-11-29；当前 FastAPI/React/MySQL/Redis，不应沿用旧 SQLite 画像 | 参考按账号与商品组织规则、接管暂停、运营事件；不复制整个后台 |
| XY-03 | GuDong2003/xianyu-auto-reply-fix · `42ff2494ec9b25d95b47b492e1ab233b27baf0b0` · main | 根 LICENSE 为 AGPL-3.0 | pushed 2026-11-27；README 明确以 XY-02 为基础框架/初始实现参考，GitHub fork=false 不能证明独立原创 | 将其视作同一技术谱系的改进参考，商业需求去重 |
| XY-04 | xueshengshuma/XianyuAutoAgent · `22ed2e7f58e2971b31234a04b94e10006fddb223` · main | 递归树未见许可证；元数据 license=null | pushed 2026-08-14；README 承认部分代码参考 shaxiu，存在上游许可核查缺口 | 可研究人工确认与回复策略；直接代码复用 BLOCKED_LICENSE |
| XY-05 | dameng2026/xianyu-pilot · `12c664454cce6ba4cd0995ee6baed1aad94905f1` · main | 根 LICENSE 为 Apache-2.0 | pushed 2026-10-01；README 声明旧版停止维护、迁移至 xianyu-pilot-pro；另引用 IAMLZY2018/xianyuapis | 纯业务策略有较清晰参考价值；依赖/上游/新 pro 另审，当前不引入整套服务 |
| XY-06 | chenjicai2024/xianyuAIauto · `860f85a098db88e4ab8ad32116b8f09d8580980e` · main | 根缺失；`XianyuAutoAgent-main/LICENSE` 为 GPL-3.0；另有 DrissionPage 子树许可证，未作依赖清单审计 | pushed 2026-04-05；内嵌上游目录而非只有模糊致谢 | 参考多模态候选与人工接管 UX；不可忽略嵌入上游许可 |
| EC-01 | JC0v0/Customer-Agent · `172f67867bcf2bc2d2d41400009655fd813f001c` · main | README 末尾仅写 MIT；递归树无根 LICENSE，元数据 null | pushed 2026-11-13；已含拼多多及抖店相关代码，但 README 的明确平台描述仍主要拼多多 | 优先参考商品/政策分库、工具调用和渠道隔离测试；直接复用待许可完整性与依赖核清 |

许可证对产品路线的解释：GPL 允许商业分发，但须履行相应许可与源码义务；AGPL 对修改版经网络交互还规定相应源码提供要求。因此“可以商用”和“可以闭源照搬”是不同判断。README 的“仅学习/商业联系作者”与标准许可同时出现时，不代替权利人消除歧义。Apache/MIT 根许可证也不覆盖全部依赖、模型、商标和接入平台权利。官方解释来源：[GNU FAQ](https://www.gnu.org/licenses/gpl-faq.html)；应以固定仓库 LICENSE 和实际交付形态决定下一步审查。

## 三、逐项目业务与 UI 审查

### XY-01：轻量多角色客服原型

读取 [XianyuAgent.py](https://github.com/shaxiu/XianyuAutoAgent/blob/540bbc26cf02ee6348d997843942776a9be9460b/XianyuAgent.py)、[议价示例](https://github.com/shaxiu/XianyuAutoAgent/blob/540bbc26cf02ee6348d997843942776a9be9460b/prompts/price_prompt_example.txt)、[README](https://github.com/shaxiu/XianyuAutoAgent/blob/540bbc26cf02ee6348d997843942776a9be9460b/README.md)、[LICENSE](https://github.com/shaxiu/XianyuAutoAgent/blob/540bbc26cf02ee6348d997843942776a9be9460b/LICENSE)。

源码实现 classifier/price/tech/default，意图可返回 no_reply；把商品描述与历史传入模型，并从系统上下文读取议价轮数。安全过滤是少数联系方式/线下交易关键词；优惠上限主要写入提示词。固定树没有完整业务 Web 工作台，可归为脚本/提示词驱动方案，不能把后续衍生项的 UI 算给它。可借鉴“问题分类→所需事实→候选回复”，但 OpenDesk 必须保留结构化来源和可核验规则，不复刻纯提示词的价格承诺。

### XY-02：多账号运营后台，AI 只是其中一环

读取 [配置服务](https://github.com/zhinianboke/xianyu-auto-reply/blob/89cfe973954e1ecd3b0dd6c93b1ae8d4a12716a5/backend-web/app/services/ai_reply_service.py)、[AI 调度](https://github.com/zhinianboke/xianyu-auto-reply/blob/89cfe973954e1ecd3b0dd6c93b1ae8d4a12716a5/websocket/app/services/xianyu/auto_reply_ai.py)、[回复引擎](https://github.com/zhinianboke/xianyu-auto-reply/blob/89cfe973954e1ecd3b0dd6c93b1ae8d4a12716a5/websocket/app/services/xianyu/ai_reply_engine.py)、[React 路由](https://github.com/zhinianboke/xianyu-auto-reply/blob/89cfe973954e1ecd3b0dd6c93b1ae8d4a12716a5/frontend/src/App.tsx)、[LICENSE](https://github.com/zhinianboke/xianyu-auto-reply/blob/89cfe973954e1ecd3b0dd6c93b1ae8d4a12716a5/LICENSE)。

配置按账号存储，包含折扣限制、最大议价轮数、人工回复暂停开关/时长；AI 调度可跳过已下单买家，并以账号主键和商品 ID 查商品。人工回复暂停按账号、买家、商品维度处理，缺上下文会回退整会话暂停。路由覆盖账号、商品、订单、关键词、消息过滤、卡密、发布、分销及多类日志，明显是运营后台，不是窄客服侧窗。借鉴规则归属和异常诊断，暂缓发货、铺货、卡密等新增业务。仅看到“发送前再查暂停”的 trace 标记，不把读取局部模块升级为整条发送链已经安全或实测通过。

### XY-03：消息聚合、回复前后过滤与维护成本

读取 [引擎](https://github.com/GuDong2003/xianyu-auto-reply-fix/blob/42ff2494ec9b25d95b47b492e1ab233b27baf0b0/ai_reply_engine.py)、[发送前过滤测试](https://github.com/GuDong2003/xianyu-auto-reply-fix/blob/42ff2494ec9b25d95b47b492e1ab233b27baf0b0/tests/test_ai_reply_pre_send_filter.py)、[UI 模板](https://github.com/GuDong2003/xianyu-auto-reply-fix/blob/42ff2494ec9b25d95b47b492e1ab233b27baf0b0/static/index.html)、[README/上游声明](https://github.com/GuDong2003/xianyu-auto-reply-fix/blob/42ff2494ec9b25d95b47b492e1ab233b27baf0b0/README.md)、[LICENSE](https://github.com/GuDong2003/xianyu-auto-reply-fix/blob/42ff2494ec9b25d95b47b492e1ab233b27baf0b0/LICENSE)。

引擎在生成前、锁内、生成后读取接管暂停；按 `(cookie_id, chat_id)` 串行，并让过时消息候选退出。配置可将分类与生成合成一次调用，减少独立分类开销。测试文件明确区分“通知人工但继续回复”和“拦截发送”，本轮未执行测试。导航把自动回复、商品回复、消息过滤、在线消息、发货和通知分开，适合多店运营但对初次用户认知负担较大。不能因支持很多 Provider 就承诺模型能力一致；价格上限仍有提示词依赖，需要确定性业务验证。

### XY-04：建议优先的桌面形态，许可是阻塞

读取 [策略](https://github.com/xueshengshuma/XianyuAutoAgent/blob/22ed2e7f58e2971b31234a04b94e10006fddb223/python_core/runtime/auto_reply_policy.py)、[知识管理](https://github.com/xueshengshuma/XianyuAutoAgent/blob/22ed2e7f58e2971b31234a04b94e10006fddb223/python_core/runtime/item_knowledge_manager.py)、[路由](https://github.com/xueshengshuma/XianyuAutoAgent/blob/22ed2e7f58e2971b31234a04b94e10006fddb223/frontend/src/router/index.tsx)、[README](https://github.com/xueshengshuma/XianyuAutoAgent/blob/22ed2e7f58e2971b31234a04b94e10006fddb223/README.md)。

AutoReplyPolicy 遇人工接管、过短候选、30 秒冷却、未合并连续消息、联系方式/线下词、价格/议价时转为建议。路由为 dashboard/accounts/settings/prompts/analytics/system-logs；README 说明当前 Runtime 只接一个闲鱼账号，第二次连接会替换。其桌面构建说明已提 Tauri，同时保留 Electron 目录措辞，不能只按 README 开头认为是成熟 Electron 多账号产品。可借鉴“拒绝自动发→留下可编辑建议”的交互，不抄源码；未发现明确许可证，且有 shaxiu 上游参考。

### XY-05：确定性业务策略最值得研究，维护已迁移

读取 [确定性 AI 回复策略](https://github.com/dameng2026/xianyu-pilot/blob/12c664454cce6ba4cd0995ee6baed1aad94905f1/apps/api/app/services/ai_auto_reply_policy.py)、[Vue 壳](https://github.com/dameng2026/xianyu-pilot/blob/12c664454cce6ba4cd0995ee6baed1aad94905f1/apps/web/src/App.vue)、[导航](https://github.com/dameng2026/xianyu-pilot/blob/12c664454cce6ba4cd0995ee6baed1aad94905f1/apps/web/src/data/nav.js)、[README](https://github.com/dameng2026/xianyu-pilot/blob/12c664454cce6ba4cd0995ee6baed1aad94905f1/README.md)、[LICENSE](https://github.com/dameng2026/xianyu-pilot/blob/12c664454cce6ba4cd0995ee6baed1aad94905f1/LICENSE)。

策略返回 allowed/reason/local_date/timezone/daily_limit，显式处理 manual/auto/hybrid、营业时段跨午夜、无效配置、人工接管及关键词；额度声明交由 attempt store 原子落实，故本轮仅确认接口与策略，不宣称额度完整链已验证。UI 把账号商品、在线消息、自动化、系统分组，有全局错误/重试与草稿离开保护。借鉴“业务门禁给运营可读原因”；不要复制其风控求解/远程验证业务。旧版 Apache 与停维护是两个独立事实，pro 需要另固定版本审查。

### XY-06：多模态与桌面控制台，隔离模型不能直接外推

读取 [AI 引擎](https://github.com/chenjicai2024/xianyuAIauto/blob/860f85a098db88e4ab8ad32116b8f09d8580980e/XianyuAutoAgent-main/XianyuAgent.py)、[上下文存储](https://github.com/chenjicai2024/xianyuAIauto/blob/860f85a098db88e4ab8ad32116b8f09d8580980e/XianyuAutoAgent-main/context_manager.py)、[UI](https://github.com/chenjicai2024/xianyuAIauto/blob/860f85a098db88e4ab8ad32116b8f09d8580980e/XianyuAutoAgent-main/ui/index.html)、[内嵌 LICENSE](https://github.com/chenjicai2024/xianyuAIauto/blob/860f85a098db88e4ab8ad32116b8f09d8580980e/XianyuAutoAgent-main/LICENSE)。

UI 有经营看板、日志、买家会话、店铺配置、话术模板；单独列图片理解与语音识别配置，避免以聊天模型自动代表视觉/语音能力。SQLite 存储以 chat_id、user_id、item_id 和 item 记录为中心，没有在读到的数据模型中证明多租户/多店完整隔离；多实例部署不等于共享多店数据可以安全合并。参考多模态信息变为文本证据的产品路径，先做截图/图片候选与用户确认。根无许可证不能掩盖其内嵌 GPL。

### EC-01：商品知识与政策知识分工，比万能聊天更重要

读取 [Agent](https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/Agent/CustomerAgent/custom/customer_agent.py)、[商品查询工具](https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/Agent/CustomerAgent/tools/get_product_knowledge.py)、[客服知识工具](https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/Agent/CustomerAgent/tools/search_customer_service_knowledge.py)、[导航](https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/ui/main_ui.py)、[知识 UI](https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/ui/Knowledge_ui.py)、[渠道隔离测试](https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/tests/test_knowledge_channel_scope.py)。

自研 Agent 具有最大工具循环限制、会话上下文压缩及视觉回退；商品知识与客服政策独立查询。UI 顶层是自动回复/关键词/账号/知识库，日志设置在底部；知识页是店铺选择器加商品/客服两个 Tab。测试用相同 shop_id、不同渠道验证检索，说明跨渠道同 ID 不能串店。测试只阅读未运行。源码包含发送商品卡与转人工工具，副作用必须走 OpenDesk 现有授权/回执合同。README 将独立产品“回柚”定位为人工确认的聊天侧面板，这种开源引流→收费协作产品值得作为获客路径案例，但未披露营收。

## 四、知识库基础设施许可对 Build / Integrate 的约束

| 项目 | 固定默认分支及 SHA | LICENSE 实读结果 | 本轮决策 |
|---|---|---|---|
| Dify | main · `3358a6858e1220c50809f8bfbf4b85fbd01cb500` | Apache 修改版；多租户环境须书面授权；使用其前端不得去掉 Logo/版权 | 不当作无条件 Apache。可评估单客户独立后端/API；共享商业 SaaS 需另核授权，当前不接入 |
| FastGPT | main · `f42c7ee40083e03ccd8f53d42b4275d8caff9c88` | 附加条件 Apache；类似 FastGPT 的多租户 SaaS 需授权，控制台 Logo/版权不能移除 | 与 Dify 条款不完全同义；不能一概写“多租户都允许/都禁止” |
| RAGFlow | main · `70ed4c95d7eb4af7d893da7d340a4a02550a3b50` | 根 Apache-2.0 | 文档解析/来源定位集成候选；尚未做资源成本、质量、依赖审计 |
| MaxKB | v2 · `aabcfb3dbeac5b57eca2375ed7b1ef2a77bb59b3` | 根 GPL-3.0 | 不是 Apache；分发集成方案须考虑 GPL 义务，暂不直接纳入闭源包 |
| AnythingLLM | master · `b01447009150507ae0cfd1304e3492fcaf2a92d8` | 根 MIT，保留版权/许可 | 本地优先候选；仍须核服务隔离、依赖、模型与成本，不因 MIT 而重建知识平台 |

固定原文链接：[Dify](https://github.com/langgenius/dify/blob/3358a6858e1220c50809f8bfbf4b85fbd01cb500/LICENSE) · [FastGPT](https://github.com/labring/FastGPT/blob/f42c7ee40083e03ccd8f53d42b4275d8caff9c88/LICENSE) · [RAGFlow](https://github.com/infiniflow/ragflow/blob/70ed4c95d7eb4af7d893da7d340a4a02550a3b50/LICENSE) · [MaxKB](https://github.com/1Panel-dev/MaxKB/blob/aabcfb3dbeac5b57eca2375ed7b1ef2a77bb59b3/LICENSE) · [AnythingLLM](https://github.com/Mintplex-Labs/anything-llm/blob/b01447009150507ae0cfd1304e3492fcaf2a92d8/LICENSE)。

## 五、国内商业证据：不要把成交额、示意数据当软件收入

### 1. 闲鱼智控：公开收费可核，软件收入仍 UNKNOWN

[官方产品与价格](https://xianyu.dongeai.com/)给出基础版 19 元/月、178 元/年；高级版 29 元/月、278 元/年；一份授权两台电脑，Mac Apple 芯片及 Windows。官网说明从 QQ 群购买授权码，提供试用及定制服务，作者自用几个店铺。到 2026-10-28 自报自动发货 2,229 单、回复 2,519 条，是作者店铺运行量，未披露买软件的人数、MRR、利润、CAC 或续费率。不能把软件 UI 的“实际收入”或操作次数当作者的软件营收。可借鉴异常提醒、每笔明细、免费试用→激活码→群内支持；风险是低月费不足以覆盖高频人工支持和平台维护。

### 2. 作者视频：7 天成交 5,000 元是卖家 GMV

B站 [《偷偷用！在闲鱼帮我卖出几千块的智能客服，今天开源免费分享（RPA机器人+Coze智能体）》](https://www.bilibili.com/video/BV1GBkMBmEHk/)，搜索索引显示发布 2026-01-19 14:08:01，简介自报咨询 500+、7 天 AI 成交 5,000 元。对应作者仓库 [xinxinxiangrong1994/xinayu_agent_kefu](https://github.com/xinxinxiangrong1994/xinayu_agent_kefu/blob/f2d98a1ad6cf031a550a3b4a126ac3418ecc5a86/README.md) 固定 `f2d98a1ad6cf031a550a3b4a126ac3418ecc5a86`，README 讲消息聚合、图片理解与跨会话记忆。

收入证据仅 C 级作者自报，且指标是卖家成交额；软件订阅收入、退款、货品成本、利润和归因增量均 UNKNOWN。网页直接打开返回 412，只有搜索索引简介及可读 GitHub README，未观看完整视频、未取得收款凭证，不伪造截图或精确视频时间点。主研究补充核对搜索元数据，发布者昵称为“此生不吃姜”；仍未完整播放，不能称已定位用户原先看过的视频。

### 3. 回柚：与 OpenDesk 直接相似的产品，需要验证差异

来源是 [Customer-Agent 作者 README](https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/README.md)，明确免费本地话术、团队版 AI 推荐与协作、人工审核后发送、带商品/规则依据、主管审核。官网 [huiuai.cn](https://huiuai.cn/) 本轮访问失败，价格/收入/团队规模 UNKNOWN。README 的 UTM 链接可证明作者使用 GitHub 仓库导流，不能据此推算转化率。必须把此项列为最直接替代品，不能说 OpenDesk 的“来源+人审”没有竞品。

### 4. ChatGPT-On-CS / 金销智服：开源展示到商业 SaaS，不重复计数

[README 固定 SHA](https://github.com/cs-lazy-tools/ChatGPT-On-CS/blob/2af901b00f42ce871ea07b3ab1f9919c2b2f33a2/README.md) 展示 6 个介绍视频并用 UTM 导向 [jinxiaoai.com](https://jinxiaoai.com/)；官网把商品知识、场景训练、转人工、接待统计组成一条业务链。收入、实际付费用户、利润、团队规模和成交价格未披露。官网“今日接待”“客服32人在线”属于产品示意，不得写为客户/团队数据；成本计算器的“年度收益691,200元”是输入假设下的人力节省估算，不是经营利润。

许可另有冲突：固定根 LICENSE 是标准 AGPL-3.0，README 却概括“商业使用需要联系授权”。本轮不做权利解释终审；如果要复制代码，先核双授权/附加条款与依赖。其开源分发、官网演示、咨询转销售漏斗是可观察获客方式，效果 UNKNOWN。不要把仓库、旧名、金销云客服、金销智服算成四家。

### 5. 易歪歪与聊天宝：低价替代，而非可证赚钱案例

易歪歪 [价格页](https://www.eyy250.com/price.html) 显示本地版免费，专业 VIP 48 元/年、76 元/2年、98 元/3年；页面页脚仍为 2016–2022，当前实际支付价待核，作为公开旧页面快照，不能当已支付报价。功能付费点是云同步、批量操作、快捷键与更多话术。

聊天宝 [介绍页](https://www.bangkefu.com/intro.html) 给出单账号低至 50 元/年及团队话术/多端同步，表述是起价且该页仍写“9年”；[官网 About](https://www.bangkefu.com/about.html) 当前声称 2011 年起运营。不同页面更新时间不一致，所以只记录公开起价，实际套餐与 AI 额度待核，不用年份冲突推定收入。软件营收与利润均 UNKNOWN。

### 6. xianyu-pilot：技术服务线索，不是已证收入

固定 README 有定制功能、商业版服务、运维托管和社群入口；旧版迁 pro 是真实维护决策。没有收费表、付款证据或团队规模，因此只能记“开源→技术服务/托管”商业模式线索，不能写盈利项目。与 XY-05 同一产品家族，不另增市场主体。

### 补充视频与反证线索（不计软件创业收入案例）

- [闲鱼咸鱼智能AI客服（Chatgpt自动回复+自动发虚拟商品）](https://www.bilibili.com/video/BV1mM4y1J7KR/)，索引日期 2023-06-14，个人手写产品演示，作者收入 UNKNOWN；
- [Web3村长：闲鱼卖家必备管家系统](https://www.bilibili.com/video/BV1kEVp6iEXb/)，2026-05-29，部署教学/开源分发，不能当付费客户；
- [“朋友闲鱼月入5万、3个工具”改写帖](https://aiproducthub.cn/status/32927.html) 和 [“5个开源项目月入3万”改写帖](https://aiproducthub.cn/status/40736.html) 明示二手改写，没有财务口径或原始支付证明，D 级且拒绝作为收入依据；

## 六、反方评审：首个付费试点选中国出海小软件/SaaS团队是否成立

这是一个可执行假设，尚非客户证实结论。好处是资料边界较清楚、人工确认可先跑、技术支持重复问题适合引用来源，并可复用 Browser 既有客服 owner，减少先解决复杂平台自动发送的依赖。相比闲鱼低价托管，单位用户服务成本更有改善空间；目前没有真实数据证明这一空间已存在。

最强反对意见是小团队咨询量可能不足，ChatGPT+人工复制或免费话术已经够用；回柚同样提供“来源+人审”，差异不能只靠描述。试点筛选阈值可假设为每天至少20条咨询、至少50%重复、愿提供经授权且脱敏的历史样本，必须先实际核实。净节省时间须计入复制上下文、核对证据、改稿、切换窗口和修正错误；只计生成速度会高估 ROI。出海客户不天然容易获客：先证明3家可触达目标客户，再谈投放或海外 SEO。若不满足量/节省/付费门槛，应在同类软件代理或实施商中重新筛选，不能立刻扩为通用企业知识库平台。

下一步只建议验证“一组已授权真实历史咨询→带来源草稿→人工判断→净节省时间与愿付价格”。本轮所有客户访谈、付费转化、第三方运行、平台权限、完整依赖审计均 NOT_RUN。

## 七、闲鱼官方接入的已知范围

已阅读[闲鱼小程序客服接入说明](https://open.goofish.com/doc/development/other/xspace.html)。文档描述小程序接入统一客服、商家工作台和伙伴配置的要求；该范围不能外推为普通闲鱼卖家IM开放API，更不证明OpenDesk已经取得资格。反过来也不能说闲鱼不存在任何官方客服入口。真实账号/渠道授权、允许的用途、消息身份、读写边界与持续维护仍须由现有渠道任务验证。本轮不接入、不保存私有认证、不复制风控绕过实现。

## 八、后续国内采购与演示深查补充

[收入证据](REVENUE-EVIDENCE.zh-CN.md)已补闲鱼智控、金销智服多面商业深审，回柚仍PARTIAL。闲鱼智控的作者发布仓库`dev-longshun/xianyu-zhikong@1d51720836654d65f245cf48a8ca8fa48421f57a`明确不提供产品源码，不计OSS。其自动回复原始教程是关键词规则，不能仅因“智能”认定为LLM客服。回柚原始GIF代表帧已查看：商品、候选、来源、填入与团队话术是作者演示，不是本轮实机验收。此补充不改变7个主体代码审计的范围。
