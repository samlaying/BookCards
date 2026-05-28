export const meta = {
  name: 'bookcards-e2e',
  description: 'End-to-end BookCards: scaffold, core infra, 5 parallel page builds, self-heal, adversarial review',
  phases: [
    { title: 'Scaffold', detail: 'Initialize Next.js 15 + install all deps + folder structure' },
    { title: 'Core', detail: 'Types, Supabase, SM-2, AI client, stores, shared UI, layout, globals' },
    { title: 'Pages', detail: '5 feature pages built in parallel' },
    { title: 'Self-Heal', detail: 'Build-fix-rebuild loop until clean' },
    { title: 'Adversarial-Review', detail: 'Parallel quality, security, performance review' },
  ],
}

const REVIEW_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    score: { type: "number" },
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: { type: "string" },
          file: { type: "string" },
          line: { type: "number" },
          description: { type: "string" },
          recommendation: { type: "string" },
        },
        required: ["severity", "file", "description", "recommendation"]
      }
    }
  },
  required: ["summary", "score", "findings"]
}

const GUIDE_PATH = '/Users/sam/03-Code/02-Own/Folio/guide.md'

// ==============================
// Phase 1: SCAFFOLD
// ==============================
phase('Scaffold')
await agent(
  'Scaffold the Next.js 15 project at /Users/sam/03-Code/02-Own/Folio.\n\n' +
  'STEP 1: Run: cd /Users/sam/03-Code/02-Own/Folio && npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-turbopack --import-alias "@/*" --yes\n\n' +
  'STEP 2: Install deps:\n' +
  'npm install framer-motion @supabase/supabase-js @supabase/ssr zustand @tiptap/react @tiptap/starter-kit @tiptap/pm recharts d3-force lucide-react date-fns react-dropzone\n' +
  'npm install -D @types/d3-force\n\n' +
  'STEP 3: Create directories:\n' +
  'mkdir -p src/components/ui src/components/dashboard src/components/upload src/components/learn src/components/graph src/components/profile src/lib src/stores src/app/upload src/app/learn src/app/graph src/app/profile src/app/books src/app/api/decompose\n\n' +
  'STEP 4: Clean up default page content - replace src/app/page.tsx with a minimal placeholder div.\n\n' +
  'Return "scaffold complete" when done.',
  { label: 'scaffold' }
)

log('Scaffold complete, building core infrastructure...')

