# Kurt's Plan

Private, single-owner planning app served at `/plan/` on the GitHub Pages site.

- Sign-in: Google through the `squad-trivia` Firebase project. The first account to sign in claims the app
  (`planOwner/owner`); Firestore rules (`trivia/firestore.rules`) let only that account read or write `plan/{uid}`.
- **No personal data lives in this repo.** Personal numbers arrive as a JSON "facts" file that is imported on the
  Inbox page and must be approved one by one before any page uses them.
- Public reference data lives in `js/data/` (each table has `asOf` and `source`; the Data freshness page lists them).

## Refresh the VA rating schedule

```sh
curl -s --compressed "https://www.ecfr.gov/api/versioner/v1/full/$(date +%F)/title-38.xml?part=4" -o /tmp/part4.xml
python3 plan/tools/parse_cfr.py /tmp/part4.xml /tmp/cfr.json
(printf 'window.CFR='; cat /tmp/cfr.json; printf ';\n') > plan/js/data/cfr.js
```
Then update `REF.cfrInfo.asOf` in `js/data/rates.js`.
