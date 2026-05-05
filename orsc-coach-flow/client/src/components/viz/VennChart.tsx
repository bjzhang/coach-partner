import type { KnowledgeVenn } from "@shared/schema";

/**
 * 知识背景 Venn 图（双圆相交）
 * - 左圆：教练领域
 * - 右圆：受访者领域
 * - 交集：共识区
 * - 圆外阴影：第三实体浮现 / 边缘声音
 */
export function VennChart({
  data,
  highlight,
}: {
  data: KnowledgeVenn;
  highlight?: "shared" | "coach_only" | "interviewee_only" | "third" | null;
}) {
  const W = 720;
  const H = 380;
  const cx1 = 250;
  const cx2 = 470;
  const cy = 180;
  const R = 150;

  // 简化展示：每区最多 6 个 chip（防止溢出）
  const coachOnly = data.coachKnowledge.filter(
    (k) => !data.intervieweeKnowledge.includes(k),
  ).slice(0, 6);
  const intervieweeOnly = data.intervieweeKnowledge.filter(
    (k) => !data.coachKnowledge.includes(k),
  ).slice(0, 6);
  const shared =
    data.sharedKnowledge.length > 0
      ? data.sharedKnowledge
      : data.coachKnowledge.filter((k) => data.intervieweeKnowledge.includes(k));
  const sharedShown = shared.slice(0, 5);

  const dim = (region: string) => (highlight && highlight !== region ? 0.25 : 1);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="知识背景互动 Venn 图"
      >
        {/* 第三实体阴影（圆下方扩散） */}
        <defs>
          <radialGradient id="third-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.18" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="coach-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.18" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="interviewee-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="hsl(var(--accent-foreground))" stopOpacity="0.18" />
            <stop offset="100%" stopColor="hsl(var(--accent-foreground))" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* 第三实体光晕 */}
        <ellipse
          cx={(cx1 + cx2) / 2}
          cy={cy + R + 30}
          rx={R + 80}
          ry={60}
          fill="url(#third-glow)"
          opacity={dim("third")}
        />

        {/* 教练圆 */}
        <circle
          cx={cx1}
          cy={cy}
          r={R}
          fill="url(#coach-fill)"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          opacity={dim("coach_only")}
        />

        {/* 受访者圆 */}
        <circle
          cx={cx2}
          cy={cy}
          r={R}
          fill="url(#interviewee-fill)"
          stroke="hsl(var(--accent-foreground))"
          strokeWidth="2"
          opacity={dim("interviewee_only")}
        />

        {/* 标签 */}
        <text
          x={cx1 - R + 10}
          y={cy - R - 8}
          fontSize="13"
          fontWeight="600"
          fill="hsl(var(--primary))"
          fontFamily="var(--font-serif)"
        >
          教练领域
        </text>
        <text
          x={cx2 + R - 70}
          y={cy - R - 8}
          fontSize="13"
          fontWeight="600"
          fill="hsl(var(--accent-foreground))"
          fontFamily="var(--font-serif)"
        >
          受访者领域
        </text>
        <text
          x={(cx1 + cx2) / 2}
          y={cy - R - 8}
          fontSize="11"
          fontWeight="500"
          fill="hsl(var(--muted-foreground))"
          textAnchor="middle"
        >
          共识区
        </text>
        <text
          x={(cx1 + cx2) / 2}
          y={cy + R + 70}
          fontSize="11"
          fontWeight="500"
          fill="hsl(var(--primary))"
          textAnchor="middle"
          fontStyle="italic"
        >
          ↓ 第三实体浮现 ↓
        </text>

        {/* 教练独有区 */}
        <ChipColumn
          x={cx1 - R + 30}
          y={cy - 40}
          items={coachOnly}
          color="hsl(var(--primary))"
          empty="（待补充）"
        />

        {/* 受访者独有区 */}
        <ChipColumn
          x={cx2 + 30}
          y={cy - 40}
          items={intervieweeOnly}
          color="hsl(var(--accent-foreground))"
          empty="（待补充）"
        />

        {/* 共识区 */}
        <ChipColumn
          x={(cx1 + cx2) / 2 - 35}
          y={cy - 50}
          items={sharedShown}
          color="hsl(var(--foreground))"
          empty="（无重叠）"
        />
      </svg>
    </div>
  );
}

function ChipColumn({
  x,
  y,
  items,
  color,
  empty,
}: {
  x: number;
  y: number;
  items: string[];
  color: string;
  empty: string;
}) {
  if (items.length === 0) {
    return (
      <text
        x={x + 30}
        y={y + 20}
        fontSize="11"
        fill="hsl(var(--muted-foreground))"
        textAnchor="middle"
        fontStyle="italic"
      >
        {empty}
      </text>
    );
  }
  return (
    <g>
      {items.map((label, i) => (
        <g key={`${label}-${i}`} transform={`translate(${x}, ${y + i * 22})`}>
          <rect
            width={Math.max(label.length * 11 + 12, 50)}
            height="18"
            rx="9"
            fill="hsl(var(--background))"
            stroke={color}
            strokeWidth="1"
          />
          <text
            x={Math.max(label.length * 11 + 12, 50) / 2}
            y="12"
            fontSize="11"
            fill={color}
            textAnchor="middle"
            fontWeight="500"
          >
            {label}
          </text>
        </g>
      ))}
    </g>
  );
}
