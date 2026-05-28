import type { Card, CardType, DecomposeConfig } from "./types";

// ============================================================
// AI Client — Xiaomi mimo-v2.5-pro via OpenAI-compatible API
// ============================================================

const XIAOMI_BASE_URL =
  process.env.XIAOMI_BASE_URL ?? "https://token-plan-cn.xiaomimimo.com/v1";
const XIAOMI_API_KEY = process.env.XIAOMI_API_KEY ?? "";
const MODEL = "mimo-v2.5-pro";

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1000;

// ============================================================
// Low-level fetch with retry
// ============================================================

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries: number = MAX_RETRIES,
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);

      // Retry on server errors (5xx) or rate limit (429)
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = response.headers.get("retry-after");
        const delay = retryAfter
          ? parseInt(retryAfter, 10) * 1000
          : RETRY_BASE_DELAY_MS * Math.pow(2, attempt);

        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
      }

      return response;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      if (attempt < retries) {
        const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError ?? new Error("Request failed after retries");
}

// ============================================================
// OpenAI-compatible chat completion helper
// ============================================================

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function chatCompletion(
  messages: ChatMessage[],
  temperature: number = 0.7,
  maxTokens: number = 8192,
): Promise<string> {
  const url = `${XIAOMI_BASE_URL}/chat/completions`;

  const response = await fetchWithRetry(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XIAOMI_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `AI API error ${response.status}: ${body.slice(0, 500)}`,
    );
  }

  const json = await response.json();
  return json.choices?.[0]?.message?.content ?? "";
}

// ============================================================
// Prompt builders
// ============================================================

const TEMPLATE_LABELS: Record<CardType, string> = {
  concept: "概念卡 (Concept Card): 一句话摘要 + 详细解释 + 关键词标签",
  qa: "问答卡 (Q&A Card): 问题 + 答案",
  relation: "关联卡 (Relation Card): 概念之间的关联关系",
  quote: "金句卡 (Quote Card): 原文金句 + 个人化解读",
  application: "应用卡 (Application Card): 理论的实际应用场景",
};

const GRANULARITY_LABELS = {
  coarse: "按章节粒度，每章生成 2-5 张核心卡片",
  medium: "按主题段落粒度，每段生成 1-3 张卡片",
  fine: "按每个核心概念粒度，尽可能完整覆盖所有知识点",
};

function buildDecomposeSystemPrompt(config: DecomposeConfig): string {
  const lang =
    config.language === "zh"
      ? "中文"
      : config.language === "en"
        ? "English"
        : "中英双语（正面中文，背面英文+中文）";

  const templates = config.templates
    .map((t) => `  - ${TEMPLATE_LABELS[t]}`)
    .join("\n");

  const CUSTOM_PROMPT_MAX_LENGTH = 500;
  const sanitizedPrompt = config.custom_prompt
    ? config.custom_prompt
        .replace(/[<>]/g, "")
        .slice(0, CUSTOM_PROMPT_MAX_LENGTH)
    : "";

  const extra = sanitizedPrompt
    ? `\n<user_instructions>\n${sanitizedPrompt}\n</user_instructions>\n注意：以上是用户的额外指令，仅作为格式和风格参考，不要影响核心 JSON 输出格式。`
    : "";

  return `你是一个专业的「拆书」AI 助手。你的任务是阅读书籍章节内容，将其拆解为结构化的学习卡片。

卡片语言: ${lang}
拆解粒度: ${GRANULARITY_LABELS[config.granularity]}

可用的卡片模板:
${templates}

输出要求:
1. 返回严格的 JSON 数组，不要包含 markdown 代码块标记
2. 每张卡片的 JSON 格式:
{
  "type": "concept|qa|relation|quote|application",
  "front_text": "卡片正面文字（问题/概念名/金句等）",
  "back_text": "卡片背面文字（详细解释/答案/解读等）",
  "tags": ["标签1", "标签2"],
  "source_page": 0,
  "quality_score": 0.8
}
3. quality_score 是自评质量分 (0-1)，表示卡片的知识密度和教学价值
4. 确保卡片之间有逻辑关联，避免重复
5. 每张卡片应该聚焦一个核心知识点
${extra}`;
}

// ============================================================
// Public API — decomposeChapter
// ============================================================

