// ORSC + 共创式教练访谈问题库
// 三大主题：人生经历 / 人与环境碰撞 / 底层特质挖掘

export type QuestionCategory =
  | "life_journey"
  | "collisions"
  | "core_traits"
  | "system_view"
  | "closing";

export interface QuestionTemplate {
  id: string;
  category: QuestionCategory;
  subTheme: string;
  question: string;
  intent: string; // 教练意图：这道题想触达什么
  followUps?: string[]; // 深化问题
  orscLens?: string; // ORSC 视角提示
}

export const CATEGORY_META: Record<
  QuestionCategory,
  { label: string; description: string; color: string }
> = {
  life_journey: {
    label: "人生经历",
    description: "重要节点、角色演化、转折与塑造",
    color: "amber",
  },
  collisions: {
    label: "人与环境的碰撞",
    description: "系统冲突、关系张力、边缘体验",
    color: "rose",
  },
  core_traits: {
    label: "底层特质挖掘",
    description: "价值观、深层信念、核心驱动力",
    color: "teal",
  },
  system_view: {
    label: "全局系统视角",
    description: "关系系统、第三实体、整体智慧",
    color: "purple",
  },
  closing: {
    label: "收束与承诺",
    description: "整合洞察、行动转化",
    color: "stone",
  },
};

