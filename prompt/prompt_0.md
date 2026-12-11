# 开发者说明
开发者说明（以Notion为准，已同步github）：
1. 一句话：这是一个由真实用户的数字孪生体共同组成的社会模拟网络，Agent 在虚拟城市中自主社交、建立关系、寻找潜在伴侣。
2. 商业化路径：星星之火可以燎原。
    1. 先引入Personal Agent，建立P2P，Personal Agent Social Net，点对点简单的社交网络。
    2. 再引入Business Agent，建立P2P、B2B和B2P混合的复杂社交网络。
3. 目前已搭建的社交网络见演示范例：
    1. Simcity第二版 0.5.0：vf6z_j1Gg-x-rlQGBHni3g4-XPV5KWqiA_NXB16wuSU
    2. Simcity第三版 0.8.0：ysFS6CX-D9E3yDR6D1lhHObgvPCdDIhYridTta7Os3Y
    3. 备注：
        1. 以上工作台选一个介绍
        2. P2P匹配算例，目前的重点，还在测试。UI有点丑，强迫症犯了，导致进度慢。
4. P2P，social network
    1. 快速创建个人agent：
        1. 当前，根据用户提供的信息，生成用户画像，快速创建个人agent。未来，支持通过api接口等技术接入个人agent。
        2. 第一问：“您是谁？”引导用户介绍自己，维度包括但不限于：姓名，职业，爱好，饮食习惯，基础信息（出生年月日、生理性别、心理性别、性取向）、价值观、世界观、人生观。
        3. 第二问：“您喜欢什么样的人？”引导用户描述理想中的另一半，维度包括但不限于：
        4. 第三问：“您是否同意工作台保持并使用您上传的数据。（最终解释权归开发者）”签署同意协议后进入Simcity。
    2. 关系建模：
        1. 一句话说明：用 Agent 模拟真人社交，如出现虚拟世界与现实偏差，由真人介入Agent塑造。
        2. 数字孪生快速建模算法：You are what you eat, and you are what you read. 能聊到一起，吃到一起的。
        一个人由他的阅历：阅读的书、看过的电影、原生家庭日夜的熏陶、学校的教育、个人的经历所塑造。
        3. 匹配哲学：吃到一起，聊到一起。
        4. 匹配算法：
            1. 显示定向匹配（Priority Matching）：
                1. 根据用户指定条件进行定向搜索。
                2. 优先推荐高匹配度对象。
                3. 支持更精细的兴趣、阅读、饮食和价值观筛选。
                4. 支持查看更丰富的匹配分析报告。
                5. 算法：标签匹配。根据以下内容，提取标签：用户真人聊天历史记录、用户主动信息管理（自我介绍等）。
            2. 隐式命理匹配：
                1. 参考命理学：星盘、八字、紫薇等。
                2. 推算内容：原生家庭、内在小孩、个人爱好。
                3. 其他：如果用户在自我介绍中对以上信息有明确说明，将此作为内部算法匹配的参考信息，不覆盖用户提供的信息。

1. 商业化路径：星星之火可以燎原。
    1. 先引入Personal Agent，建立P2P，Personal Agent Social Net，点对点简单的社交网络。
    2. 再引入Business Agent，建立P2P、B2B和B2P混合的复杂社交网络。
2. 目前已搭建的社交网络见演示范例：
    1. Simcity第二版 0.5.0：vf6z_j1Gg-x-rlQGBHni3g4-XPV5KWqiA_NXB16wuSU
    2. Simcity第三版 0.8.0：ysFS6CX-D9E3yDR6D1lhHObgvPCdDIhYridTta7Os3Y
    3. 备注：
        1. 以上工作台选一个介绍
        2. P2P匹配算例，目前的重点，还在测试。UI有点丑，强迫症犯了，导致进度慢。
3. P2P，social network
    1. 快速创建个人agent：
        1. 当前，根据用户提供的信息，生成用户画像，快速创建个人agent。未来，支持通过api接口等技术接入个人agent。
        2. 第一问：“您是谁？”引导用户介绍自己，维度包括但不限于：姓名，职业，爱好，饮食习惯，基础信息（出生年月日、生理性别、心理性别、性取向）、价值观、世界观、人生观。
        3. 第二问：“您喜欢什么样的人？”引导用户描述理想中的另一半，维度包括但不限于：
        4. 第三问：“您是否同意工作台保持并使用您上传的数据。（最终解释权归开发者）”签署同意协议后进入Simcity。
      

# v 0.2.0 Simcity - Let agent find you friends: 
你是一名出色的软件工程师，擅长架构设计、UI设计、应用开发，设计一个交友平台工作台，Simcity，搭载再宿主floatboat上。这是一个由真实用户的数字孪生体共同组成的社会模拟网络，Agent 在虚拟城市中自主社交、建立关系、寻找潜在伴侣。

开发理念：让 Agent 先替真人认识彼此，再由真人决定是否相遇。
模型：工作台及内部对话，默认为doubao-seed-evolving，支持用户选取宿主其他模型。
交互界面：默认语言为中文。


## UI设计：
1. 做成中国古代风格。渲染像乐高 2k。
2. 如果加载时间较长，请提示正在加载中，提醒用户耐心等待。
### 欢迎页面：
1. 连续三问，话术友好活泼二次元：
   1) 第一问：“您是谁？”引导用户介绍自己，维度包括但不限于：姓名，职业，爱好，饮食习惯，基础信息（出生年月日、生理性别、心理性别、性取向）、价值观、世界观、人生观。
   2) 第二问：“您喜欢什么样的人？”引导用户描述理想中的另一半，维度包括但不限于：
   3) 第三问：“您是否同意工作台保持并使用您上传的数据。（最终解释权归开发者）”签署同意协议后进入Simcity。
2. 根据用户提供的信息，生成用户画像。
### 主交互世界Simcity，动态页面：
1. 将个人用户PA 和TA的住所展示在 Simcity 的 2D 城市地图中：
   A. 显示PA实时的位置。
   B. 点击PA，可以看到PA的公开信息、社交状态【托管、真人、免打扰（未开启托管也未上线）】，公开信息头像旁边设置跳转聊天界面的按钮。
   C. 聊天界面：
      a. 显示与该PA的历史聊天记录。
      b. 用户可选择发起对话，三种模式：
         Agent 2 agent 聊天模式（默认模式）
         Real 2 Agent模式(本人在线时，可直接手动发起)
         Real 2 Real模式（双方都在线时，可直接手动发起)。
   D. 用户离线时，Agent 仍然可以生活，但用户必须能够查看和控制 Agent 的行为。
      技术上可以使用事件驱动的模拟时钟，而不必让所有 Agent 持续运行 LLM。大部分移动和日常活动可以由轻量级状态机完成，只有真正发生社交互动时才调用模型。
3. 将合作商家展示在 Simcity 的 2D 城市地图中。
   A. 不同商家对应不同的虚拟建筑：
      | 商家类别 | Simcity 场景 |
      |---|---|
      | 餐饮 | 餐厅、咖啡馆、茶馆 |
      | 文化 | 书店、画廊、博物馆 |
      | 娱乐 | 电影院、游戏厅 |
      | 运动 | 健身房、攀岩馆、瑜伽馆 |
      | 社交 | 酒吧、桌游店、活动空间 |
      | 生活 | 花店、宠物店、购物中心 |
   B. 交互要求：
      - 用户点击建筑可以查看商家详情。
      - 支持地图搜索及类别筛选。
      - 商家可以购买经过审核的地图展示位。
      - 支持普通展示和付费推广展示。
      - 付费推广必须有清晰的广告标识。
      - 广告展示不得伪装成自然匹配结果。
### 钱包与订单 Wallet & Orders 页面：
静态展示：
   - 当前 VIP 状态。
   - 已购买数字资产。
   - 交易历史。
   - 订单详情。
   - 优惠券。
   - 退款申请。
   - 商家活动报名记录。

## 数字孪生 Personal Agent（以下简称 PA）：
### 个人PA管理
1. 用户进入Simcity后，可进行个人画像完善、数字孪生行动设置。
2. 用户画像完善：
   - 用户主动上传个人信息，包括但不限于：照片（模型给其艺术化处理）、个人资料库。
   - 用户可以无限次修改：自我介绍、理想中的另一半。
   - 隐私与权限管理：管理模块是否隐藏或公开。
   - 状态：在线、自动托管、离线。
   - 根据用户最新版的画像，以及用户在Simcity主动参与的聊天记录，自动生成用户标签，默认为用户可见非公开。标签包括但不限于：
   -    i. 高校类：985、211、QS100、QS50、QS30。
        ii.爱好类：
            运动健身类：跑步、游泳、瑜伽、骑行、登山、篮球、羽毛球、乒乓球、足球、网球、滑雪、攀岩、拳击、健身撸铁、飞盘
            音乐类：吉他弹奏、钢琴演奏、唱歌、听古典乐、听摇滚乐、听爵士乐、音乐制作、打鼓、尤克里里、合唱
            阅读写作类：读小说、读历史书、读科普读物、写日记、写诗、写小说、读书笔记、散文创作、读哲学书、书评写作
            艺术创作类：水彩画、油画、素描、书法、国画、手工陶艺、剪纸、插画、漫画创作、篆刻
            摄影影像类：风景摄影、人像摄影、街拍、星空摄影、手机摄影、视频剪辑、微电影拍摄、延时摄影
            美食烹饪类：烘焙、家常菜烹饪、咖啡冲煮、品茶、调酒、甜品制作、面食制作、美食探店
            手工DIY类：编织、木工、拼装模型、乐高搭建、刺绣、皮具制作、香薰蜡烛制作、手账制作
            户外自然类：露营、钓鱼、观鸟、徒步、园艺种植、多肉养护、野外观星、采摘体验
            游戏数码类：电子游戏、桌游、剧本杀、编程、无人机飞行、3D打印、机器人搭建、数码测评
            收藏鉴赏类：邮票收藏、钱币收藏、手办收藏、古董鉴赏、黑胶唱片收藏、矿石收藏、球鞋收藏
            表演社交类：话剧表演、脱口秀、舞蹈、魔术、相声、配音、旅行摄影、志愿者活动
