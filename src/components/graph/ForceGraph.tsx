"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCenter,
  forceCollide,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from "d3-force";
import type { Card, LearningStatus } from "@/lib/types";
import { LEARNING_STATUS_LABELS } from "@/lib/types";

// --------------- Types ---------------

interface GraphNode extends SimulationNodeDatum {
  id: string;
  card: Card;
  learningStatus: LearningStatus;
  category: string;
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  source: GraphNode | string;
  target: GraphNode | string;
  strength: number;
}

export interface GraphFilters {
  bookIds: string[];
  chapterIds: string[];
  tags: string[];
  statuses: LearningStatus[];
  focusNodeId: string | null;
  keyword: string;
}

interface ForceGraphProps {
  cards: Card[];
  learningMap: Map<string, LearningStatus>;
  bookCategoryMap: Map<string, string>;
  filters: GraphFilters;
  onNodeClick: (cardId: string) => void;
}

// --------------- Constants ---------------

const STATUS_RADIUS: Record<LearningStatus, number> = {
  new: 24,
  fuzzy: 18,
  remember: 12,
  mastered: 8,
};

const CATEGORY_COLORS: Record<string, string> = {
  "文学": "#6366f1",
  "科技": "#3b82f6",
  "商业": "#10b981",
  "心理": "#f59e0b",
  "哲学": "#8b5cf6",
  "其他": "#64748b",
};

const DEFAULT_COLOR = "#64748b";

const MAX_NODES_FOR_FULL_EDGES = 200;
const TICK_THROTTLE_MS = 66; // ~15fps

// --------------- Component ---------------