// ==============================
// Phase 2: CORE INFRASTRUCTURE
// ==============================
phase('Core')
await agent(
  'Build ALL core infrastructure for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
  'Read ' + GUIDE_PATH + ' for full specs (Section 8 for data model).\n' +
  'Create ALL files below with COMPLETE WORKING code. No TODOs or placeholders.\n\n' +

  '=== FILE 1: src/lib/types.ts ===\n' +
  'Export types: Book (id,title,author,cover_url,category_tags,total_pages,total_chars,created_at,status:processing|ready|error), ' +
  'Chapter (id,book_id,title,order_index), CardType (concept|qa|relation|quote|application), ' +
  'Card (id,book_id,chapter_id,type:CardType,front_text,back_text,tags:string[],source_page,relation_ids:string[],quality_score:number,created_at), ' +
  'LearningStatus (new|fuzzy|remember|mastered), ' +
  'LearningRecord (id,card_id,user_id,status:LearningStatus,easiness_factor,interval_days,repetitions,next_review_date,last_reviewed_at,review_count), ' +
  'StudySession (id,user_id,started_at,ended_at,cards_reviewed,cards_remembered,cards_fuzzy,cards_mastered), ' +
  'DecomposeConfig (granularity:coarse|medium|fine, language:zh|en|bilingual, templates:CardType[], budget_limit:number, adversarial_review:boolean, knowledge_graph:boolean, custom_prompt?:string), ' +
  'UserProfile (id,email,nickname,avatar_url,daily_goal,monthly_goal,review_reminder_time,theme,font_size,default_language,default_granularity,default_templates,streak_days,longest_streak)\n\n' +

  '=== FILE 2: src/lib/supabase.ts ===\n' +
  'Create Supabase browser client using @supabase/ssr for Next.js App Router. ' +
  'Export createClient() reading NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from env. ' +
  'Export helper functions: getBooks(), getBookById(id), getChapters(bookId), getCards(filter?), getLearningRecords(userId), upsertLearningRecord(record), createStudySession(session). ' +
  'Each function should work with mock data as fallback when Supabase is not configured.\n\n' +

  '=== FILE 3: src/lib/sm2.ts ===\n' +
  'Implement SM-2 spaced repetition:\n' +
  '- calculateNextReview(quality: 0-5, currentEF, currentInterval, currentRepetitions) returns {easiness_factor, interval_days, repetitions, next_review_date}\n' +
  '- quality mapping: 0-2 fuzzy (reset), 3 remember, 4-5 mastered\n' +
  '- getReviewPriority(records): overdue_days * (2.5 - EF)\n' +
  '- getDueCards(records): filter where next_review_date <= today\n' +
  '- getNewCardsForToday(records, dailyGoal): select new cards up to daily goal\n\n' +

  '=== FILE 4: src/lib/ai.ts ===\n' +
  'AI client for book decomposition:\n' +
  '- Model: mimo-v2.5-pro via OpenAI-compatible API\n' +
  '- Endpoint: https://token-plan-cn.xiaomimimo.com/v1\n' +
  '- API key from env XIAOMI_API_KEY (default: tp-czq97wj2vol05hpfipuico337yuvk7tbo8ikslu5yh8vjnlb)\n' +
  '- Export decomposeChapter(text, config: DecomposeConfig) returning Card[]\n' +
  '- Export reviewCards(cards) for adversarial review, returns cards with quality_score\n' +
  '- Export findRelations(cards) analyzing relations, returns relation pairs with strength\n' +
  '- Use fetch() to call OpenAI-compatible API, include error handling and retry logic\n\n' +

  '=== FILE 5: src/stores/index.ts ===\n' +
  'Zustand stores:\n' +
  '1. useBookStore: books[], currentBook, loading, fetchBooks(), addBook(), removeBook()\n' +
  '2. useCardStore: cards[], currentCard, filter, fetchCards(bookId?), updateCard(), deleteCards(ids)\n' +
  '3. useLearningStore: records[], sessions[], currentSession, startSession(), recordReview(cardId, status), endSession()\n' +
  '4. useUIStore: theme(light|dark), fontSize(S|M|L), sidebarOpen, setTheme(), setFontSize(), toggleSidebar()\n\n' +

  '=== FILE 6: src/components/ui/index.tsx ===\n' +
  'Shared UI components (single file, barrel export), all with use client:\n' +
  '1. Button - variants: primary/secondary/ghost/danger, sizes: sm/md/lg, loading state, icon support\n' +
  '2. Card - hover lift animation (translateY -4px), shadow\n' +
  '3. ProgressRing - SVG circular progress (props: progress 0-100, size, strokeWidth, color, children for center content)\n' +
  '4. ProgressBar - horizontal animated bar (props: progress, color, height)\n' +
  '5. Modal - overlay dialog with backdrop blur, framer-motion enter/exit\n' +
  '6. Toast - auto-dismiss notification sliding in from top-right, export useToast() hook\n' +
  '7. Skeleton - pulse animation placeholder\n' +
  '8. Badge - small tag/chip with color variants\n' +
  '9. Dropdown - click-triggered menu positioned below trigger\n' +
  '10. Slider - range input with custom styling, label and value\n' +
  '11. Tabs - tab switcher with animated underline indicator\n' +
  '12. EmptyState - large dashed border box with icon and CTA\n\n' +

  '=== FILE 7: src/app/globals.css ===\n' +
  'Tailwind v4 setup with @import "tailwindcss", CSS custom properties for theme (light+dark), ' +
  'color palette (primary indigo-600, secondary emerald-500, warning amber-500, danger red-500, info blue-500), ' +
  'smooth scrolling, custom animations (fadeIn, slideInRight, slideOutRight, pulse), scrollbar styling.\n\n' +

  '=== FILE 8: src/app/layout.tsx ===\n' +
  'Root layout: HTML lang="zh-CN", Inter font, responsive nav (desktop: top navbar with logo "BookCards" + links; mobile: bottom tab bar), ' +
  'main content max-w-7xl mx-auto, dark/light theme support via class.\n\n' +

  '=== FILE 9: .env.local ===\n' +
  'NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321\n' +
  'NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key\n' +
  'XIAOMI_API_KEY=tp-czq97wj2vol05hpfipuico337yuvk7tbo8ikslu5yh8vjnlb\n' +
  'XIAOMI_BASE_URL=https://token-plan-cn.xiaomimimo.com/v1\n\n' +

  'Write ALL files completely. Return "core infrastructure complete" when done.',
  { label: 'core-infra' }
)