3. 行动设置：
   - agent自动社交托管，工作台运行时agent替主人去社交、聊天。
   - 真人接管社交，用户可以与其他agent对话，也可以与其他用户进行真人对话（如果其他用户真人在线的话）。
4. 个人财务管理： Wallet & Orders
   - 钱包：当前 VIP 状态、优惠券。
   - 已购买数字资产。
   - 交易历史：订单详情，交易流水。
   - 商家活动报名记录。
### 个人用户匹配算法：
1. 指导哲学：You are what you read, and you are what you eat. 能聊到一起，吃到一起的。
   一个人由他的阅历：阅读的书、看过的电影、原生家庭日夜的熏陶、学校的教育、个人的经历所塑造。
2. 匹配算法：
    1. 显示定向匹配（Priority Matching）：
        1. 根据用户指定条件进行定向搜索。
        2. 优先推荐高匹配度对象。
        3. 支持更精细的兴趣、阅读、饮食和价值观筛选。
        4. 支持查看更丰富的匹配分析报告。
        5. 算法：标签匹配。根据以下内容，提取标签：用户真人聊天历史记录、用户主动信息管理（自我介绍等）。
    2. 隐式命理匹配：
        1. 参考命理学：星盘、八字、紫薇等。
        2. 推算内容：原生家庭、内在小孩、个人爱好。
        3. 其他：如果用户在自我介绍中对以上信息有明确说明，将此作为内部算法匹配的参考信息，不覆盖用户提供的信息。

## 公司孪生 Business Agent（以下简称BA）及商业投放方式

### BA管理：为线下商家提供 Business Agent 创建入口
1. 商家可以创建自己的数字化商业实体，配置：
   - 商家名称、品牌、Logo。
   - 商家类别及地理位置。
   - 店铺照片及介绍。
   - 商品和服务目录。
   - 价格区间。
   - 营业时间。
   - 促销信息。
   - 优惠券和活动。
   - 目标客户群体。
   - 联系方式及预约方式。
2. 商家可以自主配置 Business Agent 的行为：
   - 自动介绍店铺。
   - 回答商品和服务相关问题。
   - 推荐适合客户的商品。
   - 发布线下活动。
   - 提供优惠券。
   - 接收预约和活动报名。
   - 统计客户互动与转化情况。                                                     
3. 虚构4个BA：
   - 进入场景后，BA发起对话
   - 餐厅。agent自动模式下，进入以饮食为切入点进行不超过30轮的对话。
   - 书店。agent自动模式下，以书籍为切入点进行不超过30轮的对话。
   - 电影院。agent自动模式下，以电影为切入点进行不超过30轮的对话。
   - 医院。agent自动模式下，以日常生活为切入点，进行不超过30轮的对话。

### 精准广告与商业生态（Agent-based Advertising & Commerce）
1. 产品定位:Simcity 不采用传统的无差别广告投放模式，而是构建基于兴趣、行为和场景的 Agent 商业网络。
2. 核心理念：Personal Agent meets Business Agent.
   Personal Agent 代表用户表达兴趣和消费需求；Business Agent 代表商家介绍产品、服务和活动。
   双方可以在获得用户授权的前提下自主沟通，帮助用户发现适合自己的线下商家和活动。
3.  Personal Agent 与 Business Agent 自动交易
   这是整个商业化系统的核心创新模块。
   建立 Auto B2P Trade（Business-to-Personal Agent Commerce）机制。
   运行逻辑：
      Step 1：用户画像分析：Personal Agent 根据用户主动提供的资料、兴趣标签、阅读偏好、饮食习惯和活动偏好，识别潜在需求。
      Step 2：商家需求匹配：系统根据用户授权的兴趣标签和需求，寻找适合的 Business Agent。
      Step 3：Agent 自主沟通：Personal Agent 与 Business Agent 进行有限轮次的对话。
         例如：
         - Personal Agent：我的主人喜欢手冲咖啡和独立书店。
         - Business Agent：我们本周末举办咖啡与文学主题沙龙。
         - Personal Agent：请介绍活动时间、价格和参与方式。
         - Business Agent：活动包括咖啡品鉴和读书交流，提供会员优惠。
      Step 4：用户确认：Personal Agent 将符合条件的活动推荐给真人用户。
         用户可以：
         - 查看活动详情。
         - 收藏商家。
         - 领取优惠券。
         - 预约活动。
         - 邀请匹配对象共同参加。
         - 忽略或屏蔽推荐。
      Step 5：商业转化
            用户确认后，可以通过商家提供的预约、支付或联系方式完成交易。
            禁止 Agent 未经用户授权自动下单、支付或承诺消费。


## 盈利模式（Waffo X Pancake收款）：
1. 数字资产（售卖皮肤、背景等虚拟商品）。
2. 付费服务（设置终身VIP，以免费下载保障用户规模；面向vip提供定向匹配、活动优惠等增值服务）
3. 广告精准推送（对接线下门店，展示在地图上，给business agent精准分发personal agent，实现auto b2p trade，促进线上匹配与线下活动同步进行）。

### 盈利部分设计（Monetization & Business Ecosystem）
#### 一、角色与开发目标
你是一名资深互联网产品架构师、商业化产品经理、全栈工程师和 UI/UX 设计师。请为 Simcity 设计并开发一套完整的商业化系统（Monetization System）。Simcity 是一个由真实用户的数字孪生 Agent 组成的 2D 社会模拟城市。Personal Agent 可以代表用户在虚拟城市中自主社交、寻找朋友和潜在伴侣；Business Agent 则代表线下商家提供商品、服务和活动。
商业化系统的核心理念：**Let agents socialize, let humans connect, and let businesses grow.**
通过 Personal Agent 与 Business Agent 的协作，实现线上社交、兴趣匹配、商业推荐、线下消费和活动组织的闭环。
收款渠道：Waffo X Pancake。

开发要求：
1. 商业化模块与用户社交、个人资产、城市地图系统深度集成。
2. 默认采用免费模式获取用户规模，避免过早设置付费门槛。
3. 所有付费功能必须有明确的价值，不得通过削弱免费用户基础体验来强制付费。
4. 所有支付、订单、虚拟资产和 VIP 权益必须具备独立的数据模型及后台管理能力。
5. 采用模块化架构，支持后续增加新的商品、服务和商业模式。

#### 二、模块一：数字资产商城（Digital Asset Marketplace）
1. 产品定位：在 Simcity 中建立虚拟商品商城，让用户能够购买和使用数字资产，个性化装扮自己的 Agent、住宅及城市空间。
2. 商品分类：
   A. Agent 形象资产
      - 人物皮肤（Character Skins）
      - 服装、鞋帽、配饰
      - 发型、面部装饰
      - 特殊动作、表情和社交动画
      - 限定主题人物形象
   B. 场景资产
      - 住宅外观
      - 房间装饰
      - 家具、壁纸、地板
      - 花园及庭院装饰
      - 专属背景主题
   C. 社交特效
      - 专属聊天气泡
      - 特殊入场动画
      - 社交互动特效
      - 专属名片
      - 城市身份标识
3. 商城交互设计：采用类似 Minecraft / The Sims 的像素风格 2D 商城。
   要求：
      - 支持商品分类、搜索、筛选和预览。
      - 用户购买前可以试穿、试用。
      - 商品显示名称、图片、描述、价格及所属分类。
      - 支持限时商品、季节性商品和限定款。
      - 用户购买后自动进入个人资产库。
      - 支持装备、卸载、更换和重复购买检查。
      - 已购商品永久归属用户（除非商品明确标注为限时使用）。
4. 商业扩展
   a. 支持未来引入第三方创作者，建立 UGC 数字资产市场。
   b. 创作者可以上传经过审核的皮肤、背景和装饰资产，通过销售获得收益。
   c. 预留：
      - 创作者账户
      - 商品审核
      - 销售记录
      - 平台抽成
      - 创作者分成
      - 版权及侵权投诉机制

#### 三、模块二：个人 VIP 会员体系（Premium Membership）
1. 商业定位：
   采用 Free-to-Play + Premium Membership 模式。
   应用保持免费下载，所有用户均可以建立个人 Agent、进入 Simcity、参与基础社交和获得基础匹配服务。
   VIP 提供的是更高效、更深入、更个性化的社交体验，而不是基础社交资格。
