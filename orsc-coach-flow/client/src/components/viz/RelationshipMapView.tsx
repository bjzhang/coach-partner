import { useMemo } from "react";
import type { RelationshipMap, RelationshipNode } from "@shared/schema";

/**
 * 关系系统地图（径向布局）
 * - 节点：人 / 角色 / 幽灵角色 / 系统
 * - 连线粗细 = tension (1-5)
 * - 中心通常是受访者或第三实体，其他节点环绕
 */
export function RelationshipMapView({
  data,
  selectedNodeId,
  onSelectNode,
}: {
  data: RelationshipMap;
  selectedNodeId?: string | null;
  onSelectNode?: (id: string) => void;
}) {
  const W = 760;
  const H = 460;
  const cx = W / 2;
  const cy = H / 2;

  // 用度数最高的节点作中心
  const positions = useMemo(() => {
    if (data.nodes.length === 0) return new Map<string, { x: number; y: number }>();

    const degree = new Map<string, number>();
    data.nodes.forEach((n) => degree.set(n.id, 0));
    data.edges.forEach((e) => {
      degree.set(e.source, (degree.get(e.source) || 0) + 1);
      degree.set(e.target, (degree.get(e.target) || 0) + 1);
    });

    const sorted = [...data.nodes].sort(
      (a, b) => (degree.get(b.id) || 0) - (degree.get(a.id) || 0),
    );

    const map = new Map<string, { x: number; y: number }>();

    if (sorted.length === 1) {
      map.set(sorted[0].id, { x: cx, y: cy });
      return map;
    }

    // 中心节点
    map.set(sorted[0].id, { x: cx, y: cy });

    // 环绕节点
    const orbit = sorted.slice(1);
    const r = Math.min(W, H) * 0.35;
    orbit.forEach((node, i) => {
      const angle = (2 * Math.PI * i) / orbit.length - Math.PI / 2;
      map.set(node.id, {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      });
    });

    return map;
  }, [data, cx, cy]);

  if (data.nodes.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-card/30 p-8 text-center text-sm text-muted-foreground">
        还没有关系节点。在右侧添加人物、角色或幽灵角色，绘制系统中的张力图。
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-md border border-border bg-card/40">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        style={{ minHeight: 360 }}
        role="img"
        aria-label="关系系统地图"
      >
        {/* 边 */}
        {data.edges.map((e) => {
          const s = positions.get(e.source);
          const t = positions.get(e.target);
          if (!s || !t) return null;
          const sw = 0.8 + Math.max(0, Math.min(5, e.tension)) * 0.9;
          const stroke = energyColor(e.energy);
          const cmx = (s.x + t.x) / 2;
          const cmy = (s.y + t.y) / 2;
          return (
            <g key={e.id}>
              <line
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                stroke={stroke}
                strokeWidth={sw}
                strokeLinecap="round"
                opacity="0.85"
              />
              {e.label && (
                <g>
                  <rect
                    x={cmx - e.label.length * 5 - 6}
                    y={cmy - 9}
                    width={e.label.length * 10 + 12}
                    height="18"
                    rx="9"
                    fill="hsl(var(--background))"
                    stroke="hsl(var(--border))"
                  />
                  <text
                    x={cmx}
                    y={cmy + 3}
                    fontSize="10"
                    fill="hsl(var(--foreground))"
                    textAnchor="middle"
                  >
                    {e.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* 节点 */}
        {data.nodes.map((n) => {
          const p = positions.get(n.id);
          if (!p) return null;
          const isSelected = selectedNodeId === n.id;
          const colors = nodeColors(n.kind);
          const r = n.kind === "system" ? 36 : n.kind === "ghost_role" ? 26 : 30;
          return (
            <g
              key={n.id}
              transform={`translate(${p.x}, ${p.y})`}
              style={{ cursor: onSelectNode ? "pointer" : "default" }}
              onClick={() => onSelectNode?.(n.id)}
            >
              {n.kind === "ghost_role" ? (
                <circle
                  r={r}
                  fill={colors.bg}
                  stroke={isSelected ? "hsl(var(--primary))" : colors.stroke}
                  strokeWidth={isSelected ? "2.5" : "1.5"}
                  strokeDasharray="4 3"
                />
              ) : (
                <circle
                  r={r}
                  fill={colors.bg}
                  stroke={isSelected ? "hsl(var(--primary))" : colors.stroke}
                  strokeWidth={isSelected ? "2.5" : "1.5"}
                />
              )}
              <text
                y="4"
                fontSize="11"
                fill={colors.text}
                textAnchor="middle"
                fontWeight="600"
              >
                {truncate(n.label, 7)}
              </text>
              <text
                y={r + 14}
                fontSize="9"
                fill="hsl(var(--muted-foreground))"
                textAnchor="middle"
                style={{ textTransform: "uppercase", letterSpacing: "0.05em" }}
              >
                {kindLabel(n.kind)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function nodeColors(kind: RelationshipNode["kind"]): {
  bg: string; stroke: string; text: string;
} {
  switch (kind) {
    case "person":
      return {
        bg: "hsl(var(--primary) / 0.12)",
        stroke: "hsl(var(--primary))",
        text: "hsl(var(--foreground))",
      };
    case "role":
      return {
        bg: "hsl(var(--accent))",
        stroke: "hsl(var(--accent-foreground))",
        text: "hsl(var(--accent-foreground))",
      };
    case "ghost_role":
      return {
        bg: "hsl(var(--muted))",
        stroke: "hsl(var(--muted-foreground))",
        text: "hsl(var(--muted-foreground))",
      };
    case "system":
      return {
        bg: "hsl(var(--card))",
        stroke: "hsl(var(--foreground))",
        text: "hsl(var(--foreground))",
      };
    default:
      return {
        bg: "hsl(var(--card))",
        stroke: "hsl(var(--border))",
        text: "hsl(var(--foreground))",
      };
  }
}

function kindLabel(k: RelationshipNode["kind"]) {
  switch (k) {
    case "person": return "人";
    case "role": return "角色";
    case "ghost_role": return "幽灵角色";
    case "system": return "系统";
    default: return k;
  }
}

function energyColor(energy: string) {
  switch (energy) {
    case "low": return "hsl(var(--muted-foreground))";
    case "rising": return "hsl(var(--primary))";
    case "high": return "hsl(var(--primary))";
    case "shift": return "hsl(var(--accent-foreground))";
    default: return "hsl(var(--muted-foreground))";
  }
}

function truncate(s: string, max: number) {
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + "…";
}
