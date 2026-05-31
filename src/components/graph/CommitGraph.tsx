import { useMemo } from 'react';

import { RefBadge } from '@/components/graph/RefBadge';
import {
  GRAPH_PADDING,
  LANE_WIDTH,
  NODE_RADIUS,
  ROW_HEIGHT,
  laneColor,
  laneX,
  rowY,
} from '@/components/graph/graphColors';
import { Spinner } from '@/components/ui/spinner';
import { relativeTime } from '@/lib/format';
import type { GraphEdge, GraphLayout } from '@/lib/graphLayout';
import { cn } from '@/lib/utils';
import { useGraphStore } from '@/stores/graphStore';

function edgePath(edge: GraphEdge): string {
  const x1 = laneX(edge.fromColumn);
  const y1 = rowY(edge.fromRow);
  const x2 = laneX(edge.toColumn);
  const y2 = rowY(edge.toRow);
  if (x1 === x2) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}

/** Props for {@link GraphCanvas}. */
interface GraphCanvasProps {
  layout: GraphLayout;
  graphWidth: number;
  selectedId: string | null;
}

/** SVG overlay drawing the lane edges and commit nodes. */
function GraphCanvas({
  layout,
  graphWidth,
  selectedId,
}: GraphCanvasProps): JSX.Element {
  const height = Math.max(layout.nodes.length * ROW_HEIGHT, ROW_HEIGHT);
  return (
    <svg
      width={graphWidth}
      height={height}
      className="absolute left-0 top-0"
      role="img"
      aria-label="Commit graph"
    >
      {layout.edges.map((edge, index) => (
        <path
          key={`edge-${index}`}
          d={edgePath(edge)}
          fill="none"
          stroke={laneColor(edge.color)}
          strokeWidth={1.75}
        />
      ))}
      {layout.nodes.map((node) => (
        <circle
          key={node.commit.id}
          cx={laneX(node.column)}
          cy={rowY(node.row)}
          r={node.commit.id === selectedId ? NODE_RADIUS + 1.5 : NODE_RADIUS}
          fill={laneColor(node.color)}
          stroke="hsl(var(--background))"
          strokeWidth={node.commit.id === selectedId ? 2.5 : 1.5}
        />
      ))}
    </svg>
  );
}

/** Scrollable commit graph: SVG lanes alongside commit metadata rows. */
export function CommitGraph(): JSX.Element {
  const layout = useGraphStore((state) => state.layout);
  const loading = useGraphStore((state) => state.loading);
  const error = useGraphStore((state) => state.error);
  const selectedId = useGraphStore((state) => state.selectedId);
  const select = useGraphStore((state) => state.select);

  const graphWidth = useMemo(
    () => layout.columnCount * LANE_WIDTH + GRAPH_PADDING * 2,
    [layout.columnCount],
  );

  if (loading && layout.nodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner label="Loading history…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (layout.nodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        No commits to display.
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div
        className="relative"
        style={{ height: layout.nodes.length * ROW_HEIGHT }}
      >
        <GraphCanvas
          layout={layout}
          graphWidth={graphWidth}
          selectedId={selectedId}
        />
        {layout.nodes.map((node) => (
          <button
            type="button"
            key={node.commit.id}
            onClick={() => select(node.commit.id)}
            className={cn(
              'absolute flex items-center gap-2 overflow-hidden border-b border-border/40 pr-3 text-left',
              node.commit.id === selectedId
                ? 'bg-accent'
                : 'hover:bg-accent/50',
            )}
            style={{
              top: node.row * ROW_HEIGHT,
              left: graphWidth,
              right: 0,
              height: ROW_HEIGHT,
            }}
          >
            <div className="flex shrink-0 gap-1">
              {node.commit.refs.map((label) => (
                <RefBadge
                  key={`${node.commit.id}-${label.name}`}
                  label={label}
                />
              ))}
            </div>
            <span className="truncate text-sm">{node.commit.summary}</span>
            <span className="ml-auto shrink-0 truncate text-xs text-muted-foreground">
              {node.commit.authorName}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {relativeTime(node.commit.timestampMs)}
            </span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {node.commit.shortId}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