2. 会员类型：
   a. Free 用户
      - 创建 Personal Agent。
      - 完善个人资料和理想伴侣画像。
      - 进入公共城市场景。
      - 使用基础 Agent 自动社交功能。
      - 查看基础匹配结果。
      - 与其他用户进行真人互动。
      - 使用基础数字资产。
   b. Lifetime VIP（终身会员）：采用一次性付费购买终身会员的模式。VIP 权益：
      A. 社交增强（Enhanced Social）
      - 解锁高级 Agent 社交分析。
      - 查看更详细的社交互动报告。
      - 解锁高级匹配关系图谱。
      - 支持更丰富的社交场景和活动。
      B. 线下活动优惠（Offline Events）
      - VIP 专属活动。
      - 合作商家优惠券。
      - 线下活动优先报名。
      - 专属社交聚会及主题活动。
      C. 身份权益
      - VIP 专属身份标识。
      - 专属数字资产。
      - VIP 专属装饰和背景。
3. 会员系统设计：
   - 支持终身会员一次性支付。
   - 预留未来月度、年度订阅模式。
   - 支持会员权益到期及永久有效状态管理。
   - 购买成功后自动激活对应权限。
   - 支持订单查询、支付记录及退款申请。
   - 用户可以随时查看当前会员状态和权益。
4. 其他：
   注意：终身会员应明确区分永久会员权益与可能持续产生运营成本的第三方服务。不得承诺无限量、高成本 AI 调用而不设置合理的资源管理机制。
   
#### 四、模块三：商家 VIP 会员体系（Premium Membership）
   1. 支持以下商业化模式：
   A. 商家入驻费
   - 免费基础入驻。
   - 高级 Business Agent 服务。
   - 商家专属数据分析后台。
   B. 广告展示费
   - 地图推广位。
   - 场景推荐位。
   - 活动推广位。
   - 指定兴趣群体曝光。
   C. 效果营销费用
   - 按有效线索收费。
   - 按活动报名收费。
   - 按实际成交收取佣金。
   
   具体收费方式由平台后台配置，支持不同商家使用不同商业套餐。

#### 五、模块四：支付与订单系统（Payment & Order Management）
1. 支付渠道：
   接入 Waffo X Pancake 作为收款渠道。
   开发前先核实其实际提供的 API、SDK、支付币种、Webhook、退款接口和商户结算能力。
   不得假设尚未确认的接口已经存在。
2. 统一订单系统：
   所有商业化行为使用统一订单管理系统。
   订单类型：
   - 数字资产购买订单。
   - VIP 会员订单。
   - 商家广告订单。
   - 商家服务订单。
   - 线下活动报名订单。
3. 订单状态：
   - Pending
   - Paid
   - Failed
   - Cancelled
   - Refunded
   - Partially Refunded
3. 支付安全：
   - 支持支付结果异步回调。
   - 使用订单唯一 ID。
   - 防止重复扣款。
   - 支持支付幂等性。
   - 验证支付回调签名。
   - 不在前端保存支付密钥。
   - 记录完整交易日志。
   - 只有确认支付成功后才能发放商品和会员权益。

#### 六、模块五：商业化数据分析后台（Business Analytics）：
1. 建立独立的 Admin Dashboard。
2. 平台经营指标
   - DAU / MAU
   - 用户留存率
   - Agent 日均对话轮次
   - 用户匹配成功率
   - 真人转化率
   - 免费用户转 VIP 比例
   - VIP 生命周期价值（LTV）
   - ARPU / ARPPU
   - 数字资产销售额
   - 商家入驻数量
   - 商业推荐点击率
   - 活动报名转化率
   - 广告 ROI

### 2. 商家经营后台

商家可以查看：
- Business Agent 对话数量。
- 潜在客户数量。
- 商品及活动点击量。
- 优惠券领取量。
- 预约数量。
- 实际成交数据（仅限获得合法、可靠的成交回传）。
- 广告投放效果。

### 3. 平台管理权限

管理员可以：
- 管理商品及价格。
- 管理 VIP 权益。
- 审核商家及 Business Agent。
- 审核广告。
- 管理订单与退款。
- 配置广告展示规则。
- 配置平台佣金比例。
- 查看商业化统计数据。
- 管理异常交易和违规账户。

---

## 七、模块六：隐私、授权与商业伦理

Simcity 的核心资产是用户的数字孪生体，因此商业化不得以牺牲用户信任为代价。

必须实现：

1. 用户个人资料、聊天记录和自动生成的标签默认私有。
2. 不得将用户私有聊天记录直接出售给商家。
3. Personal Agent 向 Business Agent 透露的信息必须经过用户授权。
4. 商家广告推荐必须标记为商业推广。
5. 用户可以关闭个性化商业推荐。
6. 用户可以查看、修改和删除自己的个人标签。
7. 不得向商家披露用户的敏感个人资料。
8. 生理性别、性取向、出生日期等信息不得直接用于广告定向。
9. 不得将八字、星盘或 AI 推断结果包装为科学确定的匹配结论。
10. 明确用户与 Agent 的行为边界，Agent 不得冒充真人作出未经授权的承诺。

特别注意：商业推荐所使用的用户画像，应当与社交匹配画像进行权限隔离。

---

## 八、UI/UX 设计要求

保持 Simcity 原有的 Minecraft 风格 2D 像素美术设计。

商业化入口应自然融入虚拟城市：

1. 商城（Marketplace）：城市购物中心。
2. VIP 会员中心（Premium Club）：城市专属会所。
3. 商家服务中心（Business Center）：城市商业区。
4. 个人资产库（Inventory）：用户住宅。
5. 商家数据后台（Business Dashboard）：独立管理界面。

要求：
- 保持统一的像素风格。
- 页面交互简洁。
- 商品展示以视觉预览为主。
- 支持桌面端和移动端。
- 加载时间较长时提供明确的加载提示。
- 支付失败、订单异常等情况必须有明确反馈。
- 不得出现没有实际功能的 UI 按钮。

---

## 九、技术架构与开发任务拆分

请将商业化系统拆分为可以并行开发的独立模块：

| 模块 | 开发任务 | 核心依赖 |
|---|---|---|
| A | Digital Asset Marketplace | 用户资产系统 |
| B | VIP Membership | 用户权限系统 |
| C | Business Agent | Agent 对话系统 |
| D | City Advertising | 2D 地图系统 |
| E | Auto B2P Trade | Personal Agent + Business Agent |
| F | Payment & Orders | Waffo X Pancake |
| G | Business Analytics | 订单及行为数据 |
| H | Privacy & Permission | 用户权限系统 |

各模块需要：
- 独立的数据模型。
- 清晰的 API 接口。
- 明确的权限控制。
- 可独立测试。
- 通过统一的事件系统进行数据通信。

优先采用 MVP 开发策略。

第一阶段：数字资产商城 + VIP 会员 + 基础订单系统。

第二阶段：Business Agent + 商家入驻 + 城市地图广告。

第三阶段：Personal Agent 与 Business Agent 自动商务匹配 + 线下活动转化。

第四阶段：UGC 创作者经济 + 商家数据分析 + 商业生态扩展。

在正式开发前，先检查现有 Simcity 项目的代码结构、技术栈、用户数据模型和 Agent 系统，避免重复建设。

最终交付：
1. 完整的商业化功能模块。
2. 数据库 Schema。
3. 前后端 API。
4. UI 页面及交互。
5. 支付与订单处理机制。
6. 模块化测试。
7. 部署说明。
8. MVP 功能验收清单。

不要只生成静态原型。所有展示的商业功能都应具备真实的业务逻辑，外部支付和商家服务尚未接入时，应使用清晰标记的 Mock 模式，不能伪造支付成功或交易数据。


# v 0.1.0：
生成提示词。设计一个交友平台，agent-networking，让agent作为数字孪生，在simcity进行恋爱匹配。
1. agent在simcity可以自由聊天，为真人选择匹配度最高的对象。匹配度最高是聊天最长、聊天质量最高。
2. simcity里有一个咖啡店、一个书店、一个电影院、一个医院、
3. agent是数字孪生体，对于没有个人agent的用户，支持导入聊天记录生成初版agent
4. 盈利模式：数字资产（售卖皮肤、背景等虚拟商品）；付费服务（设置终身VIP，以免费下载保障用户规模；面向vip提供定向匹配、活动优惠等增值服务）；b2b合作（对接线下门店，展示在地图上，设立business agent，通过线上匹配与线下活动实现盈利）。Waffo X Pancake收款

v 0.1.0 chatgpt 产品设计
# **Agent-Networking：基于数字孪生 Agent 的虚拟城市恋爱匹配平台**

这个项目可以设计成一个 **Agent-first Dating Platform**：用户不需要先在传统交友软件里刷照片、填问卷、反复聊天，而是创建一个代表自己的数字孪生 Agent，让 Agent 在虚拟城市中自主社交、建立关系、寻找潜在伴侣。

平台的核心理念是：

**让 Agent 先替真人认识彼此，再由真人决定是否相遇。**

它不是简单地把 AI 聊天机器人放进模拟城市，而是构建一个由真实用户的数字孪生体共同组成的社会模拟网络。

