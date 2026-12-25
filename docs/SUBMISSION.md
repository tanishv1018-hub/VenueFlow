# Assessment submission checklist

## Completed implementation
- [x] Practical problem and defined workflows
- [x] React frontend
- [x] Node.js and Express backend APIs
- [x] MongoDB/Mongoose data storage design and implementation
- [x] Input validation, authentication and role/owner authorization
- [x] Booking conflict, seat limit and duplicate check-in protection
- [x] Unit, HTTP, browser and database integration test code
- [x] Architecture, setup, run commands, demo walkthrough and screenshots
- [x] Production frontend build

## Must complete before submitting to Frigga
- [ ] Run the actual database integration and browser E2E tests with local MongoDB or CI. Review failures and record real results.
- [ ] Complete 3–5 genuine Code0 extension activities (see CODE0.md).
- [ ] Update the README Code0 section with your independently verified activities.
- [ ] Capture a real event workflow or use the screenshots from a passing E2E run.
- [ ] Create a public GitHub repository and push the source.
- [ ] Check the public repository and CI results, then send its link to the recruiter.

No Code0 usage, GitHub publication or successful database test has been fabricated.

## Publish (GitHub CLI)

From an extracted copy of the project, with Git and GitHub CLI installed:

```bash
gh auth login
git init -b main
git add .
git commit -m "Implement VenueFlow MERN application"
gh repo create VenueFlow --public --source . --remote origin --push
```

If Git asks for an identity, configure your own account details first. If a repository named VenueFlow already exists, choose another available repository name or use an empty repository you own. The `.gitignore` excludes credentials, local database records, dependencies and build output. Review `git status` before committing. Never commit `server/.env`.
