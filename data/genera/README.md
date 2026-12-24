# Genus content files

One JSON file per genus, named by its catalogue id (`tyrannosaurus.json`).

**Profile pages are not rendered from these files.** The text, facts, image and
sources a reader sees on a genus page come from
[`data/profiles/<id>.md`](../profiles/README.md) — edit that to change a page.

These JSON files still supply the catalogue card's period, age, description and
facts (`review.record`), the review trail, and the evidence data used elsewhere
on the site. Diet, size, mass and localities on the cards are taken from the
profile file, which overrides the values here. A change of age or period must be
made in both files.

After editing `review.record`, `data/genera-index.js` needs rebuilding; the
`genera-index` GitHub Action does that automatically on push. Keep the JSON
valid, and run `npm run genera:validate` if you have Node.

## Structure

```jsonc
{
  "id": "aardonyx",              // must match the filename
  "name": "Aardonyx",

  "profile": {                   // long-form prose used when no presentation block exists
    "overview": ["paragraph", "paragraph"],
    "fossilSites": [{ "name": "", "region": "", "lat": 0, "lon": 0, "note": "" }],
    "focusedClade": { "trunk": ["Dinosauria", "...", "Aardonyx"], "sideBranches": [] },
    "articles": [{ "title": "", "body": "" }],
    "citations": [{ "label": "", "url": "" }],
    "provenance": "ai-drafted"   // present on the 218 machine-drafted profiles; remove once hand-checked
  },

  "richProfile": { ... },        // six flagship genera only: extra evidence detail
  "fossilRecord": { "formations": "", "material": "", "completeness": "", "paleo": "", "evidence": "" },
  "remainsImage": { "file": "Commons filename.jpg", "label": "", "note": "" },

  "review": {                    // the scientific review — drives everything on a reviewed profile
    "status": "reviewed",        // reviewed | audited | needs-specialist-review
    "reviewedOn": "2026-09-19",
    "reviewer": "Dinosauria editorial review",
    "consensusScope": ["what was checked", "..."],
    "record": {                  // overrides the catalogue card (also extracted into genera-index.js)
      "period": "Early Jurassic", "mya": "about 200–190 million years ago",
      "taxonomy": ["Dinosauria", "..."], "diet": "", "locomotion": "",
      "description": "", "facts": ["", ""]
    },
    "presentation": { ... },     // the polished tier — see aardonyx.json for the full shape
    "ageReviewNote": "",
    "sources": [{ "type": "original-description", "citation": "Author (year), title", "url": "https://doi.org/..." }],
    "residualUncertainty": ["", ""],
    "evidence": {
      "score": 64,               // 0–100 completeness guide
      "summary": "", "material": "", "formations": [""], "confidenceLimit": "", "sourceBasis": "",
      "specimens": [{ "name": "Holotype", "id": "BP/1/6254", "institution": "", "note": "" }],
      "uncertainties": ["short chip", "short chip"],
      "panel": { ... }           // specimen-led evidence board — see aardonyx.json
    }
  }
}
```

`presentation` and `evidence.panel` are optional; a genus without them falls
back to `profile` prose and the plain evidence summary. The complete key list
for both is in `aardonyx.json`, and `tools/validate-genera.mjs` checks that the
required ones are present.

## Images

`file` fields are bare Wikimedia Commons filenames (as on the file's page,
without `File:`). The site builds the image URL itself. Always fill `credit`
(creator · licence) and `sourceUrl` (the Commons file page) so attribution is
shown; only use files whose licence permits reuse (public domain, CC0, CC BY,
CC BY-SA).
