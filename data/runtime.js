// 本文件由 scripts/build-data.mjs 从 data/*.json 生成，请勿手工修改。
module.exports = {
  "schemaVersion": 1,
  "generatedAt": "build-time",
  "gameDefinitions": [
    {
      "id": "cash-6max-100bb",
      "name": "常规 Cash",
      "variant": "NLHE",
      "tableSize": 6,
      "effectiveStackBb": 100,
      "anteBb": 0,
      "rakeModel": "demo-unspecified",
      "status": "active",
      "tags": [
        "常规桌",
        "6-max",
        "100BB"
      ]
    },
    {
      "id": "squid-placeholder",
      "name": "鱿鱼",
      "variant": "custom",
      "tableSize": null,
      "effectiveStackBb": null,
      "anteBb": null,
      "rakeModel": null,
      "status": "placeholder",
      "tags": [
        "待定义"
      ]
    }
  ],
  "sources": [
    {
      "id": "demo-original-v1",
      "type": "original-demo",
      "title": "《GTO教科书》原创演示策略集",
      "author": "MVP 示例数据",
      "edition": "v1",
      "copyrightStatus": "original-demo",
      "note": "所有频率与解释均为虚构示例，仅用于演示产品功能，不构成实战建议。"
    }
  ],
  "opponentTypes": [
    {
      "id": "nit",
      "code": "NIT",
      "name": "岩石型",
      "color": "#65746D",
      "looseness": 18,
      "aggression": 32,
      "summary": "入池很谨慎，主动加注时往往集中在较强范围。",
      "tendencies": {
        "vpip": 16,
        "pfr": 11,
        "threeBet": 4
      },
      "tips": {
        "facingOpen": "面对偏紧玩家的主动开池，不要仅凭类型标签自动弃牌；先以手册基线决策，再结合长期样本收紧边缘继续范围。",
        "defendingBlind": "偏紧玩家可能在盲注位弃牌过多，边缘开池可以观察性增加，但不要把一次弃牌当作稳定读牌。",
        "general": "尊重其主动进攻范围，同时留意样本量不足造成的误判。"
      }
    },
    {
      "id": "tag",
      "code": "TAG",
      "name": "紧凶型",
      "color": "#176B56",
      "looseness": 38,
      "aggression": 74,
      "summary": "选择性入池，进入底池后倾向主动施压。",
      "tendencies": {
        "vpip": 24,
        "pfr": 20,
        "threeBet": 9
      },
      "tips": {
        "facingOpen": "其位置开池通常具备合理结构。保持手册中的跟注与再加注组合，避免把强度判断得过于极端。",
        "defendingBlind": "盲注防守通常比较成体系，开池后应预期遇到跟注和 3-bet，而不是默认拿下底池。",
        "general": "这是相对均衡的常客画像，优先执行基线策略。"
      }
    },
    {
      "id": "lag",
      "code": "LAG",
      "name": "松凶型",
      "color": "#B85A43",
      "looseness": 78,
      "aggression": 88,
      "summary": "入池范围宽、主动性强，会频繁制造高压节点。",
      "tendencies": {
        "vpip": 42,
        "pfr": 34,
        "threeBet": 16
      },
      "tips": {
        "facingOpen": "其按钮位开池可能明显偏宽。可关注手册中的价值 3-bet 和可继续范围，但不要因一次激进动作盲目扩大。",
        "defendingBlind": "对手可能用宽范围反击你的开池；减少情绪化应对，提前明确哪些组合愿意面对 3-bet。",
        "general": "用结构化范围对抗频繁施压，避免为“抓他”而偏离过多。"
      }
    },
    {
      "id": "calling-station",
      "code": "CS",
      "name": "跟注站",
      "color": "#3E718D",
      "looseness": 82,
      "aggression": 22,
      "summary": "喜欢跟注看牌，主动再加注频率通常较低。",
      "tendencies": {
        "vpip": 46,
        "pfr": 14,
        "threeBet": 4
      },
      "tips": {
        "facingOpen": "被动玩家主动开池未必等于绝对强牌，但可先降低其纯诈唬权重，再依据位置和样本修正。",
        "defendingBlind": "盲注跟注可能偏宽。开池仍可保持价值导向，但不要假设所有边缘牌都能直接逼弃。",
        "general": "重视价值，降低没有后续计划的纯诈唬。"
      }
    },
    {
      "id": "balanced",
      "code": "REG",
      "name": "均衡常客",
      "color": "#8B6A35",
      "looseness": 50,
      "aggression": 58,
      "summary": "频率相对稳定，会根据位置与对手做适度调整。",
      "tendencies": {
        "vpip": 28,
        "pfr": 23,
        "threeBet": 10
      },
      "tips": {
        "facingOpen": "缺乏明确漏洞时，以手册基线为主，不要只凭短期印象进行大幅剥削调整。",
        "defendingBlind": "预期对手会用合理范围防守。关注自己的范围结构，而非追求每次都偷到盲注。",
        "general": "先建立可靠样本，再决定是否偏离基线。"
      }
    }
  ],
  "manualCards": [
    {
      "id": "preflop-foundation",
      "category": "翻前框架",
      "title": "先确定位置、前序行动与有效筹码",
      "triggerTags": [
        "preflop"
      ],
      "summary": "同一手牌在未开池、面对开池、多人底池和不同位置中可能采用完全不同的策略。先定义节点，再谈范围。",
      "checklist": [
        "我的位置是什么？",
        "前面有几次加注？",
        "谁拥有位置优势？",
        "有效筹码是多少？"
      ]
    },
    {
      "id": "position-advantage",
      "category": "通用原则",
      "title": "位置会改变权益实现率",
      "triggerTags": [
        "in-position"
      ],
      "summary": "后行动者能先看到对手选择，更容易控制底池、获取价值和实现边缘牌权益。",
      "checklist": [
        "我能否在后续街最后行动？",
        "哪些边缘牌因为位置更容易实现权益？"
      ]
    },
    {
      "id": "out-of-position",
      "category": "通用原则",
      "title": "位置不利时减少脆弱范围",
      "triggerTags": [
        "out-of-position"
      ],
      "summary": "先行动会降低边缘牌的权益实现。策略通常需要更重视范围强度、底池控制与清晰的后续计划。",
      "checklist": [
        "下注后被跟注时，下一街如何继续？",
        "这手牌是否适合扩大底池？"
      ]
    },
    {
      "id": "pot-odds",
      "category": "数学基础",
      "title": "用底池赔率检查跟注",
      "triggerTags": [
        "facing-bet"
      ],
      "summary": "跟注所需的最低权益约为：跟注额 ÷（行动前底池 + 对手下注 + 你的跟注）。这只是起点，还需考虑后续行动和权益实现。",
      "checklist": [
        "需要投入多少？",
        "跟注后的总底池是多少？",
        "我的牌是否能充分实现权益？"
      ]
    },
    {
      "id": "spr",
      "category": "底池规划",
      "title": "SPR 决定可用的下注空间",
      "triggerTags": [
        "postflop"
      ],
      "summary": "SPR 是有效剩余筹码与底池的比值。SPR 越低，强一对越容易承担多街价值；SPR 越高，坚果优势与可持续牌力更重要。",
      "checklist": [
        "有效剩余筹码是多少？",
        "计划下注几条街？",
        "当前牌力能否承受加注？"
      ]
    },
    {
      "id": "dry-board",
      "category": "牌面结构",
      "title": "干燥牌面通常变化较少",
      "triggerTags": [
        "dry"
      ],
      "summary": "牌面不连通且同花听牌较少时，领先范围更稳定，小尺度下注往往能用较低成本覆盖更多组合。",
      "checklist": [
        "哪一方拥有更多顶对以上组合？",
        "弱牌能从哪些更差牌获得价值？",
        "转牌会改变多少坚果组合？"
      ]
    },
    {
      "id": "connected-board",
      "category": "牌面结构",
      "title": "连通牌面需要重视坚果与重绘",
      "triggerTags": [
        "connected"
      ],
      "summary": "顺子与两对组合增多时，范围优势可能快速变化。下注尺度和继续范围应更重视坚果、强听牌及反向隐含赔率。",
      "checklist": [
        "当前坚果是什么？",
        "哪些转牌会让我的价值牌降级？",
        "我是否拥有强听牌作为半诈唬？"
      ]
    },
    {
      "id": "paired-board",
      "category": "牌面结构",
      "title": "公共牌成对会压缩坚果组合",
      "triggerTags": [
        "paired"
      ],
      "summary": "成对牌面减少两对与暗三的组合数量，也让双方范围中的高牌和口袋对子更容易继续。",
      "checklist": [
        "谁拥有更多三条？",
        "我的价值范围是否过窄？",
        "高牌阻断是否影响对手继续范围？"
      ]
    },
    {
      "id": "monotone-board",
      "category": "牌面结构",
      "title": "单色牌面先看同花阻断",
      "triggerTags": [
        "monotone"
      ],
      "summary": "三张同花公共牌会压缩可代表的价值组合。没有该花色阻断时，边缘牌更难承受持续压力。",
      "checklist": [
        "我是否持有该花色高张？",
        "对手有多少天然同花？",
        "下注被加注后如何继续？"
      ]
    },
    {
      "id": "two-tone-board",
      "category": "牌面结构",
      "title": "双色牌面包含大量半诈唬",
      "triggerTags": [
        "two-tone"
      ],
      "summary": "同花听牌为进攻范围提供自然半诈唬。价值牌需要考虑保护，听牌则需要比较赔率、弃牌率与反向隐含赔率。",
      "checklist": [
        "我有哪些同花阻断？",
        "对手的加注中有多少自然听牌？",
        "转牌完成同花后谁更有坚果优势？"
      ]
    },
    {
      "id": "strong-made-hand",
      "category": "牌力规划",
      "title": "强成牌规划多街价值",
      "triggerTags": [
        "strong-made"
      ],
      "summary": "两对及以上通常应思考如何从更差成牌和听牌获得多街价值，而不是只决定当前街是否下注。",
      "checklist": [
        "更差牌会跟注几条街？",
        "哪些转牌会阻止价值下注？",
        "慢打会让多少免费牌改善？"
      ]
    },
    {
      "id": "medium-made-hand",
      "category": "牌力规划",
      "title": "中等成牌兼顾价值与摊牌",
      "triggerTags": [
        "medium-made"
      ],
      "summary": "一对类牌力经常处于价值下注与控制底池之间。需要结合踢脚、牌面动态、位置与对手继续范围。",
      "checklist": [
        "更差牌会不会跟注？",
        "被加注时是否有清晰继续方案？",
        "过牌能否保护自己的过牌范围？"
      ]
    },
    {
      "id": "drawing-hand",
      "category": "听牌规划",
      "title": "听牌比较直接赔率与主动收益",
      "triggerTags": [
        "draw"
      ],
      "summary": "听牌既可以跟注实现权益，也可以作为半诈唬争取弃牌率。选择取决于听牌强度、阻断、位置和对手范围。",
      "checklist": [
        "我有多少干净出路？",
        "主动下注能让哪些更好牌弃掉？",
        "成牌后是否容易获得支付？"
      ]
    },
    {
      "id": "river-polarization",
      "category": "河牌决策",
      "title": "河牌下注更接近价值与诈唬两极",
      "triggerTags": [
        "river"
      ],
      "summary": "没有后续权益可实现时，中等摊牌价值通常更愿意过牌；下注范围更需要明确哪些更差牌会跟注，或哪些更好牌会弃牌。",
      "checklist": [
        "更差牌会跟注吗？",
        "更好牌会弃牌吗？",
        "我的诈唬是否阻断对手的跟注范围？"
      ]
    }
  ],
  "glossary": {
    "schemaVersion": 1,
    "categories": [
      {
        "id": "numbers",
        "label": "概率与判断",
        "shortLabel": "概率",
        "icon": "%"
      },
      {
        "id": "actions",
        "label": "行动与下注",
        "shortLabel": "行动",
        "icon": "↗"
      },
      {
        "id": "positions",
        "label": "位置与牌局",
        "shortLabel": "位置",
        "icon": "◎"
      },
      {
        "id": "ranges",
        "label": "范围与策略",
        "shortLabel": "范围",
        "icon": "▦"
      },
      {
        "id": "postflop",
        "label": "牌力与牌面",
        "shortLabel": "牌面",
        "icon": "♣"
      },
      {
        "id": "profiles",
        "label": "数据与玩家",
        "shortLabel": "数据",
        "icon": "人"
      }
    ],
    "terms": [
      {
        "id": "equity",
        "category": "numbers",
        "title": "权益",
        "english": "Equity",
        "aliases": [
          "底池权益",
          "估计权益",
          "胜率"
        ],
        "summary": "把当前局面重复很多次，你平均能分到多少底池。",
        "meaning": "页面会拿你的两张牌，对上根据位置和行动推测出的对手范围，再模拟尚未发出的公共牌。赢下底池记为全部，平分底池记为一部分，最后得到平均底池份额。",
        "example": "“权益 42%”可以理解为：相同局面重复很多次，你平均得到约 42% 的底池份额；不代表这一手有 42% 的确定结果。",
        "warning": "它不是对手某一手真实底牌下的精确胜率。对手范围估得越不准，权益数字也会越不准。"
      },
      {
        "id": "required-equity",
        "category": "numbers",
        "title": "跟注门槛",
        "english": "Required Equity",
        "aliases": [
          "直接跟注门槛",
          "所需权益",
          "盈亏平衡点"
        ],
        "summary": "这次跟注至少需要多少权益，才不会仅因这次投入而长期亏损。",
        "meaning": "计算方法是：需要跟的钱 ÷ 跟完以后形成的总底池。权益高于门槛，说明直接赔率允许继续；低于门槛，通常应弃牌，除非未来还有额外收益。",
        "example": "河牌底池 100BB，对手下注 50BB。你要跟 50BB，跟完总底池是 200BB，所以门槛是 50 ÷ 200 = 25%。",
        "warning": "门槛不是“对手诈唬概率”。翻牌和转牌还要考虑后续下注、位置和权益能否真正实现。"
      },
      {
        "id": "equity-margin",
        "category": "numbers",
        "title": "权益余量",
        "english": "Equity Margin",
        "aliases": [
          "余量",
          "权益差"
        ],
        "summary": "估计权益减去跟注门槛后，还剩多少个百分点。",
        "meaning": "余量为正，代表权益在直接赔率上超过门槛；余量为负，代表仍有缺口。越接近 0，决定越边界，越需要重视估算误差和后续行动。",
        "example": "权益 42%，门槛 25%，权益余量就是 +17 个百分点。",
        "warning": "+17 个百分点不等于“胜率增加了 17%”，也不保证跟注一定赚钱。"
      },
      {
        "id": "bluff-range",
        "category": "numbers",
        "title": "诈唬区间",
        "english": "Bluff Range Estimate",
        "aliases": [
          "诈唬占比",
          "诈唬概率",
          "半诈唬候选"
        ],
        "summary": "对手当前下注范围里，估计有多少是诈唬或半诈唬。",
        "meaning": "系统先根据位置、此前行动、下注大小、公共牌和玩家类型推测对手可能拿哪些牌，再估计其中没有足够摊牌价值的组合占比。因为无法知道真实范围，所以显示区间而不是单点。",
        "example": "“诈唬 12%–26%”表示：如果把对手可能下注的组合看成 100 份，模型估计约 12 到 26 份属于诈唬候选。",
        "warning": "这不是“你有 12%–26% 的胜率”，也不是说对手这一手有固定概率在撒谎。翻牌和转牌的半诈唬仍可能在后续成牌。"
      },
      {
        "id": "confidence",
        "category": "numbers",
        "title": "置信度",
        "english": "Confidence",
        "aliases": [
          "可信度",
          "较低置信度",
          "中等置信度"
        ],
        "summary": "系统对当前估算有多大把握。",
        "meaning": "单挑、河牌、行动清晰时，可推测的信息更多；多人底池、翻前或特殊下注线中，不确定性更大，因此置信度会降低。",
        "example": "“较低置信度”不是数字没用，而是提醒你不要把 41% 和 43% 当成有明显差别。",
        "warning": "置信度描述模型的不确定性，不描述这手牌本身的强弱。"
      },
      {
        "id": "simulation-range",
        "category": "numbers",
        "title": "合理波动区间",
        "english": "Estimate Range",
        "aliases": [
          "权益区间",
          "抽样区间",
          "波动范围"
        ],
        "summary": "考虑范围误差后，结果比较可能落入的一段范围。",
        "meaning": "系统不会假装一个小数点后的数字绝对准确，而会把样本量、对手人数和范围不确定性换成上下界。",
        "example": "权益显示 42%，合理波动区间 37%–47%，说明更应该把它看成“四成左右”，而不是精确的 42.0%。",
        "warning": "这不是统计学意义上的正式置信区间，而是学习工具提供的本地估算提示。"
      },
      {
        "id": "monte-carlo",
        "category": "numbers",
        "title": "本地抽样",
        "english": "Monte Carlo Sampling",
        "aliases": [
          "蒙特卡洛",
          "模拟次数",
          "抽样"
        ],
        "summary": "让电脑随机发很多次可能的对手底牌和后续公共牌，再统计平均结果。",
        "meaning": "它不用列出所有可能情况，而是重复模拟大量合理情况来接近答案。抽样越多，随机噪声通常越小，但对手范围设错仍会影响结果。",
        "example": "“1200 次本地抽样”表示手机在本地模拟了约 1200 组可能局面，不会把数据发到服务器。",
        "warning": "抽样多不等于 Solver，也不能弥补错误的对手范围假设。"
      },
      {
        "id": "ev",
        "category": "numbers",
        "title": "期望值",
        "english": "EV · Expected Value",
        "aliases": [
          "正 EV",
          "负 EV",
          "长期收益"
        ],
        "summary": "同一个决定重复很多次，平均会赢或输多少筹码。",
        "meaning": "一手牌的结果会受运气影响，正确决定也可能输。EV 用长期平均结果评价决定，而不是用这一手是否赢了评价。",
        "example": "+2BB EV 表示相似决定长期平均赚约 2BB，不代表这一次一定赚 2BB。",
        "warning": "当前小程序主要给方向性建议，没有做完整多街 EV 精确求解。"
      },
      {
        "id": "open-raise",
        "category": "actions",
        "title": "开池加注",
        "english": "Open Raise · RFI",
        "aliases": [
          "开池",
          "Open",
          "RFI",
          "首次加注"
        ],
        "summary": "前面没人主动加注时，你成为第一个加注的人。",
        "meaning": "例如前面玩家都弃牌，CO 加注到 2.5BB，这就是 CO 开池。不同位置的开池范围宽度不同。",
        "example": "“BTN RFI”就是行动到按钮位，前面无人加注时，按钮位是否主动开池。",
        "warning": "前面有人只是跟大盲叫注时，你的加注通常叫隔离加注，不再是纯粹未入池开池。"
      },
      {
        "id": "limp",
        "category": "actions",
        "title": "跛入",
        "english": "Limp",
        "aliases": [
          "平跟入池",
          "溜入",
          "Limper"
        ],
        "summary": "翻前没人加注时，只补到 1BB 入池而不主动加注。",
        "meaning": "跛入付出的筹码较少，但容易让更多玩家便宜看翻牌，也较难代表强范围。",
        "example": "UTG 只跟 1BB，后面的玩家加到 5BB，后者通常是在做隔离加注。",
        "warning": "不是所有跛入都必然错误，但学习基线通常更偏向加注或弃牌。"
      },
      {
        "id": "three-bet",
        "category": "actions",
        "title": "3-bet / 4-bet",
        "english": "Re-raise",
        "aliases": [
          "再加注",
          "三次下注",
          "四次下注"
        ],
        "summary": "3-bet 是对开池者再加注；4-bet 是对 3-bet 再次加注。",
        "meaning": "大盲本身算第一次强制下注，开池加注是第二次，因此下一次再加注叫 3-bet。它不是“加到 3BB”。",
        "example": "BTN 开到 2.5BB，BB 加到 10BB 是 3-bet；BTN 再加到 24BB 是 4-bet。",
        "warning": "数字描述下注层级，不描述下注大小。"
      },
      {
        "id": "squeeze",
        "category": "actions",
        "title": "挤压加注",
        "english": "Squeeze",
        "aliases": [
          "Squeeze Play",
          "挤压"
        ],
        "summary": "一人开池、至少一人跟注后，后位玩家进行较大的再加注。",
        "meaning": "开池者要担心身后，跟注者通常范围受限，因此再加注者同时向两类玩家施压。尺度一般会比普通 3-bet 更大。",
        "example": "UTG 开到 2.5BB、HJ 跟注，BB 加到 12.5BB，就是挤压。",
        "warning": "有额外跟注者不等于可以随便挤压，底牌仍要有价值或合理阻断。"
      },
      {
        "id": "continuation-bet",
        "category": "actions",
        "title": "持续下注",
        "english": "C-bet · Continuation Bet",
        "aliases": [
          "C-bet",
          "延续下注"
        ],
        "summary": "翻前最后的主动加注者，在翻牌继续下注。",
        "meaning": "它可能是价值下注，也可能是利用范围优势的小尺度诈唬，不能只看“他又下注了”就认定很强。",
        "example": "BTN 翻前开池，BB 跟注；翻牌 BB 过牌，BTN 下注，这通常称为 c-bet。",
        "warning": "在多人底池和非常连通的牌面上，持续下注通常需要更谨慎。"
      },
      {
        "id": "value-bet",
        "category": "actions",
        "title": "价值下注",
        "english": "Value Bet",
        "aliases": [
          "取价值",
          "薄价值",
          "价值范围"
        ],
        "summary": "下注的主要目标是让更差的牌跟注。",
        "meaning": "判断价值下注不能只看自己的牌强不强，还要问：对手有哪些更差牌真的会付钱。只有少量更差牌会跟时，叫薄价值。",
        "example": "你拿顶对好踢脚，对手可能用更差顶对或中对跟注，这次下注就有价值目标。",
        "warning": "“我大概率领先”不自动等于应该下注；如果更差牌全弃、更好牌才跟，下注可能没有价值。"
      },
      {
        "id": "bluff",
        "category": "actions",
        "title": "诈唬",
        "english": "Bluff",
        "aliases": [
          "纯诈唬",
          "空手诈唬"
        ],
        "summary": "用通常无法摊牌获胜的牌下注，希望更好的牌弃掉。",
        "meaning": "好的诈唬会选择能阻断对手强牌、不会阻断对手弃牌，并且故事与此前行动一致的组合。",
        "example": "河牌听牌失败，手里又持有关键花色 A，可能成为比随机空气牌更合适的诈唬。",
        "warning": "下注很大不等于一定在诈唬；诈唬也不等于毫无逻辑地冒险。"
      },
      {
        "id": "semi-bluff",
        "category": "actions",
        "title": "半诈唬",
        "english": "Semi-bluff",
        "aliases": [
          "听牌进攻",
          "诈唬候选"
        ],
        "summary": "当前多半不是最好牌，但被跟注后仍有机会在下一街改善。",
        "meaning": "半诈唬同时依靠两条路赚钱：对手现在弃牌，或者对手跟注后你完成顺子、同花等听牌。",
        "example": "翻牌拿坚果同花听牌加注，通常属于强半诈唬。",
        "warning": "河牌已经没有下一张牌，因此河牌不存在依靠后续改善的半诈唬。"
      },
      {
        "id": "fold-equity",
        "category": "actions",
        "title": "弃牌率收益",
        "english": "Fold Equity",
        "aliases": [
          "弃牌权益",
          "逼弃概率"
        ],
        "summary": "你主动下注后，对手直接弃牌给你带来的收益。",
        "meaning": "一手听牌本身权益不够时，主动下注可能通过让一部分更好牌弃掉补足收益。对手越不爱弃牌，这部分收益越低。",
        "example": "组合听牌加注即使被跟仍有成牌机会，同时还可能当场让对手弃牌。",
        "warning": "不要把 Fold Equity 和底池权益混为一谈：一个来自对手弃牌，一个来自摊牌结果。"
      },
      {
        "id": "bet-size",
        "category": "actions",
        "title": "下注尺度",
        "english": "Bet Size",
        "aliases": [
          "25% POT",
          "半池",
          "满池",
          "过池下注"
        ],
        "summary": "下注金额相对于底池有多大。",
        "meaning": "25% POT 是下注底池的四分之一，50% POT 是半池，100% POT 是满池。尺度会改变对手的跟注门槛和双方应该继续的范围。",
        "example": "底池 20BB，下注 10BB 就是 50% POT。",
        "warning": "下注越大不自动代表越强，也不是越大越容易赚钱。"
      },
      {
        "id": "all-in",
        "category": "actions",
        "title": "全下",
        "english": "All-in",
        "aliases": [
          "ALL-IN",
          "有效全下",
          "推光"
        ],
        "summary": "把当前可投入的全部有效筹码放进底池。",
        "meaning": "全下后玩家不再进行后续行动，但仍有资格争夺自己参与形成的底池。这个小程序暂不处理复杂边池，因此按钮按仍在牌局中的最短有效筹码限制。",
        "example": "你有 80BB，对手只有 35BB，你们单挑时最多只能对彼此有效全下 35BB。",
        "warning": "全下只是下注大小，不自动代表坚果或诈唬；判断仍要结合范围、SPR 和牌面。"
      },
      {
        "id": "positions-six-max",
        "category": "positions",
        "title": "六人桌位置",
        "english": "UTG · HJ · CO · BTN · SB · BB",
        "aliases": [
          "枪口位",
          "劫位",
          "关煞位",
          "按钮位",
          "小盲",
          "大盲"
        ],
        "summary": "位置决定行动先后，也决定可以使用多宽的起手牌范围。",
        "meaning": "翻前通常从 UTG 最早行动，依次到 HJ、CO、BTN、SB、BB。越靠近 BTN，身后未行动玩家越少，通常可以开得更宽。",
        "example": "同一手 A8o 在 UTG 可能弃牌，在 BTN 却可能正常开池。",
        "warning": "翻后 SB、BB 通常先行动；BTN 通常最后行动，拥有信息优势。"
      },
      {
        "id": "in-position",
        "category": "positions",
        "title": "位置内 / 位置外",
        "english": "IP / OOP",
        "aliases": [
          "有位置",
          "无位置",
          "位置优势",
          "位置不利"
        ],
        "summary": "翻后最后行动叫位置内，较早行动叫位置外。",
        "meaning": "位置内可以先看到对手过牌还是下注，再决定自己怎么做，因此更容易控制底池、取价值和实现听牌权益。",
        "example": "BTN 对 BB 的单挑底池中，BTN 翻后通常在位置内，BB 在位置外。",
        "warning": "“位置好”不等于牌更大，而是拥有更多行动信息。"
      },
      {
        "id": "effective-stack",
        "category": "positions",
        "title": "有效筹码",
        "english": "Effective Stack",
        "aliases": [
          "有效后手",
          "最短筹码"
        ],
        "summary": "两名玩家这一手最多能彼此输赢的筹码量。",
        "meaning": "只看参与玩家中较短的筹码。你有 100BB，对手只有 40BB，你们之间的有效筹码就是 40BB。",
        "example": "有效筹码会决定是否容易打光、3-bet 尺度和小对子是否有足够隐含赔率。",
        "warning": "桌面总筹码和你自己的筹码都不一定等于当前对局的有效筹码。"
      },
      {
        "id": "bb-unit",
        "category": "positions",
        "title": "BB",
        "english": "Big Blind",
        "aliases": [
          "大盲",
          "筹码单位"
        ],
        "summary": "既指大盲位置，也常用作比较筹码的统一单位。",
        "meaning": "在 0.5/1 的牌局中，1BB 就是 1；100BB 表示 100 个大盲。用 BB 能让不同盲注级别的策略更容易比较。",
        "example": "“加注到 2.5BB”表示加注总额是大盲的 2.5 倍，不是再额外加 2.5BB。",
        "warning": "注意区分“BB 位置”和“多少 BB 的筹码”。"
      },
      {
        "id": "streets",
        "category": "positions",
        "title": "四条街",
        "english": "Preflop · Flop · Turn · River",
        "aliases": [
          "翻前",
          "翻牌",
          "转牌",
          "河牌"
        ],
        "summary": "德州从两张底牌开始，随后依次发出 3、1、1 张公共牌。",
        "meaning": "翻前只有底牌；翻牌一次发三张；转牌发第四张；河牌发第五张。每条街都可能重新下注。",
        "example": "“多街计划”就是决定当前行动时，同时考虑后续转牌和河牌怎么继续。",
        "warning": "河牌之后没有牌可改善，因此价值和诈唬的界线更清晰。"
      },
      {
        "id": "heads-up-multiway",
        "category": "positions",
        "title": "单挑 / 多人底池",
        "english": "Heads-up / Multiway",
        "aliases": [
          "HU",
          "多人池",
          "Multiway Pot"
        ],
        "summary": "翻后剩两名玩家叫单挑，三名及以上叫多人底池。",
        "meaning": "对手越多，至少一人击中强牌的机会越高，因此边缘成牌和纯诈唬通常需要更谨慎。",
        "example": "顶对在单挑底池可能很强，在四人底池面对大额加注就要明显收紧。",
        "warning": "不能把单挑里的持续下注频率直接照搬到多人底池。"
      },
      {
        "id": "initiative",
        "category": "positions",
        "title": "主动权",
        "english": "Initiative",
        "aliases": [
          "翻前主动者",
          "最后加注者"
        ],
        "summary": "上一轮最后主动下注或加注的人，更容易在下一街继续代表强范围。",
        "meaning": "主动权不会直接增加牌力，但能让你通过持续下注对对手施压。对手知道你翻前可能持有高对子和强高牌。",
        "example": "BTN 翻前开池、BB 跟注，BTN 通常带着主动权进入翻牌。",
        "warning": "牌面对跟注者更有利时，主动者也不能机械持续下注。"
      },
      {
        "id": "range",
        "category": "ranges",
        "title": "范围",
        "english": "Range",
        "aliases": [
          "手牌范围",
          "继续范围",
          "下注范围"
        ],
        "summary": "一个玩家在当前行动下可能持有的所有合理手牌集合。",
        "meaning": "你看不到对手底牌，所以不应只猜一手牌，而要根据位置和行动保留许多可能组合。每次下注、跟注或弃牌都会让范围发生变化。",
        "example": "UTG 开池范围通常比 BTN 开池范围更紧、更强。",
        "warning": "范围是带有频率的可能集合，不是“我觉得他就是 AK”。"
      },
      {
        "id": "combo",
        "category": "ranges",
        "title": "组合",
        "english": "Combo",
        "aliases": [
          "手牌组合数",
          "Combos"
        ],
        "summary": "一类手牌按具体花色拆开后的实际持牌方式。",
        "meaning": "AA 有 6 种花色组合，AKs 有 4 种，AKo 有 12 种。公共牌和你手里的牌会移除一部分组合。",
        "example": "对手范围里写着 AK，不代表只有一个可能；组合数会影响这类牌出现的总权重。",
        "warning": "比较价值牌和诈唬时，应比较组合数量，而不只是比较手牌名称数量。"
      },
      {
        "id": "frequency",
        "category": "ranges",
        "title": "行动频率 / 混频",
        "english": "Frequency · Mixed Strategy",
        "aliases": [
          "混合策略",
          "低频行动",
          "纯策略"
        ],
        "summary": "同一手牌在相同局面下，有时采用不同合法行动。",
        "meaning": "“加注 75%、弃牌 25%”表示长期面对大量相同节点时，大约四次里三次加注、一次弃牌，而不是把一手牌拆成两部分。",
        "example": "100% 加注叫纯策略；75/25 叫混频。训练中选择任一非零分支都可能是允许的。",
        "warning": "频率不是胜率，也不是说加注有 75% 概率赢。"
      },
      {
        "id": "blocker",
        "category": "ranges",
        "title": "阻断牌",
        "english": "Blocker",
        "aliases": [
          "阻断效应",
          "花色阻断",
          "高牌阻断"
        ],
        "summary": "你手里的牌让对手持有某些强牌组合的可能性减少。",
        "meaning": "牌不会重复。你持有 A♠，对手就不可能持有任何包含 A♠ 的组合，因此其坚果同花或 AA、AK 等组合可能减少。",
        "example": "河牌拿着关键花色 A，却没有成牌，有时比完全无关的小牌更适合诈唬。",
        "warning": "阻断只改变组合数量，不会把一手弱牌直接变成强牌。"
      },
      {
        "id": "range-advantage",
        "category": "ranges",
        "title": "范围优势",
        "english": "Range Advantage",
        "aliases": [
          "整体权益优势",
          "范围更强"
        ],
        "summary": "比较双方全部可能手牌时，一方平均牌力更高。",
        "meaning": "翻前加注者通常保留更多高对子和强 A，在 A 高干燥牌面上经常拥有范围优势，因此可以用较小尺度高频下注。",
        "example": "BTN 开池、BB 跟注，在 A72 彩虹翻牌上 BTN 通常拥有更多强 A 和高对子。",
        "warning": "范围优势不等于每一手具体底牌都领先。"
      },
      {
        "id": "nut-advantage",
        "category": "ranges",
        "title": "坚果优势",
        "english": "Nut Advantage",
        "aliases": [
          "顶端范围优势",
          "强牌组合优势"
        ],
        "summary": "一方范围里拥有更多最强牌或接近最强牌的组合。",
        "meaning": "坚果优势影响谁更能使用大尺度下注。即使平均权益接近，拥有更多顺子、暗三或两对的一方也可能更敢极化。",
        "example": "低张连通牌面可能让大盲跟注范围拥有更多两对和顺子组合。",
        "warning": "范围优势和坚果优势不是同一个概念，可能分别属于不同一方。"
      },
      {
        "id": "gto",
        "category": "ranges",
        "title": "GTO",
        "english": "Game Theory Optimal",
        "aliases": [
          "博弈论最优",
          "均衡策略",
          "理论基线"
        ],
        "summary": "一种尽量不让对手通过固定调整长期占便宜的策略基线。",
        "meaning": "GTO 关注整个范围如何分配价值、诈唬、跟注和弃牌，而不是保证每一手都赢。真实策略还取决于人数、筹码、抽水和下注尺度。",
        "example": "同一手牌混合下注和过牌，可能是为了保护两个范围而不是因为系统犹豫。",
        "warning": "本项目的示例数据和本地顾问不是实时 Solver 精确解。"
      },
      {
        "id": "solver",
        "category": "ranges",
        "title": "Solver",
        "english": "Poker Solver",
        "aliases": [
          "求解器",
          "实时求解",
          "精确解"
        ],
        "summary": "在给定规则、范围和下注树后，用大量计算寻找接近均衡策略的软件。",
        "meaning": "Solver 的答案只对输入条件负责。筹码深度、抽水、开池尺度或可用下注大小改变，结果也可能改变。",
        "example": "一本书会总结典型 Solver 结果；本小程序的顾问则使用本地范围估算和教学规则，不是实时求解。",
        "warning": "“来自 Solver”不代表能脱离局面直接照抄，也不代表对任何真实对手都最赚钱。"
      },
      {
        "id": "exploit",
        "category": "ranges",
        "title": "针对性调整",
        "english": "Exploitative Adjustment",
        "aliases": [
          "剥削",
          "偏离基线",
          "画像调整"
        ],
        "summary": "发现对手稳定漏洞后，有意识地偏离理论基线。",
        "meaning": "例如对手跟注过宽时减少纯诈唬、增加薄价值；对手弃牌过多时增加合理偷取。",
        "example": "面对跟注站，价值下注可以更积极，但没有成牌的多街诈唬应减少。",
        "warning": "一次亮牌不是可靠样本，不要因单手结果大幅改变范围。"
      },
      {
        "id": "spr",
        "category": "postflop",
        "title": "SPR",
        "english": "Stack-to-Pot Ratio",
        "aliases": [
          "筹码底池比",
          "后手底池比"
        ],
        "summary": "有效剩余筹码 ÷ 当前底池。",
        "meaning": "SPR 越低，剩余筹码相对底池越少，顶对、超对等一对牌力越容易承担打光风险；SPR 越高，强一对更需要谨慎。",
        "example": "底池 20BB，有效剩余筹码 80BB，SPR = 4。",
        "warning": "SPR 不是胜率，只是描述后面还剩多少下注空间。"
      },
      {
        "id": "pot-odds",
        "category": "postflop",
        "title": "底池赔率",
        "english": "Pot Odds",
        "aliases": [
          "直接赔率",
          "跟注价格"
        ],
        "summary": "你付出多少筹码，去争夺多大的最终底池。",
        "meaning": "底池赔率最终会换算成跟注门槛。对手下注越小，你得到的价格越便宜，所需权益越低。",
        "example": "底池 100BB，对手下注 50BB，你跟 50BB 争夺最终 200BB，对应门槛 25%。",
        "warning": "不要用“我只差一张牌”判断跟注，要把成牌概率和价格放在一起比较。"
      },
      {
        "id": "implied-odds",
        "category": "postflop",
        "title": "隐含赔率 / 反向隐含赔率",
        "english": "Implied / Reverse Implied Odds",
        "aliases": [
          "后续收益",
          "反向赔率"
        ],
        "summary": "考虑未来街还能多赢，或者成牌后反而可能多输。",
        "meaning": "小对子击中暗三条后可能从强一对赢到更多筹码，这是隐含赔率；弱同花完成后仍可能输给更大同花，这是反向隐含赔率。",
        "example": "筹码很深时，小对子跟注开池更看重击中暗三后的潜在收益。",
        "warning": "隐含赔率不是免费的借口；对手后手不足或很少支付时，额外收益并不存在。"
      },
      {
        "id": "draw",
        "category": "postflop",
        "title": "听牌",
        "english": "Draw",
        "aliases": [
          "同花听牌",
          "两头顺",
          "卡顺",
          "组合听牌"
        ],
        "summary": "当前还没完成强牌，但未来公共牌可能让你完成顺子或同花。",
        "meaning": "同花听牌通常还差一张同花；两头顺有两端共八张常见出牌；卡顺通常只有中间四张出牌。兼有顺子和同花机会叫组合听牌。",
        "example": "你拿 9♠8♠，翻牌 7♠6♦2♠，同时拥有顺子与同花机会，是强组合听牌。",
        "warning": "公共牌自己四连张不代表你的底牌一定拥有有效顺子听牌。"
      },
      {
        "id": "board-texture",
        "category": "postflop",
        "title": "干燥 / 湿润牌面",
        "english": "Dry / Wet Board",
        "aliases": [
          "牌面动态",
          "连通牌面",
          "静态牌面"
        ],
        "summary": "描述公共牌之间是否容易形成顺子、同花和大量强听牌。",
        "meaning": "A72 彩虹通常较干燥，后续牌较少大幅改变强弱；J♠10♠9♦ 很湿润，顺子、两对、同花听牌都很多。",
        "example": "湿润牌面上的价值牌常用更大尺度收费，纯空气诈唬则需要更谨慎。",
        "warning": "干燥和湿润是相对描述，还要结合双方翻前范围。"
      },
      {
        "id": "pair-terms",
        "category": "postflop",
        "title": "顶对 / 超对 / 踢脚",
        "english": "Top Pair · Overpair · Kicker",
        "aliases": [
          "好踢脚",
          "中对",
          "底对"
        ],
        "summary": "顶对配对最高公共牌；超对是高于所有公共牌的口袋对子；踢脚用于同类牌力比大小。",
        "meaning": "在 K72 上，KQ 是顶对 Q 踢脚；AA 是超对；K3 也是顶对，但踢脚较弱。",
        "example": "两个玩家都拿 K 顶对时，AK 通常凭 A 踢脚击败 KQ。",
        "warning": "顶对不是固定强牌，牌面、人数、踢脚和下注压力都会改变其相对价值。"
      },
      {
        "id": "nuts",
        "category": "postflop",
        "title": "坚果牌",
        "english": "The Nuts",
        "aliases": [
          "当前坚果",
          "次坚果",
          "绝对强牌"
        ],
        "summary": "在当前公共牌上理论上可能组成的最强牌。",
        "meaning": "坚果会随着转牌和河牌变化。翻牌的当前坚果不保证到河牌仍然最强，因此需要考虑哪些后续牌会改变局面。",
        "example": "公共牌 A♠K♠Q♠J♦2♣ 时，持有 10♠ 可以组成最高同花顺，是坚果。",
        "warning": "“我的牌很强”和“我的牌是坚果”是两回事。"
      },
      {
        "id": "showdown-value",
        "category": "postflop",
        "title": "摊牌价值",
        "english": "Showdown Value",
        "aliases": [
          "中等摊牌价值",
          "抓诈唬牌"
        ],
        "summary": "即使不再下注，亮牌时仍有机会击败对手部分范围。",
        "meaning": "中对、弱顶对或 A 高有时能击败对手错过的听牌，因此更愿意过牌控制底池，而不是把自己变成诈唬。",
        "example": "河牌拿中对，下注后更差牌都弃、更好牌才跟时，过牌往往保留更多摊牌价值。",
        "warning": "有摊牌价值不等于可以面对任何尺度一直跟注。"
      },
      {
        "id": "vpip",
        "category": "profiles",
        "title": "VPIP",
        "english": "Voluntarily Put Money In Pot",
        "aliases": [
          "主动入池率",
          "入池率"
        ],
        "summary": "翻前主动投入筹码入池的手牌比例。",
        "meaning": "跟注或加注通常计入 VPIP，只有被迫投入盲注后直接过牌通常不计入。数字高代表玩得更松，数字低代表更谨慎。",
        "example": "VPIP 40% 的玩家通常比 VPIP 18% 的玩家用更宽范围入池。",
        "warning": "短期几手牌的 VPIP 没有代表性，需要足够样本。"
      },
      {
        "id": "pfr",
        "category": "profiles",
        "title": "PFR / 3-bet 率",
        "english": "Preflop Raise / 3-bet",
        "aliases": [
          "翻前加注率",
          "再加注率"
        ],
        "summary": "PFR 看翻前主动加注频率，3-bet 率看面对开池时再加注频率。",
        "meaning": "VPIP 很高但 PFR 很低，常表示喜欢跟注；PFR 和 VPIP 较接近，通常表示更偏主动加注。",
        "example": "VPIP 46、PFR 14 的玩家比 VPIP 24、PFR 20 的玩家被动得多。",
        "warning": "3-bet 率必须结合位置和面对开池的机会次数理解。"
      },
      {
        "id": "player-types",
        "category": "profiles",
        "title": "NIT / TAG / LAG / CS / REG",
        "english": "Player Profiles",
        "aliases": [
          "岩石型",
          "紧凶",
          "松凶",
          "跟注站",
          "常客"
        ],
        "summary": "用入池宽度和主动性概括玩家风格的标签。",
        "meaning": "NIT 很紧；TAG 紧而主动；LAG 宽而主动；CS 喜欢跟注、较少加注；REG 表示相对稳定的常客。",
        "example": "面对 CS 更重视价值、减少纯诈唬；面对 LAG 要准备承受更多合理施压。",
        "warning": "标签只是初始假设，不是读心术；应随着真实样本更新。"
      },
      {
        "id": "sample-size",
        "category": "profiles",
        "title": "样本量",
        "english": "Sample Size",
        "aliases": [
          "手数",
          "长期样本",
          "短期波动"
        ],
        "summary": "用于判断玩家习惯的数据有多少。",
        "meaning": "十手牌里连续拿到好牌会让任何人看起来很松凶；手数越多，统计才越接近稳定习惯。",
        "example": "看到一次 77 弃牌只能说明这一手的决策，不能直接断言对手永远弃掉中对子。",
        "warning": "模拟对手的画像是预设风格，不是真实玩家长期统计。"
      }
    ]
  },
  "packs": [
    {
      "schemaVersion": 1,
      "id": "demo-cash-6max-100bb",
      "title": "常规 Cash · Preflop 演示",
      "gameDefinitionId": "cash-6max-100bb",
      "sourceId": "demo-original-v1",
      "version": "1.0.0",
      "status": "demo",
      "description": "用于跑通手牌矩阵、详情与训练流程的原创虚构数据。",
      "disclaimer": "演示频率不代表真实 GTO 解，不构成任何实战建议。",
      "spots": [
        {
          "id": "cash6-btn-rfi",
          "title": "BTN RFI",
          "subtitle": "前位弃牌到 BTN",
          "category": "RFI",
          "heroPosition": "BTN",
          "villainPosition": null,
          "potType": "Unopened",
          "stackBb": 100,
          "order": 10,
          "sourceLocator": "演示策略集 · BTN RFI",
          "defaultPrinciple": "按钮位拥有位置优势，可以用较宽范围主动入池；边缘手牌通过混频控制整体范围。",
          "actions": [
            {
              "id": "raise",
              "label": "加注 2.5BB",
              "shortLabel": "R",
              "color": "#176B56"
            },
            {
              "id": "fold",
              "label": "弃牌",
              "shortLabel": "F",
              "color": "#A7AEA9"
            }
          ],
          "hands": {
            "22": {
              "frequencies": {
                "raise": 48,
                "fold": 52
              },
              "principle": "小对子在演示数据中作为边界混频手牌。"
            },
            "55": {
              "frequencies": {
                "raise": 70,
                "fold": 30
              }
            },
            "66": {
              "frequencies": {
                "raise": 82,
                "fold": 18
              }
            },
            "77": {
              "frequencies": {
                "raise": 94,
                "fold": 6
              }
            },
            "88": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "99": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AA": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              },
              "principle": "顶端对子承担价值加注职责。"
            },
            "KK": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "QQ": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "JJ": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "TT": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AKs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AQs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AJs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "ATs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "A9s": {
              "frequencies": {
                "raise": 96,
                "fold": 4
              }
            },
            "A5s": {
              "frequencies": {
                "raise": 78,
                "fold": 22
              },
              "principle": "同花 A5 兼具高牌阻断与顺子延展性，因此被用作演示混频手牌。"
            },
            "A4s": {
              "frequencies": {
                "raise": 72,
                "fold": 28
              }
            },
            "AKo": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AQo": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AJo": {
              "frequencies": {
                "raise": 90,
                "fold": 10
              }
            },
            "A9o": {
              "frequencies": {
                "raise": 42,
                "fold": 58
              },
              "principle": "非同花弱 A 在边界区域，展示了位置加宽与可玩性之间的取舍。"
            },
            "KQs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "KJs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "KTs": {
              "frequencies": {
                "raise": 94,
                "fold": 6
              }
            },
            "K9s": {
              "frequencies": {
                "raise": 68,
                "fold": 32
              }
            },
            "KQo": {
              "frequencies": {
                "raise": 96,
                "fold": 4
              }
            },
            "KJo": {
              "frequencies": {
                "raise": 62,
                "fold": 38
              }
            },
            "QJs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "QTs": {
              "frequencies": {
                "raise": 92,
                "fold": 8
              }
            },
            "Q9s": {
              "frequencies": {
                "raise": 58,
                "fold": 42
              }
            },
            "JTs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "T9s": {
              "frequencies": {
                "raise": 92,
                "fold": 8
              }
            },
            "98s": {
              "frequencies": {
                "raise": 80,
                "fold": 20
              }
            },
            "87s": {
              "frequencies": {
                "raise": 66,
                "fold": 34
              }
            },
            "76s": {
              "frequencies": {
                "raise": 54,
                "fold": 46
              }
            },
            "65s": {
              "frequencies": {
                "raise": 44,
                "fold": 56
              },
              "principle": "低同花连张保留成牌潜力，但翻前高牌权益有限。"
            }
          }
        },
        {
          "id": "cash6-co-rfi",
          "title": "CO RFI",
          "subtitle": "前位弃牌到 CO",
          "category": "RFI",
          "heroPosition": "CO",
          "villainPosition": null,
          "potType": "Unopened",
          "stackBb": 100,
          "order": 20,
          "sourceLocator": "演示策略集 · CO RFI",
          "defaultPrinciple": "CO 仍有较好的位置条件，但身后有 BTN、SB、BB，因此示例范围比 BTN 更紧。",
          "actions": [
            {
              "id": "raise",
              "label": "加注 2.5BB",
              "shortLabel": "R",
              "color": "#176B56"
            },
            {
              "id": "fold",
              "label": "弃牌",
              "shortLabel": "F",
              "color": "#A7AEA9"
            }
          ],
          "hands": {
            "77": {
              "frequencies": {
                "raise": 70,
                "fold": 30
              }
            },
            "88": {
              "frequencies": {
                "raise": 86,
                "fold": 14
              }
            },
            "99": {
              "frequencies": {
                "raise": 96,
                "fold": 4
              }
            },
            "AA": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "KK": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "QQ": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "JJ": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "TT": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AKs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AQs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AJs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "ATs": {
              "frequencies": {
                "raise": 94,
                "fold": 6
              }
            },
            "A5s": {
              "frequencies": {
                "raise": 58,
                "fold": 42
              }
            },
            "AKo": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "AQo": {
              "frequencies": {
                "raise": 96,
                "fold": 4
              }
            },
            "AJo": {
              "frequencies": {
                "raise": 68,
                "fold": 32
              }
            },
            "KQs": {
              "frequencies": {
                "raise": 100,
                "fold": 0
              }
            },
            "KJs": {
              "frequencies": {
                "raise": 94,
                "fold": 6
              }
            },
            "KTs": {
              "frequencies": {
                "raise": 74,
                "fold": 26
              }
            },
            "KQo": {
              "frequencies": {
                "raise": 72,
                "fold": 28
              }
            },
            "QJs": {
              "frequencies": {
                "raise": 94,
                "fold": 6
              }
            },
            "QTs": {
              "frequencies": {
                "raise": 72,
                "fold": 28
              }
            },
            "JTs": {
              "frequencies": {
                "raise": 90,
                "fold": 10
              }
            },
            "T9s": {
              "frequencies": {
                "raise": 68,
                "fold": 32
              }
            },
            "98s": {
              "frequencies": {
                "raise": 52,
                "fold": 48
              },
              "principle": "位置收紧后，同花连张更接近演示范围边界。"
            }
          }
        },
        {
          "id": "cash6-bb-vs-btn",
          "title": "BB vs BTN",
          "subtitle": "BTN 加注 2.5BB，行动到 BB",
          "category": "Facing RFI",
          "heroPosition": "BB",
          "villainPosition": "BTN",
          "potType": "Single Raised Pot",
          "stackBb": 100,
          "order": 30,
          "sourceLocator": "演示策略集 · BB vs BTN",
          "defaultPrinciple": "BB 已投入盲注且关闭行动，通常可继续较宽；较强组合用再加注与跟注共同保护范围。",
          "actions": [
            {
              "id": "threeBet",
              "label": "3-bet 到 10BB",
              "shortLabel": "3B",
              "color": "#176B56"
            },
            {
              "id": "call",
              "label": "跟注",
              "shortLabel": "C",
              "color": "#3E718D"
            },
            {
              "id": "fold",
              "label": "弃牌",
              "shortLabel": "F",
              "color": "#A7AEA9"
            }
          ],
          "hands": {
            "22": {
              "frequencies": {
                "threeBet": 2,
                "call": 48,
                "fold": 50
              }
            },
            "55": {
              "frequencies": {
                "threeBet": 6,
                "call": 66,
                "fold": 28
              }
            },
            "99": {
              "frequencies": {
                "threeBet": 18,
                "call": 78,
                "fold": 4
              }
            },
            "AA": {
              "frequencies": {
                "threeBet": 96,
                "call": 4,
                "fold": 0
              },
              "principle": "顶端范围主要价值再加注，少量跟注用于演示范围保护。"
            },
            "KK": {
              "frequencies": {
                "threeBet": 94,
                "call": 6,
                "fold": 0
              }
            },
            "QQ": {
              "frequencies": {
                "threeBet": 82,
                "call": 18,
                "fold": 0
              }
            },
            "JJ": {
              "frequencies": {
                "threeBet": 58,
                "call": 42,
                "fold": 0
              }
            },
            "TT": {
              "frequencies": {
                "threeBet": 34,
                "call": 66,
                "fold": 0
              }
            },
            "AKs": {
              "frequencies": {
                "threeBet": 88,
                "call": 12,
                "fold": 0
              }
            },
            "AQs": {
              "frequencies": {
                "threeBet": 60,
                "call": 40,
                "fold": 0
              }
            },
            "AJs": {
              "frequencies": {
                "threeBet": 34,
                "call": 66,
                "fold": 0
              }
            },
            "A5s": {
              "frequencies": {
                "threeBet": 42,
                "call": 44,
                "fold": 14
              },
              "principle": "同花小 A 以阻断牌与可玩性承担一部分轻度再加注。"
            },
            "AKo": {
              "frequencies": {
                "threeBet": 76,
                "call": 24,
                "fold": 0
              }
            },
            "AQo": {
              "frequencies": {
                "threeBet": 40,
                "call": 58,
                "fold": 2
              }
            },
            "AJo": {
              "frequencies": {
                "threeBet": 18,
                "call": 64,
                "fold": 18
              }
            },
            "KQs": {
              "frequencies": {
                "threeBet": 42,
                "call": 58,
                "fold": 0
              }
            },
            "KJs": {
              "frequencies": {
                "threeBet": 22,
                "call": 70,
                "fold": 8
              }
            },
            "KQo": {
              "frequencies": {
                "threeBet": 16,
                "call": 58,
                "fold": 26
              }
            },
            "QJs": {
              "frequencies": {
                "threeBet": 18,
                "call": 74,
                "fold": 8
              }
            },
            "JTs": {
              "frequencies": {
                "threeBet": 12,
                "call": 76,
                "fold": 12
              }
            },
            "T9s": {
              "frequencies": {
                "threeBet": 8,
                "call": 70,
                "fold": 22
              }
            },
            "87s": {
              "frequencies": {
                "threeBet": 4,
                "call": 54,
                "fold": 42
              }
            },
            "72o": {
              "frequencies": {
                "threeBet": 0,
                "call": 4,
                "fold": 96
              },
              "principle": "弱非同花组合缺少高牌权益和连通性，在演示中几乎总是弃牌。"
            }
          }
        },
        {
          "id": "cash6-sb-vs-btn",
          "title": "SB vs BTN",
          "subtitle": "BTN 加注 2.5BB，行动到 SB",
          "category": "Facing RFI",
          "heroPosition": "SB",
          "villainPosition": "BTN",
          "potType": "Single Raised Pot",
          "stackBb": 100,
          "order": 40,
          "sourceLocator": "演示策略集 · SB vs BTN",
          "defaultPrinciple": "SB 翻后位置最差且身后仍有 BB，因此示例策略更偏向再加注或弃牌，跟注比例受到限制。",
          "actions": [
            {
              "id": "threeBet",
              "label": "3-bet 到 11BB",
              "shortLabel": "3B",
              "color": "#176B56"
            },
            {
              "id": "call",
              "label": "跟注",
              "shortLabel": "C",
              "color": "#3E718D"
            },
            {
              "id": "fold",
              "label": "弃牌",
              "shortLabel": "F",
              "color": "#A7AEA9"
            }
          ],
          "hands": {
            "77": {
              "frequencies": {
                "threeBet": 20,
                "call": 20,
                "fold": 60
              }
            },
            "99": {
              "frequencies": {
                "threeBet": 38,
                "call": 30,
                "fold": 32
              }
            },
            "AA": {
              "frequencies": {
                "threeBet": 100,
                "call": 0,
                "fold": 0
              }
            },
            "KK": {
              "frequencies": {
                "threeBet": 100,
                "call": 0,
                "fold": 0
              }
            },
            "QQ": {
              "frequencies": {
                "threeBet": 94,
                "call": 6,
                "fold": 0
              }
            },
            "JJ": {
              "frequencies": {
                "threeBet": 76,
                "call": 20,
                "fold": 4
              }
            },
            "TT": {
              "frequencies": {
                "threeBet": 58,
                "call": 28,
                "fold": 14
              }
            },
            "AKs": {
              "frequencies": {
                "threeBet": 96,
                "call": 4,
                "fold": 0
              }
            },
            "AQs": {
              "frequencies": {
                "threeBet": 78,
                "call": 18,
                "fold": 4
              }
            },
            "AJs": {
              "frequencies": {
                "threeBet": 58,
                "call": 26,
                "fold": 16
              }
            },
            "A5s": {
              "frequencies": {
                "threeBet": 50,
                "call": 12,
                "fold": 38
              },
              "principle": "同花小 A 通过阻断效应进入一部分演示再加注范围。"
            },
            "AKo": {
              "frequencies": {
                "threeBet": 90,
                "call": 8,
                "fold": 2
              }
            },
            "AQo": {
              "frequencies": {
                "threeBet": 62,
                "call": 20,
                "fold": 18
              }
            },
            "AJo": {
              "frequencies": {
                "threeBet": 34,
                "call": 20,
                "fold": 46
              }
            },
            "KQs": {
              "frequencies": {
                "threeBet": 64,
                "call": 26,
                "fold": 10
              }
            },
            "KJs": {
              "frequencies": {
                "threeBet": 42,
                "call": 26,
                "fold": 32
              }
            },
            "KQo": {
              "frequencies": {
                "threeBet": 32,
                "call": 18,
                "fold": 50
              }
            },
            "QJs": {
              "frequencies": {
                "threeBet": 38,
                "call": 28,
                "fold": 34
              }
            },
            "JTs": {
              "frequencies": {
                "threeBet": 28,
                "call": 26,
                "fold": 46
              }
            },
            "T9s": {
              "frequencies": {
                "threeBet": 22,
                "call": 22,
                "fold": 56
              }
            },
            "98s": {
              "frequencies": {
                "threeBet": 16,
                "call": 18,
                "fold": 66
              }
            },
            "76s": {
              "frequencies": {
                "threeBet": 10,
                "call": 12,
                "fold": 78
              }
            },
            "72o": {
              "frequencies": {
                "threeBet": 0,
                "call": 0,
                "fold": 100
              }
            }
          }
        }
      ]
    }
  ]
}
