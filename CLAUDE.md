This repo is the static site for affluenter.com (GitHub Pages). The Vault pages are edited directly; there is no generator
for them. The `/hoa/` pages come from `website/make_hoa_pages.py` in `affluenter-hoa`: regenerate them there and copy the
output in, don't hand-edit them.

The three TrayShift policy pages (`/trayshift/terms/`, `/trayshift/privacy/`, `/trayshift/licenses/`) are generated from the app's own
texts by `ci/legal_pages.py` in `trayshift-game`: edit the text there and re-run it (full version, no `--policy-only`), don't
hand-edit the page text. The TrayShift landing (`/trayshift/`) and support (`/trayshift/support/`) pages are published since
Nov 23 2026 (needed for AdMob/Play verification); they are edited directly here.

The free-tool and guide pages (`/tools/`, `/offline-password-manager/`, `/password-manager-one-time-payment/`,
`/digital-estate-planning-checklist/`) are edited directly. They share `assets/site.css`; the generators use
`assets/gen.js`, which mirrors `core/PasswordGenerator.java`, `core/Strength.java` and `Breach.java` in `affluenter-vault` (same
character sets, look-alike list, word format, strength score and Have I Been Pwned range lookup; the strength port was checked
against the Java code on 320 passwords). The breach checker page is the one place where a visitor's browser contacts another
service (api.pwnedpasswords.com, first 5 hash characters only): keep its on-page notice true. `assets/words.txt` is a copy of the app's `res/raw/words.txt` (EFF Large Wordlist, CC BY 3.0 US, credit it on any
page that uses it). If the app's generator changes, update `gen.js` to match. Page facts (Free/Pro table, Emergency Access)
come from the app and `affluenter-vault/STATUS.md`; recheck them when those change.
