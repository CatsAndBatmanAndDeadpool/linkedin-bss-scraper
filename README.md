# LinkedIn BSS Lead Scraper

An automated intelligence tool designed to discover "hidden" job opportunities in the Telecommunications BSS (Business Support Systems) domain by analyzing LinkedIn user posts.

## Purpose

Traditional job boards often miss early-stage hiring signals or roles filled through networking. This tool shifts the focus from official job listings to **LinkedIn Content (Posts)**. It identifies recruitment mentions, team expansions, and "we are hiring" posts from industry professionals, providing a direct path to hidden leads.

## Key Features

- **Automated Post Scraping**: Specifically targets the LinkedIn content search API to find real-time mentions of BSS/Telecom hiring.
- **AI-Powered Analysis**: Integrates with **Google Gemini AI** to score the relevance of posts based on technical depth (Charging, Billing, CRM, OSS) and hiring intent.
- **QR-Free Automation**: Uses persistent session cookies to run without manual intervention or constant QR code scanning.
- **Local GitHub-Ready Tracking**: High-relevance leads are automatically recorded in a human-readable [LEADS.md](./LEADS.md) file, ready to be synced with your repository daily.
- **Safety Timeout**: Includes a configurable execution window (e.g., 10 minutes) to ensure efficient local runs.

## Technical Stack

- **Automation**: Playwright with Stealth plugins.
- **Intelligence**: Google Gemini API.
- **Data Management**: Local JSON database for de-duplication.
- **Reporting**: Markdown-based lead tracking.

## Current Project Status

> [!NOTE]
> This tool is currently in the **Initial Implementation / Beta** phase. We are actively refining CSS selectors to handle LinkedIn's dynamic DOM and improving the AI prompt for higher precision in lead scoring.

## How It Works

1. **Login**: The scraper uses `cookies.json` to authenticate.
2. **Search**: It executes targeted boolean searches (e.g., `Telecom AND BSS AND hiring`).
3. **Filter**: Gemini AI analyzes each post for specific keywords like Ericsson, Amdocs, Charging, and high-level recruitment intent.
4. **Notify**: Validated leads are appended to `LEADS.md` with direct links to the LinkedIn post.

---
*Created for automated professional lead generation.*
