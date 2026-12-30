# Storyweb

A website for short fiction in several languages. It has its own backend (Go), frontend (Next.js), database and
accounts, and shares no code with the other site in this repository.

## Run it locally

```bash
make story-up      # in the repository root
docker exec storyweb-backend /app/create-admin -email you@example.com -name "Your Name"
```

The second command prints the password of the first administrator once. Then open http://localhost:3001 and
http://localhost:3001/admin. `make story-down` stops the site and keeps its data. After a code change, run
`make story-up` again.

## Change the name, texts and colours

- Pages: `frontend/src/lib/site.ts`
- Account emails: `SITE_NAME` in `.env`
- About, Contact, Cookie, Privacy and Terms: Admin > Static Pages

## Languages

A section has one language, and its stories take it from there. Add a language in Admin > Categories. The labels around a
story are in `frontend/src/lib/i18n.ts`; a language without labels there shows English ones.

## Stories in parts

In the editor of Part 2, choose Part 1 under **Continues From**. Part 1 then ends with a button to Part 2, and Part 2
starts with a link to Part 1. A part that is not published yet is not linked.

## Checks

```bash
cd backend && go vet ./... && go test ./...
cd frontend && npm run lint && npx tsc --noEmit && npm run build
```

Set `STORYWEB_TEST_DB_DSN` to an empty MySQL database named `storyweb_test` to include the database tests.

## Deployment

The site runs at https://ninhdev.ap.vn from `/opt/storyweb` on the server, with `deploy/nginx.conf` in front of it. It is
hidden from Google until the `X-Robots-Tag` line there is removed.

`.github/workflows/storyweb.yml` tests and builds every change in `storyweb/`. It deploys only once `/opt/storyweb/.env`
exists on the server.
