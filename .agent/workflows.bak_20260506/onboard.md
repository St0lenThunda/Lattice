---
description: Generate a briefing for the AI to onboard into a new project
---

# Onboard Workflow

0. **Resume Check**: Look for `PINNED.md` in the project root. If it exists, read it **first** — it contains the previous session's progress, next steps, known issues, and hot files. Treat its "What's Next" section as the **current priorities** and its "Hot Files" as the starting point for context. Present the pinned context to the user and ask: _"Continue from where we left off?"_
1. **Scan**: Read `README.md`, `package.json` (or equivalent), and the top-level directory structure.
2. **Architecture**: Identify the core tech stack, main entry points, and architectural patterns (e.g., MVC, Hooks, Serverless).
3. **Environment**: Check for `.env.example` or documentation on required secrets/services.
4. **Commands**: Identify key scripts for building, testing, and running the project.
5. **Briefing**: Generate a 1-page summary for the current AI session including:
   - Project Goal.
   - Core Tech Stack.
   - Key Modules/Files.
   - Current Priorities (from `PINNED.md` if available, otherwise based on TODOs or recent commits).
   - "How to contribute" summary.
