# Team workflow

Roles (from the proposal): **Micah Sagero** - backend, database, QA; **Eugene Kipkoech** - AI & computer vision
(`training/`, `backend/app/services/detector.py`); **John Nyongesa** - frontend/mobile and integration (`frontend/`).
Adjust to your actual team.

1. Create a GitHub repository, push this code to `main`, and protect `main` (require a pull request and passing CI).
2. Work on feature branches: `feature/<short-name>`, `fix/<issue-number>-<name>`, `model/<version>`.
3. Commit messages: imperative, scoped - `api: validate ROI bounds`, `ui: show low-confidence badge`, `fix #12: ...`.
4. Open a pull request; at least one other team member reviews before merge. CI (`.github/workflows/ci.yml`) runs
   pytest, vitest and the production build.
5. Track bugs and tasks in GitHub Issues / Projects; link them from PRs.
6. Tag releases (`v1.0.0`) and record the model version deployed with each release.
7. Never commit datasets, `best.pt`, `.env` files or API keys (see `.gitignore`).
