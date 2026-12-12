# 12 Days of Guildmas · Rooftop Edition

## 1. Stop O · Rooftop Sleigh Dash (`gingerbread-village/`)
A canvas endless-runner: hop gingerbread rooftops in Santa's sleigh, dodge chimneys, collect gifts (double-jump supported) and light the North Star with 10 gifts. Keyboard (Space / Up Arrow), pointer and screen-reader friendly; best score saved in `localStorage`.

Preview: `cd gingerbread-village && python3 -m http.server 8080`

## 2. Stop D · Link Checker Elf (`automation/` & `.github/workflows/`)
GitHub Actions & Python automation that validates relative links and asset references in Markdown/HTML files (optionally external URLs too) and publishes `LINK_REPORT.md` to the GitHub Step Summary. Fails the run on broken local links.
