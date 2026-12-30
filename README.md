# USMLE lecture companion

A study app for USMLE Step 1 built around [MedicoBoy](https://www.youtube.com/@medicoboy00)'s free Arabic lectures.

- 37 lectures in order: 25 biochemistry, 8 genetics, 4 microbiology. They play in the page through YouTube's player.
- 595 practice questions with explanations, by subject, in exam mode, or only the ones you missed:
  - 111 on the lectures, 3 per lecture.
  - 484 from the open [Cohort](https://github.com/todd866/cohort) Step 1 bank, across all systems, 5 with ECG strips.
- A link to the official sample questions on usmle.org.
- Notes and watched lectures, saved in your browser, with a backup file to move them.
- Links to the official course PDFs on Telegram. Add a downloaded PDF to open it from the app.
- Works offline once opened, except for videos.

The app is unofficial. Lectures and PDFs belong to MedicoBoy and are linked, not copied. The lecture questions were written by AI. No physician has checked either question set for this app.

## Credits

- Cohort questions (`cohort.js`): MD3 contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from https://github.com/todd866/cohort. Changes: reformatted, answers shuffled, and a note added by this app to four questions, shown apart from the original text.
- Four ECG strips (`ecg/`): PTB-XL v1.0.3 (Wagner et al.) via PhysioNet, rendered by MD3 contributors, CC BY 4.0.
- One ECG strip (`ecg/ecg-case-8v5c2h.svg`): VTaC v1.0 (Lehman et al.) via PhysioNet, rendered by MD3 contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Put it online

In the repository: Settings, Pages, "Deploy from a branch", choose the branch and `/ (root)`, Save. On a phone, open the address and choose "Add to Home Screen".

## Run it on a computer

    python3 -m http.server 8000

Then open http://localhost:8000. Opening `index.html` directly also works, but videos open on YouTube instead of in the page.

## Update the lectures

    python3 scripts/sync.py
    node --test

`sync.py` reads the public playlists and rewrites `lectures.js`. Add questions for new lectures to `questions.js`, keyed by video id. A lecture without questions still works.

## Update the Cohort questions

    git clone --depth 1 https://github.com/todd866/cohort /tmp/cohort
    python3 scripts/cohort.py /tmp/cohort
    node --test

Only questions in the publisher's current release and marked CC BY 4.0 are taken. If the ECG files change, update the list in `sw.js`.
