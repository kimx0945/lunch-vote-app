# Changelog

**GitHub Repository:** [kimx0945/lunch-vote-app](https://github.com/kimx0945/lunch-vote-app)

All notable changes to this project will be documented in this file.

## [Unreleased]
- **Bug Fix (UI):** Fixed an issue where the menu items were disabled permanently after a vote. The UI now resets 2초(2 seconds) after a successful vote, allowing multiple votes.
- **Architecture Change:** Switched the voting API endpoint from Vercel Serverless Function (`/api/vote`) to Google Apps Script Web App to support local testing via Live Server.
- **Best Practice (Security):** Added strict server-side validation in `api/vote.js` to accept only valid menu options.
- **Best Practice (Config):** Configured `api/vote.js` to prioritize `GOOGLE_SHEET_ID` 환경 변수 (Environment Variable).
- **Best Practice (Data):** Added a cache-busting timestamp (`&t=...`) to the Google Sheets CSV fetch URL in `script.js` to prevent the browser from serving stale data.
- Initialized `changelog.md` to track future progress.
