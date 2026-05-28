import { NextRequest } from "next/server";
import { decomposeChapter, reviewCards, findRelations } from "@/lib/ai";
import type { DecomposeConfig, Card } from "@/lib/types";

// ============================================================
// POST /api/decompose
// ============================================================

export async function POST(request: NextRequest) {
  let body: { bookId: string; config: DecomposeConfig; chapters?: { id: string; title: string; text: string }[] };

  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { bookId, config, chapters } = body;

  if (!bookId || !config) {
    return new Response(JSON.stringify({ error: "Missing bookId or config" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!config.templates || config.templates.length === 0) {
    return new Response(JSON.stringify({ error: "At least one template must be selected" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // For demo / development: if no chapters provided, generate mock chapters
  const chapterList = chapters ?? generateMockChapters(8);

  // ---- SSE Stream Setup ----
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          // Controller might be closed
        }
      };

      const allCards: Card[] = [];
      const totalChapters = chapterList.length;
      let tokensUsed = 0;

      try {
        // ========================================
        // Stage 1: Content Parsing
        // ========================================
        send({ stage: "parsing", progress: 0, detail: "Starting content parsing..." });

        for (let i = 0; i < totalChapters; i++) {
          const chapter = chapterList[i];

          // Simulate parsing delay (in production, actual text extraction would happen here)
          await sleep(300);

          const parseProgress = ((i + 1) / totalChapters) * 100;
          tokensUsed += Math.round(chapter.text.length * 0.3);
          send({
            stage: "parsing",
            progress: parseProgress,
            detail: `Parsed chapter ${i + 1}/${totalChapters}: ${chapter.title}`,
            parsedChapters: i + 1,
            totalChapters,
          });

          // Check budget
          if (tokensUsed >= config.budget_limit) {
            send({ stage: "parsing", progress: 100, detail: "Budget limit reached during parsing" });
            break;
          }
        }

        send({ stage: "parsing", progress: 100, detail: "Content parsing complete" });

        // ========================================
        // Stage 2: Card Generation
        // ========================================
        send({ stage: "generation", progress: 0, detail: "Starting card generation..." });

        for (let i = 0; i < totalChapters; i++) {
          const chapter = chapterList[i];

          try {
            // Call the actual AI decomposer
            const cards = await decomposeChapter(chapter.text, config);

            // Assign correct chapter and book IDs
            const enrichedCards = cards.map((card, idx) => ({
              ...card,
              id: `card-${bookId}-${i}-${idx}-${Date.now()}`,
              book_id: bookId,
              chapter_id: chapter.id,
            }));

            allCards.push(...enrichedCards);
            tokensUsed += Math.round(chapter.text.length * 1.2);
          } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "Unknown error";
            send({
              stage: "generation",
              progress: ((i + 1) / totalChapters) * 100,
              detail: `Error on chapter "${chapter.title}": ${errorMessage}`,
              cardsGenerated: allCards.length,
            });
            continue;
          }

          const genProgress = ((i + 1) / totalChapters) * 100;
          send({
            stage: "generation",
            progress: genProgress,
            detail: `Generated cards for chapter ${i + 1}/${totalChapters}: ${chapter.title}`,
            cardsGenerated: allCards.length,
            tokensUsed,
          });

          // Check budget
          if (tokensUsed >= config.budget_limit) {
            send({ stage: "generation", progress: 100, detail: "Budget limit reached" });
            break;
          }
        }

        send({ stage: "generation", progress: 100, detail: `Generated ${allCards.length} cards total` });

        // ========================================
        // Stage 3: Relation Analysis
        // ========================================
        if (config.knowledge_graph && allCards.length > 1) {
          send({ stage: "relation", progress: 0, detail: "Analyzing concept relationships..." });

          try {
            const relations = await findRelations(allCards);

            // Attach relation IDs to cards
            for (const rel of relations) {
              const source = allCards.find((c) => c.id === rel.source_id);
              if (source && !source.relation_ids.includes(rel.target_id)) {
                source.relation_ids.push(rel.target_id);
              }
            }

            send({
              stage: "relation",
              progress: 50,
              detail: `Found ${relations.length} concept relationships`,
              relationsFound: relations.length,
            });
          } catch (err) {
            send({
              stage: "relation",
              progress: 50,
              detail: "Relation analysis failed (non-critical)",
            });
          }

          send({ stage: "relation", progress: 100, detail: "Relation analysis complete" });
        } else {
          send({ stage: "relation", progress: 100, detail: "Skipped (knowledge graph disabled)" });
        }

        // ========================================
        // Stage 4: Quality Review
        // ========================================
        if (config.adversarial_review && allCards.length > 0) {
          send({ stage: "review", progress: 0, detail: "Running quality review..." });

          try {
            // Review in batches of 20
            const batchSize = 20;
            let reviewedCount = 0;

            for (let i = 0; i < allCards.length; i += batchSize) {
              const batch = allCards.slice(i, i + batchSize);
              const reviewed = await reviewCards(batch);

              // Update quality scores
              for (let j = 0; j < reviewed.length; j++) {
                if (i + j < allCards.length) {
                  allCards[i + j].quality_score = reviewed[j].quality_score;
                }
              }

              reviewedCount += batch.length;
              const passRate =
                allCards.filter((c) => c.quality_score >= 0.6).length / allCards.length;

              send({
                stage: "review",
                progress: (reviewedCount / allCards.length) * 100,
                detail: `Reviewed ${reviewedCount}/${allCards.length} cards`,
                passRate: Math.round(passRate * 100),
              });
            }
          } catch (err) {
            send({
              stage: "review",
              progress: 100,
              detail: "Quality review failed (non-critical), using self-assessed scores",
            });
          }

          send({ stage: "review", progress: 100, detail: "Quality review complete" });
        } else {
          send({ stage: "review", progress: 100, detail: "Skipped (adversarial review disabled)" });
        }

        // ========================================
        // Final Summary
        // ========================================
        const finalPassRate = allCards.filter((c) => c.quality_score >= 0.6).length / Math.max(allCards.length, 1);
        const uniqueConcepts = new Set(allCards.flatMap((c) => c.tags)).size;

        send({
          stage: "complete",
          progress: 100,
          detail: "Decomposition complete!",
          result: {
            cards: allCards,
            concepts: uniqueConcepts,
            passRate: Math.round(finalPassRate * 100),
          },
          tokensUsed,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Unknown pipeline error";
        send({ stage: "error", error: errorMessage });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

// ============================================================
// Helpers
// ============================================================

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateMockChapters(count: number): { id: string; title: string; text: string }[] {
  const titles = [
    "Introduction",
    "Foundations",
    "Core Principles",
    "Advanced Techniques",
    "Practical Applications",
    "Case Studies",
    "Future Directions",
    "Conclusion",
  ];

  return Array.from({ length: count }, (_, i) => ({
    id: `chapter-${i + 1}`,
    title: titles[i] ?? `Chapter ${i + 1}`,
    text: `This is the content of ${titles[i] ?? `Chapter ${i + 1}`}. ` +
      "In this section, we explore the fundamental concepts and their implications. " +
      "The key takeaway is understanding how these principles apply in real-world scenarios. " +
      "By studying this material, readers will gain a deep understanding of the subject matter " +
      "and be able to apply these concepts in their own work and life.",
  }));
}
