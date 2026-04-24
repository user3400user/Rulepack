# Founder's OS

**Target audience:** solo founders running Claude Code for a single product, every day.
**What it does:** turns Claude Code into a second brain that captures decisions, customer
signals, and learnings — then recalls them at the right moment.

## What's inside

### Commands (`.claude/commands/`)
- `/journal` — create or append to today's daily founder note in your vault
- `/note` — quick-capture a fleeting thought to the inbox
- `/customer <name>` — interview template with pain-WTP-DM structure, runs after every call
- `/brainstorm <topic>` — structured Socratic-first divergence then convergence
- `/decision-log` — ADR-format entry into your decisions log

### Hooks (`.claude/hooks/`)
- `session_start.sh` — loads today's journal + open decisions into context
- `session_end.sh` — appends session learnings to the journal, updates memory

### Vault generator (`rulepack-vault-init`)
A CLI that creates a PARA-structured Obsidian vault for you:

```
~/vault/
  00-Inbox/
  01-Daily/YYYY/MM-Month/
  02-Projects/<YourProject>/
    Customers/ Strategy/ Research/ Concepts/ People/ Decisions/
  03-Areas/
  04-Resources/ (Books/ Articles/ Concepts/ People/)
  99-Archive/
  _templates/ (daily, customer-interview, concept, research, strategy, reading-note)
```

### Memory templates (`memory/`)
- `decisions.md` — ADR index
- `customers.md` — interview-per-row tracker
- `learnings.md` — "Learned Mistakes" log

### Anti-vibe-coding rule (`.claude/rules/anti-vibe-coding.md`)
Enforces spec-before-code, test-never-delete, and session-handoff discipline.

## Install

```bash
npx rulepack-cli@latest install founders-os --license <your-key>
```

## First-run

After install:
1. `/journal` — set today's intention
2. `/customer <FirstCustomer>` if you had a call today
3. `rulepack-vault-init` (once, to create the Obsidian structure)

## What's changed after install

All files are created under `.claude/` and `memory/`. The vault generator is opt-in — it
won't touch `~/vault/` without your confirmation.

## Questions

hello@rulepack.io