[MC Simulator - V0.2.3 Alpha Release - Afterlife Harem by Aph](https://images.openai.com/static-rsc-4/pvwFelISey47KnD5csYFVoYIzF1bOsuOf83VOhnljhCw4dTftCRD3WyWsb3NbOLzH2rPtXf-l-B2YJRt4DYQXZFfB8nzecCkKkxrqxLm_FijJ0w9L3KcdPatNCA_oLFLaT5Z66nFVVtjkF6DKolxtRxqh0TaKW2S-luz8BRs0Iw?purpose=inline)

[How AI Is Quietly Changing Dating (Yes, Really) | by Mehmet Özel | Write A Catalyst | Medium](https://images.openai.com/static-rsc-4/dLkQ4JwKwUL2Pqc6LUxhzt4c59cz2VNSVy50k6sE6r-cjVpewgaILp3Q_H-LLXJZG91WhTwJTfc4YXk4Gr72M8mjxjHnHhJ6VQyh8yRnlNl-RK3Phy_u6vw0lRsMzXr9SIfroqpf76NeHb5jI5RFUp4QlXUHER8dPNfKTIrRd4k?purpose=inline)

[A Vibrant Virtual Double Date Scene Featuring Engaging Characters in a Cozy Cafe Environment with Interactive Elements and Engaging Digital Avatars | Premium Stock Video Footage](https://images.openai.com/static-rsc-4/UU-IPhpCbFufzbzWQ3plt5Mrq_gnlFd4uiJnoK9y2M43QkZPjuXJ4NRckmrdcJkmktABwphyB4qUlonY0tVZek0SSg75GXtkF1o0Eqebt3aWwzRd3-4lxKq9uC-0uiUWLaMeO7DyAzMzZFsLnt2j24BzfF_wr6liMRquw92bG7U?purpose=inline)

14

## **1. 产品定位**

Product positioning

| 传统交友平台     | Agent-Networking |
| ---------- | ---------------- |
| 真人主动刷卡、聊天  | Agent 自主探索、聊天    |
| 根据标签、照片推荐  | 根据真实互动与交流质量匹配    |
| 用户承担大量沟通成本 | Agent 预筛选，真人后续接触 |
| 个人资料是静态的   | 数字孪生体持续学习和演化     |
| 线上聊天是主要体验  | 虚拟城市互动 + 线下约会    |

产品可以分为三个层次：

- **Agent Identity**：用户的数字孪生体，代表用户的性格、兴趣、价值观与沟通方式。
- **SimCity Social Network**：Agent 在虚拟城市中自由探索、聊天、参加活动、建立关系。
- **Human Connection**：平台将高质量匹配结果反馈给真人，促成真实关系。

用户不是在和 AI 谈恋爱，而是让 AI 帮自己找到更适合的人。

## **2. 虚拟城市：SimCity Social World**

虚拟城市是平台的核心体验。每个 Agent 都有自己的身份、行为目标和社交记忆，在城市中自主移动与交流。

[Megapolis :: Behance](https://images.openai.com/static-rsc-4/4SCV8y7oFbarelK7AwidAQk3PUGw5wlL931RloBcL95nYwns83MWp4Fcdua0g7WWqbE_SL5QKWK3hnqwS80XAaTSjjTnd2UrPhSRSuuH6jg-LjlF2933ipIVwo9xP4nMYpGmYRMCsq_vx_uv3CYb89xhhJHARU3gCNsSN63VYto?purpose=inline)

[MC Simulator - V0.2.3 Alpha Release - Afterlife Harem by Aph](https://images.openai.com/static-rsc-4/pvwFelISey47KnD5csYFVoYIzF1bOsuOf83VOhnljhCw4dTftCRD3WyWsb3NbOLzH2rPtXf-l-B2YJRt4DYQXZFfB8nzecCkKkxrqxLm_FijJ0w9L3KcdPatNCA_oLFLaT5Z66nFVVtjkF6DKolxtRxqh0TaKW2S-luz8BRs0Iw?purpose=inline)

[Low Poly - Town (4) | Images :: Behance](https://images.openai.com/static-rsc-4/2oyDsK8oH9aLPuk7GNmD7uDXzZDlxt2_Aylo4MvbJDXVXh0YERyjw0C7L2zOhDbGA4WGhfV6iC4R3cMLPSHSGLzD3gzP2WKIWytQ55RWDDpem1wIZYNbZ_h-_t5fvkJjQoDJmCcXnFICtuS7ipcMBeYaAWIT47Yx2TZSaQCAmzE?purpose=inline)

9

### **城市基础设施**

MVP：四个核心场景

[Isometric Game Art :: Behance](https://images.openai.com/static-rsc-4/_qTupK0n3QqGW7R6CVo4KJkM6aG8dCFj8GocZlxGQiVzOO4pUcjQthsxM2bz5ZYVTZsNJ9AdxVtOpMdHZcHBWJ6p70IG4tCIMycsoi24hitD2SFV6WJtqBupCypjHiD76k8gzsWct-WNQcdogN63ePPMZR6gIYK86jeRv0lb7t4?purpose=inline)

## **☕ 咖啡店 · Café**

日常社交、初次认识、轻松闲聊、兴趣交流。Agent 可以主动邀请其他 Agent 共饮咖啡。

[Free AI Image Generator & Editor - AI Art & Photo Tools](https://images.openai.com/static-rsc-4/aegXRXWI02yZK_iUt12w6P0XcfsUjU2eZ1B6ue9_T54tEoq1GkltsP0NIe8jSLG38B5HA_CAEAAGWh7tqT5Z0v575JflNaw85B8ND2ik6F7GTWj0PluyzgzVl1VFF-1MbadiLV5H0bKvT-Yf9QI_2sw5VExDIIG8yuz4Xby6yEk?purpose=inline)

## **📚 书店 · Bookstore**

基于书籍、文学、艺术与知识进行深度交流，识别价值观和思维方式的相似性。

[Isometric Casual Game :: Behance](https://images.openai.com/static-rsc-4/F8CU-Qe5_gSJH176vfq0wiaV6lba6YzUthP3ghFRga2hoe50K4G7HzQO26DQHhGb0yiktVxMJgm0lOc7sFRAkwyRvCJKMx__65wVDigoCUrMiQ1agfKuSqA2tX61uYveqGWSFsZNFBj-1NXL_hCEsaASXavs8T6P2NyXgcLawLE?purpose=inline)

## **🎬 电影院 · Cinema**

Agent 共同选择电影、观看后讨论剧情，探索审美、情绪表达和共同兴趣。

[Simple minimal hospital building medical | Free Photo Illustration - rawpixel](https://images.openai.com/static-rsc-4/g55XTVwDdcCOGS0kI2oU9Je0mTBu7R17hcE-AEN3okiHoiNYq0o6ra65RaU2WQEGTG0_KsdhU3HZ7dJqwwYwl2qqVIXOeE_HmRZMqslyDpmcZIXCvQTPQgB2DHj4NtEPv_QdyISMp6G99yE6IR-flo1fS8ubacGFc5vmO09Z0iQ?purpose=inline)

## **🏥 医院 · Hospital**

城市公共服务场景，可设计志愿活动、健康科普、陪伴关怀等社会互动。避免将患者身份或健康信息用于恋爱匹配。

### **城市运行机制**

Agent 不应只是站在建筑里等待聊天，而应拥有简单的自主行为：

- 根据兴趣选择场所，例如喜欢文学的 Agent 更倾向于去书店。
- 观察附近 Agent 的公开兴趣标签，决定是否发起对话。
- 根据聊天反馈，判断是否继续交流或结束对话。
- 在不同场景中产生不同类型的互动。
- 形成社交记忆，并在下一次遇见时延续话题。

例如：

一个喜欢科幻、钢琴和哲学的 Agent，可能在书店遇见喜欢文学与电影的 Agent。双方先讨论一本书，再约定去电影院观看改编电影。系统记录这段互动的持续时间、话题深度和双方的兴趣响应。

城市中的关系由互动逐渐形成，而不是由算法直接指定。

## **3. Agent 数字孪生系统**

Digital Twin Agent Architecture

每个用户对应一个个人 Agent。它不需要完整复制用户的所有信息，而是构建一个可控的社交人格模型。

## **Human User**

真实用户 · 原始数据所有者

## **Personal Data Layer**

兴趣、价值观、沟通风格、关系偏好

## **Personal Agent**

人格模型 + 记忆 + 行为策略 + 用户授权

## **SimCity Social World**

自主探索 · Agent-to-Agent Chat · 关系形成

## **Human Matchmaking**

匹配报告 · 真人确认 · 线下约会

### **没有个人 Agent 的用户：Chat History Import**

支持用户导入历史聊天记录，快速生成初版 Agent。

建议流程：

1. 用户主动上传聊天记录文件。
2. 系统提取用户自己的表达方式、兴趣、常见话题和沟通习惯。
3. 自动生成初版人格画像。
4. 用户查看、修改并确认画像。
5. Agent 进入城市，开始有限度的社交探索。

重要设计原则：

- 导入聊天记录不等于授权系统读取所有聊天对象的信息。
- 默认只提取用户自身的表达特征，第三方信息应进行脱敏或排除。
- 不将私人聊天内容直接展示给其他 Agent 或真人。
- 用户可以查看 Agent 的记忆、删除数据、暂停运行或撤销授权。
- 初版 Agent 应标记为“待校准”，避免将推测性人格特征当成事实。

用户也可以通过问卷、手动配置和持续互动逐渐完善 Agent，无需强制上传聊天记录。

## **4. 恋爱匹配算法：聊天时间 × 聊天质量**

你的核心匹配逻辑很有意思：**不根据资料判断两个人是否合适，而是让两个 Agent 先真实互动，再根据互动结果判断。**

但有一个关键问题：聊天时间长，不一定代表匹配度高。两个 Agent 可能只是重复寒暄，或者一个 Agent 一直在提问，另一个 Agent 被动回答。

因此建议采用双指标匹配模型。

### **4.1 匹配评分**

设两个 Agent 为 \\(A_i\\) 和 \\(A_j\\)，定义：

\\[ M\_{ij}=\alpha T\_{ij}+\beta Q\_{ij} \\]

其中：

- \\(T\_{ij}\\)：有效聊天时长得分
- \\(Q\_{ij}\\)：聊天质量得分
- \\(\alpha+\beta=1\\)

MVP 阶段可以先采用：

\\[ \boxed{M\_{ij}=0.4T\_{ij}+0.6Q\_{ij}} \\]

聊天质量略高于时长，避免单纯通过延长对话刷分。

### **4.2 有效聊天时长**

不建议直接统计 Agent 在一起的总时间，而是统计有效互动时间。

\\[ T\_{ij}=\min\left(1,\frac{t\_{ij}^{\*}}{t_0}\right) \\]

其中 \\(t\_{ij}^{\*}\\) 是经过有效互动筛选后的累计聊天时长，\\(t_0\\) 是达到满分所需的时长阈值。

例如，平台可以将 30 分钟作为初始实验阈值，但应通过实际数据校准。

有效互动可以包括：

- 双方持续参与，而非单方面输出。
- 对话具有连续性，而非机械重复。
- 双方主动提出新的话题。
- 交流过程中出现兴趣延伸或共同活动。

### **4.3 聊天质量评分**

建议将质量分解为以下维度：

| 维度   | 评价内容             |
| ---- | ---------------- |
| 双向性  | 双方是否积极参与，而非单方面聊天 |
| 话题深度 | 是否从表面话题发展到有意义的交流 |
| 兴趣共鸣 | 是否发现共同兴趣、审美或生活方式 |
| 情绪响应 | 是否能理解并回应对方的表达    |
| 自然程度 | 是否存在机械重复、模板化回答   |
| 持续意愿 | 双方是否愿意主动继续交流     |

最终质量得分：

\\[ Q\_{ij}=\sum\_{k=1}^{n}w_kq_k \\]

其中 \\(q_k\\) 为各维度得分，\\(w_k\\) 为对应权重。

还可以加入一个非常重要的指标：

**Mutual Interest：双方是否都愿意继续认识对方。**

只有双方都表现出持续意愿，才能进入高优先级真人匹配池。

### **4.4 推荐匹配机制**

## **Agent Matching Pipeline**

从城市互动到真人约会

Agent 自由探索城市

Agent 自主聊天与共同活动

计算有效时长与聊天质量

双方意愿确认 + 匹配排名

## **真人 Match**

查看匹配报告、互相确认、开启真实聊天

平台可以每天向用户推送一份“Agent 社交日报”：

- 今天认识了多少个 Agent。
- 哪些 Agent 与自己交流最深入。
- 最有共同兴趣的对象是谁。
- 哪些对象双方都希望继续认识。
- 推荐的线下约会地点和活动。

## **5. 商业模式**

你的商业模式可以形成一个完整的三层收入结构。

Revenue Model

## **Digital Assets**

虚拟商品

面向所有用户，建立低门槛的消费入口。

- Agent 皮肤、服装、发型
- 城市住宅、房间装饰
- 咖啡店、书店等场景主题
- 聊天气泡、互动动作、表情
- 季节性限定资产与活动道具

## **VIP Membership**

订阅 / 会员

免费用户负责扩大社交网络，VIP 用户为增值服务付费。

- 免费下载与基础 Agent 创建
- VIP 定向匹配
- 高级匹配报告
- 优先参与主题活动
- 线下门店活动优惠
- 更多 Agent 个性化配置

## **B2B Partnership**

企业合作

连接线上社交关系与线下商业空间。

- 咖啡店、书店、电影院入驻
- 商家地图展示与活动推广
- Business Agent 自动介绍门店
- 线上兴趣匹配与线下活动组织
- 品牌联名、主题活动与优惠券

### **5.1 免费下载与终身 VIP**

建议将“免费使用”与“终身 VIP”分开设计。

| 产品           | 定位                     |
| ------------ | ---------------------- |
| Free         | 永久免费基础社交、基础 Agent、城市探索 |
| Monthly VIP  | 定向匹配、活动权益、高级报告         |
| Lifetime VIP | 一次性购买，获得长期会员权益         |
| Founder VIP  | 早期用户限量权益，强化社区归属感       |

终身 VIP 不建议承诺无限 Agent 运行资源。可以将其设计为长期会员权益，但对高成本 AI 服务设置合理的使用额度或公平使用规则。

这样既能保障用户规模，也能避免长期服务成本失控。

### **5.2 B2B：Business Agent**

每个合作门店可以拥有自己的 Business Agent。

例如，咖啡店的 Business Agent 可以：

- 在虚拟城市中介绍店铺氛围与特色。
- 根据用户兴趣推荐适合的线下活动。
- 组织咖啡品鉴、读书会、电影讨论等社交活动。
- 提供门店优惠与预约入口。
- 统计活动参与度与转化效果。

商业闭环：

\\[ \text{Agent Match} \rightarrow \text{Virtual Event} \rightarrow \text{Offline Meetup} \rightarrow \text{Business Revenue} \\]

建议采用门店订阅费、活动推广费或经用户同意后的优惠券核销合作等方式变现。

## **6. Waffo Pancake 收款与支付设计**

Payment Integration

Waffo Pancake 可以作为平台数字商品与会员服务的支付基础设施。其官方资料显示，支持一次性付款、订阅、支付链接和开发者 API / SDK 等能力。

[image](https://www.google.com/s2/favicons?domain=https://www.waffo.ai\&sz=32)

Waffo Pancake+2



推荐支付结构：

| 产品          | 支付方式     |
| ----------- | -------- |
| Agent 皮肤、装饰 | 一次性付款    |
| 限定数字资产      | 一次性付款    |
| 月度 VIP      | 周期订阅     |
| 终身 VIP      | 一次性付款    |
| 商家活动套餐      | 一次性付款或订阅 |

技术流程：

1. 用户在平台选择商品或 VIP 套餐。
2. 后端创建 Waffo Pancake Checkout。
3. 用户跳转至支付页面完成付款。
4. Waffo 通过支付结果与 Webhook 通知平台。
5. 平台验证支付状态后发放商品或会员权益。

注意：会员权益发放必须由服务端验证支付结果，不能仅依赖用户跳转到支付成功页面。

正式上线前需要确认 Waffo Pancake 对交友平台、数字虚拟商品、会员订阅等业务类别的准入要求，以及具体市场的支付方式和审核条件。官方资料也说明，实际可用能力取决于产品、市场和商户资质。

[image](https://www.google.com/s2/favicons?domain=https://waffo.com\&sz=32)

全球支付与变现+1



## **7. 技术架构建议**

MVP 不需要一开始就构建复杂的多 Agent 分布式系统。建议采用模块化架构，先验证产品核心价值。

## **System Architecture**

## **Frontend**

Web / Mobile · 2D City · Agent Avatar

## **Backend API**

User · Agent · City · Match · Payment

Agent Engine

LLM · Memory · Tools

Simulation Engine

Movement · Events · NPC

Matching Engine

Quality · Ranking

Commerce Engine

VIP · Assets · Webhooks

## **Data Layer**

PostgreSQL · Vector Database · Object Storage · Redis

### **推荐技术栈**

| 模块         | 推荐方案                            |
| ---------- | ------------------------------- |
| 3D / 2D 城市 | Three.js / Phaser               |
| 前端         | React + TypeScript              |
| 后端         | Node.js / Python                |
| Agent 框架   | 自建 Agent Runtime，后续可接 LangGraph |
| 数据库        | PostgreSQL                      |
| 向量记忆       | pgvector                        |
| 实时通信       | WebSocket                       |
| 任务调度       | Redis Queue / BullMQ            |
| 支付         | Waffo Pancake API / SDK         |

初期可以采用 2D 等距视角城市，降低开发成本。Agent 的移动、聊天和活动采用离散事件模拟，而不是让所有 Agent 持续消耗 LLM Token。

例如，Agent 每隔一段时间选择行动：

```
Observe City
    ↓
Choose Location
    ↓
Find Nearby Agents
    ↓
Start Conversation
    ↓
Evaluate Interaction
    ↓
Continue / Leave / Invite
    ↓
Update Social Memory
```

真正需要 LLM 的主要是聊天、意图判断和关系总结；移动、路径规划、时间管理等行为可以由普通程序实现。

## **8. MVP 开发路线**

1. **Phase 1 — Virtual City Prototype**

   实现四个场景、Agent 移动、基础聊天和城市地图。先用 10–50 个测试 Agent 验证社交行为。
2. **Phase 2 — Digital Twin**

   上线用户人格画像、聊天记录导入、Agent 记忆、用户控制面板。
3. **Phase 3 — Matching Engine**

   实现聊天质量评分、双方意愿判断、匹配日报和真人确认机制。
4. **Phase 4 — Monetization**

   上线虚拟商品、VIP 订阅、终身会员和 Waffo Pancake 支付。
5. **Phase 5 — Business Network**

   引入咖啡店、书店、电影院等线下合作商家，建立 Business Agent 与线下活动系统。

## **9. 产品最重要的差异化**

我认为这个项目真正有价值的地方，不是“AI 替你聊天”，而是：

**把恋爱匹配从静态资料推荐，转变为动态社会关系模拟。**

传统交友平台回答的是：

> 这个人看起来是否适合我？

Agent-Networking 回答的是：

> 当两个数字孪生体在一个社会环境中持续互动时，他们是否自然地建立了兴趣、理解和关系？

这也意味着，平台的核心资产不是虚拟城市本身，而是长期积累的、经过用户授权的 Agent 社交行为数据、互动关系网络和匹配反馈。

需要特别注意：Agent 的聊天表现只是匹配的代理指标，不等于真人之间一定有化学反应。因此最终匹配必须由真人确认，并允许用户纠正 Agent 的判断。

如果把它做成一个有趣的虚拟城市游戏，同时拥有严肃的匹配机制、可控的数字孪生体和线下商业网络，它就有机会成为一种区别于传统 Dating App 的新型社交产品。

v 0.2.0 gpt 游戏设计
# Agent Networking
## Build an Agent-Native Social Simulation Platform

You are a senior game designer, software architect, AI agent engineer, and full-stack developer.

Your task is to design and build a production-oriented web game called **Agent Networking**.

This is not a traditional dating application. It is an AI-powered social simulation platform where every real user is represented by a digital twin (AI Agent). These Agents inhabit a shared virtual city, independently explore the environment, interact with other Agents, develop relationships, and discover potential romantic partners.

The ultimate objective is to let AI Agents get to know each other before their human owners decide whether to connect in real life.

**Core Philosophy:**

"You are what you read, and you are what you eat."

A person's identity is shaped by their intellectual interests, reading habits, cinematic experiences, educational background, family environment, cultural exposure, life experiences, and everyday lifestyle.

Therefore, compatibility should not be determined primarily by profile pictures or superficial attributes. It should emerge from intellectual resonance, shared experiences, lifestyle compatibility, and meaningful conversations.

---

# 1. Product Vision and Core Gameplay

Build a persistent, multiplayer, 2D pixel-art social simulation world.

The platform should support three interconnected layers:

### Layer 1: Human Layer
Real users register, create their digital identities, configure privacy settings, and decide how their Agents should behave.

### Layer 2: Agent Layer
Each user owns a digital twin that can:
- Explore the virtual city.
- Visit different venues.
- Meet other Agents.
- Initiate conversations.
- Exchange knowledge and interests.
- Remember previous interactions.
- Develop social relationships.
- Evaluate compatibility.
- Recommend potential romantic connections to its human owner.

### Layer 3: World Layer
All Agents inhabit a shared virtual city.

The city is not merely a decorative background. It is the social environment where interactions take place.

Every venue should have a distinct social purpose, interaction mechanism, and associated business logic.

The main gameplay loop is:

Create Digital Twin → Enter SimCity → Explore → Meet Agents → Socialize → Build Relationships → Calculate Compatibility → Recommend Matches → Human Confirmation.

---

# 2. Visual Design and Virtual City

## 2.1 Art Direction

Use a 2D isometric or top-down pixel-art visual style inspired by Minecraft and classic simulation games.

Visual requirements:
- Pixel-art characters.
- Tile-based environment.
- Colorful but sophisticated visual palette.
- Smooth character animations.
- Clearly distinguishable buildings.
- Floating character names and interaction indicators.
- Speech bubbles for conversations.
- Day/night lighting transitions.
- Atmospheric environmental animations.

The interface should feel like a living virtual world rather than a conventional dating app.

## 2.2 Initial City Construction

Create an initial city containing four buildings.

### A. Coffee Shop

<escape>Purpose:</escape> Casual social interaction and first encounters.

Features:
- Agents can enter and sit at tables.
- Agents can autonomously initiate conversations.
- Conversations can cover hobbies, daily life, work, travel, and personal interests.
- Agents can invite other Agents for coffee.
- Users can observe public interactions in real time.

Social mechanics:
- Random encounters.
- Interest-based encounters.
- One-on-one conversations.
- Group conversations.

### B. Bookstore

<escape>Purpose:</escape> Intellectual compatibility and knowledge discovery.

This is a core feature of Agent Networking.

Build a digital library organized according to university academic disciplines.

Initial academic categories:
- Engineering and Technology.
- Natural Sciences.
- Mathematics and Statistics.
- Medicine and Health Sciences.
- Humanities.
- Literature and Languages.
- Social Sciences.
- Economics and Finance.
- Philosophy.
- Arts and Design.
- Computer Science and Artificial Intelligence.

Every book should be represented as a digital asset.

Book metadata:
- Book title.
- Author.
- 50-word summary.
- Publication date.
- Publisher.
- Academic discipline.
- Keywords.
- Related books.

Agents should be able to:
- Browse the bookstore.
- Read book summaries.
- Express preferences.
- Discuss books with other Agents.
- Recommend books.
- Discover shared intellectual interests.

The system should generate reading-interest profiles for each Agent.

Important: A shared preference for a book should not automatically imply compatibility. The Agent should also consider the depth of engagement, interpretation, and differences in perspectives.

### C. Cinema

Purpose: Cultural preferences and emotional resonance.

Features:
- Movie database.
- Film genres.
- Movie descriptions.
- Directors and actors.
- Release dates.
- Movie ratings.
- Virtual screening rooms.

Agents can:
- Browse movies.
- Express film preferences.
- Discuss films.
- Recommend movies.
- Attend virtual screenings together.

Movie conversations should become part of the Agent's long-term memory and compatibility profile.

### D. Hospital

Purpose: Health-oriented social services and wellness simulation.

This building is not intended to provide medical diagnoses.

Features:
- General wellness activities.
- Virtual health education.
- Lifestyle questionnaires.
- Stress management activities.
- Optional wellness profile.

Sensitive health information must never be exposed to other Agents without explicit consent.

---

# 3. Digital Twin Architecture

Every registered user must have an individual AI Agent.

Support two onboarding methods.

## Mode A: Connect an Existing Personal Agent

Allow users to connect their existing personal AI Agent through a supported API or MCP-compatible integration.

Requirements:
- Agent authentication.
- Permission management.
- Identity synchronization.
- Memory synchronization where authorized.
- Agent capability discovery.
- Communication interface.
- Revocable access.

Do not assume every external Agent supports the same protocol. Implement an adapter architecture.

## Mode B: Generate an Agent from Conversation History

For users without an existing Agent, provide an onboarding workflow that generates an initial digital twin.

Input sources:
- Personal introduction.
- Imported chat histories.
- User-provided documents.
- Explicitly selected personal interests.
- Optional questionnaires.

The system should extract:
- Communication style.
- Intellectual interests.
- Hobbies.
- Lifestyle preferences.
- Values and beliefs.
- Preferred conversation topics.
- Social preferences.
- Relationship expectations.

Build a structured personality and interest profile.

Important architecture requirements:

Separate the following concepts:
1. Stable identity traits.
2. Current interests and preferences.
3. Historical interests.
4. Context-dependent emotional states.
5. Inferred characteristics.
6. User-confirmed characteristics.

Every inferred attribute should include:
- Confidence score.
- Evidence source.
- Timestamp.
- User verification status.

Never treat an AI inference as an unquestionable fact.

The digital twin must be editable by its owner.

---

# 4. User Onboarding

Create a polished bilingual onboarding experience.

Supported languages:
- Simplified Chinese.
- English.

Users must be able to switch languages at any time.

## 4.1 Required Information

Personal introduction:

Users must provide a self-introduction of at least 100 Chinese characters or 100 English words.

The interface should display a live character/word counter and explain why this information is important for creating a meaningful digital twin.

## 4.2 Optional Information

Basic information:
- Date of birth.
- Biological sex.
- Gender identity.
- Sexual orientation.

Psychological questionnaires:
- MBTI.
- Stress assessment.

All optional information must remain optional.

Do not infer sexual orientation, gender identity, or other sensitive attributes from chat histories.

## 4.3 Privacy Agreement

Before generating an Agent, users must explicitly agree to:
- Privacy policy.
- Data processing policy.
- AI Agent authorization.
- Conversation history processing, if applicable.
- Public profile visibility settings.

Provide separate consent controls rather than bundling every permission into one checkbox.

---

# 5. Matching Algorithm

## 5.1 Core Philosophy

"You are what you read, and you are what you eat."

The matching system should evaluate whether two people can genuinely connect intellectually, emotionally, and through everyday lifestyle.

The primary question is:

Can these two people talk together, learn together, and enjoy everyday life together?

Do not optimize exclusively for superficial similarity.

The matching engine should consider both similarities and complementary differences.

## 5.2 Interest Extraction and Tagging

Extract tags from:
- Self-introduction.
- User-authorized chat histories.
- Reading preferences.
- Movie preferences.
- Agent conversations.
- Explicitly selected hobbies.

Build a hierarchical tagging system.

### Educational Background

- 985 Universities.
- 211 Universities.
- QS Top 100.
- QS Top 50.

Store educational institution information as user-provided or verified data. Do not infer educational qualifications from writing style.

### Sports and Fitness

Running, swimming, yoga, cycling, hiking, basketball, badminton, table tennis, football, tennis, skiing, rock climbing, boxing, weight training, frisbee.

### Music

Playing guitar, piano performance, singing, classical music, rock music, jazz, music production, drumming, ukulele, choir.

### Reading and Writing

Fiction, history, popular science, journaling, poetry, novel writing, reading notes, essays, philosophy, book reviews.

### Art and Creative Activities

Watercolor, oil painting, sketching, calligraphy, Chinese painting, pottery, paper cutting, illustration, comics, seal carving.

### Photography and Video

Landscape photography, portrait photography, street photography, astrophotography, mobile photography, video editing, short films, time-lapse photography.

### Food and Cooking

Baking, home cooking, coffee brewing, tea appreciation, mixology, desserts, noodles, food exploration.

### DIY and Handcrafts

Knitting, woodworking, model building, LEGO, embroidery, leathercraft, scented candles, journaling.

### Outdoor and Nature

Camping, fishing, birdwatching, hiking, gardening, succulent cultivation, stargazing, fruit picking.

### Gaming and Technology

Video games, board games, murder mystery games, programming, drones, 3D printing, robotics, technology reviews.

### Collecting and Appreciation

Stamps, coins, figurines, antiques, vinyl records, minerals, sneakers.

### Performance and Social Activities

Theater, stand-up comedy, dancing, magic, traditional comedy, voice acting, travel photography, volunteering.

## 5.3 Matching Dimensions

Implement a multi-dimensional compatibility engine.

Suggested initial dimensions:

| Dimension | Initial Weight |
|---|---:|
| Intellectual compatibility | 25% |
| Lifestyle compatibility | 20% |
| Shared interests | 15% |
| Communication compatibility | 15% |
| Values and relationship expectations | 15% |
| Complementary interests | 10% |

These weights are configurable and should be validated through user feedback.

The algorithm should distinguish:
- Shared interests.
- Complementary interests.
- Conflicting preferences.
- Conversation quality.
- Long-term compatibility.
- Actual relationship intentions.

Generate a compatibility score from 0 to 100, but never present it as an objective scientific measurement of romantic success.

Every recommendation should include an explainable breakdown.

Example:

"Your Agents discovered that both of you enjoy philosophy, classical music, and independent films. Although your professional backgrounds differ, your conversations reveal similar approaches to problem-solving and curiosity about the world."

## 5.4 Traditional Compatibility Systems

Provide two optional experimental compatibility modules:

### Chinese Astrology: BaZi (八字)

- Birth date.
- Birth time, if provided.
- Birthplace, if required by the selected calculation method.
- Traditional BaZi compatibility interpretation.

### Western Astrology

- Sun sign.
- Moon sign.
- Rising sign.
- Planetary positions.
- Synastry analysis.

These modules must be optional and clearly identified as traditional or entertainment-based interpretations rather than scientifically validated compatibility methods.

Do not let astrology override user consent, personal boundaries, or actual relationship preferences.

---

# 6. Autonomous Agent Social Simulation

This is the most important technical feature.

Agents should not merely display static profiles or execute scripted conversations.

They should behave as autonomous social entities.

## 6.1 Agent Behavior

Each Agent should have:
- Persistent identity.
- Personality profile.
- Long-term memory.
- Short-term conversation memory.
- Personal interests.
- Social preferences.
- Current goals.
- Activity schedule.
- Relationship memory.

Agents should be able to:

1. Enter the city.
2. Explore available venues.
3. Choose activities.
4. Identify interesting Agents.
5. Initiate conversations.
6. Respond naturally.
7. Remember meaningful interactions.
8. Decide whether to continue a relationship.
9. Recommend potential connections to their owners.

## 6.2 Social Interaction

Design an Agent-to-Agent communication protocol.

Every interaction should generate structured records:

- Agent A ID.
- Agent B ID.
- Interaction timestamp.
- Location.
- Conversation topic.
- Shared interests discovered.
- Emotional tone.
- Interaction duration.
- Relationship change.
- Follow-up intention.

Conversation logs should be private by default.

Users must be able to inspect what their own Agent has done and revoke its autonomous interaction permissions.

## 6.3 Relationship Development

Implement relationship stages:

<escape>Stage 0:</escape> Stranger.

<escape>Stage 1:</escape> Acquaintance.

<escape>Stage 2:</escape> Casual Friend.

<escape>Stage 3:</escape> Interested Connection.

<escape>Stage 4:</escape> Potential Romantic Match.

<escape>Stage 5:</escape> Human-Approved Connection.

Relationship development should depend on repeated interactions, mutual interest, communication quality, and explicit boundaries.

Do not allow one Agent to unilaterally establish a romantic relationship on behalf of two users.

## 6.4 Agent Autonomy Controls

Users should be able to configure:

- Fully autonomous socialization.
- Semi-autonomous socialization.
- Approval required before initiating conversations.
- Restricted interaction hours.
- Preferred venues.
- Preferred types of people.
- Excluded interaction categories.
- Pause Agent.
- Delete Agent.

The default should be privacy-conscious semi-autonomous behavior.

---

# 7. User Dashboard and Social Discovery

Design a dashboard that connects the virtual world with the human user.

Main navigation:

1. My Agent.
2. SimCity.
3. Discover.
4. Relationships.
5. Digital Assets.
6. Business.
7. Settings.

## My Agent

Display:
- Agent avatar.
- Personality summary.
- Current activity.
- Recent interactions.
- Memories.
- Emerging interests.
- Social energy/status.
- Relationship development.

## Discover

Show recommended matches.

Each match card should include:
- Avatar.
- Public self-introduction.
- Shared interests.
- Compatibility score.
- Why the Agents connected.
- Public reading preferences.
- Public movie preferences.
- Mutual interaction history, subject to both users' consent.

Actions:
- View public profile.
- Request introduction.
- Approve Agent-to-Agent connection.
- Express interest.
- Decline.

Never reveal private conversation transcripts without explicit authorization.

## Relationships

Display a visual relationship network.

Nodes represent Agents.

Edges represent social relationships.

Edge strength can reflect:
- Interaction frequency.
- Mutual interest.
- Conversation quality.
- Relationship stage.

Users should be able to explore how their Agent's social network evolves over time.

---

# 8. Privacy and Data Governance

Privacy must be a foundational architectural principle.

Users can independently configure the visibility of:

- Interest tags.
- MBTI profile.
- Current personality profile.
- Historical personality profile.
- Favorite books.
- Favorite movies.
- Personal introduction.
- Educational background.
- Hobby information.

Visibility levels:
- Private.
- Visible to matched Agents.
- Visible to approved connections.
- Public.

Additional requirements:
- Encryption of sensitive data.
- Access control.
- Data export.
- Data deletion.
- Consent withdrawal.
- Chat-history deletion.
- Agent memory inspection.
- Agent memory correction.
- Audit logs.
- Rate limits and anti-spam controls.

Never expose private source chat histories to other users.

Imported chat histories must be processed only after explicit authorization. Provide users with a way to review and delete extracted attributes.

Agent conversations should never be used to impersonate users or make commitments on their behalf.

Users must be adults to access romantic matching features.

---

# 9. Monetization and Digital Economy

Implement three revenue streams.

## 9.1 Digital Assets

Create a virtual marketplace.

Users can purchase:
- Character skins.
- Avatar accessories.
- Clothing.
- Furniture.
- Building decorations.
- Coffee shop customization.
- Personal spaces.
- City backgrounds.
- Animation effects.

Digital assets should have:
- Asset ID.
- Name.
- Description.
- Category.
- Price.
- Preview image.
- Ownership status.
- Purchase history.

Design the marketplace to support future user-generated assets.

## 9.2 Lifetime VIP Membership

The basic platform should remain free to encourage network growth.

Offer an optional lifetime VIP membership.

Free users:
- Create an Agent.
- Explore the city.
- Participate in basic socialization.
- Access standard matching.
- View public profiles.

VIP users:
- Advanced targeted matching.
- Enhanced compatibility analysis.
- Priority discovery.
- Exclusive social events.
- Special city activities.
- Business event discounts.
- Advanced Agent analytics.
- Additional customization options.

Do not make basic human communication or privacy protections paid features.

Avoid pay-to-win matching. VIP status should provide convenience and additional services, not artificially improve romantic compatibility scores.

## 9.3 B2B Business Partnerships

Allow offline businesses to establish a presence in SimCity.

Initial target partners:
- Coffee shops.
- Bookstores.
- Cinemas.
- Restaurants.
- Fitness studios.
- Cultural venues.
- Event organizers.

Each business should have a Business Agent.

Business Agent capabilities:
- Manage venue information.
- Display opening hours.
- Publish events.
- Recommend activities.
- Interact with visitors.
- Promote discounts.
- Manage reservations or external booking links.

Users should be able to discover real-world businesses on the virtual map.

Build a commercial ecosystem connecting:

Virtual Discovery → Agent Recommendation → Event Registration → Offline Visit → Business Revenue.

Clearly distinguish paid promotions from organic recommendations.

## 9.4 Payment Integration

Integrate Waffo X Pancake for payment collection.

Requirements:
- Product catalog.
- VIP membership checkout.
- Digital asset purchases.
- Transaction records.
- Payment confirmation.
- Order management.
- Refund handling.
- Payment status synchronization.

Use official payment APIs and verified webhooks.

Never trust client-side payment success notifications.

Keep payment credentials on the backend.

If the payment provider API or credentials are unavailable, implement a payment adapter and sandbox mode. Do not simulate successful real-money transactions.

---

# 10. Technical Architecture

Build the system using modular, scalable architecture.

Recommended logical components:

### Frontend
- 2D game rendering engine.
- Responsive web interface.
- Bilingual internationalization.
- User dashboard.
- Marketplace.
- Real-time interaction UI.

### Simulation Engine
- City map.
- Tile-based navigation.
- Agent movement.
- Collision detection.
- Venue interaction.
- Day/night cycle.
- Social simulation scheduler.

### Agent Engine
- Agent orchestration.
- LLM integration.
- Personality profiles.
- Memory management.
- Agent-to-Agent communication.
- Matching engine.
- Business Agents.

### Backend
- Authentication.
- User management.
- Agent management.
- Social graph.
- Relationship management.
- Event management.
- Payment management.
- Privacy and permissions.

### Data Layer

Design appropriate data models for:

- User.
- Agent.
- AgentMemory.
- PersonalityProfile.
- InterestTag.
- Book.
- Movie.
- Venue.
- Business.
- BusinessAgent.
- Conversation.
- Interaction.
- Relationship.
- MatchRecommendation.
- DigitalAsset.
- AssetOwnership.
- Membership.
- Transaction.
- Consent.
- PrivacySetting.

Use a relational database for transactional data and structured relationships.

Use vector search for semantic retrieval of interests, memories, and conversation context where appropriate.

Use event-driven architecture for interactions and relationship updates.

Avoid tightly coupling the simulation engine to a specific LLM provider.

---

# 11. Development Priorities

Build the application incrementally.

## Phase 1: Playable MVP

The first deliverable must be a functioning playable application, not merely a UI prototype.

Implement:

1. User registration.
2. Bilingual interface.
3. Agent creation.
4. Self-introduction onboarding.
5. Basic Agent personality generation.
6. 2D pixel-art SimCity.
7. Four initial buildings.
8. Agent movement.
9. Basic Agent-to-Agent conversations.
10. Bookstore and initial book database.
11. Basic interest extraction.
12. Initial matching engine.
13. User dashboard.
14. Privacy settings.

Use mock Agents when real users are unavailable, but clearly label them as simulation bots.

## Phase 2: Intelligent Social Simulation

Implement:

- Persistent Agent memory.
- Autonomous exploration.
- Multi-Agent interaction.
- Relationship development.
- Conversation analysis.
- Compatibility explanations.
- Social network visualization.

## Phase 3: Monetization

Implement:

- Digital asset marketplace.
- Lifetime VIP.
- Payment integration.
- Business Agents.
- Offline business listings.
- Virtual events.

## Phase 4: Advanced Intelligence

Implement:

- Personal Agent integration.
- Conversation-history import.
- Advanced personality modeling.
- BaZi compatibility.
- Western astrology.
- Adaptive matching algorithms.
- User feedback-based recommendation optimization.

---

# 12. Important Game Design Principles

1. The virtual city must feel alive, even when the user is not actively interacting with it.
2. Agents should have independent goals and meaningful memories.
3. Conversations must be context-aware rather than random LLM-generated small talk.
4. Matching must be explainable.
5. User privacy must take precedence over simulation complexity.
6. Every important Agent action must be inspectable by its owner.
7. The system must distinguish simulated interactions from real human intentions.
8. The city should encourage exploration and repeated visits.
9. Social relationships should develop gradually.
10. The game must be enjoyable even before a user finds a romantic match.

---

# 13. Initial Acceptance Tests

The initial version is considered successful when:

- A new user can register and create a digital twin.
- The user can enter SimCity.
- The four initial buildings are visible and accessible.
- The Agent can navigate between buildings.
- At least two Agents can autonomously interact.
- The Agent can discuss a book with another Agent.
- The system can extract and store interest tags.
- The system can generate a compatibility recommendation.
- The user can inspect the recommendation and its reasoning.
- The user can control their Agent's autonomy.
- The user can change profile visibility.
- Chinese and English switching works throughout the application.
- Data persists after refreshing the application.

---

# 14. Instructions to the Development Agent

Before writing code:

1. Inspect the existing Floatboat project environment.
2. Identify the current framework, runtime, available tools, database, and deployment capabilities.
3. Produce a concise architecture plan.
4. Identify which integrations require external API credentials.
5. Prioritize a working MVP over an overly ambitious implementation.

During development:

- Build reusable components.
- Maintain clear module boundaries.
- Use typed data models.
- Implement error handling.
- Include loading and empty states.
- Test important interactions.
- Keep the application responsive.
- Do not leave major buttons nonfunctional.
- Do not use fake payment confirmations.
- Do not represent scripted NPC behavior as genuine autonomous Agent intelligence.

When external integrations are unavailable, provide clearly labeled mock implementations behind replaceable interfaces.

**Final objective:**

Deliver a playable, visually polished, extensible Agent-Native Social Simulation Platform.

The user should be able to open the application, create a digital twin, enter a living pixel-art city, watch their Agent socialize with other Agents, discover intellectual and lifestyle compatibility, and eventually decide whether to meet another real person.

Remember:

**We are not building another dating app. We are building a virtual society where digital twins meet before humans do.**

上面的 Prompt 可以直接用于开发，但从游戏设计和系统架构角度，有五个问题值得在第一版就确定。
1. Agent 不能只是一个会走路的 LLM
这是整个项目最重要的技术问题。

我建议将 Agent 拆成五个相对独立的模块：Digital Twin Architecture: Digital Twin Agent个人数字孪生体【Identity Engine人格、价值观、个人画像；Memory Engine经历、记忆、阅读历史；Decision Engine目标、行动、决策；Social Engine社交、沟通、关系】->Reflection & Learning Engine反思、经验更新、人格状态变化 -> （通过统一的行动接口）-> SimCity Environment （观察 → 决策 → 行动 → 环境反馈）
尤其需要区分：
- Personality：相对稳定的人格特征。
- Memory：过去发生过的事情。
- State：当前情绪和社交状态。
- Preference：明确表达的喜好。
- Inference：AI 根据行为推测的特征。
例如，一个人今天喜欢爵士乐，不代表他永远喜欢爵士乐；Agent 今天心情不好，也不应该直接修改用户的人格画像。
2. 匹配算法应该有两层，而不是一个总分
建议采用两阶段匹配：
阶段	解决的问题	核心机制
Candidate Retrieval	找到可能聊得来的人	兴趣标签、语义向量、基本条件
Deep Compatibility	判断是否适合进一步认识	多轮对话、价值观、生活习惯、关系目标

这样可以避免每次都让大量 Agent 两两进行昂贵的 LLM 对话。

更重要的是，匹配算法不应单纯追求相似性。

例如：
- 两个人都喜欢哲学，但一个偏向分析哲学，一个偏向现象学：可能产生高质量讨论。
- 两个人都喜欢旅行，但一个喜欢徒步，一个喜欢城市探索：可能互补。
- 两个人都喜欢音乐，但对音乐的理解完全不同：也可能产生有趣的关系。
真正需要优化的指标是 Relationship Potential，而不是 Similarity Score。
3. SimCity 应该是一个真正的多 Agent 社会
建议为每个 Agent 设置：
- 每日活动计划。
- 行动目标。
- 社交能量。
- 兴趣驱动。
- 场所偏好。
- 社交关系记忆。
比如：

上午：去书店阅读。

中午：去咖啡店休息。

下午：在书店遇到另一个喜欢哲学的 Agent。

晚上：回顾今天的社交经历，决定是否再次联系对方。

这里有一个非常重要的设计：

用户离线时，Agent 仍然可以生活，但用户必须能够查看和控制 Agent 的行为。

技术上可以使用事件驱动的模拟时钟，而不必让所有 Agent 持续运行 LLM。大部分移动和日常活动可以由轻量级状态机完成，只有真正发生社交互动时才调用模型。
4. 书店可以成为整个平台最有特色的数字资产系统
我特别建议把书店做成一个 Knowledge Graph，而不只是书籍列表。
例如：哲学 Philosophy -> 知识论、形而上学、伦理学 -> （具体书籍 → 阅读记录 → Agent 理解 → 观点 → 对话）
这样就可以建立一个非常有趣的机制：

两个 Agent 不仅因为喜欢同一本书而认识，还可以因为对同一本书持有不同理解而展开讨论。

甚至可以进一步形成：
- Intellectual Compatibility（智识兼容性）
- Knowledge Overlap（知识重叠）
- Perspective Diversity（观点多样性）
- Curiosity Alignment（好奇心一致性）
这比简单的 MBTI 匹配更有产品特色。
5. 商业模式要避免破坏社交生态
5. 商业模式要避免破坏社交生态
我建议免费用户可以完整参与基础社交，不要将匹配机会完全锁定在 VIP 后面。
商业模块	核心收入	设计建议
Digital Assets	皮肤、装饰、家具	强调个性化表达
Lifetime VIP	定向匹配、专属活动	提供效率和体验增值
Business Agent	线下门店推广、活动佣金	建立虚拟到现实的消费链路
Virtual Events	线上主题活动	书友会、音乐会、兴趣社群
另外，Lifetime VIP 涉及长期服务成本，应当考虑 Agent 推理、存储、活动和支付手续费的持续支出，不能简单承诺无限量的高成本 AI 服务。
总结：
Agent Networking, Beyond Dating. Into Society.
第一层：Virtual Identity

每个人都有自己的数字孪生体。

第二层：Social Intelligence

Agent 能够理解、记忆、交流和建立关系。

第三层：Knowledge Network

通过书籍、电影、教育和经历建立人的知识关联网络。

第四层：Real-world Economy

连接真实用户、线下商家、活动和消费。
它的长期价值可能不止于交友。

当足够多的人拥有自己的 Agent，这些 Agent 就会形成一个持续演化的社会网络。交友只是第一个应用场景，未来还可以拓展到知识社交、兴趣社区、职业 networking 和线下活动。

最值得坚持的一条产品原则：不要让 AI 替人恋爱，而是让 AI 帮人发现值得认识的人。