export default function ForceGraph({
  cards,
  learningMap,
  bookCategoryMap,
  filters,
  onNodeClick,
}: ForceGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Simulation data stored in refs — only copy to state on throttled ticks
  const simNodesRef = useRef<GraphNode[]>([]);
  const simLinksRef = useRef<GraphLink[]>([]);
  const [renderTick, setRenderTick] = useState(0);
  const lastTickTime = useRef(0);

  // Transform state: pan + zoom
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });
  const transformStart = useRef({ x: 0, y: 0 });
  const dragNode = useRef<GraphNode | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  // ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({ width, height });
        }
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Build nodes and links from cards + filters
  const { nodes: filteredNodes, links: filteredLinks } = useMemo(() => {
    // Apply filters
    let filtered = cards;
    if (filters.bookIds.length > 0) {
      const bookIdSet = new Set(filters.bookIds);
      filtered = filtered.filter((c) => bookIdSet.has(c.book_id));
    }
    if (filters.chapterIds.length > 0) {
      const chapterIdSet = new Set(filters.chapterIds);
      filtered = filtered.filter((c) => chapterIdSet.has(c.chapter_id));
    }
    if (filters.tags.length > 0) {
      const tagSet = new Set(filters.tags);
      filtered = filtered.filter((c) => c.tags.some((t) => tagSet.has(t)));
    }
    if (filters.statuses.length > 0) {
      const statusSet = new Set(filters.statuses);
      filtered = filtered.filter((c) => {
        const status = learningMap.get(c.id) || "new";
        return statusSet.has(status);
      });
    }
    if (filters.keyword.trim()) {
      const kw = filters.keyword.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.front_text.toLowerCase().includes(kw) ||
          c.back_text.toLowerCase().includes(kw) ||
          c.tags.some((t) => t.toLowerCase().includes(kw))
      );
    }

    const filteredMap = new Map(filtered.map((c) => [c.id, c]));

    const nodes: GraphNode[] = filtered.map((card) => ({
      id: card.id,
      card,
      learningStatus: learningMap.get(card.id) || "new",
      category: bookCategoryMap.get(card.book_id) || "其他",
      x: dimensions.width / 2,
      y: dimensions.height / 2,
    }));

    // Build links — O(1) dedup via Set
    const links: GraphLink[] = [];
    const edgeThreshold = filtered.length > MAX_NODES_FOR_FULL_EDGES ? 0.5 : 0;
    const seenEdges = new Set<string>();

    for (const card of filtered) {
      if (!card.relation_ids) continue;
      for (const relId of card.relation_ids) {
        if (!filteredMap.has(relId)) continue;

        const ids = [card.id, relId].sort();
        const edgeKey = `${ids[0]}--${ids[1]}`;
        if (seenEdges.has(edgeKey)) continue;
        seenEdges.add(edgeKey);

        const strength = card.quality_score ?? 0.5;
        if (strength < edgeThreshold) continue;

        links.push({
          source: card.id,
          target: relId,
          strength,
        });
      }
    }

    return { nodes, links };
  }, [cards, learningMap, bookCategoryMap, filters, dimensions]);

  // Pre-compute isolated node set — O(nodes + links) once per data change
  const isolatedNodeIds = useMemo(() => {
    const connected = new Set<string>();
    for (const link of filteredLinks) {
      const s = typeof link.source === "string" ? link.source : (link.source as GraphNode).id;
      const t = typeof link.target === "string" ? link.target : (link.target as GraphNode).id;
      connected.add(s);
      connected.add(t);
    }
    const isolated = new Set<string>();
    for (const node of filteredNodes) {
      if (!connected.has(node.id)) isolated.add(node.id);
    }
    return isolated;
  }, [filteredNodes, filteredLinks]);

  // Run simulation — mutate refs in place, throttle state updates
  useEffect(() => {
    if (filteredNodes.length === 0) {
      simNodesRef.current = [];
      simLinksRef.current = [];
      setRenderTick((n) => n + 1);
      return;
    }

    const nodesCopy: GraphNode[] = filteredNodes.map((n) => ({ ...n }));
    const linksCopy: GraphLink[] = filteredLinks.map((l) => ({ ...l }));

    simNodesRef.current = nodesCopy;
    simLinksRef.current = linksCopy;

    const simulation = forceSimulation<GraphNode>(nodesCopy)
      .force(
        "link",
        forceLink<GraphNode, GraphLink>(linksCopy)
          .id((d) => d.id)
          .distance(80)
          .strength((d) => d.strength * 0.5)
      )
      .force(
        "charge",
        forceManyBody<GraphNode>()
          .strength(-200)
          .distanceMax(400)
      )
      .force("center", forceCenter(dimensions.width / 2, dimensions.height / 2))
      .force(
        "collide",
        forceCollide<GraphNode>().radius((d) => {
          const r = STATUS_RADIUS[d.learningStatus] || 16;
          return r + 4;
        })
      )
      .alphaDecay(0.02)
      .on("tick", () => {
        const now = performance.now();
        if (now - lastTickTime.current >= TICK_THROTTLE_MS) {
          lastTickTime.current = now;
          setRenderTick((n) => n + 1);
        }
      })
      .on("end", () => {
        setRenderTick((n) => n + 1);
      });

    return () => {
      simulation.stop();
    };
  }, [filteredNodes, filteredLinks, dimensions]);

  // Read from refs for rendering
  const simNodes = simNodesRef.current;
  const simLinks = simLinksRef.current;

  // Zoom handler
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setTransform((prev) => ({
        ...prev,
        k: Math.min(5, Math.max(0.1, prev.k * delta)),
      }));
    },
    []
  );

  // Pan start — read nodes from ref
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      const target = e.target as SVGElement;
      const nodeGroup = target.closest("[data-node-id]");
      if (nodeGroup) {
        const nodeId = nodeGroup.getAttribute("data-node-id")!;
        const node = simNodesRef.current.find((n) => n.id === nodeId);
        if (node) {
          dragNode.current = node;
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          const svgX = (e.clientX - rect.left - transform.x) / transform.k;
          const svgY = (e.clientY - rect.top - transform.y) / transform.k;
          dragOffset.current = { x: (node.x ?? 0) - svgX, y: (node.y ?? 0) - svgY };
          return;
        }
      }
      isPanning.current = true;
      panStart.current = { x: e.clientX, y: e.clientY };
      transformStart.current = { x: transform.x, y: transform.y };
    },
    [transform]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (dragNode.current) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const svgX = (e.clientX - rect.left - transform.x) / transform.k;
        const svgY = (e.clientY - rect.top - transform.y) / transform.k;
        dragNode.current.x = svgX + dragOffset.current.x;
        dragNode.current.y = svgY + dragOffset.current.y;
        dragNode.current.fx = dragNode.current.x;
        dragNode.current.fy = dragNode.current.y;
        setRenderTick((n) => n + 1);
        return;
      }
      if (!isPanning.current) return;
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setTransform(() => ({
        x: transformStart.current.x + dx,
        y: transformStart.current.y + dy,
        k: transform.k,
      }));
    },
    [transform]
  );

  const handleMouseUp = useCallback(() => {
    if (dragNode.current) {
      dragNode.current.fx = undefined;
      dragNode.current.fy = undefined;
      dragNode.current = null;
    }
    isPanning.current = false;
  }, []);

  // Focus mode: compute adjacent node IDs
  const focusAdjacentIds = useMemo(() => {
    if (!filters.focusNodeId) return null;
    const adj = new Set<string>();
    adj.add(filters.focusNodeId);
    for (const link of simLinks) {
      const s = typeof link.source === "string" ? link.source : (link.source as GraphNode).id;
      const t = typeof link.target === "string" ? link.target : (link.target as GraphNode).id;
      if (s === filters.focusNodeId) adj.add(t);
      if (t === filters.focusNodeId) adj.add(s);
    }
    return adj;
  }, [filters.focusNodeId, simLinks]);

  // Keyword highlight set
  const keywordMatchIds = useMemo(() => {
    if (!filters.keyword.trim()) return new Set<string>();
    const kw = filters.keyword.toLowerCase();
    const ids = new Set<string>();
    for (const card of cards) {
      if (
        card.front_text.toLowerCase().includes(kw) ||
        card.back_text.toLowerCase().includes(kw) ||
        card.tags.some((t) => t.toLowerCase().includes(kw))
      ) {
        ids.add(card.id);
      }
    }
    return ids;
  }, [filters.keyword, cards]);

  const getNodeOpacity = useCallback(
    (nodeId: string) => {
      if (focusAdjacentIds && !focusAdjacentIds.has(nodeId)) return 0.1;
      return 1;
    },
    [focusAdjacentIds]
  );

  const getLinkOpacity = useCallback(
    (link: GraphLink) => {
      const s = typeof link.source === "string" ? link.source : (link.source as GraphNode).id;
      const t = typeof link.target === "string" ? link.target : (link.target as GraphNode).id;
      if (focusAdjacentIds && !focusAdjacentIds.has(s) && !focusAdjacentIds.has(t)) return 0.05;
      return 0.6;
    },
    [focusAdjacentIds]
  );

  const getNodeColor = useCallback(
    (node: GraphNode) => CATEGORY_COLORS[node.category] || DEFAULT_COLOR,
    []
  );

  const getNodeRadius = useCallback((node: GraphNode) => {
    return STATUS_RADIUS[node.learningStatus] || 16;
  }, []);

  const getEdgeWidth = useCallback((link: GraphLink) => {
    return 1 + link.strength * 3; // maps 0-1 to 1-4
  }, []);

  const handleNodeHover = useCallback(
    (node: GraphNode | null, e?: React.MouseEvent) => {
      setHoveredNode(node);
      if (node && e) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          setTooltipPos({
            x: e.clientX - rect.left + 12,
            y: e.clientY - rect.top - 12,
          });
        }
      }
    },
    []
  );

  // Empty state
  if (cards.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto mb-4 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
          <p className="text-lg font-medium">尚无卡片数据</p>
          <p className="text-sm mt-1">上传书籍并拆解后，知识图谱将自动生成</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden bg-background cursor-grab active:cursor-grabbing"
      style={{ minHeight: 400 }}
    >
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          handleMouseUp();
          setHoveredNode(null);
        }}
        className="select-none"
      >
        <g transform={`translate(${transform.x},${transform.y}) scale(${transform.k})`}>
          {/* Links */}
          {simLinks.map((link, i) => {
            const s = link.source as GraphNode;
            const t = link.target as GraphNode;
            if (!s.x || !s.y || !t.x || !t.y) return null;
            return (
              <line
                key={`link-${i}`}
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                stroke="var(--muted-foreground)"
                strokeWidth={getEdgeWidth(link)}
                opacity={getLinkOpacity(link)}
                strokeLinecap="round"
              />
            );
          })}

          {/* Nodes */}
          {simNodes.map((node) => {
            const r = getNodeRadius(node);
            const color = getNodeColor(node);
            const opacity = getNodeOpacity(node.id);
            const isHighlighted = keywordMatchIds.has(node.id);
            const isHovered = hoveredNode?.id === node.id;
            const isIsolated = isolatedNodeIds.has(node.id);

            return (
              <g
                key={node.id}
                data-node-id={node.id}
                transform={`translate(${node.x ?? 0},${node.y ?? 0})`}
                style={{ cursor: "pointer", transition: "opacity 0.3s" }}
                opacity={opacity}
                onClick={() => onNodeClick(node.id)}
                onMouseEnter={(e) => handleNodeHover(node, e)}
                onMouseMove={(e) => handleNodeHover(node, e)}
                onMouseLeave={() => handleNodeHover(null)}
              >
                {/* Highlight ring for keyword search */}
                {isHighlighted && (
                  <circle r={r + 6} fill="none" stroke="var(--color-warning)" strokeWidth={2} opacity={0.8}>
                    <animate attributeName="r" values={`${r + 4};${r + 8};${r + 4}`} dur="1.5s" repeatCount="indefinite" />
                  </circle>
                )}

                {/* Isolated node dashed ring */}
                {isIsolated && (
                  <circle
                    r={r + 3}
                    fill="none"
                    stroke={color}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    opacity={0.5}
                  />
                )}

                {/* Hover ring */}
                {isHovered && (
                  <circle r={r + 4} fill="none" stroke={color} strokeWidth={2} opacity={0.5} />
                )}

                {/* Main circle */}
                <circle
                  r={r}
                  fill={color}
                  opacity={0.85}
                  stroke={isHovered ? color : "var(--background)"}
                  strokeWidth={isHovered ? 2 : 1}
                  className="transition-colors duration-200"
                />

                {/* Node label for larger nodes */}
                {r >= 16 && (
                  <text
                    textAnchor="middle"
                    dy={r + 14}
                    fill="var(--foreground)"
                    fontSize={10}
                    opacity={0.7}
                    className="pointer-events-none select-none"
                  >
                    {node.card.front_text.slice(0, 12)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Tooltip */}
      {hoveredNode && (
        <div
          className="absolute pointer-events-none z-30 max-w-xs rounded-lg px-3 py-2 text-xs shadow-lg"
          style={{
            left: tooltipPos.x,
            top: tooltipPos.y,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            color: "var(--foreground)",
          }}
        >
          <div className="font-semibold text-sm mb-1">
            {hoveredNode.card.front_text.slice(0, 60)}
          </div>
          <div className="text-muted">
            {hoveredNode.card.back_text.slice(0, 60)}
            {hoveredNode.card.back_text.length > 60 ? "..." : ""}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ background: getNodeColor(hoveredNode) }}
            />
            <span>{LEARNING_STATUS_LABELS[hoveredNode.learningStatus]}</span>
          </div>
        </div>
      )}

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1">
        <button
          className="w-8 h-8 rounded-md bg-surface border border-border text-foreground flex items-center justify-center hover:bg-surface-hover transition-colors text-lg"
          onClick={() => setTransform((p) => ({ ...p, k: Math.min(5, p.k * 1.2) }))}
        >
          +
        </button>
        <button
          className="w-8 h-8 rounded-md bg-surface border border-border text-foreground flex items-center justify-center hover:bg-surface-hover transition-colors text-lg"
          onClick={() => setTransform((p) => ({ ...p, k: Math.max(0.1, p.k * 0.8) }))}
        >
          -
        </button>
        <button
          className="w-8 h-8 rounded-md bg-surface border border-border text-foreground flex items-center justify-center hover:bg-surface-hover transition-colors text-xs"
          onClick={() => setTransform({ x: 0, y: 0, k: 1 })}
        >
          1:1
        </button>
      </div>
    </div>
  );
}
