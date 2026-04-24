# MANUAL-TODO — Was du selbst erledigen musst

Alles hier kann ich nicht automatisieren — braucht deinen Login, deine Karte, deine Zeit, dein Gesicht (metaphorisch — das Brand-Konto zählt nicht als "dein Gesicht").

Sortiert nach Zeitpunkt. Die erste Liste ist W1 (Fr 25.04. — Mo 28.04.). Danach kommt alles andere.

---

## 🟢 W1 — Phase 0 Pre-Sell (Fr 25.04. – Mo 28.04., Block-Zeit ~4-5h aktiv)

### Block A — Brand sichern (2h)

- [ ] **Trademark-Pre-Check** (optional, ~20min): tmsearch.uspto.gov + tmdn.org/tmview — "Rulepack" eintippen, Ergebnisse screenshotten. Research-Report aus meinem Prep sagt: wahrscheinlich frei, aber keine Rechtsberatung ohne Anwalt.
- [ ] **Domain registrieren** bei Cloudflare Registrar:
  - `rulepack.io` (primary, ~USD 39/Jahr)
  - `rulepack.dev` (secondary, ~USD 14/Jahr)
  - **Nicht** `rulepack.com` kaufen — HugeDomains will USD 1'695, warte bis MRR da ist.
- [ ] **Social-Handles unter `@rulepackhq`** (NICHT `@rulepack`, die sind Zombie-Konten):
  - X/Twitter (Brand-Account, kein persönliches Foto)
  - YouTube Channel-Handle
  - LinkedIn Company-Page (die "klein-B2B"-Variante, nicht Personal)
  - GitHub Organization
  - TikTok Business-Account (wichtig: Business-Tier für API-Zugang)
  - Instagram Business
  - Reddit-User (nur für späteres Community-Seeding, noch nicht posten)
  - Product Hunt Account (für W12 Launch)
- [ ] **Logo + Brand-Assets**: 30min DIY in Figma ODER USD 30-60 Fiverr "minimal developer logo". Output: PNG 512×512, SVG, 1200×630 OG-default. Farben stehen schon in `apps/web/tailwind.config.ts`.

### Block B — SaaS-Accounts (1.5h, einige haben Wartezeit → als erstes starten)

- [ ] **Vercel** — GitHub-Login, Hobby-Plan reicht bis W7. Plan: kein Deploy heute, nur Account.
- [ ] **Supabase** — GitHub-Login, Project `rulepack-prod`, Region `eu-central-1` (Frankfurt, DSGVO-konform + EU-Latenz). DB-Password sichern, API-Keys sichern.
- [ ] **Lemon Squeezy** — Store `Rulepack`, KYC hochladen (CH-Einzelunternehmen reicht, Review 1-3 Tage). Hier schon anfangen!
- [ ] **Resend** — Add domain `rulepack.io`, DNS-Records in Cloudflare setzen, Audience "waitlist" anlegen.
- [ ] **Plausible** — Site `rulepack.io`, Growth-Trial startet.
- [ ] **ElevenLabs** — Creator-Plan ($22/mo). **KEIN PVC**. Stattdessen: Default-Voice "Adam" oder "Brian" testen, ID notieren.
- [ ] **Submagic** — Business-Plan ($41/mo), API-Key notieren.
- [ ] **Upstash** — Free Redis, REST URL + Token notieren.
- [ ] **Cloudflare Turnstile** — Site-Key + Secret.
- [ ] **Inngest** — GitHub-Login, App `rulepack`, Event-Key + Signing-Key.
- [ ] **Sentry** — Project `rulepack-web` (Next.js), DSN notieren.
- [ ] **Anthropic — separater Workspace** (KRITISCH — nicht denselben Key wie NexoFlow): neuer Workspace "Rulepack", separate Billing-Karte, Daily-Cap $100 im Console setzen.
- [ ] **OpenAI** — eigener Key für Rulepack-Project, Usage-Cap $50/mo.

### Block C — Legal Minimum (30min + CHF 60)