export const QUESTIONS: QuestionTemplate[] = [
  // ========== 人生经历 ==========
  {
    id: "lj-01",
    category: "life_journey",
    subTheme: "起点与根",
    question: "回望你的人生，有哪一个最早的画面让你觉得「这就是我开始成为我」的那一刻？",
    intent: "唤起身份起源记忆，找到自我叙事的最早锚点。",
    followUps: [
      "那个画面里你看到了什么？听到了什么？",
      "如果让现在的你站在画面里，你会对那时的自己说什么？",
    ],
    orscLens: "这是受访者对自我系统的最早觉知，留意 Ta 在叙述中投射的角色。",
  },
  {
    id: "lj-02",
    category: "life_journey",
    subTheme: "关键转折",
    question: "在你的人生里有哪几个「之前与之后完全不同」的转折点？请挑一个最想说的。",
    intent: "识别身份重塑事件，理解 Ta 如何处理重大变化。",
    followUps: [
      "那个转折是你主动选择的，还是发生在你身上的？",
      "转折之前的你与之后的你最大的差别是什么？",
      "在那个时刻，谁/什么是你的「锚」？",
    ],
  },
  {
    id: "lj-03",
    category: "life_journey",
    subTheme: "角色演化",
    question: "把你这一生扮演过的「角色」列出来——子女、学生、专业身份、伴侣、朋友……此刻哪个角色最让你感到鲜活？哪个最让你疲惫？",
    intent: "看见多重身份的能量分布，识别角色冲突。",
    followUps: ["有没有哪个角色你已经准备好放下？", "有没有哪个角色你还没真正走进去？"],
  },
  {
    id: "lj-04",
    category: "life_journey",
    subTheme: "未竟之事",
    question: "如果请你用「我曾以为……，结果……」这个句式回顾人生，你会说出哪几件事？",
    intent: "暴露预期与现实的张力，探索失落与韧性。",
    followUps: ["这些「以为」当时来自哪里？", "你后来怎么和「不一样的结果」相处的？"],
  },
  {
    id: "lj-05",
    category: "life_journey",
    subTheme: "礼物与代价",
    question: "你今天拥有的最重要的能力或品质，是哪段经历送给你的？为获得它你付出了什么？",
    intent: "整合「光与影」，承认成长的双重代价。",
  },

  // ========== 人与环境的碰撞 ==========
  {
    id: "co-01",
    category: "collisions",
    subTheme: "系统冲突",
    question: "你最近一次感觉「自己的真实和环境格格不入」是什么时候？发生了什么？",
    intent: "定位个体与系统的张力点。",
    followUps: [
      "那个「不合」的感觉在身体哪个部位？",
      "如果那个感觉会说话，它会说什么？",
      "这个系统希望你成为什么样子？你内心拒绝什么？",
    ],
    orscLens: "这是典型的边缘声音浮现场景——留意系统主流压制的是什么。",
  },
  {
    id: "co-02",
    category: "collisions",
    subTheme: "边缘体验",
    question: "在你所在的关系系统里，有哪句话/哪种感受是「不能轻易说出口的」？",
    intent: "识别系统中的边缘声音 (edge voice)。",
    followUps: ["如果今天可以说出来，会发生什么？", "谁最不希望听到这个声音？"],
    orscLens: "Deep Democracy: 每一个声音，无论多边缘，都是系统智慧的一部分。",
  },
  {
    id: "co-03",
    category: "collisions",
    subTheme: "权力与位置",
    question: "在重要的几个系统里（家庭、团队、社群），你常常处在什么位置？是 Ta 们指给你的，还是你选的？",
    intent: "看见 rank（阶层/位置）意识，分辨被赋予 vs 自我选择。",
    followUps: ["如果换一个位置，你会害怕失去什么？"],
  },
  {
    id: "co-04",
    category: "collisions",
    subTheme: "重复模式",
    question: "有没有一种关系/情境，在你生命里反复出现？你已经识别出它的「剧本」了吗？",
    intent: "识别 Ta 与系统反复演练的关系模式。",
    followUps: [
      "在这个剧本里，你通常扮演什么角色？",
      "是什么让你一次次回到这个位置？",
      "如果改写剧本，你最想改的第一句台词是什么？",
    ],
  },
  {
    id: "co-05",
    category: "collisions",
    subTheme: "压抑与爆发",
    question: "你最近一次「忍到爆」是什么场景？爆发之前你压住了什么？",
    intent: "定位长期压抑的能量与未表达的需求。",
    followUps: ["如果在爆发之前两天有人问你「你怎么了」，你会怎么回答？"],
  },
  {
    id: "co-06",
    category: "collisions",
    subTheme: "局外人时刻",
    question: "有没有哪个瞬间，你站在一群人中却清楚地感觉「我不属于这里」？",
    intent: "探索归属与认同的脆弱区。",
  },

  // ========== 底层特质挖掘 ==========
  {
    id: "ct-01",
    category: "core_traits",
    subTheme: "驱动力",
    question: "什么样的事，即使没人鼓掌、没有回报，你也愿意一遍遍去做？",
    intent: "找到内在驱动而非外在激励的源头。",
    followUps: ["第一次做这件事时是什么感觉？", "这件事满足了你哪一种深层渴望？"],
  },
  {
    id: "ct-02",
    category: "core_traits",
    subTheme: "价值观",
    question: "你绝对不能容忍的是什么？（一旦发生，你必须发声或离开）",
    intent: "通过反向追问锁定核心价值观。",
    followUps: ["这条底线是怎么形成的？背后是什么经历？"],
  },
  {
    id: "ct-03",
    category: "core_traits",
    subTheme: "深层信念",
    question: "你心里有没有一句话，从来没说出口，但一直在指导你怎么活？",
    intent: "暴露未言明的核心信念（包括限制性信念）。",
    followUps: ["这句话是谁的声音？", "如果它不再是真的，你的人生会有什么不同？"],
  },
  {
    id: "ct-04",
    category: "core_traits",
    subTheme: "天赋之眼",
    question: "别人常常看不见但你一眼就能看到的，是什么？",
    intent: "识别天然敏锐度（perceptive gift）。",
  },
  {
    id: "ct-05",
    category: "core_traits",
    subTheme: "影子",
    question: "你最看不顺眼的那种人，最让你受不了的特质是什么？如果说那也是你的一部分呢？",
    intent: "邀请受访者觉察自己的阴影面。",
    followUps: ["如果允许这部分存在，它会带给你什么？"],
  },
  {
    id: "ct-06",
    category: "core_traits",
    subTheme: "意义之源",
    question: "如果你今晚就要离开这个世界，让你最不舍的是什么？让你觉得「值了」的是什么？",
    intent: "压缩到生命终点视角，让本质浮现。",
  },
  {
    id: "ct-07",
    category: "core_traits",
    subTheme: "独有韵律",
    question: "你做事有一种自己的节奏吗？什么时候你最像自己？",
    intent: "识别独特的存在方式（way of being）。",
  },

  // ========== 全局系统视角 ==========
  {
    id: "sv-01",
    category: "system_view",
    subTheme: "第三实体",
    question: "在你最重要的一段关系里，「你们」这个共同体本身想要什么？（不是你想要什么，也不是对方想要什么）",
    intent: "引入第三实体（Third Entity）视角。",
    orscLens: "第三实体是关系本身的智慧——它常常知道双方都还没看见的事。",
  },
  {
    id: "sv-02",
    category: "system_view",
    subTheme: "系统智慧",
    question: "如果你所在的团队/家庭/社群是一个「有生命的存在」，它今天看上去健康吗？哪里需要被照顾？",
    intent: "把系统拟人化，激活整体感知。",
  },
  {
    id: "sv-03",
    category: "system_view",
    subTheme: "声音地图",
    question: "在这个系统里，谁的声音最大？谁的声音最常被忽略？被忽略的那个声音如果被听见，会怎么改变这个系统？",
    intent: "绘制 mainstream / edge 声音地图。",
    orscLens: "Deep Democracy: 系统的成长发生在边缘声音被纳入的那一刻。",
  },
  {
    id: "sv-04",
    category: "system_view",
    subTheme: "幽灵角色",
    question: "在这个系统里有没有一个「在场但没人提的人/事」？Ta 缺席却影响着所有人。",
    intent: "识别 ghost role（幽灵角色：未在场但持续作用的力量）。",
  },

  // ========== 收束与承诺 ==========
  {
    id: "cl-01",
    category: "closing",
    subTheme: "整合",
    question: "今天我们走过的这段对话里，有哪一句话/哪一刻，你觉得是「最重的」？",
    intent: "让受访者自己锚定重点。",
  },
  {
    id: "cl-02",
    category: "closing",
    subTheme: "下一步",
    question: "如果只能带走一件事去做，你会带走什么？什么时候做？",
    intent: "形成具体、可衡量的承诺。",
  },
  {
    id: "cl-03",
    category: "closing",
    subTheme: "支持",
    question: "你需要谁、需要什么资源，来让这件事真的发生？",
    intent: "建立支持系统。",
  },
  {
    id: "cl-04",
    category: "closing",
    subTheme: "庆祝",
    question: "如果三个月后回望今天，怎样的画面会让你说「值了」？",
    intent: "可视化成功，激活承诺动机。",
  },
];

export function getQuestionsByCategory(cat: QuestionCategory) {
  return QUESTIONS.filter((q) => q.category === cat);
}

export function getQuestionById(id: string) {
  return QUESTIONS.find((q) => q.id === id);
}
