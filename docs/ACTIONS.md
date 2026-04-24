# ACTIONS — Manual User Tasks (W1 Phase 0)

Diese Schritte kann ich nicht automatisiert ausführen — du musst sie manuell machen. Reihenfolge ist optimiert: blockende Abhängigkeiten zuerst, parallelisierbares in Batches.

Zeit-Schätzung Total: **4-5h aktive Arbeit** über Fr 25.04. - Mo 28.04. (auto-warten-Zeiten für Audits nicht mitgerechnet).

---

## Block A — Brand-Sicherung (2h aktiv, Priority 1, Fr 25.04.)

### A1. Trademark-Check (20 min, optional aber empfohlen)
Research hat `Rulepack` als Wortmarke in Tech-Klassen frei bestätigt. Für die finale Rechtssicherheit vor TM-Anmeldung solltest du einen CH/EU-Anwalt buchen (~CHF 300-500 Clearance-Search). **Für Launch NICHT blockend** — kannst parallel laufen lassen, anmelden erst nach Monat 1 wenn Brand klebt.

### A2. Domain-Registrierung (15 min)
Beide primären Domains sichern — Dev-Tool-Audience erwartet `.io` oder `.dev`, und du willst den anderen defensiv halten:

1. Bei **Cloudflare Registrar** (cheapest, at-cost, keine Upsells):
   - `rulepack.io` (~USD 39/Jahr)
   - `rulepack.dev` (~USD 14/Jahr)
2. Optional defensiv (~CHF 100 zusätzlich, nur wenn Budget erlaubt):
   - `rulepack.ai` (~USD 80/Jahr)
   - `rulepack.app` (~USD 14/Jahr)
3. **DNS auf Cloudflare lassen** — brauchen wir später für Vercel-Custom-Domain + SPF/DKIM für Resend.
4. **Primäre Entscheidung:** `rulepack.io` = Primary (Dev-Tool-Standard), `rulepack.dev` = Secondary (Google-verifizierter TLD, HSTS-pinned, gut für technisches Vertrauen).

### A3. `rulepack.com` — NICHT kaufen, verhandeln oder skippen
HugeDomains verlangt USD 1'695 Buy-Now. **Skip für jetzt.** Wenn MRR >CHF 2'000 erreicht (G3), Verhandlungs-Offer USD 600-800 senden. Bis dahin: rulepack.io ist ausreichend und typisch für Dev-Tools.

### A4. Social-Handles (30 min)
Alle unter `@rulepackhq` (nicht `@rulepack` — das sind Zombies/Squatters):

| Plattform | Handle | URL zum Registrieren |
|---|---|---|
| X/Twitter | `@rulepackhq` | https://x.com/signup |
| YouTube | `@rulepack` | https://youtube.com (Google-Account nutzen, Channel-Handle claimen) — falls belegt: `@rulepackhq` |
| LinkedIn Company | `rulepack` | https://linkedin.com/company/setup/new/ |
| GitHub Org | `rulepackhq` | https://github.com/organizations/new |
| TikTok | `@rulepackhq` | https://www.tiktok.com/signup (Business-Account!) |
| Instagram | `@rulepackhq` | https://instagram.com (Business-Account) |
| Reddit | `/u/rulepackhq` | https://reddit.com/register — für Community-Seeding, NICHT aktiv posten jetzt |
| Product Hunt | `@rulepackhq` | https://www.producthunt.com/signup — für W12 Launch |

**Einheitlich:** Profilbild = Rulepack-Logo (siehe A5). Bio identisch: *"AI-powered review + curated setups for Claude Code."* Link = rulepack.io.

### A5. Logo + Brand-Assets (30-45 min DIY oder USD 50 Fiverr)
**DIY-Option (30 min, Figma):**
1. Schriftzug `rulepack` in JetBrains Mono Bold, schwarz auf weiß (und invertiert).
2. Einfaches Icon (optional): stilisierter Stack von 3 Rechtecken (Pack).
3. Export: PNG 512×512 (Profilbilder), SVG (fürs Web), 1200×630 (OG default).

**Fiverr-Option (wenn zeitknapp):** Suche "minimal developer logo", Budget USD 30-60, Lieferung 48h.