- [ ] **iubenda Pro** CHF 60/Jahr — Privacy Policy + AGB + Cookie Policy für `rulepack.io`. Services auflisten: Supabase EU, Anthropic US, Resend, Plausible, Lemon Squeezy (Merchant-of-Record), Cloudflare, Sentry. Embed-Code ins Repo hier: `apps/web/src/app/legal/privacy/full/page.tsx` (noch anzulegen wenn iubenda live).
- [ ] **Impressum**: persönlicher Name + Postbox/Coworking-Adresse (CHF 30-50/Monat für eine Mailbox-Adresse wenn du nicht deine private willst). Name steht rechtlich drin (CH-Pflicht), aber das Branding ist faceless. Update `apps/web/src/app/legal/impressum/page.tsx`.
- [ ] **AGB + Refund-Policy** — iubenda kann das generieren, oder template-basiert. `apps/web/src/app/legal/terms/page.tsx` und `/legal/refunds/page.tsx` sind schon da als Placeholder.

### Block D — Dev-Environment (30min)

- [ ] Node.js 20+ (`nvm install 20`)
- [ ] pnpm 9 (`npm install -g pnpm@9`)
- [ ] Supabase CLI (`npm install -g supabase`)
- [ ] Inngest CLI (`npm install -g inngest-cli@latest`)
- [ ] Docker Desktop (für `supabase start` lokal)
- [ ] `cp .env.example .env.local` im Repo, alle Werte aus Block B eintragen
- [ ] `pnpm install` → `supabase start` → `supabase migration up` → `supabase db seed --file supabase/seed.sql` → `pnpm dev`
- [ ] http://localhost:3001 testen: Landing lädt, Waitlist-Form speichert in Supabase Studio (`:54323`)

### Block E — Pre-Sell deployen (1h)

- [ ] GitHub-Org `rulepackhq` → Repo `rulepack` (private) → push
- [ ] Vercel → Import Repo → Root-Directory `apps/web` → Env-Vars aus `.env.local` eintragen → Deploy
- [ ] Custom Domain `rulepack.io` → DNS-Records via Cloudflare setzen
- [ ] **Wenn Lemon Squeezy KYC noch im Review**: Stripe Payment-Link als Interim (CHF 49, Product "Security Baseline Pre-Order"). URL in `NEXT_PUBLIC_PREORDER_URL` setzen. Später auf Lemon Squeezy switchen.
- [ ] Plausible-Dashboard prüfen: Traffic sichtbar? Goals `Waitlist Signup`, `Preorder Click`, `Review Start`, `Share Click` anlegen.

### Block F — Warm-up-Content (2h)

**Ziel Phase 0 W1 Gate:** ≥1 Short mit ≥1'000 Views auf YouTube bis W2-Gate (08.05.).

- [ ] **3 manuelle Warm-Up-Shorts produzieren** (OBS + ElevenLabs-Web + Submagic):
  - Idee 1: "What's wrong with 90% of Claude Code setups" — 60s, Screen-Recording mit 3 Open-Source-Repos
  - Idee 2: "The 5-min .claude/ audit" — 60s, Demo-Style
  - Idee 3: "Why your Claude Code is slow" — 45s, Model-Routing Before/After
- [ ] **Publishing** pro Short:
  - YouTube Shorts (Title + 3-5 Tags: `#claudecode`, `#ai`, `#developer`, `#devtool`)
  - X Brand-Account Thread mit Link
  - TikTok Native-Upload in-App (nicht API — 3-10× mehr Reach)
  - LinkedIn Company-Page Video
- [ ] **Reddit Value-Post** in r/ClaudeAI: "I analyzed 10 popular Claude Code setups — here are the 5 most common mistakes". Link zu rulepack.io **nur im ersten Comment** (Etikette).
- [ ] **Waitlist + Plausible täglich checken** bis W2

---

## 🟡 W2-W12 — Build Phase 1 (laufende Manual-Steps)

### W2 (Mo 28.04 – Fr 02.05., G0-Gate am 08.05.)

- [ ] 7-10 weitere Shorts produzieren — optimierte Hooks basierend auf W1-Performance
- [ ] 20 Brand-DMs an Dev-Contacts (kein persönlicher Voice, nur Rulepack-Account)
- [ ] Reddit r/ChatGPTCoding Follow-up-Post (max 1/4 Tage)
- [ ] **G0-Gate Review am 08.05. abends**:
  - ≥3 Pre-Orders à CHF 49 ODER ≥100 Waitlist ODER ≥1 Short >1k Views → PASS
  - Falls alle 3 unter → **STOP**. Refunds, Domain parken, zurück zu NexoFlow.

### W3-W6 (Text+Image Pipeline Bau, Content-Volume hochfahren)

