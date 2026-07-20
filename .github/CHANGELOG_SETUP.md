# nexdev_elevators Changelog → Discord Setup

This workflow batches your commits between releases and posts a Lation-style embed to your Discord server when you're ready to ship.

## One-time Setup

### 1. Create the Discord webhook
- Discord server: **Channel Settings** → **Integrations** → **Webhooks** → **New Webhook**
- Name it "nexdev_elevators Releases", pick the channel, copy the **Webhook URL**

### 2. Add webhook secret
- GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**
- Name: `DISCORD_WEBHOOK`, Value: the URL from step 1

### 3. Workflow file
- Already in place at `.github/workflows/changelog.yml`

## During a coding session

Commit with conventional prefixes so the workflow can categorize them:

| Prefix | Section |
|---|---|
| `feat:` or `add:` | ✨ Added |
| `fix:` or `bug:` | 🐛 Fixed |
| `change:`, `update:`, `refactor:`, `chore:`, `perf:` | ⚙️ Changed |
| `remove:` or `deprecate:` | 🗑️ Removed |
| anything else | 📝 Other |

Example:
```
git commit -m "feat: added new elevator floor to Maze Bank Tower"
git commit -m "fix: elevator camera not resetting after teleport"
```

## Releasing

1. GitHub repo → **Actions** tab → **Post Changelog to Discord**
2. Click **Run workflow**. The form has these fields:

| Field | Required | What it does |
|---|---|---|
| **Version** | ✅ | e.g. `1.2.0`. Becomes the tag and shows in the metadata block. |
| **Release title** | optional | Subtitle, e.g. `Hotfix Patch`. Appears after "Resource Update —" |
| **Banner image URL** | optional | Big splash image at top of embed. Host it on Discord/Imgur/your CDN and paste the **direct image URL** (must end in `.png`/`.jpg`/`.webp`). |
| **Important Notes** | optional | Text that appears in the ⚠️ Important Notes section. Use `\n` for line breaks, supports markdown. |
| **Tebex / purchase link** | optional | Shows as 🛒 **Buy Now** at the bottom |
| **Install instructions link** | optional | Shows as 📖 **Install Guide** |
| **Download link** | optional | Shows as 📥 **Download** (e.g. Tebex download, GitHub release page) |
| **Create GitHub Release** | default ON | Creates the `v1.2.0` tag so next release diffs from here. Leave on. |

3. Click green **Run workflow**. ~30 seconds later the embed appears in your Discord channel.

## What the embed looks like

Closely matches Lation Scripts' layout:
- **Title:** "Resource Update" (clickable to your repo)
- **Metadata block:** Resource Name / Version / Release Date
- **Banner image** (if you provided one)
- **Sectioned fields:** ✨ Added / 🐛 Fixed / ⚙️ Changed / 🗑️ Removed — only sections with content show up
- **📁 Changed Files:** auto-generated from `git diff` since last release, wrapped in a code block (first 20 files)
- **⚠️ Important Notes** (if you provided text)
- **Link row:** 🛒 Buy Now • 📖 Install Guide • 📥 Download (only links you provided)
- **Footer:** "nexdev_elevators • Released {date}"

## Not possible with webhooks

- **Real clickable buttons** like Lation's ("Buy Now", "Download Now"). Those require a Discord bot/app (the "APP" badge next to Lation's name). We fake them with bold markdown links at the bottom instead — still clickable, just styled as a text row.
- If you ever want real buttons, that means hosting a Discord bot — separate project.

## Tips

- **Banner image sizing:** Discord embeds cap image width around 600px. Use a 16:9 banner (e.g. 1920×1080 or 800×450) for best results.
- **Changing embed color:** edit `color: 3447003` in the workflow. Some options:
  - `3447003` = blue (current)
  - `15844367` = gold
  - `3066993` = green
  - `10181046` = purple
- **First run** grabs all 6 commits since the repo has no prior tag — after that it only picks up new commits.
- **Commits without a prefix** fall into "📝 Other" — nothing gets dropped.
