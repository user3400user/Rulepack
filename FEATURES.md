# Rulepack — Feature-Spezifikation

**Stand:** 2026-04-23 (Pre-Phase-0)
**Projekt:** Rulepack (standalone, faceless, keine NexoFlow-Querverweise)
**Lese-Reihenfolge:** Dieses Dokument definiert **welche Features wir bauen, wie wir sie bauen, und welchen exakten Effekt wir damit erreichen wollen**. Jedes Feature ist verknüpft mit einem psychologisch-kommerziellen Wirkziel — kein Feature existiert "weil cool", sondern weil es einen messbaren Schritt in der Funnel produziert.

---

## Feature-Kern-Liste (mit Priorität)

| # | Feature | Priorität | Funnel-Stufe | Phase |
|---|---------|-----------|--------------|-------|
| F1 | **Free Review Engine** | P0 | Akquise (Top-of-Funnel) | Phase 0 W3-W5 |
| F2 | **Review-Result-Page + Share-Card (Score 0-100)** | P0 | Viral-Hebel | Phase 0 W5-W6 |
| F3 | **Content-Production-Pipeline (Review → Video+Post)** | P0 | Distribution-Engine | Phase 1a W6 (Text/Image), Phase 1b W7-W8 (Video) |
| F4 | **Starter-Kits Shop (2 Launch-Kits)** | P0 | First Revenue | Phase 1b W6-W9 |
| F5 | **One-Line CLI-Installer (`npx rulepack install`)** | P0 | Friction-Reducer | Phase 1b W6-W9 |
| F6 | **Pro-Subscription (Access-Gate)** | P1 | Recurring Revenue | Phase 1 W9-W11 (basic) |
| F7 | **Lösungs-Bibliothek (40 Solutions Launch)** | P1 | Pro-Value-Sichtbarkeit | Phase 1 W6-W12 (graduell) |
| F8 | **Update-Pipeline (Moat-Bauer)** | P1 | Retention + Defensibility | Phase 1-Launch (Sonntag-Routine) |
| F9 | **Landing + Quiz (5-Frage-Decision-Tree)** | P0 | Conversion-Optimizer | Phase 1a W4 + Phase 1b W10 |
| F10 | **Email-Drip + Newsletter** | P0 | Retention + Platform-Unabhängig | Phase 1b W9 |
| F11 | **Marketplace (Third-Party-Creator-Listings)** | P2 | Scale-Multiplier | Phase 2 (Monat 6+) |
| F12 | **B2B-API-Tier (White-Label Review-Engine)** | P2 | Anti-Anthropic-Hedge | Phase 2 (Monat 6+) |

**P0 = MVP-Pflicht (W12 Launch)** · **P1 = Phase 1 Post-Launch (Monat 3-4)** · **P2 = Phase 2 (ab Trigger-Metrik)**

---

## F1 — Free Review Engine

### Effekt (was wir damit auslösen wollen)
**"Oh scheiße, mein Setup hat Probleme die ich nicht kannte."** User kommt neugierig rein ("mal sehen ob das Tool was kann"), sieht konkrete Issues in SEINEM Code, mit File-Path + Line-Number + Code-Snippet als Evidenz. Psychologischer Ankerpunkt: **jetzt ist Pro eine Reparatur, kein Kauf**. Top-3 Fixes gratis fühlen sich wie Geschenk an, die 5-9 weiteren hinter Paywall fühlen sich wie unfinished-business an.

### Was wir bauen
Multi-Pass-Analyse-System mit harter Evidence-Validation.

**User-Eingabe:**
- Option A (MVP W3): GitHub-URL `github.com/user/repo` (public only, nutzt tarball_url, nicht git-clone — faster)
- Option B (MVP W4+): File-Upload `.zip` mit `.claude/`-Ordner drin (max 5MB)
- Consent-Checkbox (default OFF): _"Help improve Rulepack: allow us to use anonymized patterns from your review in educational content. No repo names, no identifiable code, no personal data."_ + Link zur Anonymization-Guarantee-Seite
- Optional: Email (nötig für Top-3-Fix-Unlock und Share-Link >30 Tage)

**Verarbeitung (3-Pass):**
1. **Pass 1 — Inventory (Haiku 4.5):** Scan `.claude/`-Struktur → Liste aller files mit type/line-count. Deterministisch, günstig (~$0.003). Output: `inventory.json` mit `{files: [{path, type, lines, parsed_ok}], total_files, total_bytes}`.
2. **Pass 2 — Rubric-Check (Sonnet 4.6, prompt-cached rubric):** 50-Check-Rubric als cached system prompt (~8k tokens, 90% Token-Savings bei wiederholten Reviews). Jede Check produziert `{check_id, passed, severity, evidence?, reasoning}`. Anti-Hallucination: jede `evidence.snippet` MUSS per substring in `inventory`-Input existieren — sonst wird Finding in Pass 3 dropped.
3. **Pass 3 — Ranking + Top-3-Selection (Opus 4.7):** Alle failed Checks aus Pass 2 → ranked nach `severity × confidence × actionability`. Top 3 bekommen volle `fix_suggestion` + `code_diff`. Rest bleibt mit nur `title + severity + file:line`.

**Rubric (Launch v0.1, 50 Checks in 8 Kategorien):**

| Kategorie | Anzahl | Beispiel-Checks |
|-----------|--------|-----------------|
| **Security** | 10 | SEC-01 Hook ohne `set -euo pipefail`, SEC-04 Secrets hardcoded in Rules, SEC-06 `dangerouslyDisableSandbox` enabled |
| **Memory Hygiene** | 6 | MEM-01 CLAUDE.md >10KB, MEM-03 Memory-File >14 Tage nicht aktualisiert, MEM-04 Duplizierter Context |
| **Rules Quality** | 8 | RUL-01 Rule >300 Zeilen, RUL-02 Rule ohne Examples, RUL-05 "should" statt "must" |
| **Commands** | 6 | CMD-01 ohne Frontmatter-Description, CMD-03 Name-Kollision mit Built-in |
| **Hooks** | 8 | HOK-02 Hook blockiert >5s ohne Timeout, HOK-05 Falscher Hook-Typ, HOK-07 nicht executable |
| **MCP-Config** | 5 | MCP-02 Server-Config ohne `timeout`, MCP-05 Hardcoded Pfade |
| **Settings Schema** | 4 | SET-01 Invalid JSON, SET-03 Env-Var referenziert aber nicht gesetzt |
| **Anti-Patterns** | 3 | AP-01 "Vibe-Coding"-Indikatoren (Tests deleted), AP-03 Model-Routing unspecified |

**Output-Ziel:** 5-12 Findings total (psychologisch optimal, nicht "19 Issues"-Inflation).

