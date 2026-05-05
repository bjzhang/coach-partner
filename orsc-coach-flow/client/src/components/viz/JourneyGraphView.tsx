import type { JourneyGraph, JourneyNode } from "@shared/schema";

/**
 * 流程分叉 DAG（树形布局，按 BFS 层级排版）
 * - 节点：访谈问题 / 分支 / 检查点 / 锚点
 * - 边：标注分支条件
 */
export function JourneyGraphView({
  graph,
  selectedNodeId,
  onSelectNode,
}: {
  graph: JourneyGraph;
  selectedNodeId?: string | null;
  onSelectNode?: (id: string) => void;
}) {
  const positioned = layoutGraph(graph);
  const W = 760;
  const minH = 280;
  const maxY = positioned.reduce((m, n) => Math.max(m, (n.position?.y || 0) + 80), minH);

  if (graph.nodes.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-card/30 p-8 text-center text-sm text-muted-foreground">
        还没有路径节点。在右侧添加问题、分支或检查点来构建访谈流程图。
      </div>
    );
  }

  const nodeById = new Map(positioned.map((n) => [n.id, n]));

  return (
    <div className="w-full overflow-x-auto rounded-md border border-border bg-card/40">
      <svg
        viewBox={`0 0 ${W} ${maxY}`}
        width="100%"
        style={{ minHeight: minH }}
        role="img"
        aria-label="访谈流程分叉图"
      >
        <defs>
          <marker
            id="journey-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="hsl(var(--muted-foreground))" />
          </marker>
        </defs>

        {/* 边 */}
        {graph.edges.map((e) => {
          const s = nodeById.get(e.source);
          const t = nodeById.get(e.target);
          if (!s || !t || !s.position || !t.position) return null;
          const x1 = s.position.x + 70;
          const y1 = s.position.y + 30;
          const x2 = t.position.x + 70;
          const y2 = t.position.y;
          const cx = (x1 + x2) / 2;
          const cy = (y1 + y2) / 2;
          return (
            <g key={e.id}>
              <path
                d={`M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2 - 4}`}
                stroke="hsl(var(--muted-foreground))"
                strokeWidth="1.5"
                fill="none"
                markerEnd="url(#journey-arrow)"
              />
              {e.condition && (
                <g>
                  <rect
                    x={cx - e.condition.length * 5 - 4}
                    y={cy - 9}
                    width={e.condition.length * 10 + 8}
                    height="18"
                    rx="3"
                    fill="hsl(var(--background))"
                    stroke="hsl(var(--border))"
                  />
                  <text
                    x={cx}
                    y={cy + 3}
                    fontSize="10"
                    fill="hsl(var(--muted-foreground))"
                    textAnchor="middle"
                    fontStyle="italic"
                  >
                    {e.condition}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* 节点 */}
        {positioned.map((n) => {
          const isSelected = selectedNodeId === n.id;
          const colors = nodeColors(n.kind);
          return (
            <g
              key={n.id}
              transform={`translate(${n.position?.x}, ${n.position?.y})`}
              style={{ cursor: onSelectNode ? "pointer" : "default" }}
              onClick={() => onSelectNode?.(n.id)}
            >
              <rect
                width="140"
                height="60"
                rx="8"
                fill={colors.bg}
                stroke={isSelected ? "hsl(var(--primary))" : colors.stroke}
                strokeWidth={isSelected ? "2.5" : "1.5"}
              />
              <text
                x="70"
                y="22"
                fontSize="9"
                fill={colors.label}
                textAnchor="middle"
                fontWeight="500"
                style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}
              >
                {kindLabel(n.kind)}
              </text>
              <text
                x="70"
                y="42"
                fontSize="11"
                fill="hsl(var(--foreground))"
                textAnchor="middle"
                fontWeight="600"
              >
                {truncate(n.label, 14)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function nodeColors(kind: JourneyNode["kind"]): {
  bg: string; stroke: string; label: string;
} {
  switch (kind) {
    case "question":
      return {
        bg: "hsl(var(--card))",
        stroke: "hsl(var(--primary))",
        label: "hsl(var(--primary))",
      };
    case "branch":
      return {
        bg: "hsl(var(--card))",
        stroke: "hsl(var(--accent-foreground))",
        label: "hsl(var(--accent-foreground))",
      };
    case "checkpoint":
      return {
        bg: "hsl(var(--muted))",
        stroke: "hsl(var(--border))",
        label: "hsl(var(--muted-foreground))",
      };
    case "anchor":
      return {
        bg: "hsl(var(--primary) / 0.08)",
        stroke: "hsl(var(--primary))",
        label: "hsl(var(--primary))",
      };
    default:
      return {
        bg: "hsl(var(--card))",
        stroke: "hsl(var(--border))",
        label: "hsl(var(--muted-foreground))",
      };
  }
}

function kindLabel(k: JourneyNode["kind"]) {
  switch (k) {
    case "question": return "问题";
    case "branch": return "分支";
    case "checkpoint": return "检查点";
    case "anchor": return "锚点";
    default: return k;
  }
}

function truncate(s: string, max: number) {
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + "…";
}

/**
 * 简易 BFS 层级布局：把图按入度=0 的根节点开始分层，
 * 每层节点水平居中分布。
 */
function layoutGraph(graph: JourneyGraph): JourneyNode[] {
  if (graph.nodes.length === 0) return [];
  const inDegree = new Map<string, number>();
  graph.nodes.forEach((n) => inDegree.set(n.id, 0));
  graph.edges.forEach((e) => inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1));

  const adj = new Map<string, string[]>();
  graph.nodes.forEach((n) => adj.set(n.id, []));
  graph.edges.forEach((e) => adj.get(e.source)?.push(e.target));

  const level = new Map<string, number>();
  const queue: string[] = [];
  graph.nodes.forEach((n) => {
    if ((inDegree.get(n.id) || 0) === 0) {
      level.set(n.id, 0);
      queue.push(n.id);
    }
  });

  while (queue.length) {
    const cur = queue.shift()!;
    const curLevel = level.get(cur) || 0;
    (adj.get(cur) || []).forEach((nx) => {
      const existing = level.get(nx);
      const newLevel = curLevel + 1;
      if (existing === undefined || existing < newLevel) {
        level.set(nx, newLevel);
        queue.push(nx);
      }
    });
  }

  // 兜底：未定层级（可能因循环）的节点放最下面
  graph.nodes.forEach((n) => {
    if (!level.has(n.id)) level.set(n.id, 99);
  });

  // 按层分组
  const buckets = new Map<number, string[]>();
  level.forEach((lv, id) => {
    if (!buckets.has(lv)) buckets.set(lv, []);
    buckets.get(lv)!.push(id);
  });

  const sortedLevels = Array.from(buckets.keys()).sort((a, b) => a - b);
  const W = 760;

  const positioned: JourneyNode[] = [];
  sortedLevels.forEach((lv) => {
    const ids = buckets.get(lv)!;
    const count = ids.length;
    const slot = W / (count + 1);
    ids.forEach((id, i) => {
      const node = graph.nodes.find((n) => n.id === id);
      if (node) {
        positioned.push({
          ...node,
          position: { x: (i + 1) * slot - 70, y: lv * 110 + 20 },
        });
      }
    });
  });

  return positioned;
}