**Farb-Palette (festgelegt):**
- Primary Black: `#0a0a0a`
- White: `#ffffff`
- Score Colors: critical `#dc2626`, low `#ea580c`, medium `#ca8a04`, good `#16a34a`
- Accent Mono: JetBrains Mono oder Geist Mono

---

## Block B — SaaS-Account-Setup (1.5h aktiv, Priority 1, Fr 25.04. - Sa 26.04.)

Reihenfolge so gewählt dass Abhängigkeiten stimmen.

### B1. Vercel (10 min)
1. Sign-up via GitHub (mit `rulepackhq`-Org).
2. Plan: Hobby (free) reicht für W1-W6. Pro ($20/mo) ab W7 wenn Landing + Review-Engine live.
3. **Noch kein Deploy** — Repo-Init kommt später. Nur Account ready.

### B2. Supabase (15 min)
1. Sign-up via GitHub.
2. New Project: `rulepack-prod` — Region `eu-central-1` (Frankfurt, niedrige Latenz für EU-User + DSGVO-konform).
3. DB-Password securely storen (Passmanager).
4. API-Keys sichern (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
5. DB-URL sichern (`SUPABASE_DB_URL` mit `?pgbouncer=true&connection_limit=1`).
6. Free-Tier OK bis W8-10. Pro-Tier ($25/mo) wenn Supabase-Storage für Uploads >500MB.

### B3. Lemon Squeezy (30 min, sobald Landing live)
1. Account: https://app.lemonsqueezy.com/register.
2. **Store anlegen:** Name "Rulepack", Currency CHF, Domain `rulepack.io`.
3. **KYC hochladen:** Schweizer Einzelunternehmen reicht (kein Handelsregister-Eintrag nötig unter CHF 100k Umsatz — aber Buchhaltung-Sheet führen). Identitäts-Doc + ggf. Bank-Info.
4. **Tax-Info:** CH-Schwelle MwSt-pflicht ab CHF 100k — darunter `tax_inclusive=false`, Lemon Squeezy handelt dennoch EU-VAT als Merchant-of-Record für dich (5% Fee statt Stripe 2.9% → der 2.1%-Aufschlag ist den Compliance-Overhead wert).
5. **Products (W1-Placeholder, echte Kits kommen W7-W8):**
   - "Rulepack Security Baseline Pre-Order" — CHF 49 One-Time (diesen jetzt anlegen für Phase 0 Pre-Sell-Test).
6. **Webhook-Endpoint:** später wenn `/api/webhooks/lemonsqueezy` deployed ist. Signature-Secret notieren.

### B4. Resend (15 min)
1. Sign-up: https://resend.com/signup.
2. Add Domain: `rulepack.io`. DNS-Einträge (SPF, DKIM) in Cloudflare hinzufügen.
3. Warten auf Domain-Verification (5-30 min).
4. API-Key notieren (`RESEND_API_KEY`).
5. Audience "waitlist" anlegen, ID notieren.
6. Free-Tier: 3'000 Emails/Monat — passt für Phase 0-1.

### B5. Plausible (10 min)
1. Sign-up: https://plausible.io.
2. Add Site: `rulepack.io`.
3. Plan: Growth ($9/mo) — Goals + Custom-Events + Team-Sharing. Free-Trial 30d.
4. Goals anlegen: `Waitlist Signup`, `Preorder Click`, `Review Start`, `Share Click`.

### B6. ElevenLabs (10 min)
1. Sign-up: https://elevenlabs.io.
2. Plan: Creator ($22/mo) — 100k chars/Monat (= ~100 Shorts).
3. **KEIN PVC** (D8-Entscheidung). Pick eine Default-Voice: **"Adam"** oder **"Brian"** (British, deep, clear, Dev-Audience-appropriate). Test mit einem 30-Sekunden-Script — wenn uncanny → "Charlie" oder "Dorothy".
4. Voice-ID der gewählten Default-Voice notieren (`ELEVENLABS_VOICE_ID`).
5. API-Key notieren.

### B7. Submagic (15 min)
1. Sign-up: https://submagic.co.
2. Plan: Business ($41/mo) = 100 Videos/mo + API-Zugang.
3. API-Key notieren.
4. Template-Test: Lade 1 Test-Video hoch, pick "Dev-Tutorial"-Style-Template. Als Default notieren.

### B8. Upstash (Redis, 5 min)
1. Sign-up: https://upstash.com.
2. New Redis Database, Region: `eu-west-1`.
3. REST URL + Token notieren (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`).
4. Free-Tier reicht Phase 0-1.

### B9. Cloudflare Turnstile (10 min)
1. Cloudflare-Dashboard → Turnstile → Add Site.
2. Site: `rulepack.io`, Widget-Mode: `Managed`.
3. Site-Key + Secret-Key notieren.

### B10. Inngest (10 min)
1. Sign-up via GitHub: https://inngest.com.
2. New App: `rulepack`.
3. Event-Key + Signing-Key notieren.
4. Free-Tier (50k steps/mo) passt bis W12.

### B11. Sentry (10 min)
1. Sign-up: https://sentry.io.
2. New Project: `rulepack-web`, Platform: `Next.js`.
3. DSN notieren.
4. Free-Tier (5k events/mo) passt Phase 1.

### B12. Anthropic API (CRITICAL — Separation!)
1. **Neuer Workspace** in Claude Console: "Rulepack" (NICHT NexoFlow!).
2. Billing-Card separat, NICHT dieselbe wie NexoFlow (Buchhaltungs-Trennung nötig).
3. API-Key notieren. In `.env.local` als `ANTHROPIC_API_KEY`.
4. Daily-Cap im Console auf $100/Tag setzen (via Organization-Limits).
5. Monthly-Cap auf $500/Monat.

### B13. OpenAI API (TTS-Fallback)
1. Account wenn noch nicht da. Keys für Rulepack-isoliertes Project anlegen.
2. API-Key in `.env.local` als `OPENAI_API_KEY`.
3. Usage-Cap $50/mo.

---

## Block C — Legal-Minimum (30 min, Priority 1, Sa 26.04.)

### C1. iubenda (DSGVO/FADP-konforme Privacy + AGB) (15 min + CHF 60)
1. https://www.iubenda.com — Plan "Pro" einmal CHF 60/Jahr.
2. Configure Privacy Policy for:
   - Website `rulepack.io`
   - Services: Supabase (DB-EU-Hosted), Anthropic (US LLM), Resend (Email), Plausible (Analytics-DE), Lemon Squeezy (Payment, US), Cloudflare (CDN + Turnstile), Sentry (Errors, US)
   - User-Content: `.claude/` uploads (7 Tage Retention), anonymized findings für Content-Pipeline (opt-in)
3. Generate: Privacy Policy, Cookie Policy, AGB (EN primary, DE later).
4. Embed-Code in `apps/web/src/app/legal/[page]/page.tsx` einbauen (ich bereite das Template vor).

### C2. Impressum für CH-Einzelunternehmen (10 min)
Minimum-Anforderungen CH:
- Name (natürliche Person) oder Firmenname
- Adresse
- Email-Kontakt
- Handelsregister-Eintrag (falls vorhanden, unter CHF 100k Umsatz nicht Pflicht)

Wichtig für Anonymität: **Einzelunternehmen muss NICHT den persönlichen Namen als Firmennamen haben**. Du kannst "Rulepack" als Sachfirma anmelden (freiwillig, nicht pflicht), dann steht nur "Rulepack" + Adresse. Der persönliche Name muss trotzdem im Impressum stehen als verantwortliche Person — das ist CH-Recht, nicht verhandelbar.

**Kompromiss für Faceless:** Adresse ist C/O einer Coworking/Postbox-Adresse (z.B. "Urban Office Bern" oder ähnlich, CHF 30-50/Monat). Persönlicher Name im Impressum, aber nicht im Branding. Rulepack-Brand bleibt faceless nach außen. Das ist juristisch wasserdicht und respektiert deine Constraint.

### C3. Refund-Policy (5 min, Template)
30-Tage-Money-Back auf Kits. Kein Refund auf Pro-Monats-Subs ab genutztem Monat. Auf `/legal/refunds` verlinkt.

---

## Block D — Dev-Environment (30 min, Priority 2, Sa 26.04.)

### D1. Node.js 20+ und pnpm 9 (5 min, falls noch nicht)
```bash
# nvm-basierte Installation
nvm install 20
nvm use 20
npm install -g pnpm@9
```

### D2. Supabase CLI (5 min)
```bash
# macOS/Linux:
brew install supabase/tap/supabase   # oder npm install -g supabase
supabase --version  # 1.140+
```

### D3. Inngest CLI (2 min)
```bash
npm install -g inngest-cli@latest
```

### D4. Repo Init + Install (15 min)
```bash
cd /home/el-p/projects/rulepack
cp .env.example .env.local
# Werte aus B1-B13 einfügen

pnpm install
pnpm dev  # startet Next.js auf :3001
# Test: http://localhost:3001 zeigt Landing mit Waitlist-Form
```

### D5. Supabase-Local + Migration (10 min)
```bash
cd /home/el-p/projects/rulepack
supabase init   # first time only
supabase start  # startet Postgres + Auth + Storage lokal
supabase migration up
supabase db seed --file supabase/seed.sql
# Nun ist das Schema + Demo-Daten lokal.
```

### D6. Waitlist-Test (5 min)
```bash
# Mit pnpm dev im Running-State:
curl -X POST http://localhost:3001/api/waitlist \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@test.com"}'
# Expected: {"ok":true}

# In Supabase Studio (http://localhost:54323) checken:
# Table `waitlist_signups` sollte die Email haben.
```

---

## Block E — Pre-Sell-Deployment (1h, Priority 1, Sa 26.04. Abend)

### E1. Vercel Deploy (15 min)
1. Vercel → New Project → Import GitHub Repo `rulepackhq/rulepack` (erst GitHub-Push ausführen!).
2. Framework Preset: Next.js
3. Root Directory: `apps/web`
4. Build Command: `pnpm -w run build` oder `cd ../.. && pnpm build`
5. Alle Env-Vars aus `.env.local` hinzufügen (Vercel Dashboard Settings → Environment Variables).
6. Deploy.

### E2. Custom Domain (10 min)
1. Vercel → Project → Settings → Domains.
2. Add `rulepack.io` → folge DNS-Instructions (A-Record oder CNAME).
3. Cloudflare-DNS updaten (sollte schnell propagieren wenn DNS bereits bei Cloudflare).
4. HTTPS auto via Vercel-SSL.

### E3. Stripe-Payment-Link für Pre-Order (15 min, ALTERNATIVE falls Lemon Squeezy noch im KYC-Review ist)
Falls Lemon Squeezy-Account noch nicht live ist (KYC kann 1-3 Tage dauern):
1. Stripe Account (falls noch keiner) → https://stripe.com/register.
2. Products → Create: "Rulepack Security Baseline Pre-Order", Price CHF 49.
3. Create Payment-Link → URL kopieren.
4. Als `NEXT_PUBLIC_PREORDER_URL` in Vercel setzen.
5. Redeploy.

Sobald Lemon Squeezy live ist → auf LS-Checkout-Link switchen (Vorteil: Merchant-of-Record für EU-VAT).

### E4. Plausible + Sentry Verifizieren (10 min)
1. Nach Deploy: Plausible-Dashboard sollte Traffic zeigen nach 2-3 Page-Visits.
2. Trigger einen Test-Error (z.B. /api/health mit bogus param) → in Sentry erscheint Event.
3. Goals in Plausible manuell triggern durch Form-Submit + Pre-Order-Click.

---

## Block F — Content-Seeding (2h, Priority 1, So 27.04.)

**Ziel Phase 0 W1 Gate:** ≥1 Short mit ≥1'000 Views auf YouTube.

### F1. 3 manuelle Warm-Up-Shorts produzieren (2h)

**Shorts-Idee 1: "What's wrong with 90% of Claude Code setups" (60s)**
- Script in Claude generieren mit Anthropic-SDK oder ChatGPT (Template folgt in F3 automation, hier manuell).
- Screen-Recording: Öffne 3 populäre Claude-Code-Setups von GitHub, zeige 3 häufige Probleme (keine pre-commit hook, CLAUDE.md 15KB, settings.json invalid).
- Voice-Over via ElevenLabs-Studio (Web-UI, nicht API noch): Text einfügen, "Adam"-Stimme wählen, Export MP3.
- Video-Composition: In OBS oder CapCut (free Tier) die Screen-Recording + Voice-Over zusammenlegen.
- Submagic: Video hochladen → Auto-Captions + Hook-Overlay → Export.

**Shorts-Idee 2: "The 5-min `.claude/` audit" (60s)**
- Demo: zeige wie man in 5 min seinen eigenen Setup durchgeht (count lines, check frontmatter, check hooks exec-flag, scan für Secrets).
- Structure: Problem (0-5s), Demo (5-50s), CTA "Rulepack does this automatically → rulepack.io" (50-60s).

**Shorts-Idee 3: "Why your Claude Code is slow" (45s)**
- Quick-Tip: Missing model-routing = Opus für alles = 10× slower + 15× teurer.
- Before/After: settings.json ohne vs mit Model-Routing.

### F2. Publishing (15 min pro Short)
- YouTube Shorts: Upload mit Title + 3-5 Tags (#claudecode, #ai, #developer, #devtool).
- X/Twitter: Cross-post als Thread mit Link zum YT-Short.
- TikTok: Manuell upload in der App (native Reach > API).
- LinkedIn Company Page: Upload als Native-Video.

### F3. Reddit Value-Post (30 min)
- r/ClaudeAI: Long-form Post "I analyzed 10 popular Claude Code setups — here are the 5 most common mistakes".
- Keine Self-Promo im Body — Link zu rulepack.io **nur im ersten Comment** (Reddit-Etikette).
- Format: konkrete Findings mit Code-Beispielen.

### F4. Waitlist-Updates im Auge behalten
- Supabase Studio täglich checken (oder DailyDigest-Email von Supabase einrichten).
- Plausible-Dashboard im Auge (Conversion-Rate Visitor → Signup).
- Sentry-Errors täglich scannen.

---

## W1-Checkliste (End of Week)

Durchzuhaken am Mo 28.04. Abend als W1-Retro:

- [ ] Domains registriert (rulepack.io + .dev)
- [ ] Social-Handles @rulepackhq claimed (X, YT, LinkedIn, GitHub, TikTok, IG, Reddit, Product Hunt)
- [ ] Logo designed/besorgt, als Profilbild überall
- [ ] Alle SaaS-Accounts angelegt (Vercel, Supabase, Resend, Plausible, ElevenLabs, Submagic, Upstash, Turnstile, Inngest, Sentry, Anthropic-separate-Workspace, OpenAI)
- [ ] .env.local lokal ausgefüllt, `pnpm dev` läuft
- [ ] Supabase-Lokal mit Schema + Seed läuft
- [ ] Landing deployed auf rulepack.io via Vercel
- [ ] Waitlist-Form funktioniert (Test-Email kommt in Supabase an)
- [ ] Pre-Order-Payment-Link funktioniert (Stripe oder Lemon Squeezy Test-Mode)
- [ ] 3 Warm-Up-Shorts produziert und auf YT + TikTok + IG + LinkedIn gepublisht
- [ ] 1 Reddit r/ClaudeAI Value-Post live
- [ ] iubenda-Legal-Pages auf /legal/privacy, /legal/terms, /legal/refunds
- [ ] Impressum mit Postbox-Adresse auf /legal/impressum
- [ ] Sentry + Plausible zeigen erste Daten

**Hours spent:** sollten <18h sein. Wenn >20h → harter Scope-Cut W2.

**Spent:** Tools + Legal ≈ CHF 200-250.

---

## W2-Preview (startet Di 29.04.)

Primär: Validation. Kaum bauen.
- 7-10 weitere Shorts produzieren (Optimized basierend auf W1-Reaktion)
- Cold-DMs an 20 Dev-Contacts (Brand-Voice `@rulepackhq`, nicht persönlich)
- Follow-up-Reddit-Posts (max 1 pro 4 Tage, Self-Promo-Etikette)
- Pre-Order-Conversion tracken
- **G0 Gate am 08.05.:** ≥3 Pre-Orders **OR** ≥100 Waitlist **OR** ≥1 Short >1k Views

Wenn G0 PASSED → W3 startet Phase 1a (Review-Engine Skeleton).
Wenn G0 FAILED → ehrlich stoppen, Learnings in Vault, zurück zu NexoFlow.

---

## Bei Unklarheiten / Blockern
- Ping mich (Claude Code Session) mit der konkreten Frage.
- Schwerwiegende Blocker (Trademark-Conflict findet sich doch, Payment-KYC scheitert) → /decision-log ADR, Re-Plan.
