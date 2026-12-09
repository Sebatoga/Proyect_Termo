# Capture attempt 1 after the copy change — rejected evidence

The files named `after-*.png` from the first post-edit attempt are preserved but
**must not be used for comparison or review**. The browser still displayed the old
title and copy even though `dist/index.html` contained the new text. The local
offline server builds a file snapshot at startup; it had not been restarted after
the new `npm run build`. The manifest was removed because it identified the new
build while the captures actually showed the previous snapshot.

An attempted restart then failed preflight because `tools/local-console-server.mjs`
requires the exact stable title marker `<title>EcoGrid | Consola local</title>`.
The title is restored to preserve this verified offline-server contract; the
metadata, visible heading and introduction carry the prototype wording instead.

The server will be stopped and restarted against the current `dist/`; the corrected
after-capture manifest will verify visible text and build hashes before saving
images. This is an evidence pipeline defect, not a product finding.