log('Core infrastructure complete, starting parallel page builds...')

// ==============================
// Phase 3: FEATURE PAGES (5 parallel)
// ==============================
phase('Pages')

const pages = await parallel([

  // DASHBOARD
  function() {
    return agent(
      'Build the Dashboard page for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Read ' + GUIDE_PATH + ' Section 1 for full specs.\n' +
      'Core infra exists at src/lib/types.ts, src/components/ui/index.tsx, src/stores/index.ts.\n\n' +
      'Create these files with COMPLETE WORKING code:\n\n' +

      '=== src/components/dashboard/StatusBar.tsx ===\n' +
      'use client. Left: avatar + nickname + streak badge (fire icon + days). ' +
      'Right: today stats - learned count / due review count (red badge) / weekly hours. ' +
      'Use Zustand stores, mock data if empty. Responsive.\n\n' +

      '=== src/components/dashboard/RingProgress.tsx ===\n' +
      'use client. Large SVG ring (200px, 16px stroke) showing monthly reading goal. ' +
      'Center: total card count. Outer ring segmented by books with different colors. ' +
      'Hover segment = tooltip with book name + card count. Animate on mount. framer-motion.\n\n' +

      '=== src/components/dashboard/BookshelfGrid.tsx ===\n' +
      'use client. 3-col responsive grid (3 desktop, 2 tablet, 1 mobile) of BookCard. ' +
      'Empty state: dashed border, upload icon, "upload first book" button, drag-drop support. ' +
      'Staggered entrance animation.\n\n' +

      '=== src/components/dashboard/BookCard.tsx ===\n' +
      'use client. Cover thumbnail (h-48 object-cover), title, author, card count badge, progress bar. ' +
      'Hover: translateY(-4px) + shadow. Top-right menu dropdown (re-decompose/export/delete). ' +
      'Click navigates to /books/[id].\n\n' +

      '=== src/components/dashboard/QuickActions.tsx ===\n' +
      'use client. 4 action buttons: Upload, Review, Random Quiz, Knowledge Graph. ' +
      'Icon + label + hover bounce animation. Responsive 2x2 on mobile.\n\n' +

      '=== src/app/page.tsx ===\n' +
      'use client. Compose: StatusBar, RingProgress, QuickActions, BookshelfGrid. ' +
      'Skeleton loading state. Fetch data from Zustand on mount.\n\n' +
      'Return "dashboard complete" when done.',
      { label: 'page:dashboard' }
    )
  },

  // UPLOAD & DECOMPOSE
  function() {
    return agent(
      'Build Upload & Decompose pages for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Read ' + GUIDE_PATH + ' Section 2 for full specs.\n' +
      'Core infra: src/lib/types.ts (DecomposeConfig), src/lib/ai.ts, src/components/ui/index.tsx.\n\n' +
      'Create COMPLETE WORKING code:\n\n' +

      '=== src/components/upload/DropZone.tsx ===\n' +
      'use client. Large dashed drop zone, .pdf/.epub/.txt/.md, max 50MB. react-dropzone. ' +
      'Upload progress bar. Shows file info after upload. Animated border on drag-over.\n\n' +

      '=== src/components/upload/BookMetadataForm.tsx ===\n' +
      'use client. Fields: title, author, category tags (multi-select: lit/tech/business/psych/philosophy/other). ' +
      'Optional cover image upload. Auto-populated from file, user editable. Title required.\n\n' +

      '=== src/components/upload/DecomposeConfig.tsx ===\n' +
      'use client. Granularity slider (3 stops: coarse/medium/fine). Language select (zh/en/bilingual). ' +
      'Template multi-select checkboxes (concept/qa/relation/quote/application). ' +
      'Collapsible advanced: budget slider (100K-2M, default 800K), adversarial review toggle, ' +
      'knowledge graph toggle, custom prompt textarea.\n\n' +

      '=== src/components/upload/PipelineProgress.tsx ===\n' +
      'use client. 4-stage visualization: Content Parsing (progress bar), Card Generation (animated bubbles), ' +
      'Relation Analysis (SVG connecting lines), Quality Review (pass rate %, red highlights). ' +
      'Bottom: token counter + ETA. Pause/Cancel buttons. framer-motion animations. ' +
      'Simulate progress with intervals for demo.\n\n' +

      '=== src/components/upload/ResultPreview.tsx ===\n' +
      'use client. Summary popup: X cards / Y concepts / Z% pass rate. ' +
      'Two modes: list (compact, collapsible by chapter) + waterfall (masonry, varied sizes). ' +
      'Double-click to edit with Tiptap. Batch ops: select all, filter, bulk delete/export.\n\n' +

      '=== src/app/upload/page.tsx ===\n' +
      'use client. Step wizard: DropZone -> Metadata -> Config -> Pipeline -> Preview. ' +
      'Step indicator (numbered circles, connected lines). Next/Back buttons, validation.\n\n' +

      '=== src/app/api/decompose/route.ts ===\n' +
      'POST handler: accepts {bookId, config: DecomposeConfig}. Reads content, calls decomposeChapter() per chapter. ' +
      'Returns SSE stream for progress: {stage, progress, detail}. Handle errors gracefully.\n\n' +
      'Return "upload complete" when done.',
      { label: 'page:upload' }
    )
  },

  // LEARNING CENTER
  function() {
    return agent(
      'Build Learning Center for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Read ' + GUIDE_PATH + ' Section 3 for full specs.\n' +
      'Core infra: src/lib/types.ts, src/lib/sm2.ts, src/stores/index.ts, src/components/ui/index.tsx.\n\n' +
      'Create COMPLETE WORKING code:\n\n' +

      '=== src/components/learn/CardFlip.tsx ===\n' +
      'use client. 3D flip using framer-motion (perspective 1000px, rotateY 0->180). ' +
      'Front: title + keyword tags + chapter tag. Back: explanation + quote + linked cards. ' +
      'Click/spacebar flips (spring: stiffness 200, damping 20). ~320x450px centered. ' +
      'Swipe animations: fuzzy slides left (yellow), remember slides right (green), mastered flies up (blue). 300-400ms.\n\n' +

      '=== src/components/learn/ReviewControls.tsx ===\n' +
      'use client. Bottom bar: Fuzzy (amber), Remember (emerald), Mastered (indigo), Star (gold toggle). ' +
      'Keyboard: left=fuzzy, right=remember, up=master, space=flip, S=star. ' +
      'Show shortcut hints. Button press animation (scale down then up).\n\n' +

      '=== src/components/learn/StudyStats.tsx ===\n' +
      'use client. Modal after study round. Stats: cards reviewed, remember rate, avg flip time, hardest top 3. ' +
      'Donut chart (recharts): fuzzy/remember/mastered distribution. Encouraging messages. ' +
      'Continue and Home buttons. Entrance: scale 0.8 + fadeIn.\n\n' +

      '=== src/components/learn/QuickReview.tsx ===\n' +
      'use client. Due cards sorted by priority (overdue * (2.5 - EF)). Counter: "Today X/20". ' +
      'Adjustable daily goal. Progress bar. Completion celebration.\n\n' +

      '=== src/components/learn/RandomQuiz.tsx ===\n' +
      'use client. Random 10 cards from learned pool. Show only keywords first -> click to reveal. ' +
      'Self-assessment after reveal. End: accuracy + time. Range: all/only fuzzy/specific book.\n\n' +

      '=== src/app/learn/page.tsx ===\n' +
      'use client. Tabs: Flip mode (default), Quick Review, Random Quiz. Animated underline tab switcher. ' +
      'Fetch due + new cards from store. Track session in useLearningStore. Show StudyStats on session end.\n\n' +
      'Return "learn complete" when done.',
      { label: 'page:learn' }
    )
  },

  // KNOWLEDGE GRAPH
  function() {
    return agent(
      'Build Knowledge Graph page for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Read ' + GUIDE_PATH + ' Section 4 for full specs.\n' +
      'Core infra: src/lib/types.ts, src/stores/index.ts, src/components/ui/index.tsx.\n\n' +
      'Create COMPLETE WORKING code:\n\n' +

      '=== src/components/graph/ForceGraph.tsx ===\n' +
      'use client. SVG force-directed graph using d3-force (forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide). ' +
      'Nodes=cards, edges=relations. Node size: inverse by learning status (8-24px radius). ' +
      'Node color: by book category (8 color palette). Edge thickness: strength 0-1 maps to strokeWidth 1-4. ' +
      'Hover: tooltip with title + summary (60 chars max). Click: opens NodeDetail drawer. ' +
      'Zoom: mouse wheel. Drag background=pan, drag node=move. Fill container with ResizeObserver. ' +
      'For >200 nodes, show only strength>0.5 edges. Animate nodes flying in from center.\n\n' +

      '=== src/components/graph/GraphFilter.tsx ===\n' +
      'use client. Left sidebar: book multi-checkbox, chapter nested selector, tag autocomplete, ' +
      'learning status checkboxes (new/fuzzy/remember/mastered), focus mode toggle (fade non-adjacent to 0.1 opacity), ' +
      'keyword search highlighting. Collapsible sidebar. Real-time graph updates.\n\n' +

      '=== src/components/graph/GraphInsights.tsx ===\n' +
      'use client. Bottom panel: detect bridge nodes (connecting 2+ clusters, gold border highlight), ' +
      'isolated nodes (0 edges, dashed border), summary text with counts. Community detection by connected components. Collapsible.\n\n' +

      '=== src/components/graph/NodeDetail.tsx ===\n' +
      'use client. Right drawer (320px) sliding from right. Card title, type badge, content (front+back), ' +
      'tags, chapter source. Related cards list (clickable). Learning status + last reviewed. Edit button. Close (X + Esc).\n\n' +

      '=== src/app/graph/page.tsx ===\n' +
      'use client. Full-screen: GraphFilter(left) + ForceGraph(center) + NodeDetail(right conditional). ' +
      'GraphInsights at bottom. Load cards from store. Empty state message. Compute relations from relation_ids. ' +
      'Mobile: filter as overlay, no right drawer (use modal).\n\n' +
      'Return "graph complete" when done.',
      { label: 'page:graph' }
    )
  },

  // PROFILE + MANAGEMENT
  function() {
    return agent(
      'Build Profile and Book Management pages for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Read ' + GUIDE_PATH + ' Sections 5 and 6 for full specs.\n' +
      'Core infra: src/lib/types.ts, src/stores/index.ts, src/components/ui/index.tsx.\n\n' +
      'Create COMPLETE WORKING code:\n\n' +

      '=== src/components/profile/LearningStats.tsx ===\n' +
      'use client. 4 number cards: total learned cards, total study hours, streak days, longest streak. ' +
      'Large number + label + icon, gradient background. Responsive 2x2 on mobile.\n\n' +

      '=== src/components/profile/Heatmap.tsx ===\n' +
      'use client. GitHub-style heatmap for past 365 days. 7 rows x 53 columns. ' +
      'Color intensity: 0=transparent, 1-5=light green, 6-15=green, 16+=dark green. ' +
      'Hover tooltip with date + count. Month/year labels. CSS grid layout.\n\n' +

      '=== src/components/profile/StudyCharts.tsx ===\n' +
      'use client. Three recharts: line chart (daily cards 7d/30d/90d toggle), bar chart (per-book progress). ' +
      'Proper tooltips and axis labels. Stack vertically on mobile.\n\n' +

      '=== src/components/profile/GoalSettings.tsx ===\n' +
      'use client. Daily goal slider (10-100, default 30), monthly goal slider (1-20, default 4), ' +
      'review reminder time picker (default 09:00) with toggle. Save updates store.\n\n' +

      '=== src/components/profile/Preferences.tsx ===\n' +
      'use client. Default language select, granularity select, template checkboxes, ' +
      'theme toggle (sun/moon icons), font size S/M/L radio with preview.\n\n' +

      '=== src/components/profile/BookDetail.tsx ===\n' +
      'use client. Book header: cover + title + author + tags + date. Stats bar. ' +
      'Chapter tree (collapsible, card count + status colors). Card list filterable by chapter/status. ' +
      'Card expansion shows front/back with edit/delete.\n\n' +

      '=== src/components/profile/ExportPanel.tsx ===\n' +
      'use client. Format radio: Anki/Markdown/JSON/PDF. Range radio: all/by chapter/favorites/unmastered. ' +
      'Chapter multi-checkbox when "by chapter" selected. Export button triggers download. ' +
      'Markdown: .md files with YAML front matter. JSON: structured. Anki/PDF: placeholder. Use Blob + URL.createObjectURL.\n\n' +

      '=== src/app/profile/page.tsx ===\n' +
      'use client. Tabs: Learning Data / Preferences. Tab 1: LearningStats, Heatmap, StudyCharts, GoalSettings. ' +
      'Tab 2: Preferences. User info at top (avatar + name + email). Load from store, skeleton while loading.\n\n' +

      '=== src/app/books/[id]/page.tsx ===\n' +
      'use client. Dynamic book detail. BookDetail + ExportPanel. Tabs: Book Detail / Export Cards. ' +
      'Breadcrumb: Home > Book Title. Fetch by ID from URL params.\n\n' +
      'Return "profile complete" when done.',
      { label: 'page:profile' }
    )
  },
])