- [ ] Test-Setups fürs Rubric-Contract-Test sammeln: 3 aus Public GitHub (z.B. `anthropic-quickstarts`, populäre Claude-Code-Repos), als `tarball` cachen unter `tests/fixtures/rubric/setups/public-reference-N/`
- [ ] Anthropic-Workspace-Spend täglich checken (Ziel: <$50/Tag in Dev)
- [ ] **W5 G-Acc-Gate**: Rubric-TPR ≥70% auf 10 Test-Setups (nach `RUN_LLM_TESTS=1 pnpm --filter @rulepack/content-pipeline test`). Falls <50% → Rubric-Overhaul W6.
- [ ] Neue Fixtures adden für Kategorien die noch nicht gut detectiert werden

### W7-W10 (Video Pipeline + Shop)

- [ ] **W7**: TikTok API Business-Access beantragen (2-4 Wochen Audit — als erstes starten!)
- [ ] **W7**: Erste echte Kit-Tarballs bauen mit `packages/kits/build-tarballs.sh` → upload nach Supabase Storage bucket `kit-releases`, path `kits/<slug>/<version>/kit.tar.gz`
- [ ] **W8**: Lemon Squeezy Products final setzen, Product-IDs in `kits.lemon_squeezy_product_id` eintragen (via Supabase Studio SQL-Editor):
  ```sql
  update kits set lemon_squeezy_product_id = '<id>' where slug = 'security-baseline';
  update kits set lemon_squeezy_product_id = '<id>' where slug = 'founders-os';
  ```
- [ ] **W8**: Lemon-Squeezy-Webhook-URL `https://rulepack.io/api/webhooks/lemonsqueezy` registrieren, Signature-Secret in Vercel Env setzen
- [ ] **W9 G-Pay-Gate**: 3 Freunde installieren Security-Baseline-Kit end-to-end. <2/3 Success → W10 Debug.
- [ ] **W10**: ElevenLabs Voice-ID final festlegen (nach 10-20 Test-Videos welche Stimme konvertiert)

### W11-W12 (Launch)

- [ ] **W11**: Cron-Secret in Vercel setzen (`CRON_SECRET` — random 32-char string)
- [ ] **W11**: Admin-Email-Allowlist setzen (`ADMIN_EMAIL_ALLOWLIST=...`) für `/admin/approve`-Zugriff
- [ ] **W11**: Legal-Review mit DACH-Lawyer (1h, CHF 150) — AGB + Datenschutz gegenlesen, iubenda-Output final
- [ ] **W11**: ProductHunt-Assets (60s Demo-Video via Screen-Recording + AI-Voice, 5 Screenshots, Tagline, Maker-Profile)
- [ ] **W11**: HN-Show-HN Draft finalisieren
- [ ] **W11**: Reddit r/ClaudeAI Launch-Post schreiben (Value-First, Link nur im Comment)
- [ ] **W12 Fr**: HN publish (Fr 09:00 PT optimal) + Stripe/LS Products live-schalten
- [ ] **W12 Sa**: ProductHunt scheduled (So-PT-midnight = Di-Launch, aber für EU-Timezone Samstag launchen)
- [ ] **W12 So**: Reddit-Post + Twitter-Thread + Launch-War-Room (ganzer Tag für Responses)
- [ ] **G1-Gate 18.07.2026**: ≥5 Kit-Käufe + ≥500 Signups + ≥30 Content-Assets + ≥1 Video >3k Views → PASS

---

## 🔵 Laufende Routinen (ab Launch)

### Sonntag (4h-Block, Pipeline-Pflege)

- [ ] Newsletter "This Week in Claude Code" — Claude-Agent scannt Quellen, du reviewst + approvst
- [ ] Candidate-Liste durchgehen: neue Solutions in Library adden, bestehende updaten
- [ ] Weekly-Spend-Check: Anthropic + LS + Tools vs. Phase-Budget
- [ ] Weekly-Hours-Check: über 15h/Woche → Scope-Cut nächste Woche

### Mo+Do Abend (20min, Content Approval)

- [ ] `/admin/approve` Queue durchswipen (max 30 Items pro Session)

### Monatlich

- [ ] `rulepack gate-check` — verteile Kill-Gate-Status zu aktueller Metrik
- [ ] Rubric v-Update falls Anthropic Breaking-Changes released hat
- [ ] Learned Mistakes in CLAUDE.md prunen wenn >30 Entries

### Quarterly

