# ViraToon Cloud Publisher & Monetization Readiness

This repository contains the ViraToon cartoon production application and its optional GitHub Actions publisher. The workflow is designed to run daily at **13:00 UTC (20:00 WIB)**. GitHub-hosted runners, third-party AI providers, and YouTube API access have separate quotas, terms, and availability. Do not treat this setup as guaranteed free or guaranteed to publish at an exact minute.

## What the daily workflow does

1. Installs Node.js, FFmpeg, and the rendering dependencies.
2. Generates a new episode using the project's story and character engine.
3. Renders the episode and, when enabled, a vertical Short.
4. Uploads through the connected YouTube OAuth account.
5. Records episode metadata in `cloud-history.json` to reduce accidental topic reuse.
6. Stores a short-lived build artifact containing the thumbnail and metadata.

Scheduled GitHub Actions can be delayed, disabled, or unavailable due to repository/account limits. Monitor the Actions tab and YouTube Studio rather than assuming a successful schedule means a public upload.

## Repository secrets and variables

Add secrets under **Settings → Secrets and variables → Actions**. Never paste credentials into source files, issues, commits, screenshots, or chat.

Required for automatic YouTube publishing:
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `YOUTUBE_REFRESH_TOKEN`

Optional enhancements:
- `GEMINI_API_KEY` (AI-assisted script writing)
- `GROQ_API_KEY` (optional script provider integration)
- `HF_TOKEN` (optional Hugging Face integration)
- `CF_ACCOUNT_ID` and `CF_API_TOKEN` (optional Cloudflare rendering integration)

Optional repository variables:
- `CHANNEL_NAME` (defaults to `ViraToon`)
- `CHANNEL_TAGLINE`
- `AUDIENCE_MODE`: defaults to `made-for-kids`; only set `family-all-ages` if the actual content is genuinely not directed to children.
- `AUTO_UPLOAD_SHORT`: defaults to `true`.

Run `node server/show-cloud-secrets.js` locally to see which local credentials are present. This helper reports **presence only** and does not print credential values. Copy values locally into GitHub Actions secrets.

## YouTube OAuth setup

1. Create/select a Google Cloud project and enable YouTube Data API v3.
2. Configure an OAuth consent screen and add the account as a test user while the app is in testing.
3. Add the exact redirect URI `http://localhost:3456/api/youtube/oauth2callback` to the OAuth client.
4. Start ToonForge locally, open the YouTube connection panel, and complete OAuth.
5. For long-lived refresh tokens, configure and publish the OAuth consent app according to Google's current verification and publishing requirements. Publishing the OAuth app does **not** guarantee a refresh token will never expire; Google may revoke tokens or expire them under its policies.
6. Add the resulting OAuth client ID, client secret, and refresh token as GitHub Actions secrets.

The local Express API now binds to loopback only. Do not expose port 3456 directly to the public internet or a LAN.

## Audience classification and child safety

ViraToon is currently positioned as children's cartoon content. The workflow therefore defaults to `made-for-kids`. Set the audience accurately for every video based on the actual intended audience and content. Do not change this setting to gain comments, notifications, personalized ads, or higher revenue. YouTube restricts several features on Made for Kids videos, including comments, notifications, end screens, and personalized advertising.

## Monetization readiness

AI tools are allowed as production aids, but AI output is not automatically monetizable. Each episode needs meaningful original creative work: a distinct story, purposeful character development, original dialogue, scene-level variation, editing, and audience value. Avoid repetitive template episodes, copied characters/music, stock-like mass production, misleading titles/thumbnails, and artificial engagement.

Never buy views, likes, subscribers, or watch time. Never use bots, engagement exchanges, or misleading giveaways. These practices can invalidate metrics and put the channel at risk.

For ad revenue sharing, YouTube currently lists the main threshold as **1,000 subscribers plus either 4,000 valid public long-form watch hours in the previous 12 months or 10 million valid public Shorts views in the previous 90 days**. The expanded YPP entry tier in eligible countries, including Indonesia, may unlock selected fan-funding/shopping features at **500 subscribers**, 3 valid public uploads in 90 days, and either 3,000 valid public watch hours in 12 months or 3 million valid Shorts views in 90 days. Reaching a threshold does not guarantee acceptance; YouTube reviews the whole channel and requires policy compliance, 2-Step Verification, and an AdSense for YouTube account.

Official references:
- https://support.google.com/youtube/answer/13429240
- https://support.google.com/youtube/answer/72851
- https://support.google.com/youtube/answer/1311392
- https://support.google.com/youtube/answer/9527654

## Daily operating checklist

- Review the generated episode before making it public, especially dialogue, subtitles, character consistency, audio, and child-appropriate content.
- Check that each episode has a distinct premise and a satisfying story, not merely a new title over the same template.
- Review thumbnail/title performance in YouTube Analytics and make evidence-based improvements.
- Track impressions click-through rate, average view duration, audience retention, returning viewers, subscribers gained, and Shorts engaged views.
- Keep a human review step for unusual outputs, copyright questions, or sensitive topics.
- Check GitHub Actions run status and YouTube Studio after each scheduled publication.

## Local development

```bash
npm ci
npm run build
npm run dev
```

The local API is intentionally restricted to loopback for safety. Do not configure a public bind address without implementing and reviewing a complete authentication and HTTPS deployment architecture.
