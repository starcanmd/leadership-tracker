# Leadership tracker

My leadership development plan from OB 209 Leadership Labs, with live progress.

The overview page is public and shows counts only. The log (unsure comments, joint presentations, follow reasons) sits behind a passcode because it names other people.

## Deploy on Vercel

1. Import this repo in Vercel as a new project.
2. In the project, open Storage and add Upstash Redis. Vercel sets the connection variables for you.
3. In Settings, Environment Variables, add `TRACKER_PASSCODE` with a passcode of your choice.
4. Redeploy so the new variables take effect.

Without Upstash Redis the site still loads, but entries do not survive between requests.

## Run locally

```
npm install
TRACKER_PASSCODE=anything npm run dev
```
