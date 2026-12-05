# L'Italia dei dialetti – Radar QN (versione 2, già «L'Italia in una parola»)

Interattivo di giornalismo visuale sui dialetti e le lingue d'Italia, in due sezioni: **Le lingue** (aree dei dialetti per comune secondo la classificazione di Pellegrini, con esempi di varietà e isoglosse indicative; lingue di Glottolog; gorgia toscana) e **Oggi** (uso del dialetto, dati Istat). In apertura la ricerca del proprio comune, con carta d'identità linguistica esportabile (area linguistica e dati regionali).

Le sezioni «Le parole» e «La storia» sono state tolte dall'interattivo il 5 dicembre 2026, su richiesta della redazione: il codice, i dati (`data/atlanti/`, `data/storia.json`) e le tavole di stampa (`stampa/parola-*.svg`, `stampa/linea-del-tempo.svg`) restano nella cartella per un eventuale riuso.

**Questa cartella è la versione pubblicabile.** Usa solo fonti utilizzabili commercialmente o a condizioni documentate (registro in `registro/`). I dati AIS, reloaded (licenza non commerciale) sono nella cartella `riservato/`, che **non va pubblicata** e non viene letta dalla versione pubblicabile.

## Contenuto
| Percorso | Cosa contiene |
|---|---|
| `index.html`, `css/`, `js/`, `assets/`, `lib/`, `fonts/` | applicazione web (HTML, CSS, JavaScript, D3 7.9.0, font OFL ospitati in locale) |
| `data/` | dati elaborati letti dall'interattivo (JSON, GeoJSON, CSV) |
| `scripts/` | acquisizione ed elaborazione riproducibili, audit, grafici per la carta, HTML autonomo |
| `sorgenti/wikimedia/aree-per-comune.txt` | gruppo linguistico di ogni comune ricavato dalla carta Wikimedia «Linguistic map of Italy» (CC BY-SA 4.0); `scripts/build_aree.py` ne costruisce `data/lingue/aree.geojson` (CC BY-SA 4.0) |
| `sorgenti/manzini-savoia/estratto.txt` | estratto del corpus Manzini & Savoia (Zenodo, CC BY 4.0) da cui `scripts/build_ms.py` costruisce le parole nazionali |
| `stampa/` | 17 SVG A3 per «La geografia delle parole», modificabili in Illustrator |
| `registro/` | registro delle fonti e delle licenze (`fonti.md`, `fonti.json`, `fonti.csv`) |
| `docs/` | nota metodologica, verifiche, test, criticità, autorizzazioni, modifiche rispetto alla versione 1 |
| `dist/Italia in una parola - revisione.html` | versione autonoma in un solo file, per la revisione |
| `riservato/` | **NON PUBBLICARE**: dati AIS, versione e HTML autonomo riservati, grafici AIS della versione 1 |

## Pubblicare
**GitHub Pages**: creare la repository, copiare tutto **tranne** `riservato/` e `dist/`, push su `main`, *Settings → Pages → Deploy from a branch → main / root*. Aggiungere `riservato/` al file `.gitignore` (già presente).
**Server statico**: copiare gli stessi file; servire `.json`, `.geojson`, `.csv`, `.woff`. Non serve un backend. Per provare in locale: `python3 -m http.server`.
**CMS QN**: iframe `width="100%"`, altezza iniziale 1700 (desktop) e lo script di `assets/embed.min.js` con l'origine GitHub Pages al posto di `ACCOUNT`. L'altezza si adatta da sola; testata senza cicli di ridimensionamento.
**Link profondi**: `#parole--w-bambini`, `#parole--w-lumaca`, `#lingue--v-gorgia`, `#oggi--x-fam-dia`, `--c-si-siena` per un comune.

## Aggiornare
- **Nuova parola dell'ALT**: aggiungere il concetto in `WORDS` ed `ETIMO` in `scripts/build_alt.py`, poi `python3 scripts/build_alt.py <lexibank-alt> data`
- **Nuovo atlante**: creare `data/atlanti/<id>/` con `atlante.json` (metadati e licenza), `localita.json` (`id, p, n, lat, lon`), `parole.json` (indice) e `parole/<slug>.json` (`tipi`, `punti` oppure `periodi`), poi caricarlo in `js/app.js` con `loadAtlas`. Prima registrarne la licenza in `scripts/registro.py`
- **Nuova parola nazionale (Manzini–Savoia)**: estrarre le forme allineate alla glossa dal CSV Zenodo (vedi intestazione di `sorgenti/manzini-savoia/estratto.txt`), aggiungere la parola e le regole dei tipi in `PAROLE` di `scripts/build_ms.py`, poi `python3 scripts/build_ms.py`; il controllo delle regole è in `docs/classificazione-manzini-savoia.md`
- **Dopo ogni modifica di `index.html`**: `python3 scripts/sync_riservato.py` per riallineare la versione riservata
- **Storia** (tolta dall’interattivo il 5 dicembre 2026; dati e tavola di stampa conservati): le tappe sono in `data/storia.json` (`testo`, `fonti`, facoltativi `mappa` = `luoghi` | `antiche` | `choro`, `documento`, `grafico` con un CSV di `data/istat/`); ogni fonte va prima nel registro
- **Nuova rilevazione Istat**: aggiungere il CSV in `data/istat/` (separatore `;`, virgola decimale) e il grafico in `renderOggi`
- Dopo ogni modifica: `python3 scripts/registro.py`, `python3 scripts/audit.py <lexibank-alt> <glottolog-cldf>`, `python3 scripts/build_standalone.py pubblicabile "dist/Italia in una parola - revisione.html"`, `python3 scripts/build_stampa.py`

## Fonti dati (copie usate)
Corpus Manzini & Savoia, Zenodo 10.5281/zenodo.14803999 v1.0 · Istat, «Il lungo cammino dell’istruzione», file «Dati e figure» · `git clone https://github.com/lexibank/alt` (commit 5041f10) · `https://github.com/glottolog/glottolog-cldf` (v5.4, commit 84977fc) · `https://github.com/nvkelso/natural-earth-vector` · `https://github.com/openpolis/geojson-italy` · tavole Istat 2015 e 2024 (URL nel registro)

Elaborazione Radar – QN. Codice: da definire con la redazione. Dati: secondo le licenze delle fonti (registro).
