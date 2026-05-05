// ORSC 核心概念 + 共创式教练五要素

export interface Principle {
  id: string;
  framework: "ORSC" | "Co-Active";
  name: string;
  shortName: string;
  description: string;
  prompt: string; // 在访谈中的具体提示
  whenToUse: string;
}

export const PRINCIPLES: Principle[] = [
  // ===== ORSC =====
  {
    id: "orsc-1",
    framework: "ORSC",
    shortName: "深度民主",
    name: "Deep Democracy 深度民主",
    description: "系统中每一个声音——哪怕是最微弱、最边缘的——都承载着整体的智慧。教练的工作是让这些声音都被听见。",
    prompt: "现在你听到了几种声音？还有谁的声音没有出现？最被压制的那个声音如果说话，会说什么？",
    whenToUse: "当受访者描述一个关系系统时；当某种声音明显缺席时。",
  },
  {
    id: "orsc-2",
    framework: "ORSC",
    shortName: "第三实体",
    name: "Third Entity 第三实体",
    description: "关系本身是一个独立的实体，它有自己的需要和智慧——它不属于任何一方。",
    prompt: "把「你们」当作一个人——它现在状态如何？它想要什么？它在害怕什么？",
    whenToUse: "讨论亲密关系、合作关系、团队动力时。",
  },
  {
    id: "orsc-3",
    framework: "ORSC",
    shortName: "边缘 / 主流",
    name: "Edge & Mainstream 边缘与主流",
    description: "每个系统都有「公认的真理」（主流）和「不被允许出声的真相」（边缘）。系统的成长发生在边缘被纳入的那一刻。",
    prompt: "在这里什么是「正确的」？什么是「不能说的」？是谁定义了这两条线？",
    whenToUse: "当你感觉到张力、回避、或者「太顺」的时候。",
  },
  {
    id: "orsc-4",
    framework: "ORSC",
    shortName: "幽灵角色",
    name: "Ghost Role 幽灵角色",
    description: "未在场却持续作用的力量——已离开的人、未发生的事、被压抑的情绪。",
    prompt: "这里有没有一个「不在场但一直在」的人/事？Ta/它在影响什么？",
    whenToUse: "重复模式无法解释时；某个话题被反复绕开时。",
  },
  {
    id: "orsc-5",
    framework: "ORSC",
    shortName: "信号工作",
    name: "Signal Work 信号工作",
    description: "身体姿态、语调变化、突然的沉默、笑声里的紧张——都是系统在说话。",
    prompt: "（观察）当 Ta 说到 X 时，呼吸/眼神/语速发生了什么变化？",
    whenToUse: "始终保持。访谈记录中标注「能量信号」一栏。",
  },
  {
    id: "orsc-6",
    framework: "ORSC",
    shortName: "rank（位置）",
    name: "Rank 阶层与位置",
    description: "每个人在系统中拥有不同形式的 rank（社会、心理、灵性、情境）。Rank 不是问题，无觉知地使用 rank 才是。",
    prompt: "在这个系统里你有哪些 rank？你怎么使用它？哪些 rank 你常常忘记自己拥有？",
    whenToUse: "讨论冲突、领导力、家庭代际关系时。",
  },

  // ===== 共创式教练 Co-Active =====
  {
    id: "ca-1",
    framework: "Co-Active",
    shortName: "完整聆听",
    name: "Level III 全息聆听",
    description: "不只听字面（L1 自我聆听）、不只听对方（L2 聚焦聆听），还要聆听整个房间——能量、节奏、空气。",
    prompt: "（自我对话）此刻我在哪个层次听？空气里有什么？",
    whenToUse: "贯穿整个访谈。",
  },
  {
    id: "ca-2",
    framework: "Co-Active",
    shortName: "好奇",
    name: "Curiosity 好奇",
    description: "不带答案地问。真正的好奇会让对方愿意自己往深处走。",
    prompt: "我现在在引导，还是在好奇？这个问题的答案我已经预设了吗？",
    whenToUse: "感觉自己想「教」、想「修复」的时候——立刻回到好奇。",
  },
  {
    id: "ca-3",
    framework: "Co-Active",
    shortName: "直觉",
    name: "Intuition 直觉",
    description: "你的直觉是工具——大胆说出，但不执着于对错。「我有一个感觉……」",
    prompt: "句式：『我有个直觉想分享，可能不准——……，你怎么看？』",
    whenToUse: "感受到一股说不清的体感时；不要让它过去。",
  },
  {
    id: "ca-4",
    framework: "Co-Active",
    shortName: "深化",
    name: "Deepening 深化",
    description: "在重要时刻不急着前进——停下来，让觉察停留并扩散。",
    prompt: "句式：『就停在这里一下。……（沉默）……你在哪里？身体在哪里？』",
    whenToUse: "出现强烈情绪、关键洞察、转折点时。",
  },
  {
    id: "ca-5",
    framework: "Co-Active",
    shortName: "共舞",
    name: "Dance in the Moment 此刻共舞",
    description: "放下议程，跟随当下出现的真实——它通常比你的计划更有价值。",
    prompt: "我现在是在执行脚本，还是在跟随生命？此刻最真实的是什么？",
    whenToUse: "脚本和当下出现张力时——选择当下。",
  },
];

export const ENERGY_LABELS: Record<string, string> = {
  low: "低 / 收缩",
  neutral: "平稳",
  rising: "上升",
  high: "饱满 / 突破",
  shift: "转向 / 切换",
};

export const SIGNAL_TAGS = [
  "边缘声音",
  "主流声音",
  "张力浮现",
  "深度共鸣",
  "回避 / 绕开",
  "身体反应",
  "幽灵角色",
  "第三实体说话",
  "重复模式",
  "价值观锚点",
  "影子浮出",
  "突破时刻",
];