log('All pages built. Starting self-heal...')

// ==============================
// Phase 4: SELF-HEAL
// ==============================
phase('Self-Heal')
await agent(
  'Self-healing agent for BookCards at /Users/sam/03-Code/02-Own/Folio.\n\n' +
  'Run the Next.js build, fix ALL errors, repeat until clean.\n\n' +
  'STEP 1: cd /Users/sam/03-Code/02-Own/Folio && npm run build 2>&1\n\n' +
  'STEP 2: Parse ALL errors from output. Common issues:\n' +
  '- TypeScript type errors (missing imports, wrong types)\n' +
  '- Missing module imports (wrong paths)\n' +
  '- use client / use server directive issues\n' +
  '- Unused variables/imports\n\n' +
  'STEP 3: Fix each error properly:\n' +
  '- Add missing imports\n' +
  '- Fix type mismatches\n' +
  '- Add use client where needed\n' +
  '- Fix path aliases (@/ to src/)\n' +
  '- Do NOT use @ts-ignore or type assertions to suppress errors\n' +
  '- Do NOT delete functionality to fix errors\n' +
  '- Do NOT simplify complex code\n\n' +
  'STEP 4: Re-run build. Maximum 5 iterations.\n\n' +
  'Return summary: errors found, fixes applied, final build status.',
  { label: 'self-heal' }
)

