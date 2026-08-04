# Sanchar Saathi · Bot Studio

Built from `Sanchar-Saathi-Admin-Guide.pdf` (sections 1–10) and
`Sanchar-Saathi-3-Bot-Cookbook.pdf`. Next.js 16 + Prisma 7 + PostgreSQL.

**Local only.** Nothing here is pushed to any remote, and no real WhatsApp
number is connected (`WHATSAPP_MODE=dry-run`).

## Running it

The app is at **http://localhost:3200**.

The project uses its own PostgreSQL cluster in `~/.local/share/sanchar-pg` on
port **5433**, so it never touches your system Postgres on 5432.

```bash
# 1. start the database (only needed after a reboot)
/usr/lib/postgresql/16/bin/pg_ctl -D ~/.local/share/sanchar-pg \
  -o "-p 5433 -k /tmp" -l ~/.local/share/sanchar-pg/server.log start

# 2. start the app
cd studio
npx next dev -p 3200
```

To stop the database: `/usr/lib/postgresql/16/bin/pg_ctl -D ~/.local/share/sanchar-pg stop`

## Sign-ins

| Email | Password | Role | Can do |
|---|---|---|---|
| admin@sancharsaathi.gov.in | admin123 | Admin | Everything, incl. Users & Access |
| builder@sancharsaathi.gov.in | builder123 | Builder | Bots, FAQ, templates |
| operator@sancharsaathi.gov.in | operator123 | Operator | Grievances |
| viewer@sancharsaathi.gov.in | viewer123 | Viewer | Dashboards only |

## What's in it

Nine screens, matching the Admin Guide section for section:

1. **Getting started** — sign-in, sidebar, DPDP badge, sign out
2. **Overview** — 4 tiles, Requests by module, Grievance status, Recent grievances
3. **Service Modules** — the 7 services, each with a working *Test module* form
4. **Grievances** — status filters, search, open a row, advance status, escalate, star ratings
5. **Knowledge Base** — add/search/expand/delete Q&A; the bot falls back to these
6. **WhatsApp Templates** — Draft → Submitted → Approved / Rejected
7. **Analytics** — 4 numbers, messages/day, requests by module, popular intents, Export CSV
8. **Users & Access** — 4 roles, add staff with a temporary password
9. **WhatsApp** — shared number, per-bot keyword, wa.me link, QR, Test
10. **Bot Builder** — palette, drag canvas, dot-then-block linking, block settings,
    Save flow, Languages & Settings, Preview simulator, Publish

### The three cookbook bots (seeded, published)

| Bot | Keyword | Blocks used |
|---|---|---|
| Block Lost/Stolen Phone | `block phone` | Start, Ask language, Question ×2, Sanchar module, End |
| Help & Grievance | `help` | Start, Ask language, Menu, Message, Human handover, End |
| Front Desk | `menu` | Start, Ask language, Question, Menu, Condition, Sanchar module ×2, End |

Together they use all nine block types and every kind of module.

**One deviation from the Cookbook:** its build steps for Bot 2 say to connect the
blocks "in a line", but its own sample chat shows choice 2 going straight to the
handover. The seed follows the sample chat — choice 1 reads the FAQ answer,
choice 2 goes to a human. Rewire it on the canvas if you prefer the line.

## DPDP handling

Details a citizen types for a government service (IMEI, mobile number, fraud
details) are passed to the module and **not retained** — only the module name, a
reference number and a status are written to `ModuleRequest`. Answers carried
into a grievance are masked (`98•••••10`).

## Useful commands

```bash
npx prisma studio        # browse the data
npx prisma db seed       # re-seed (rebuilds the 3 bots)
npx prisma migrate dev   # after editing prisma/schema.prisma
npx tsc --noEmit         # typecheck
npx eslint src prisma    # lint
```
