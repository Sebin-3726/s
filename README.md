# SkillBridge AI — GitHub Pages edition

This is a static-only conversion of SkillBridge AI. Flask, Python, SQLite, Gunicorn, Render, and server endpoints have been removed.

## Deploy only with GitHub Pages
1. Create a new GitHub repository.
2. Upload **all files inside this folder** to the repository root (the `index.html` must be at the root).
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main`, folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish the site.

## Important limitations of GitHub-only hosting
- This edition is a browser-only demonstration. Accounts, profiles, tasks, bookings and messages are saved in the current browser's `localStorage`.
- User accounts are not securely authenticated by a server. Data is not shared between visitors, browsers or devices. Clearing browser storage deletes the demo data.
- Passwords are hashed in the browser, but this is **not a secure production authentication system**. Do not use real or reused passwords.
- Matching uses local skill-keyword matching and simple scoring. The original Sentence Transformers model and server-side AI calls cannot run on GitHub Pages. Text-improvement features use local templates, not a hosted generative AI model.
- Attachments are stored as browser data URLs and are limited to about 1.2 MB each; large files may exceed browser storage.
- For a real public marketplace with secure login, shared data, uploads and AI, a backend/database or external service is unavoidable. GitHub Pages alone cannot provide those features.

## Local preview
Open `index.html` in a modern browser or use VS Code Live Server. GitHub Pages is recommended for the deployed URL.
