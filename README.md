# Ürün Yol Haritası (product roadmap)

A small web app that takes a product from idea to launch in seven phases. I use it to plan my own products, and one copy can hold several of them.

**Live demo:** https://urun-yol-haritasi.netlify.app/

**Interface:** Turkish and German

## Why

Planning a side project usually ends in scattered notes. I wanted one place that shows the next step, keeps the reason behind each decision, and works for the next product too.

## What it does

- **Several products:** add, switch and delete products, each with its own progress, notes and links
- **Seven phases:** idea, validation, scope and MVP, build, launch, measure, showcase, with 32 prepared steps and room for your own
- **Product journal:** decisions, ideas, weekly check-ins and user feedback, with filters, Markdown download and email
- **Live demos:** a demo link beside every product, and a link to its code
- **Project card:** pitch, target roles, launch date and countdown
- **Backup:** download all products as one file and load it on another device

On the first visit an example product is shown. Its content is a plan, not a result.

## Product decisions

| Decision | Reason | Cost |
| --- | --- | --- |
| Data stays in the browser | No account and no server, so nobody's plans leave their device | No automatic sync; moving devices needs a backup file |
| Loading a backup adds products and never overwrites | Losing notes is worse than having a duplicate | Duplicates have to be deleted by hand |
| Fixed phases, free steps | A beginner sees what comes next | Phases cannot be renamed yet |
| No framework | Three small files that load fast and need no build | More manual code for rendering |

## Not included yet

- Working on one product together from two devices
- An English interface
- Usage numbers: there is no tracking, so feedback has to come from conversations

## Run it

```bash
npm start      # then open http://localhost:8000
npm test       # data layer and translations
```

There is nothing to install. `npm start` uses Python 3, the tests need Node 20 or newer.

## Structure

| File | Content |
| --- | --- |
| `js/store.js` | Loading, checking, adding, deleting and merging products |
| `js/content.js` | Texts in both languages, phases, example product |
| `js/app.js` | The page |
| `netlify.toml` | Hosting and security headers |

The fonts Inter and Space Grotesk are included under the SIL Open Font License, see `fonts/`.
