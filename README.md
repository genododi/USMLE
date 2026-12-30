# USMLE lecture companion

A study app for USMLE Step 1 built around [MedicoBoy](https://www.youtube.com/@medicoboy00)'s free Arabic lectures.

- 37 lectures in order: 25 biochemistry, 8 genetics, 4 microbiology. They play in the page through YouTube's player.
- 111 original practice questions, 3 per lecture, with explanations. Practice by subject, in exam mode, or only the ones you missed.
- Notes and watched lectures, saved in your browser, with a backup file to move them.
- Links to the official course PDFs on Telegram. Add a downloaded PDF to open it from the app.
- Works offline once opened, except for videos.

The app is unofficial. Lectures and PDFs belong to MedicoBoy and are linked, not copied. The questions were written by AI and have not been reviewed by a physician.

## Put it online

In the repository: Settings, Pages, "Deploy from a branch", choose the branch and `/ (root)`, Save. On a phone, open the address and choose "Add to Home Screen".

## Run it on a computer

    python3 -m http.server 8000

Then open http://localhost:8000. Opening `index.html` directly also works, but videos open on YouTube instead of in the page.

## Update the lectures

    python3 scripts/sync.py
    node --test

`sync.py` reads the public playlists and rewrites `lectures.js`. Add questions for new lectures to `questions.js`, keyed by video id. A lecture without questions still works.