**Output-Schema (JSON, Supabase-stored):**
```json
{
  "review_id": "uuid",
  "source": {"type": "github|zip", "ref": "user/repo or filename"},
  "score": 47,
  "completed_at": "2026-04-23T14:20:00Z",
  "findings": [
    {
      "id": "SEC-06",
      "severity": "critical",
      "category": "security",
      "title": "dangerouslyDisableSandbox is enabled in settings.json",
      "evidence": {
        "file_path": ".claude/settings.json",
        "line_start": 12,
        "line_end": 12,
        "snippet": "\"dangerouslyDisableSandbox\": true"
      },
      "is_top3": true,
      "fix_suggestion": "Remove or set to false. This flag disables Claude Code's built-in sandbox protections and is only intended for controlled environments.",
      "fix_code_diff": "- \"dangerouslyDisableSandbox\": true\n+ \"dangerouslyDisableSandbox\": false"
    },
    // ... 7-11 weitere
  ],
  "consent_content_use": false,
  "share_token": "abc123xyz"
}
```

### Wie gebaut (Tech-Detail)
- Next.js Route Handler `POST /api/review` (Node runtime, nicht Edge — 5min-Timeout-Brauch)
- Inngest-Function `fn:review.run` mit idempotency-key `review_id`
- Supabase-Tabelle `reviews` + `findings` (mit `review_id` FK) + `review_artifacts` (für raw Claude-Output)
- Anthropic SDK mit prompt-caching: Rubric (~8k tokens) als `cache_control: ephemeral`, Code als normaler user-message
- Evidence-Validator: Post-Pass-2 scannt jede `evidence.snippet` gegen concatenated Input → reject on fail
- Rate-Limit: 5 Reviews/Tag/IP via Upstash Redis sliding-window (Cloudflare Turnstile ab Review #2 pro IP)
- Cost-Guardrail: hardcoded $100/day Anthropic-Cap via Route-Handler-Check vor Pass-1 (disables Free-Review mit "Service temporarily at capacity"-Page)

### Free-vs-Pro-Gating
**Free zeigt:** Alle 5-12 Findings (IDs, Severity, Category, File-Path + Line). Top-3 bekommen `fix_suggestion` + `fix_code_diff` voll. Findings 4-N haben `fix_suggestion` und `fix_code_diff` als `<locked-for-pro>`-Placeholder.

**Pro unlocks:** Alle `fix_suggestion` + `fix_code_diff` sichtbar, Copy-to-Clipboard-Buttons, Links zur Lösungs-Bibliothek (F7), Before/After-Viewer, Re-Scan-Button (unlimited Reviews).

### Privacy + Consent
- Uploads 7 Tage gespeichert (für Share-Link), dann cron-autodelete
- Claude-API-Pass-through in Privacy-Policy prominent disclosed
- Anthropic Zero-Retention-API (kein Training auf Commercial-API-Content)
- "Do not cache my code"-Checkbox → nur Session, kein Share-Link möglich
- `POST /api/review/:id/delete` endpoint: User kann jeden Review binnen 24h ziehen

### Priority & Deadline
**P0 — MVP-Kern.** Ohne F1 funktioniert nichts. Deadline: lauffähig Ende W5 (Accuracy-Gate G-Acc: TPR ≥70% auf 10 Test-Setups, sonst Rubric-Overhaul in W6).

---

## F2 — Review-Result-Page + Share-Card (Score 0-100)

### Effekt
**Viraler Distributions-Hebel.** Die Result-Page ist so gestaltet dass der User sie reflexartig teilen will — entweder aus Stolz ("mein Setup-Score ist 82, besser als der Durchschnitt") oder aus Humor ("lol, mein Score ist 24, fix time"). Die Score-Zahl 0-100 ist der psychologische Anker der teilbar ist (wie "Wordle-Score" oder "Spotify-Wrapped"-Shares). Ziel: **30% der Free-Reviews produzieren mindestens 1 Social-Share**.

### Was wir bauen
**Result-Page `/r/<share_id>`:**
- Hero: Großer Score (0-100) mit Farbcode (rot <40, orange 40-60, gelb 60-80, grün 80+)
- Tagline: "Your Claude Code setup scores X/100. Industry average: 58." (Durchschnitt updated monthly aus aggregierten Reviews)
- Top-3 Findings als Cards (Severity-Badge + Title + "Fix it ↓"-Button)
- 5-9 Locked Findings als geblurrte Cards mit 🔒 + "Unlock with Pro"-CTA
- Shareable Score-Card (auto-generiert OG-Card 1200×630 + Story-Format 1080×1920) mit Share-Buttons: Twitter/X, LinkedIn, Reddit, Copy-Link
- "Was ist Rulepack?"-Footer-Card (soft intro für Drive-by-Sharers)

**Share-Card-Design:**
- Oberteil: Rulepack-Logo + "Claude Code Setup Review"
- Zentrum: Score-Zahl groß (z.B. "47") mit Farbbalken
- Unterteil: Top-Finding als Teaser ("Missing PreToolUse hook allows silent bash failures")
- Footer: `rulepack.dev` + CTA "Run yours free"

**Viral-Mechanik:**
- Result-URL `rulepack.dev/r/abc123xyz` hat 30 Tage live
- Score-Card-PNG generiert on-demand via `/api/og/score/:id` (Satori/Vercel OG)
- Twitter-Card-Meta-Tags so gesetzt dass Post automatisch Bild + CTA anzeigt
- Reddit-Embed-Optimierung (Open Graph korrekt)

### Wie gebaut
- Next.js Page `app/r/[share_id]/page.tsx` (public, no-auth)
- Satori für OG-Card-Generierung: React-JSX → SVG → PNG, deterministic, kein AI-jitter
- Supabase RLS: `reviews.public_shareable = true` gate (user kann nach Review Opt-out)
- Plausible-Event-Tracking: `result_page_view`, `share_click:twitter|linkedin|reddit|copy`, `fix_cta_click::finding_id`

### Priority & Deadline
**P0.** Ohne Share-Mechanik keine virale Reach. Deadline: lauffähig Ende W6.

---

## F3 — Content-Production-Pipeline

### Effekt
**Faceless-Brand-Scale ohne Founder-Zeit-Explosion.** Pro gelaufener Review (mit Opt-in) entstehen automatisch 6-10 Content-Assets in verschiedenen Formaten für verschiedene Plattformen. Ziel: 5-8 unique Videos/Woche + entsprechende Threads/Blog-Posts, bei <4h Founder-Zeit/Woche (Approval + Pipeline-Wartung).

Der eigentliche Effekt ist nicht "Content machen". Der Effekt ist: **die Review-Engine selbst wird zum Distributions-Engine**. Wettbewerber die "nur" ein Review-Tool haben fehlt das — sie bauen Review, wir bauen Review UND Content in einem.

### Was wir bauen
Event-driven Pipeline mit 5 Stages. Details in Plan-Section 15, hier condensed:

**Trigger-Event:** `review.completed` mit `consent_content_use = true` und mindestens 1 Finding mit `severity in (critical, high)`.

**Stage A — Anonymization (content.extract):**
- Double-Gate: (1) Haiku-Pass prüft Snippets gegen Regeln "identifiable company-names, unusual variable-names, domain-specific terms, repo-URLs" → flagged → generic ersetzt oder dropped. (2) Regex-Scan für PascalCase-Patterns (wahrscheinlich proprietäre Package-Namen).
- Output: `content_seed` mit `story_beats: [{type: hook|problem|solution, text}]`, `hook_candidates: [3 Varianten]`, `chosen_findings: uuid[]` (Top 3)

**Stage B — Content-Generators (6 parallele Worker):**

| Format | Worker | Output | Platform |
|--------|--------|--------|----------|
| **Short-Form-Video (45-60s)** | `gen.video` | MP4 + Thumbnail | YouTube Shorts (primär), TikTok, Instagram Reels |
| **OG-Card + Story-Card** | `gen.og` | 2× PNG (1200×630 + 1080×1920) | Twitter/LinkedIn/Reddit embed |
| **X-Brand-Thread** | `gen.twitter` | JSON 5-8 Tweets | X (Rulepack-Brand-Account) |
| **LinkedIn-Post** | `gen.linkedin` | Markdown 600-1000 words | LinkedIn Company-Page |
| **Blog-Post (SEO-fodder)** | `gen.blog` | MDX + Schema.org | Rulepack-Blog `/blog/*` |
| **Reddit-Draft** | `gen.reddit` | Markdown-Draft (NIE auto-post) | Approval-Queue only |

**Video-Details (Remotion React):**
- 45-60s Länge (Pattern-Interrupt Hook + Problem + Solution + CTA)
- Screen-Recording-Style: animierte Code-Diffs, typed-out findings, Score-Reveal-Animation
- Generic-ElevenLabs-Voiceover (D8 Decision — keine PVC)
- Submagic-Captions + B-Roll-Hooks (Business-Tier $41/mo)
- Template-Ensemble: 3+ Varianten pro Format (randomized Selection → Anti-Bot-Detection)

**Stage C — Approval-Router:**
Confidence-Score berechnet aus: Anonymization-Pass (30%), Content-Coherence (25%), Template-Historical-Performance (20%), Format-Heuristic (15%), Regex-Leak-Scan (10%).
- `>= 0.85` → auto-publish in nächstem Slot
- `0.55-0.85` → Mobile Approval-Queue
- `<0.55` → auto-discard (reason: low_confidence)
- **Phase 0-1 Hard-Rule:** Erste 50 Videos IMMER manual-review, egal Confidence.

**Stage D — Mobile Approval-UI (`/admin/approve`, password+TOTP):**
- Swipe-Gestures: Left=Reject, Right=Approve, Up=Edit-Modal, Down=Skip
- Sessions: 2× pro Woche, Mo+Do 19:00-19:20 CH-Zeit (nach NexoFlow-Day)
- Max 20min/Session
- Batch-Mode: "Approve all remaining from this seed" nach 2 Approvals

**Stage E — Publisher-Workers (pro Plattform):**
- YouTube Shorts (YT Data API v3, 6 Uploads/Tag-Quota)
- X-Brand-Account (X API Elevated-Tier $100/mo)
- LinkedIn Company-Page (LinkedIn API)
- TikTok: Draft-Push-Workflow (auto-upload, Founder manuelles 5-sec-Publish in App für 3-10× Native-Reach)
- Instagram Reels: Graph API (Phase 1b)
- Scheduling-Jitter: ±90min um Mo-Fr-10:00-EST-Slots (Anti-Bot-Pattern)

### Wie gebaut
**Tech-Stack (gesetzt):**
- Orchestrator: **Inngest** (Next.js-native, step functions, Free-Tier 50k steps/mo)
- Video-Render: **Remotion + Remotion Lambda**
- TTS: **ElevenLabs Flash v2.5** (Creator-Tier $22/mo) + **OpenAI tts-1-hd** fallback
- Captions: **Submagic Business-Tier** ($41/mo, 100 Videos/mo)
- Image-Gen: **Satori (Vercel OG)** — deterministic, keine AI-Image-jitter
- Screen-Recording: **OBS Studio + asciinema** (free, einmalig Templates einrichten)

**Failure-Handling:**
- 15min Hard-Timeout pro Worker
- Failed jobs gehen in `failed`-bucket, NICHT retried
- Weekly-Failure-Rate-Gate: >30% in Woche → Feature-Flag `CONTENT_PIPELINE_HEALTH=degraded` pausiert `content.extract` automatisch
- Phase-1a (Video-OFF-Mode) baubar per Feature-Flag falls Pipeline zu instabil

### Bau-Split (wichtig)
- **Phase 1a W3-W6 (55h):** Alles außer Video. Also: content.extract, gen.og, gen.twitter, gen.blog, gen.linkedin, gen.reddit, Approval-UI, X-Brand-Publisher, Blog-Publisher.
- **Phase 1b W7-W10 (65h):** Video-Pipeline. gen.video mit Remotion, ElevenLabs-Integration, Submagic-Integration, YT-Shorts-Publisher.

### Priority & Deadline
**P0 für Phase 1a, P0 für Phase 1b.** Text+Image-Pipeline muss ab W7 kontinuierlich Content produzieren (Cold-Start-Algo-Lernen vor Launch W12).

---

## F4 — Starter-Kits Shop

### Effekt
**First Revenue + niedriger Pro-Funnel-Einstieg.** Ein user der CHF 49 gezahlt hat ist 10× wahrscheinlicher Pro-Convertor als ein Anonymous-Review-User. Kit-Kauf ist committing-moment: "Ich investiere in bessere Claude-Config". 30-Tage-Pro-Trial wird zur "default ON"-Subscription wenn User nicht aktiv cancelt.

### Was wir bauen

**Launch-Kit #1 — Security Baseline (CHF 49):**
- 8-12 Claude-Rules: commit-safety, secret-scanning, bash-guardrails, Pre-Tool-Use-Hook, basic-review-commands
- 2 Hook-Scripts: pre_tool_use_bash.sh (destructive-command-gatekeeper), post_tool_use_edit.sh (auto-run-lint)
- 3 Slash-Commands: `/security-audit`, `/secret-scan`, `/rollback-safe`
- README mit Installation-Guide + Rationale pro Rule
- 30-Tage-Pro-Trial inclusive
- Lifetime Minor/Patch Updates

**Launch-Kit #2 — Founder's OS (CHF 89):**
- 4 Slash-Commands: `/journal`, `/note`, `/customer`, `/brainstorm`
- 2 Hook-Scripts: session_start.sh (auto-load context), session_end.sh (auto-archive)
- Vault-Template-Generator (interactive CLI, erstellt Obsidian-Vault-Struktur)
- 3 Memory-Templates: `decisions.md`, `customers.md`, `learnings.md`
- Anti-Vibe-Coding-Rule (spec-before-code, TDD-enforcement)
- 30-Tage-Pro-Trial inclusive
- Lifetime Minor/Patch Updates

**Kit-Verpackung:**
- `.zip` mit `.claude/`-Directory drin + README + CHANGELOG + LICENSE
- License-Type: Commercial-Use-Allowed für eigene Projekte, Redistribution Forbidden
- Signed download-URL via Supabase Storage nach Lemon-Squeezy-Webhook
- Alternative: GitHub-Repo-Link für manual-clone (für "ich will sehen was drin ist"-Leute)

**Checkout-Flow:**
- Kit-Page auf `/kits/[slug]`: Hero + "What's inside" + Installation-Demo-GIF + FAQ + Pricing + CTA "Buy Now"
- Click CTA → Lemon Squeezy Hosted-Checkout (oder Embedded Overlay)
- Post-Purchase: Email mit Magic-Link + License-Key + `npx rulepack install <kit> --license <key>`-Command
- 30-Tage-Pro-Trial auto-activated (LS Subscription mit trial_period, convert to paid at day 30 unless cancel)

### Wie gebaut
- Lemon Squeezy Products (2× One-Time + 1× Pro-Subscription)
- Lemon-Squeezy-Webhook-Handler `/api/lemonsqueezy/webhook` → upsert Account + License-Key in Supabase
- Supabase-Tabellen: `kits`, `licenses`, `orders`, `users`
- `rulepack-cli` npm-package (nächstes Feature F5) validiert License-Key gegen Supabase-API

### Kit-Inhalte-Source
Wir bauen die Kit-Inhalte **von Grund auf für Rulepack-Brand-Voice** — keine NexoFlow-Übernahme wegen D7-Separation. Sanitizing wäre Overhead, Neu-Bauen mit frischen Perspektiven ist sauberer. Bau-Zeit geschätzt: 6-8h pro Kit Content-Erstellung + 4h Testing.

### Priority & Deadline
**P0.** Ohne Kits kein Revenue. Security Baseline bis W7 fertig, Founder's OS bis W8 fertig.

---

## F5 — One-Line CLI-Installer

### Effekt
**Install-Friction ist der Kill-Punkt bei semi-technischer Zielgruppe.** "Repo-Clone + Copy-Paste + Settings-anpassen" verliert 30-50% der Käufer bei Install. Ein einziger npx-Command "der funktioniert" ist der Unterschied zwischen Refund und Success-Review. Ziel: **90% Install-Success-Rate** gemessen an `post_install.sh`-Telemetrie (opt-in).

### Was wir bauen

**Command-Syntax:**
```bash
# Basic install
npx rulepack-cli install <kit-slug> --license <key>

# Specific directory
npx rulepack-cli install security-baseline --license XYZ --target ./my-project

# Dry-run (zeigt was passieren würde ohne Änderungen)
npx rulepack-cli install founders-os --license ABC --dry-run

# Interactive (default)
npx rulepack-cli install security-baseline
# → Prompts für License-Key, Target-Dir, Language, Merge-Behavior, Telemetry
```

**Interactive-Flow (4 Fragen max):**
1. "License key? (find it in your order email)" [paste]
2. "Target directory?" [default ./]
3. "Language for docs/comments?" [en/de/fr, default en]
4. "Existing `.claude/` detected — merge or overwrite?" [merge/overwrite/abort, default merge]

**Merge-Logic (wenn existing `.claude/`):**
- Files die im Kit nicht existieren → unverändert
- Files die im Kit sind und lokal nicht → kopiert
- Files die in beiden sind → interaktiver 3-way-Diff-Prompt (keep-local/keep-kit/rename-both)
- `rulepack.lock.json` trackt welche Files welchem Kit gehören

**Installer-Tasks:**
1. License-Key validieren (HTTP-Call zu `api.rulepack.dev/v1/licenses/verify`, cached 1h)
2. Download signed tarball von Supabase-Storage
3. Extract in temp-dir, verify SHA256-Checksum
4. Merge-Logic ausführen (mit `--dry-run` preview-only)
5. `rulepack.lock.json` schreiben
6. `post_install` hook laufen lassen (optional telemetry, setup-verification)
7. Success-Message mit "Next steps"-Anleitung

**CLI-Features (future, Phase 2):**
```bash
npx rulepack-cli list                    # alle installierten Kits
npx rulepack-cli update <kit-slug>       # latest Version fetchen
npx rulepack-cli doctor                  # health-check: YAML valid, paths exist, etc
npx rulepack-cli add <solution-id>       # single solution aus Library (Pro-only)
npx rulepack-cli remove <kit-slug>       # saubere Deinstallation
```

### Wie gebaut
- Node-Package `@rulepack/cli` auf npm, installed via `npx` (zero-install)
- TypeScript + commander.js für Argument-Parsing
- inquirer.js für interactive Prompts
- chalk für schöne Output
- Signed Download-URLs: Supabase Storage mit `createSignedUrl` (TTL 10min) pro Install-Call
- SHA256-Validation post-download
- Error-Handling mit "Troubleshoot URL": bei unbekanntem Fehler → öffnet Browser zu `rulepack.dev/troubleshoot?error=<code>&cli_version=<v>` (Claude-basiertes Self-Help-Page als Phase-2-Feature)

### Telemetry (opt-in, default ON, User kann disablen)
- `install_success` / `install_failure` mit anonymous Machine-ID (fingerprint)
- CLI-Version, OS, Node-Version
- Install-Duration
- **KEIN User-Code, KEIN Repo-Info, KEIN Kit-Content**
- Endpoint: `api.rulepack.dev/v1/telemetry` (rate-limited, opt-out via env `RULEPACK_NO_TELEMETRY=1`)

### Priority & Deadline
**P0.** Ohne Installer keine Kit-Nutzbarkeit. W7 ready-for-testing (Phase 1b W8 First-Pay-Gate: 3 Test-Freunde installieren erfolgreich).

---

## F6 — Pro-Subscription (Access-Gate)

### Effekt
**Recurring Revenue nach Einmal-Trigger.** Kit-Käufer (CHF 49-89) sind die natural Pro-Conversion-Kandidaten — 30-Tage-Trial läuft zu Fragetag ab. Ohne Pro: keine Fix-Details für 5-9 nicht-Top-3-Findings + kein Zugang zur 40-Lösungs-Bibliothek + keine unlimited Reviews. Ziel: **5% Conversion von Review-to-Pro (kalt), 25% von Kit-Buyer-to-Pro (warm nach Trial)**.

### Was wir bauen

**Pro-Tier Value-Prop:**
- Unlimited Free-Reviews mit kompletten Fix-Anleitungen (nicht nur Top-3)
- Zugang zur 40-Solutions-Bibliothek (F7), wächst auf 80 bis Monat 6
- Wöchentliche Updates via Pipeline (F8)
- Priority-Email-Support (24h-Response)
- CLI-Feature `rulepack add <solution-id>` unlocked
- Discord/Community-Access (Phase 2)
- Alle bestehenden Kits automatisch im Pro-Tier zugänglich

**Pricing:**
- Monthly: CHF 19/mo
- Yearly: CHF 149/y (= 7 Monate Preis, Anchor-Savings)
- Launch-Week "$15/mo"-Promo (3-Wochen-Window post-Launch)

**Dashboard (Pro-User):**
`/dashboard` mit 5 Sections als Sidebar:
1. **Library** — Browser der 40 Solutions (Search, Filter by Stack/Category, Favorites)
2. **Review History** — alle eigenen Reviews mit Score-Zeitreihe, Re-Scan-Button
3. **My Kits** — gekaufte Kits (Download, Version-Info, Changelog)
4. **Updates** — Pipeline-Feed (neue Solutions this week, Anthropic-Changelog-Highlights, Newsletter-Archive)
5. **Settings** — Account, License-Keys (CLI-Login), Billing (Lemon Squeezy Portal-Link), Cancel-Flow

**Kündigungs-Flow:**
- "Cancel Pro" Button → opens "why-leaving"-Modal (freiwillig, 3 Options + "Other")
- Option: "Pause for 1-3 months" statt Cancel (LS Subscription pause)
- Nach confirm: Zugang bis Period-End (nicht sofort)
- Nach Period-End: Library-Access revoked, Review-History read-only, Kits bleiben verfügbar (Lifetime-Claim), Newsletter-Subscription bleibt (Free-Tier)

### Wie gebaut
- Lemon Squeezy Subscription-Product "Rulepack Pro"
- LS-Webhook-Handler für `subscription_created`, `subscription_cancelled`, `subscription_resumed`
- Supabase `users.pro_tier_active: boolean` + `pro_tier_expires_at: timestamptz`
- Middleware-Check in Next.js: `/dashboard/*`, `/api/review/fullfix` → requires `pro_tier_active = true`
- Re-Validation täglich (cron) gegen LS-API um webhook-misses zu catchen

### Priority & Deadline
**P1 — MVP-Light.** Phase 1 Launch hat Pro-Waitlist (nur Form), Pro-Checkout selbst aktiviert Week 11. Full Pro-Dashboard graduell: W10-W12 Basic (Library-Browser + License-Management), Monat 2 Full (Updates-Feed, Review-History).

---

## F7 — Lösungs-Bibliothek

### Effekt
**Pro-Value-Sichtbarkeit + Lock-in.** Ein Pro-User der eine Solution integriert hat, hat Switching-Cost ("ich müsste alle Solutions neu installieren bei Wettbewerber"). Library ist auch SEO-Fodder (200+ Solution-Pages indexiert) und Review-Finding-Upsell-Path ("Finding SEC-06? Hier die Solution die es fixt").

### Was wir bauen

**Launch-Bibliothek (40 Solutions, 5 pro Issue-Kategorie × 8 Kategorien):**

Jede Solution = "Fix-Package":
- Metadata: `id`, `title`, `category`, `stack-tags[]`, `skill-level`, `version`, `last-updated`, `addresses_issues[]` (Liste der Review-Check-IDs die es fixt)
- Files: 1-n Dateien (Rule/Hook/Command/MCP-Config) im `.claude/`-Format
- README: Problem-Statement, Why-it-matters, Installation, Usage, Common-Issues
- Optional: `install.sh` Post-Install-Setup

**Beispiel-Solutions (Top-10 must-have):**
1. `sec-sandbox-hook` — PreToolUse-Hook der destructive bash-commands blockiert
2. `sec-secret-scanner` — Pre-commit-Check für API-Keys/Tokens in Claude-generated Code
3. `mem-session-archiver` — Auto-archives CLAUDE.md-Learnings ab Thresholds
4. `rul-anti-vibe-coding` — Rule-Set das TDD und spec-first erzwingt
5. `cmd-code-review` — Slash-Command `/review` mit strukturiertem Output
6. `hok-pre-compact` — Auto-snapshot Session-State vor Context-Compact
7. `mcp-search-fallback` — MCP-Server mit Graceful-Fallback-Logic
8. `set-model-routing` — Settings-Template für Opus/Sonnet/Haiku-Routing
9. `ap-test-never-delete` — Rule die Test-Deletion in PRs blockiert
10. `rul-error-handling-guard` — Rule gegen overly-defensive error-handling

**Bibliothek-UI (Pro-only, auf `/dashboard/library`):**
- Such-Bar (full-text via Meilisearch oder Postgres-FTS)
- Filter-Sidebar: Category, Stack, Skill-Level, Last-Updated, Addresses-Review-Issue
- Grid/List-View-Toggle
- Solution-Page: Problem + Solution + Code-Preview + "Install via CLI"-Button
- "Copy to Clipboard"-Fallback für manual-install
- "Related Solutions" am Ende
- Deep-Link aus Review-Finding: Finding.fix_suggestion → "Full Solution →" → öffnet Library-Solution-Page

**Solution-Update-Mechanik:**
- SemVer pro Solution (`@rulepack/sec-sandbox-hook@1.2.0`)
- User-Setup hat `rulepack.lock.json` mit installierten Solutions + Versionen
- CLI `rulepack update` zeigt diff, Update opt-in
- Major-Version-Bump: separates Produkt (50% Upgrade-Rabatt für Existing-User)
- Deprecated-Solutions bleiben 6 Monate mit Warning verfügbar

### Wie gebaut
- Supabase-Tabellen: `solutions` (id, version, metadata), `solution_files` (FK solution_id, path, content), `solution_downloads` (analytics)
- Files in Supabase Storage + CDN-gecacht
- Meilisearch oder Postgres-FTS für Search
- Next.js Pages: `/dashboard/library` (list), `/dashboard/library/[id]` (detail)
- CLI-Integration: `rulepack add <id>` fetched aktive Version, shows diff, installs

### Bau-Strategie
- **Launch W12:** 15 Solutions (unter 40, aber echt getestet statt eilige Placeholder). Rest kommt graduell via Update-Pipeline (F8) in Monat 2-4 hinzu.
- **Monat 3 Ziel:** 40 Solutions.
- **Monat 6 Ziel:** 80 Solutions.

### Priority & Deadline
**P1.** Phase 1 W6-W12 für Basic-Library-UI + ersten 15 Solutions. Rest über Update-Pipeline.

---

## F8 — Update-Pipeline (Moat-Bauer)

### Effekt
**Kopier-Resistenz durch "Living System".** Wettbewerber verkaufen Snapshot-Setups. Rulepack verkauft eine gepflegte Beziehung. Die Pipeline ist unser strukturelle Defensibility — Competitor braucht 6+ Monate um vergleichbare zu bauen.

### Was wir bauen

**Monitoring-Quellen (5, täglich gescraped):**
1. **Anthropic Changelog** — RSS-Feed + Docs-Page-Scraping
2. **GitHub Topic-Search** — `topic:claude-code`, `topic:claude-rules`, Top-50 by Stars, wöchentlich
3. **MCP-Server-Registry** — `modelcontextprotocol.io` neue Server, wöchentlich
4. **Reddit r/ClaudeAI + r/ChatGPTCoding** — RSS-Feeds, täglich Top-Posts
5. **X-Search für "claude code" + "CLAUDE.md"** — via Typefully-Monitor oder Nitter-Scrape, täglich

**Validierungs-Workflow (Sonntag 4h-Block):**
1. Claude-Opus-Agent scannt alle Sources → produziert "Candidate-List" mit 10-30 Items in Notion/Airtable-DB
2. Founder-Review-Gate (30-60min): approve/reject/defer pro Item
3. Approved Items → entweder:
   - Neue Solution zu Library (F7) hinzufügen (templated, 15-30min/Solution)
   - Bestehende Solution updaten (Version-Bump, 10min)
   - Kit-Update wenn Kit-relevant (3-monatige Cadence)
   - Newsletter-Item für "This Week in Claude Code"

**User-Kommunikation:**
- **Sonntag-Newsletter:** "This Week in Claude Code" via Resend. 3 Sections: (a) Anthropic-News, (b) Community-Highlights, (c) Rulepack-Updates (neue/aktualisierte Solutions).
- **In-App-Changelog (Pro):** Live-Feed im Dashboard mit Timestamps und Version-Tags.
- **Breaking-Change-Alert:** Bei Anthropic Breaking-Change → Email an alle Pro-User innerhalb 24h mit Migration-Hint.

### Wie gebaut
- Next.js Cron-Routes (Vercel Cron Jobs) für tägliche Scrapes
- Supabase-Tabellen: `monitoring_sources`, `candidates`, `newsletters`
- Claude-Opus-Agent via Inngest-Function (Sonntag 4h-Job, manual-trigger auch möglich)
- Notion-Sync optional für externe Review (eher Phase 2)

### Zeit-Pflicht (Recurring Commitment)
- **4h/Woche Sonntag-Block** — das ist der unvermeidbare Content-Quality-Gate
- Wenn eine Woche verpasst: Pipeline läuft weiter, aber Candidate-Queue staut sich
- Wenn 3 Wochen in Folge verpasst: Kill-Trigger — entweder Hire oder automation erhöhen oder Pipeline-Scope reduzieren

### Priority & Deadline
**P1.** Pipeline-Infrastruktur ab W10, erste Sonntag-Iteration W11, kontinuierlich ab Launch.

---

## F9 — Landing + Quiz (5-Frage-Decision-Tree)

### Effekt
**Conversion-Optimizer.** Ein Besucher auf Landing sieht nicht die Produktliste, sondern fühlt sich verstanden via Quiz. "Was baust du? → Hier ist genau das Kit/Review/Pro das zu dir passt." Reduziert Wahl-Paralyse + produziert strukturierte Daten über "was wollen Leute". Ziel: **8-12% Conversion von Quiz-Start zu Email-Signup oder Review-Start**.

### Was wir bauen

**Landing-Page (`/`):**
- Hero: *"Find the 10 issues in your Claude Code setup. Fix them in 30 seconds."*
- Sub-Hero: "Free AI review · No signup needed · Your code never stored"
- Primary CTA: "Scan Your Setup — Free" → Review-Flow
- Secondary CTA: "Take the 60-sec Quiz" → Quiz-Flow
- Social Proof Section (später): "X,XXX setups reviewed · Avg score: 58"
- Kit-Grid: 2 Launch-Kits mit Preview-Cards
- FAQ: 8-10 Items (Privacy, Pricing, Refund-Policy, What-Included)
- Footer: Brand-Disclaimer "Not affiliated with Anthropic", Links, Legal

**Quiz-Flow (`/quiz`, 5 Fragen):**
1. **"What are you building right now?"** [Web App / CLI Tool / Backend API / Content/Automation / Learning Claude Code]
2. **"Tech stack?"** [Python / TypeScript/JS / Ruby / Go / Multiple / Other]
3. **"How long have you used Claude Code?"** [<1 week / 1-4 weeks / 1-3 months / 3+ months]
4. **"What's your biggest pain right now?"** [Config confusing / Slow outputs / Bugs in code / Security worries / Just starting]
5. **"Team size?"** [Solo / 2-5 / 6-20 / 20+]

**Decision-Tree-Output (TS-object, kein AI):**
- Based on answers → personalized recommendation card:
  - "Based on your answers, we recommend **Security Baseline Kit** + **Pro Subscription**" (example for Tech-Company-Role)
  - "Or: run a free review first to see what's in YOUR setup"
- Email-Capture-Form (optional but encouraged): "Get personalized recommendations + weekly Claude Code tips"
- Quiz-Result-URL `/quiz/result/<hash>` (ephemeral, für "Send to a friend"-Sharing)

**Quiz-Daten-Sammlung:**
Anonymized in Supabase für Analytics: Welche Antwort-Kombis kommen oft? Wo brechen User ab? Wann konvertieren sie zu Review-Start?

### Wie gebaut
- Next.js Pages `/` und `/quiz`
- shadcn/ui für Forms + Buttons
- Framer-Motion für smooth Transitions
- Decision-Tree als TypeScript-Object in `config/quiz-tree.ts` (hot-reloadable)
- Quiz-Responses in Supabase-Tabelle `quiz_sessions` (anonym, `session_id`)

### Priority & Deadline
**P0.** Landing ready W10, Quiz ready W11 (vor W12 Launch).

---

## F10 — Email-Drip + Newsletter

### Effekt
**Retention + Platform-Unabhängigkeit.** Email-Subscribers sind das einzige Asset das nicht platform-dependent ist (kein YouTube/TikTok-Ban-Risk). Email-Drip nach Kit-Kauf reduziert Install-Failures um >40% (laut Dev-Tool-Benchmarks). Newsletter hält User warm zwischen Reviews.

### Was wir bauen

**Transactional Emails (via Resend):**

**Email 1 — Order Confirmation (T+0, sofort nach Kit-Kauf):**
- Subject: "Your Rulepack order is ready"
- Content: License-Key, `npx rulepack install <kit> --license <key>`-Command, Download-Link
- CTA: "Install now"

**Email 2 — Install Check-in (T+2, 48h nach Kauf):**
- Subject: "Did the install work? Need help?"
- Content: kurze Check-in, Troubleshoot-Link, Reply-To für Support
- If no install telemetry: stronger re-engagement

**Email 3 — Free Review Unlock (T+7):**
- Subject: "Your free review is ready — let's find issues in your setup"
- Content: Review-Link, 1-Minute-Explainer, "Why this is useful after your kit install"
- CTA: "Run Review"

**Email 4 — Pro Trial Reminder (T+25, 5 Tage vor Trial-Ende):**
- Subject: "Your Pro trial ends Friday — here's what you'll lose"
- Content: Recap der Pro-Value (Library, unlimited Reviews, updates), CTA: "Stay on Pro"
- Strong value-demonstration

**Email 5 — Churn Save (T+30 wenn Cancel):**
- Subject: "Anything we can do differently?"
- Content: freiwilliges 2-Fragen-Survey, Feedback-Form
- Goodwill-focused, nicht begging

**Weekly Newsletter — "This Week in Claude Code" (Sonntag 19:00 EST):**
- Subject-Format: "This Week in Claude Code · Issue #N · [Top-Topic]"
- Content-Sections:
  1. **Anthropic News** (2-3 Items aus Changelog)
  2. **Community Highlights** (1-2 Reddit/X-Posts, top community-created Setup)
  3. **Rulepack Updates** (neue Solutions, Pipeline-Improvements)
  4. **Featured Review** (anonymous Case-Study aus der Woche)
  5. **Quick Tip** (1 actionable Claude-Code-Tip)
- Subscriber-Goal: 500 bei W12, 2'000 bei Monat 6

### Wie gebaut
- Resend für alle Emails
- React-Email Templates (composable, testable)
- Inngest-Scheduled für Drip-Timing
- Newsletter generation als Sonntag-Worker (Claude-Agent + Founder-Approve)
- Audience-Sync: Supabase → Resend-Audiences (Pro-Tier-Gated für exclusive content)

### Priority & Deadline
**P0.** Transactional-Drip ready W9 (für Kit-Käufe), Newsletter startet W10 (wöchentlich bis Launch + Post-Launch).

---

## F11 — Marketplace (Phase 2 Feature)

### Effekt
**Scale-Multiplier ohne Founder-Zeit-Exposure.** Third-Party-Creator listen eigene Niche-Setups, 25% Kommission, automatische Review (+Manual-Approve-Gate in Phase 2a). Niche-Setups (z.B. "Claude Code + Supabase + JP-text-processing") füllen Lücken die Rulepack-Core nie bedienen würde.

### Trigger (nicht jetzt, Phase 2)
Erst wenn: CHF 2'000 MRR **UND** 1'000 YT-Shorts-Subs (nach D8-Adjustment: 500) **UND** 500 Pro-Subs **UND** 30 organische Creator-Anfragen.

### Skizzen-Spec (nicht-blocking, für Architektur-Implikation JETZT)
- Vendor-Accounts via Stripe Connect (Multi-Tenant-Foundation durch `brand_id` bereits vorbereitet)
- Setup-Submission-Form: Metadata + ZIP-Upload
- Quality-Review: AI-Analyzer (Review-Engine gegen Submission) + Manual-Approve-Gate
- Vendor-Dashboard: Sales, Stats, Payouts
- Revenue-Share: 75% Vendor, 25% Rulepack
- Mindestpreis CHF 19, Maximum CHF 199

### Priority
**P2.** Nicht jetzt. Architektur-Tag-1 muss Multi-Tenant-Ready sein (ist sie via `brand_id`-Pattern).

---

## F12 — B2B-API-Tier

### Effekt
**Anti-Anthropic-Hedge + Revenue-Diversifikation.** Wenn Anthropic den Claude-Setup-Marketplace selbst macht, stirbt Consumer-Shop. Review-Engine als eigenständiges Produkt (B2B-API für White-Label-Integration) überlebt das.

### Trigger (Phase 2)
Erst wenn: ≥3 organische B2B-Anfragen/Monat (z.B. Dev-Tools-Companies wollen "Claude-Setup-Review" als Feature in ihre Produkte integrieren).

### Skizzen-Spec
- `api.rulepack.dev/v1/review` als authenticated Endpoint (API-Key-basiert)
- Pricing: CHF 99/mo Starter (100 Reviews/mo) · CHF 499/mo Growth (1'000) · Custom Enterprise
- Rate-Limiting + Usage-Metering
- White-Label-Response (kein Rulepack-Branding in API-Output)
- SLA: 99.5% Uptime (Phase 2 realistic)

### Priority
**P2.** Architektur muss heute aber nicht blockieren: LLMProvider-Abstraktion + API-Rate-Limiting-Layer ist trivial zu extend.

---

## Build-Reihenfolge (Week-by-Week)

### Phase 0 (W1-W2, 30h) — Pre-Sell Validation
- **W1:** F9 Landing (Skeleton) + Pre-Order-Button (Stripe Link) + 3 Manual-Warm-Up-Shorts
- **W2:** 7-10 weitere Warm-Up-Shorts + Reddit-Value-Post + Cold-DMs + G0-Gate-Review

### Phase 1a (W3-W6, 60h) — Foundation + Text/Image-Pipeline
- **W3:** Repo-Setup, Next.js + Supabase, Inngest, Stripe Test-Mode, Legal
- **W4:** F1 Review-Engine Skeleton + Rubric v0.1 + Evidence-Validator
- **W5:** F1 Accuracy-Iteration auf 10 Test-Setups + G-Acc-Gate. F3 content.extract Anonymization.
- **W6:** F3 gen.og + gen.twitter + gen.blog. F2 Result-Page + Share-Card. Approval-UI. X-Brand-Publisher + Blog-Publisher.

### Phase 1b (W7-W10, 55h) — Video-Pipeline + Shop
- **W7:** F3 gen.video (Remotion + ElevenLabs + Submagic) + YT-Shorts-Publisher
- **W8:** F4 Security-Baseline-Kit-Content + F5 CLI-Installer
- **W9:** F4 Founder's-OS-Kit-Content + Lemon-Squeezy-Integration + F10 Email-Drip. G-Pay-Gate.
- **W10:** F9 Landing-Page Copy + Quiz + Shop-Pages + SEO-Basics + F6 Pro-Waitlist-Form

### Phase 1c (W11-W12, 35h) — Hardening + Launch
- **W11:** Pre-Launch Content-Warm-up (8 Videos + 12 Threads + 4 Blog-Posts), Legal-Privacy-Final, ProductHunt-Assets, F7 Library-UI Basic (15 Solutions), F6 Pro-Checkout live, F8 Pipeline-Infrastruktur + erste Sonntag-Iteration
- **W12:** Smoke-Test + HN + ProductHunt + Reddit + Launch-War-Room. **G1-Gate.**

### Post-Launch (Monat 3-6)
- F7 Library auf 40 Solutions
- F8 Pipeline wöchentliche Kadenz
- F6 Pro-Dashboard Full (Review-History, Updates-Feed)
- Kit #3 entscheiden (Model Router CHF 29 oder SaaS Builder Bundle CHF 179)
- G2-Gate Monat 6

---

## User-Journey Flows (End-to-End)

### Flow A — "Curious Dev" (kommt über YouTube-Short)
1. Sieht Short auf YT: "We found 8 bugs in this popular Claude Code setup"
2. Clickt Bio-Link → `rulepack.dev`
3. Landing Hero: "Find the 10 issues in your Claude Code setup" → klickt "Scan"
4. `/review` → paste GitHub-URL → Loading (8-15s) → Result
5. Sieht Score 47/100 + Top-3 mit vollen Fixes + 6 Locked Teasers → "Oh scheiße"
6. Copy Top-3-Fix → fixt in seinem Setup
7. **Share-Trigger:** klickt "Share Result on X" → tweet mit Score-Card + "rulepack.dev"
8. 2-Tage-später: kommt zurück, will Rest der Fixes → E-Mail eingeben für Unlock → "Pro required for full fixes" → klickt "Try Pro CHF 19/mo"
9. Pro-Checkout via LS → Pro-Dashboard → Full Fixes sichtbar

### Flow B — "AI-Wave Builder" (kommt über Quiz/Landing)
1. Landing → "Take 60-sec Quiz"
2. Quiz 5 Fragen: "Web App / TypeScript / 2 weeks / Bugs in code / Solo"
3. Result: "Based on your answers, **Security Baseline Kit** is the quick win. Also: run free review for deeper issues."
4. Clickt Kit → `/kits/security-baseline` → "Buy Now"
5. LS-Checkout → CHF 49 zahlen + optional 30-Tage-Pro-Trial-Toggle (default ON)
6. Email 1 (Order-Confirm) mit License-Key
7. Terminal: `npx rulepack install security-baseline --license XYZ` → interactive → done
8. Email 2 (T+2): "Did it work?" → klickt "yes" → telemetry bestätigt
9. Email 3 (T+7): "Free review ready" → läuft Review → sieht weitere Issues → Pro-Wert klar
10. Email 4 (T+25): Pro-Trial-Reminder → bleibt dabei

### Flow C — "Already-Pro User"
1. Runs review mit neuem Projekt → 12 Findings
2. Klickt 1 Finding → "Full Solution →" → öffnet Library-Solution-Page
3. Sieht Solution-README + Code → "Install via CLI" copy
4. Terminal: `npx rulepack add sec-sandbox-hook` → diff-preview → confirm → installed
5. `rulepack.lock.json` updated → Version-tracked
6. Sonntag: Newsletter "3 new solutions this week" → klickt interesting one → library-browse

---

## Dependency-Graph zwischen Features

```
F1 Review-Engine  ──┬── F2 Result-Page + Share (viral)
                     ├── F3 Content-Pipeline (distribution)
                     └── F7 Library (finding → solution deep-link)

F4 Kits ─── F5 CLI-Installer (Install-Mechanik)
F4 Kits ─── F6 Pro-Trial (30-day auto-start)

F6 Pro ── F7 Library (Access-Gate)
F6 Pro ── F8 Pipeline (Value-Recurring)

F9 Landing ── F1 Review (Primary CTA)
F9 Quiz ── F4 Kits (personalized recommendation)

F10 Email-Drip ── F4 Kits (post-purchase)
F10 Newsletter ── F8 Pipeline (Weekly-Content-Source)

F11 Marketplace ── Multi-Tenant-Foundation (Tag-1 Architektur)
F12 B2B-API ── LLMProvider-Abstraktion (Tag-1 Architektur)
```

**Kritischer Pfad W1→W12:** F1 → F2 → F3 (Text+Image) → F3 (Video) → F4 → F5 → F6+F9+F10 → Launch.

---

## Nicht-im-Scope (Phase 1)

Explizit NICHT gebaut um Scope-Creep zu verhindern:

- **Eigene LLM-Trainings** für User-spezifische Rules
- **VS-Code-Extension** (Phase 2)
- **On-Premise-Deployment** (Enterprise-Trap)
- **Mobile-App** (nobody reviews Claude-Setups on phone)
- **Code-Execution im Browser** für Live-Testing
- **AI-generated Rules on-demand** (Quality-Kontrolle unmöglich, cannibalizes Library)
- **Private-Repo-Scans im Free-Tier** (OAuth-Friction zu hoch, Pro-Feature in Phase 2)
- **Auto-Fix-PR** (Scope-Creep, Vertrauensfrage)
- **Community-Ratings/Comments** (Spam-Vektor, Phase 2)
- **Team-Licenses in Phase 1** (kommt Monat 4+)
- **SSO/Organization-Accounts** (Enterprise-Feature)
- **DACH-Lokalisierung Phase 1** (EN-only bis PMF, dann DE)

---

## Key Metrics — was misst den gewünschten Effekt

| Feature | Primär-KPI | Ziel Monat 1 | Ziel Monat 6 |
|---------|------------|--------------|--------------|
| F1 Review-Engine | TPR (nützliche Findings) | ≥70% | ≥85% |
| F1 Review-Engine | Reviews/Monat | 50 | 500 |
| F2 Share-Rate | Share-Click-Rate pro Review | ≥15% | ≥30% |
| F3 Content-Pipeline | Videos/Woche produziert | 5 | 10 |
| F3 Content-Pipeline | Cumul-Shorts-Views | 5'000 | 100'000 |
| F4 Kits | Kit-Sales/Monat | 5 | 30 |
| F4 Kits | AOV | CHF 70 | CHF 80 |
| F5 CLI-Installer | Install-Success-Rate | ≥85% | ≥95% |
| F6 Pro | Pro-Subs kumul | 5 | 80-150 |
| F6 Pro | Kit-Buyer-to-Pro-Conversion | 15% | 25% |
| F7 Library | Solutions verfügbar | 15 | 60 |
| F7 Library | `rulepack add`/Woche | 10 | 100 |
| F8 Pipeline | Newsletter-Subs | 100 | 2'000 |
| F8 Pipeline | Neue Solutions/Woche | 1 | 2-3 |
| F9 Landing-Quiz | Quiz-Completion-Rate | ≥30% | ≥40% |
| F10 Email-Drip | Open-Rate | ≥35% | ≥45% |

---

**Dokumenten-Status:** Implementation-Ready. Phase 0 W1 start Fr 25.04.2026. Erstes Gate G0 am 08.05.2026.
