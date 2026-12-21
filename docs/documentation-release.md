# Maintain Xpot Documentation

The public guides live with the Xpot source. VitePress builds English, Brazilian Portuguese and Latin American Spanish pages with local search. Cloudflare Pages serves the site at [docs.xpot.place](https://docs.xpot.place/). People can find it in the landing footer and in **Settings → Profile**.

## For each release

1. Describe customer-facing changes in all three versions of the release notes. Link to the guides that explain how to use the updated behavior.
2. Update and review the affected guides in every language. Describe only behavior that ships with the release.
3. Run `npm ci` and `npm run build` in the documentation package. Run `npm run preview` and test links and search in the languages you changed.
4. The release workflow compares the candidate with the last documentation commit. It requires changes to the release notes in all three languages when product code changes. After Coolify reports the exact app commit ready, GitHub Actions publishes the matching documentation and verifies its public release marker.
5. Record the articles, release notes, and deployment verification in the Journal. If publication fails after the app rolls out, retry the production workflow against the current main commit and verify the documentation before closing the release.

## Hosting setup

Create a Cloudflare Pages Direct Upload project with `main` as its production branch. Build and upload the first site with `DEPLOY_SHA` set to the full deployed app commit described by the guides, then attach `docs.xpot.place` in Pages and verify HTTPS. Set the GitHub Actions variables `DOCUMENTATION_PAGES_PROJECT` and `CLOUDFLARE_ACCOUNT_ID` and store the Pages deployment token as `DOCUMENTATION_CLOUDFLARE_TOKEN`. CI builds documentation without credentials. Only the production workflow uploads it.
