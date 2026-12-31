# USMLE lecture companion

A study app for USMLE Step 1 built around [MedicoBoy](https://www.youtube.com/@medicoboy00)'s free Arabic lectures.

- 37 lectures in order: 25 biochemistry, 8 genetics, 4 microbiology. They play in the page through YouTube's player.
- 640 practice questions with explanations, by subject, in exam mode, or only the ones you missed:
  - 111 on the lectures, 3 per lecture.
  - 484 from the open [Cohort](https://github.com/todd866/cohort) Step 1 bank, across all systems, 5 with ECG strips.
  - 45 from the OET project, 15 each for Step 1, Step 2 CK and Step 3.
- A game: each cell of a tissue slide is a subject. Right answers win cells, misses let an infection spread. Three levels. It uses the same 640 questions, and its rules are in `game.js`.
- Links to the official Step 1 and Step 2 CK sample questions on usmle.org.
- Notes and watched lectures, saved in your browser, with a backup file to move them.
- Links to the official course PDFs on Telegram. Add a downloaded PDF to open it from the app. Add your own PDFs too. They stay in your browser and never go into this repository.
- Works offline once opened, except for videos.

The app is unofficial. Lectures and PDFs belong to MedicoBoy and are linked, not copied. The lecture questions were written by AI, and the OET project questions were corrected with AI. No physician has checked any question set for this app.

## Credits

- Cohort questions (`cohort.js`): MD3 contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from https://github.com/todd866/cohort. Changes: reformatted, answers shuffled, and a note added by this app to four questions, shown apart from the original text.
- Four ECG strips (`ecg/`): PTB-XL v1.0.3 (Wagner et al.) via PhysioNet, rendered by MD3 contributors, CC BY 4.0.
- One ECG strip (`ecg/ecg-case-8v5c2h.svg`): VTaC v1.0 (Lehman et al.) via PhysioNet, rendered by MD3 contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## OET project questions

`oet.js` holds the USMLE questions written into the OET project. They are kept by hand here. The import corrected 27 of the 45:

- Keyed answer changed: `s1-014` (orotic acid is high in OTC deficiency), `s3-007` (a 1.8 cm tumor is T1c, so stage IIA).
- Case rewritten to fit its answer: `s1-007`, `s2-007`, `s2-011`, `s3-010`, `s3-013`.
- Answer completed or updated: `s3-003`, `s3-011`, `s3-014`.
- Wording or explanations only: `s1-003`, `s1-006`, `s1-009`, `s1-010`, `s1-011`, `s1-013`, `s2-002`, `s2-003`, `s2-006`, `s2-013`, `s3-001`, `s3-005`, `s3-006`, `s3-008`, `s3-009`, `s3-012`, `s3-015`.

Commercial question banks and copies of the official samples in that project are not included, because their owners do not allow it.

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