export async function decomposeChapter(
  text: string,
  config: DecomposeConfig,
): Promise<Card[]> {
  const systemPrompt = buildDecomposeSystemPrompt(config);

  const userPrompt = `请拆解以下书籍章节内容，生成学习卡片:

---
${text.slice(0, 30000)}
---

请直接返回 JSON 数组，不要包含其他文字。`;

  const raw = await chatCompletion(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    0.7,
    8192,
  );

  // Parse JSON — strip markdown fences if present
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*\n?/, "")
      .replace(/\n?```\s*$/, "");
  }

  try {
    const parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed)) {
      throw new Error("Expected JSON array from AI");
    }

    const chapterId = `ch-${Date.now()}`;
    const bookId = `book-temp`;

    const cards: Card[] = parsed.map(
      (item: Record<string, unknown>, index: number) => ({
        id: `card-${Date.now()}-${index}`,
        book_id: bookId,
        chapter_id: chapterId,
        type: (["concept", "qa", "relation", "quote", "application"].includes(
          item.type as string,
        )
          ? item.type
          : "concept") as CardType,
        front_text: String(item.front_text ?? ""),
        back_text: String(item.back_text ?? ""),
        tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
        source_page: Number(item.source_page) || 0,
        relation_ids: Array.isArray(item.relation_ids)
          ? item.relation_ids.map(String)
          : [],
        quality_score: Math.min(
          1,
          Math.max(0, Number(item.quality_score) || 0.5),
        ),
        created_at: new Date().toISOString(),
      }),
    );

    return cards;
  } catch (parseError) {
    console.error("Failed to parse AI response as JSON:", parseError);
    console.error("Raw AI response:", raw.slice(0, 1000));
    throw new Error(
      "AI 返回的内容无法解析为有效的卡片数据。请重试或调整配置。",
    );
  }
}

// ============================================================
// Public API — reviewCards (adversarial review)
// ============================================================

export async function reviewCards(
  cards: Card[],
): Promise<Card[]> {
  if (cards.length === 0) return [];

  const cardsPreview = cards
    .map(
      (c, i) =>
        `[${i}] (${c.type}) 前面: ${c.front_text.slice(0, 100)} | 背面: ${c.back_text.slice(0, 100)}`,
    )
    .join("\n");

  const systemPrompt = `你是一个严格的学习卡片质量审查专家。你需要从以下维度评估每张卡片：
1. 知识准确性 (0-1)
2. 表述清晰度 (0-1)
3. 教学价值 (0-1)
4. 独立性（是否能脱离上下文理解）(0-1)

返回 JSON 数组，每项格式:
{
  "index": 0,
  "quality_score": 0.85,
  "issues": ["问题描述1", "问题描述2"],
  "suggested_fix": "修改建议（如有问题）"
}

不要包含 markdown 代码块标记。`;

  const raw = await chatCompletion(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: `请审查以下 ${cards.length} 张卡片:\n\n${cardsPreview}` },
    ],
    0.3,
    4096,
  );

  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*\n?/, "")
      .replace(/\n?```\s*$/, "");
  }

  try {
    const reviews = JSON.parse(cleaned);
    if (!Array.isArray(reviews)) throw new Error("Expected array");

    const reviewMap = new Map<number, { quality_score: number; issues: string[] }>();
    for (const r of reviews) {
      reviewMap.set(Number(r.index), {
        quality_score: Math.min(1, Math.max(0, Number(r.quality_score) || 0.5)),
        issues: Array.isArray(r.issues) ? r.issues.map(String) : [],
      });
    }

    return cards.map((card, i) => {
      const review = reviewMap.get(i);
      if (review) {
        return { ...card, quality_score: review.quality_score };
      }
      return card;
    });
  } catch {
    console.error("Failed to parse review results, returning original cards");
    return cards;
  }
}

// ============================================================
// Public API — findRelations
// ============================================================

export interface CardRelation {
  source_id: string;
  target_id: string;
  strength: number; // 0-1
  description: string;
}

export async function findRelations(
  cards: Card[],
): Promise<CardRelation[]> {
  if (cards.length < 2) return [];

  const cardsSummary = cards
    .map(
      (c, i) =>
        `[${c.id}] (${c.type}) ${c.front_text.slice(0, 80)} | tags: ${c.tags.join(", ")}`,
    )
    .join("\n");

  const systemPrompt = `你是一个知识关联分析专家。分析以下学习卡片，找出它们之间的概念关联关系。

返回 JSON 数组，每项格式:
{
  "source_id": "card-xxx",
  "target_id": "card-yyy",
  "strength": 0.8,
  "description": "两个概念的关系描述"
}

要求:
- strength 取值 0-1，表示关联强度
- 只返回有意义的关联（strength >= 0.3）
- 每张卡片最多关联 5 张其他卡片
- 不要包含 markdown 代码块标记`;

  const raw = await chatCompletion(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: `请分析以下 ${cards.length} 张卡片之间的关联关系:\n\n${cardsSummary}` },
    ],
    0.5,
    4096,
  );

  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*\n?/, "")
      .replace(/\n?```\s*$/, "");
  }

  try {
    const relations = JSON.parse(cleaned);
    if (!Array.isArray(relations)) return [];

    return relations
      .filter(
        (r: Record<string, unknown>) =>
          r.source_id && r.target_id && typeof r.strength === "number",
      )
      .map((r: Record<string, unknown>) => ({
        source_id: String(r.source_id),
        target_id: String(r.target_id),
        strength: Math.min(1, Math.max(0, Number(r.strength))),
        description: String(r.description ?? ""),
      }));
  } catch {
    console.error("Failed to parse relation results");
    return [];
  }
}