log('Self-heal complete. Running adversarial review...')

// ==============================
// Phase 5: ADVERSARIAL REVIEW
// ==============================
phase('Adversarial-Review')

const reviews = await parallel([

  // Quality Reviewer
  function() {
    return agent(
      'Adversarial CODE QUALITY reviewer for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Be CRITICAL. Find REAL issues.\n\n' +
      'Review ALL src/ files for:\n' +
      '1. Consistency: naming conventions (camelCase vars, PascalCase components, kebab-case files)\n' +
      '2. Component quality: loading/error/empty states handled? Props typed correctly?\n' +
      '3. State management: Zustand stores correct? Stale closure risks?\n' +
      '4. Accessibility: aria labels, keyboard nav, color contrast\n' +
      '5. Code duplication: extract shared utilities\n' +
      '6. React patterns: missing keys, wrong useEffect deps, missing cleanup\n' +
      '7. Type safety: implicit any, missing null checks\n\n' +
      'For each finding provide: severity (critical/high/medium/low), file path, line number, description, recommendation.\n' +
      'Read every file. Score 1-10.',
      { label: 'review:quality', schema: REVIEW_SCHEMA }
    )
  },

  // Security Reviewer
  function() {
    return agent(
      'Adversarial SECURITY reviewer for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Be PARANOID. Find vulnerabilities.\n\n' +
      'Review ALL src/ files for:\n' +
      '1. API Security: /api/decompose injection safe? Rate limiting? Input validation?\n' +
      '2. XSS: dangerouslySetInnerHTML? Unescaped user content? URL attacks?\n' +
      '3. Auth: Supabase auth proper? Session handling?\n' +
      '4. Secrets: API keys exposed client-side? Env vars proper?\n' +
      '5. File Upload: validation? Size limits? Type checking?\n' +
      '6. Data validation: inputs sanitized?\n' +
      '7. CSRF: unprotected state changes?\n\n' +
      'For each finding: severity, file, description, recommendation. Score 1-10.',
      { label: 'review:security', schema: REVIEW_SCHEMA }
    )
  },

  // Performance Reviewer
  function() {
    return agent(
      'Adversarial PERFORMANCE reviewer for BookCards at /Users/sam/03-Code/02-Own/Folio.\n' +
      'Be METICULOUS. Find bottlenecks.\n\n' +
      'Review ALL src/ files for:\n' +
      '1. Unnecessary re-renders: missing React.memo/useMemo/useCallback?\n' +
      '2. Bundle size: large deps not tree-shaken/lazy-loaded? d3-force full import?\n' +
      '3. Animation perf: GPU-accelerated? Layout thrashing?\n' +
      '4. Data fetching: N+1 patterns? Missing pagination?\n' +
      '5. Memory leaks: missing useEffect cleanup? Listeners not removed? Intervals not cleared?\n' +
      '6. Large components: should split for code-splitting?\n' +
      '7. Image optimization: Next.js Image used?\n' +
      '8. CSS perf: expensive selectors? Layout-triggering animations?\n\n' +
      'For each finding: severity, file, description, recommendation. Score 1-10.',
      { label: 'review:performance', schema: REVIEW_SCHEMA }
    )
  },
])

return {
  pages: pages,
  reviews: {
    quality: reviews[0],
    security: reviews[1],
    performance: reviews[2],
  },
}