- [ ] Red-Team Session (2h, in Vault `02-Projects/Rulepack/Strategy/RedTeam-<YYYY-QN>.md`)
- [ ] Trademark Status-Check (falls eingetragen)
- [ ] Review aller Solutions auf Deprecation — 6-Monats-Warning-Window einhalten

---

## 🟣 Ein-mal-Tasks (zu irgendeinem Zeitpunkt in den ersten 3 Monaten)

### Rechtlich

- [ ] **Trademark-Anmeldung "Rulepack"** in CH (IGE, ~CHF 550 Basistaxe) + Klassen 9, 35, 42. Nach W12, wenn Brand klebt.
- [ ] Impressum-Adresse final (Coworking/Postbox wenn gewünscht)
- [ ] DPA mit Anthropic signieren (privacy.claude.com — kostenlos, aber Pflicht wenn User-Content durch API)

### Finance / Steuer

- [ ] Einzelunternehmen-Eintrag beim Handelsregister NUR wenn >CHF 100k Jahresumsatz. Darunter freiwillig.
- [ ] Buchhaltungs-Sheet führen ab CHF 1 Revenue. Trennung von NexoFlow-Finanzen.
- [ ] Swiss MwSt-Registration ab CHF 100k (LS handhabt EU-VAT automatisch als MoR — dein Problem ist nur CH)

### Platform-Onboarding

- [ ] **X API Elevated-Tier** beantragen ($100/mo, nötig für Brand-Account-Publishing)
- [ ] **LinkedIn Company Page** verifizieren, Developer-Portal für API-Access
- [ ] **YouTube Data API v3** aktivieren, OAuth credentials generieren
- [ ] **TikTok Content Posting API v2** Application (2-4 Wochen Review — früh starten!)
- [ ] **Instagram Graph API** setup (braucht Facebook Page + Business verify)

### Creator-Outreach (Monat 4+, nach G1)

- [ ] Initial-20-Creator-Liste personalisiert outreachen via Lemon-Squeezy-Affiliate-Programm
- [ ] 60s-Demo-Clip + Talking-Points + Banner-Assets für Affiliates produzieren
- [ ] Custom-Discount-Codes pro Affiliate anlegen

### Community (Monat 6+, nach G2)

- [ ] Discord-Server anlegen (unter `@rulepackhq`)
- [ ] Bot-Integration für Review-Results-Sharing
- [ ] Pro-Member-Only-Channels strukturieren

---

## 🟠 Langer-Schwanz-Optionen (falls/wenn PMF erreicht)

### Phase 2 (Monat 6+, nach MRR-Trigger)

- [ ] Marketplace-Vendors onboarden (Stripe Connect, KYC-Flow)
- [ ] B2B-API-Tier mit Rate-Limiting und SLA
- [ ] DACH-Lokalisierung (DE-Content, DACH-Subbrand)
- [ ] VS-Code-Extension publishen
- [ ] Team-Licenses anbieten (3/5/10-Seat-Pricing)

### Infra-Skalierung (bei >CHF 10k MRR)

- [ ] Supabase Pro-Tier ($25/mo)
- [ ] Vercel Pro ($20/mo pro Nutzer)
- [ ] Upstash Pay-as-you-go
- [ ] Monitoring/On-call Setup (Better Stack oder Grafana Cloud Free-Tier)
- [ ] Backup-Automation (Supabase point-in-time recovery enable)

### Build vs. Buy — noch nicht entschieden

- [ ] Custom Dashboard UI vs. shadcn/ui+Tremor
- [ ] Newsletter Platform (Resend Broadcasts vs. Beehiiv vs. Ghost)
- [ ] Analytics-Deep-Dive (Plausible bleibt, aber maybe +PostHog für Funnels ab Monat 6)

---

## 📌 Notiz-Zone (stuff ich dir noch erklären muss wenn du fragst)

- Wie die Review-Engine-Accuracy-Messung exakt läuft (W5 G-Acc)
- Wie Meta-Angle-Flip automatisiert nach 3 paying customers kippt (env flag)
- Wie das Confidence-Routing bei Content-Approval funktioniert (Thresholds in `packages/config/thresholds.yaml`)
- Wie man eine neue Rubric-Kategorie adden würde (50-Check-Struktur + fixture + expected.json)
- Wie die `rulepack-vault-init` CLI ausgeliefert wird (Founder's OS Phase 2)
