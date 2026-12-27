# DefendIt

Practice a project defense with a public JavaScript or TypeScript repository. The built-in CourtConnect exercise runs without GitHub credentials or an AI service.

## Run locally

Use Node 24 and install all dependencies, including TypeScript, which the server uses to parse source files.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Choose **Try sample defense**, select **Start defense**, then choose the evidence line and explain your reasoning. Predict an outcome, repair the missing token, and download the review. Use **Practice again** for the next condition when available.

## Project workflow

- Paste a public GitHub repository URL. The explorer lists the returned tree. The initial analysis loads up to eight nonempty JS/TS sources. Select another supported file to analyze it. Files up to 96 KiB are supported. Generated directories, declarations and minified bundles are excluded.
- Follow a dependency in either direction. **What if I remove it?** estimates the affected importers without changing your repository. The graph covers only analyzed importers. It resolves relative paths and the common @/ alias for src/. Type imports, runtime imports and re-exports can all contribute. Computed paths, package resolution and custom aliases are incomplete.
- The TypeScript parser extracts up to 300 facts per file. Repository code and repair submissions are never executed. Exercise scoring awards one point each for source location, prediction and exact line restoration after trimming outer whitespace. Explanations are for self-review. A score is not a grade for fluency or semantic correctness.
- English, Arabic and Malay prompts are available in practice. Dictation depends on the browser and may use its online speech service. English **Try local AI** uses the browser's LanguageModel API only if a model is already available. Otherwise the guided follow-up remains available.
- The last 20 review summaries per project and profile are local to the browser. Only the current session's downloaded report includes full answers. Guest mode is the default. Optional Supabase email links use NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local with the site origin allowed for redirects. Never use a service role key in the browser.

## Verification

```sh
npm run lint
npm run build
node --test tests/lab.mjs
```

For all five tests, set DEFENDIT_TEST_ORIGIN to the running local app URL before executing the tests. Without this variable the two HTTP tests are skipped. GitHub availability and unauthenticated request limits can affect live projects.
