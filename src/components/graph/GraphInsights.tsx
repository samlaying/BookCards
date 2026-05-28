"use client";

import React, { useState, useMemo } from "react";
import type { Card } from "@/lib/types";

interface GraphInsightsProps {
  cards: Card[];
  nodes: { id: string }[];
  links: { source: string | { id: string }; target: string | { id: string }; strength: number }[];
}

interface Community {
  id: number;
  memberIds: string[];
}

export default function GraphInsights({ cards, nodes, links }: GraphInsightsProps) {
  const [collapsed, setCollapsed] = useState(false);

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  // Normalize link endpoints to string IDs
  const normalizedLinks = useMemo(
    () =>
      links.map((l) => ({
        source: typeof l.source === "string" ? l.source : l.source.id,
        target: typeof l.target === "string" ? l.target : l.target.id,
        strength: l.strength,
      })),
    [links]
  );

  // Build adjacency for node IDs present in the graph
  const adjacency = useMemo(() => {
    const adj = new Map<string, Set<string>>();
    const nodeIds = new Set(nodes.map((n) => n.id));

    for (const link of normalizedLinks) {
      if (!nodeIds.has(link.source) || !nodeIds.has(link.target)) continue;
      if (!adj.has(link.source)) adj.set(link.source, new Set());
      if (!adj.has(link.target)) adj.set(link.target, new Set());
      adj.get(link.source)!.add(link.target);
      adj.get(link.target)!.add(link.source);
    }
    // Ensure all nodes are in the adjacency map
    for (const id of nodeIds) {
      if (!adj.has(id)) adj.set(id, new Set());
    }
    return adj;
  }, [nodes, normalizedLinks]);

  // Connected components (communities) via BFS
  const communities = useMemo(() => {
    const visited = new Set<string>();
    const result: Community[] = [];
    let communityId = 0;

    for (const node of nodes) {
      if (visited.has(node.id)) continue;
      const members: string[] = [];
      const queue = [node.id];
      visited.add(node.id);

      while (queue.length > 0) {
        const current = queue.shift()!;
        members.push(current);
        const neighbors = adjacency.get(current);
        if (neighbors) {
          for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
              visited.add(neighbor);
              queue.push(neighbor);
            }
          }
        }
      }

      result.push({ id: communityId++, memberIds: members });
    }

    return result.sort((a, b) => b.memberIds.length - a.memberIds.length);
  }, [nodes, adjacency]);

  // Bridge nodes: nodes connecting 2+ communities
  const bridgeNodeIds = useMemo(() => {
    // Build a map of which community each node belongs to
    const nodeToCommunity = new Map<string, number>();
    for (const comm of communities) {
      for (const memberId of comm.memberIds) {
        nodeToCommunity.set(memberId, comm.id);
      }
    }

    // For each edge, if it connects two different communities, both endpoints are bridges
    const bridges = new Set<string>();
    for (const link of normalizedLinks) {
      const sComm = nodeToCommunity.get(link.source);
      const tComm = nodeToCommunity.get(link.target);
      if (sComm !== undefined && tComm !== undefined && sComm !== tComm) {
        bridges.add(link.source);
        bridges.add(link.target);
      }
    }
    return bridges;
  }, [communities, normalizedLinks]);

  // Isolated nodes: nodes with 0 edges
  const isolatedNodeIds = useMemo(() => {
    const isolated: string[] = [];
    for (const node of nodes) {
      const neighbors = adjacency.get(node.id);
      if (!neighbors || neighbors.size === 0) {
        isolated.push(node.id);
      }
    }
    return isolated;
  }, [nodes, adjacency]);

  // Get card titles for display
  const bridgeCards = useMemo(
    () =>
      Array.from(bridgeNodeIds)
        .map((id) => cardMap.get(id))
        .filter(Boolean) as Card[],
    [bridgeNodeIds, cardMap]
  );

  const isolatedCards = useMemo(
    () =>
      isolatedNodeIds
        .map((id) => cardMap.get(id))
        .filter(Boolean) as Card[],
    [isolatedNodeIds, cardMap]
  );

  // Summary text
  const summaryText = useMemo(() => {
    const clusterCount = communities.filter((c) => c.memberIds.length > 1).length;
    const singletons = communities.filter((c) => c.memberIds.length === 1).length;
    const bridgeCount = bridgeNodeIds.size;
    const isolatedCount = isolatedNodeIds.length;

    return `你的知识网络有 ${clusterCount} 个主题簇${singletons > 0 ? `，${singletons} 个单独节点` : ""}，${bridgeCount} 个桥梁概念，${isolatedCount} 个孤立概念`;
  }, [communities, bridgeNodeIds, isolatedNodeIds]);

  if (nodes.length === 0) return null;

  return (
    <div className="border-t border-border bg-surface">
      {/* Header */}
      <button
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-surface-hover transition-colors"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <h3 className="text-sm font-semibold text-foreground">图谱洞察</h3>
        </div>
        <svg
          className={`w-4 h-4 text-muted transition-transform ${collapsed ? "" : "rotate-180"}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {!collapsed && (
        <div className="px-4 pb-3 space-y-3">
          {/* Summary */}
          <p className="text-sm text-muted">{summaryText}</p>

          {/* Communities overview */}
          {communities.length > 0 && communities.filter((c) => c.memberIds.length > 1).length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
                主题簇
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {communities
                  .filter((c) => c.memberIds.length > 1)
                  .slice(0, 8)
                  .map((comm) => (
                    <span
                      key={comm.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary"
                    >
                      簇 {comm.id + 1}
                      <span className="text-muted">({comm.memberIds.length})</span>
                    </span>
                  ))}
              </div>
            </div>
          )}

          {/* Bridge nodes */}
          {bridgeCards.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
                桥梁概念
                <span className="ml-1 text-warning">&#9733;</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {bridgeCards.slice(0, 10).map((card) => (
                  <span
                    key={card.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-amber-400/50 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300"
                  >
                    {card.front_text.slice(0, 20)}
                  </span>
                ))}
                {bridgeCards.length > 10 && (
                  <span className="text-xs text-muted py-0.5">
                    +{bridgeCards.length - 10} 更多
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Isolated nodes */}
          {isolatedCards.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
                孤立概念
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {isolatedCards.slice(0, 10).map((card) => (
                  <span
                    key={card.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-dashed border-border text-muted"
                  >
                    {card.front_text.slice(0, 20)}
                  </span>
                ))}
                {isolatedCards.length > 10 && (
                  <span className="text-xs text-muted py-0.5">
                    +{isolatedCards.length - 10} 更多
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
