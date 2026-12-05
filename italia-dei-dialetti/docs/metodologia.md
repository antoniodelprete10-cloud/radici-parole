# Come abbiamo fatto questa pagina

Testo della nota metodologica dell'interattivo «L'Italia dei dialetti» (dicembre 2026). La stessa nota si apre dal piede della pagina.

## Che cosa mostra
Due cose diverse, che vanno lette separatamente. **Le lingue** è una carta delle grandi aree dialettali italiane: dice quale famiglia di dialetti si parla in un territorio, non come si parla in un singolo paese. **Oggi** raccoglie i dati Istat su quanto si usa il dialetto, regione per regione.

## La carta delle aree
La carta è ricavata da «Linguistic map of Italy», una carta di sintesi pubblicata su Wikimedia Commons (autori Mikima, Susana Freixeiro e altri) con licenza CC BY-SA 4.0, che segue la classificazione dei dialetti italiani di Giovan Battista Pellegrini (1977). Non è la carta originale di Pellegrini, che è un'opera protetta e non abbiamo riprodotto.

Abbiamo riportato la carta di Commons sui confini comunali Istat: a ogni comune è assegnata l'area che ne copre la maggior parte del territorio (7.894 comuni su 7.896; per i due restanti la carta non indica un'area). Le zone tratteggiate sono quelle che la carta segna come transizione tra due aree; in grigio i comuni delle minoranze linguistiche storiche. Il risultato è uno schema: nella realtà i dialetti cambiano gradualmente da un paese all'altro e i confini netti non esistono.

La carta delle aree e i dati per comune che ne derivano (`data/lingue/aree.geojson`, `data/lingue/aree-comuni.json`) sono un'elaborazione Radar – QN e si possono riusare alle stesse condizioni della carta di partenza (CC BY-SA 4.0, citando gli autori).

## Esempi e linee
I nomi delle varietà (veneziano, fiorentino, napoletano…) sono messi nel comune che dà loro il nome; i nomi regionali (piemontese, siciliano, salentino…) al centro dei comuni dell'area in quella regione o provincia. Sono indicazioni di lettura, non punti di rilevazione.

Le quattro linee tratteggiate (Massa–Senigallia, Roma–Ancona, Taranto–Brindisi, Diamante–Cassano) indicano i fasci di isoglosse, cioè le zone dove passano insieme molti confini linguistici. Le abbiamo disegnate come segmenti tra i due comuni che danno loro il nome: il tracciato reale è più irregolare e non è disponibile con una licenza che ne permetta la pubblicazione.

## La scheda del comune
Cercando un comune si vede l'area a cui appartiene secondo la carta e i dati Istat della sua regione. L'Istat non pubblica dati sul dialetto per singolo comune: le percentuali sono sempre regionali.

## I dati di oggi
Vengono dalle indagini campionarie Istat sull'uso della lingua italiana, dei dialetti e delle lingue straniere (2015 e 2024) e da «I cittadini e il tempo libero» (2024). Riguardano le persone di 6 anni e più e misurano l'uso dichiarato dagli intervistati: un calo dell'uso del dialetto non vuol dire che una varietà sia scomparsa. Le differenze piccole tra regioni o tra anni possono rientrare nell'errore campionario. Le lingue di minoranza tutelate sono quelle della legge 482 del 1999.

## Che cosa non c'è
Non ci sono registrazioni audio né voci sintetiche: non abbiamo trovato registrazioni dialettali con una licenza compatibile con l'uso editoriale. I testi della pagina non sono stati rivisti da un dialettologo.

## Fonti e licenze
| Fonte | Che cosa usiamo | Licenza |
|---|---|---|
| «Linguistic map of Italy», Wikimedia Commons (Mikima, Susana Freixeiro e altri) | aree dialettali | CC BY-SA 4.0 |
| Istat, «L'uso della lingua italiana, dei dialetti e delle lingue straniere», 2024 e 2015 | uso del dialetto per regione, età, contesto | CC BY 4.0 |
| Istat, «I cittadini e il tempo libero», 2024 | contesti d'uso | CC BY 4.0 |
| Istat via Openpolis, geojson-italy | confini di regioni e comuni, coordinate dei comuni | CC BY 4.0 |
| Legge 15 dicembre 1999, n. 482 | elenco delle minoranze tutelate | testo normativo, non protetto |
| Natural Earth | confini degli Stati, laghi | pubblico dominio |
| Newsreader, Libre Franklin | caratteri | SIL Open Font License 1.1 |
| D3.js 7.9 | codice della mappa | ISC |

Il registro completo del progetto (comprese le fonti valutate e non usate) è in `registro/`.
