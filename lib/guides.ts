export type GuideLocale = "it" | "en"
type GuideText = { title: string; metaTitle?: string; cta?: string; description: string; category: string; answer: string; sections: { title: string; paragraphs: string[]; image?: { src: string; alt: string; caption: string }; link?: { path: string; label: string } }[]; imageAlt: string }
export type Guide = { slug: string; published: string; image: string; imageCredit?: string; sourceLinks: { label: string; url: string }[]; relatedPath: string; relatedLabel: string; it: GuideText; en: GuideText }

// Only reviewed, approved articles belong here. Dates describe editorial changes,
// not page views or deployments. No scheduler or database reads are required.
export const guides: Guide[] = [
{
  "slug": "magnum-saber-sonic-saber-ritorno-2027",
  "published": "2027-01-01",
  "image": "/guide/images/magnum-saber-sonic-saber-ritorno-2027.webp",
  "imageCredit": "TrackDash",
  "relatedPath": "/catalog/magnum-saber",
  "relatedLabel": "Magnum Saber",
  "sourceLinks": [
    {
      "label": "Tamiya · Magnum Saber #19401",
      "url": "https://www.tamiya.com/japan/products/19401/index.html"
    },
    {
      "label": "Tamiya · Sonic Saber #19402",
      "url": "https://www.tamiya.com/japan/products/19402/index.html"
    }
  ],
  "it": {
    "title": "Magnum Saber e Sonic Saber tornano nel 2027",
    "metaTitle": "Magnum Saber e Sonic Saber tornano ad aprile 2027 | TrackDash",
    "description": "Tamiya annuncia il ritorno di Magnum Saber #19401 e Sonic Saber #19402. Scopri data, prezzo giapponese e cosa controllare sulle scatole.",
    "category": "Mini 4WD · Nuove uscite",
    "imageAlt": "Illustrazione TrackDash di Magnum Saber e Sonic Saber affiancate in pista",
    "cta": "Confronta le edizioni Magnum Saber",
    "answer": "Se hai sempre voluto rimontare una delle Saber, tieni d’occhio aprile. Tamiya ha annunciato per aprile 2027 in Giappone il ritorno della Magnum Saber #19401 e della Sonic Saber #19402, due Fully Cowled Mini 4WD uscite per la prima volta nel settembre 1994. Il prezzo ufficiale giapponese è 1.320 yen a kit. Le schede Tamiya riportano il mese di lancio in Giappone. La data italiana è da confermare.",
    "sections": [
      {
        "title": "Cosa trovi nei due kit",
        "paragraphs": [
          "Entrambe sono in scala 1:32, usano il telaio Super 1 e permettono di scegliere tra due rapporti di trasmissione durante il montaggio. Sulla Magnum spiccano i cerchi verde fluorescente e le gomme slick strette. La Sonic si riconosce dai cerchi gialli e dall’ala posteriore più verticale. Se vuoi farle girare, tieni pronto un motore e due pile AA per ciascun kit. Tamiya li indica come acquisti separati."
        ]
      },
      {
        "title": "Come distinguere gli esemplari negli annunci",
        "paragraphs": [
          "I codici 19401 e 19402 identificano anche edizioni precedenti. TrackDash, per esempio, distingue la Magnum originale del 1994 dalla ristampa del 2015, entrambe con codice 19401. Se cerchi un’edizione precisa, chiedi una foto nitida della confezione e confrontala con la scheda della release su TrackDash. Se la tiratura resta incerta, chiedi al venditore quando l’ha acquistata e usa prezzi di esemplari verificati della stessa edizione per il confronto."
        ],
        "link": {
          "path": "/catalog/sonic-saber",
          "label": "Esplora la famiglia Sonic Saber"
        }
      }
    ]
  },
  "en": {
    "title": "Magnum Saber and Sonic Saber return in 2027",
    "metaTitle": "Magnum Saber and Sonic Saber Return in April 2027 | TrackDash",
    "description": "Tamiya is bringing back Magnum Saber #19401 and Sonic Saber #19402. Check the date, Japanese price and how to identify earlier editions.",
    "category": "Mini 4WD · New releases",
    "imageAlt": "TrackDash illustration of Magnum Saber and Sonic Saber side by side on a Mini 4WD track",
    "cta": "Compare Magnum Saber editions",
    "answer": "If you’ve ever wanted to build a Saber again, keep an eye on April. Tamiya has announced an April 2027 Japanese release for Magnum Saber #19401 and Sonic Saber #19402, two Fully Cowled Mini 4WD kits first released in September 1994. The official Japanese price is ¥1,320 per kit. Tamiya’s pages list the Japanese release month. An Italian date is still to be confirmed.",
    "sections": [
      {
        "title": "What comes in the kits?",
        "paragraphs": [
          "Both are 1:32 scale, use the Super 1 chassis and offer a choice of two gear ratios during assembly. Magnum has fluorescent green wheels and narrow slick tyres. Sonic has yellow wheels and a more upright rear wing. If you plan to run them, set aside a motor and two AA batteries for each kit. Tamiya lists these as separate purchases."
        ]
      },
      {
        "title": "How to identify an edition in a listing",
        "paragraphs": [
          "Earlier editions also carry item numbers 19401 and 19402. TrackDash, for instance, separates the original 1994 Magnum and its 2015 reissue, both numbered 19401. If you’re after a particular edition, ask for a clear box photo and compare it with the release page on TrackDash. If the production run is unclear, ask when the seller bought it and compare prices for verified examples of the same edition."
        ],
        "link": {
          "path": "/catalog/sonic-saber",
          "label": "Explore the Sonic Saber family"
        }
      }
    ]
  }
},
{
  "slug": "neo-vqs-advanced-pack-18106",
  "published": "2026-12-27",
  "image": "/guide/images/neo-vqs-advanced-pack-18106.webp",
  "imageCredit": "TrackDash",
  "relatedPath": "/catalog/neo-vqs/releases/18106-neo-vqs-advanced-pack-2026",
  "relatedLabel": "Neo-VQS Advanced Pack #18106",
  "sourceLinks": [
    {
      "label": "Tamiya · #18106",
      "url": "https://www.tamiya.com/japan/products/18106/index.html"
    },
    {
      "label": "Tamiya · #95598",
      "url": "https://www.tamiya.com/japan/products/95598/index.html"
    }
  ],
  "it": {
    "title": "Tamiya Neo-VQS Advanced Pack #18106: la Neo-VQS torna in pista",
    "metaTitle": "Tamiya Neo-VQS Advanced Pack #18106: uscita e dettagli",
    "description": "La Neo-VQS Advanced Pack #18106 è uscita in Giappone a dicembre 2026. Scopri cosa trovi nella scatola e quale codice cercare negli annunci.",
    "category": "Mini 4WD · Nuove uscite",
    "imageAlt": "Immagine illustrativa della Neo-VQS Advanced Pack con carrozzeria fumé e dettagli gialli",
    "cta": "Scopri la Neo-VQS Advanced Pack #18106 su TrackDash",
    "answer": "Carrozzeria fumé, telaio VZ nero e giallo trasparente e motore Light-Dash già nella scatola. Tamiya ha riportato in catalogo la Neo-VQS Advanced Pack con il codice #18106, uscita in Giappone intorno al 19 dicembre 2026. Se ti piace montare la tua Mini 4WD e poi provare come cambia in pista, è proprio il tipo di kit che viene voglia di aprire appena arriva.",
    "sections": [
      {
        "title": "Cosa trovi nella scatola?",
        "paragraphs": [
          "Il Light-Dash è solo l’inizio. Tamiya include anche un supporto anteriore largo in FRP e un supporto per il freno posteriore. Dopo aver montato la Mini, hai già qualcosa con cui sperimentare, dalla disposizione dei rulli davanti alla regolazione del freno dietro."
        ]
      },
      {
        "title": "La cerchi online? Occhio al codice",
        "paragraphs": [
          "Tamiya ha già usato il nome Neo-VQS Advanced Pack per il kit #95598, con una dotazione molto simile. Se vuoi l’uscita di dicembre, cerca Tamiya 18106 e controlla che lo stesso numero compaia sulla scatola. Il prezzo ufficiale giapponese è 3.300 yen. Per valutare un’offerta dall’Italia, controlla il totale con la spedizione."
        ]
      }
    ]
  },
  "en": {
    "title": "Tamiya Neo-VQS Advanced Pack #18106: back on track",
    "metaTitle": "Tamiya Neo-VQS Advanced Pack #18106: Release and Kit Details",
    "description": "The Neo-VQS Advanced Pack #18106 arrived in Japan in December 2026. See what comes in the box and which item number to look for.",
    "category": "Mini 4WD · New releases",
    "imageAlt": "Illustration of the Neo-VQS Advanced Pack with a smoke-coloured body and yellow accents",
    "cta": "See the Neo-VQS Advanced Pack #18106 on TrackDash",
    "answer": "A smoke-coloured body, a black and clear-yellow VZ chassis and a Light-Dash motor in the box. Tamiya brought back the Neo-VQS Advanced Pack as item #18106, which arrived in Japan around 19 December 2026. If you like building a Mini 4WD and seeing what your setup changes on the track, this is a kit you’ll want to open as soon as it arrives.",
    "sections": [
      {
        "title": "What comes in the box?",
        "paragraphs": [
          "The Light-Dash is just the start. Tamiya also includes a wide FRP front stay and a rear brake stay. Once the car is built, you can start experimenting with front roller placement and rear brake setup."
        ]
      },
      {
        "title": "Shopping online? Check the item number",
        "paragraphs": [
          "Tamiya previously used the Neo-VQS Advanced Pack name for item #95598, which has very similar contents. For the December release, search for Tamiya 18106 and check that the box carries that number. The official Japanese price is ¥3,300. To assess a local offer, compare the total after shipping."
        ]
      }
    ]
  }
},
{
  "slug": "quanto-vale-mini-4wd-sigillata",
  "published": "2026-12-19",
  "image": "/guide/images/quanto-vale-mini-4wd-sigillata.webp",
  "imageCredit": "TrackDash",
  "relatedPath": "/catalog",
  "relatedLabel": "Mini 4WD",
  "sourceLinks": [
    {
      "label": "Tamiya · #18069",
      "url": "https://www.tamiya.com/english/products/18069/index.html"
    },
    {
      "label": "TrackDash · Dash-1 Emperor Premium",
      "url": "https://trackdash.it/catalog/dash-1-emperor/releases/18069-dash-1-emperor-premium"
    }
  ],
  "it": {
    "title": "Quanto vale una Mini 4WD sigillata? Come capire se il prezzo è giusto",
    "metaTitle": "Quanto vale una Mini 4WD sigillata? | TrackDash",
    "description": "Hai trovato una Mini 4WD online? Impara a leggere il codice sulla scatola, verificare se il kit è sigillato e confrontare il prezzo su TrackDash.",
    "category": "Mini 4WD",
    "answer": "Hai trovato una Mini 4WD online e vuoi capire se il prezzo è giusto? Parti dalle foto dell’annuncio. Individua l’edizione, verifica lo stato della scatola e poi confronta il prezzo con quello di altri kit uguali.",
    "sections": [
      {
        "title": "Parti dalle foto della scatola",
        "paragraphs": [
          "Guarda le foto dell’annuncio e cerca sul lato della scatola la scritta ITEM seguita da cinque cifre. Se il codice non si legge, chiedilo al venditore nella chat dell’annuncio.",
          "Con il codice ITEM puoi trovare il kit nel catalogo TrackDash. Se nella foto si leggono le cifre sotto il codice a barre, puoi digitarle nello Scanner. Se hai la scatola davanti, inquadra direttamente il codice a barre con la fotocamera. Se trovi più edizioni, confronta la grafica della confezione con le foto del catalogo."
        ],
        "link": {
          "path": "/find",
          "label": "Scopri lo Scanner TrackDash"
        },
        "image": {
          "src": "/racing-studio/scanner.webp",
          "alt": "Un telefono inquadra il codice a barre sulla scatola di una Mini 4WD",
          "caption": "Lo Scanner legge il codice a barre della scatola per cercare il kit nel catalogo TrackDash."
        }
      },
      {
        "title": "La scatola è ancora chiusa?",
        "paragraphs": [
          "Se nell’annuncio c’è scritto solo “nuovo”, chiedi al venditore se la scatola è mai stata aperta. Se sì, basta chiedere se il kit è completo e ancora da montare."
        ]
      },
      {
        "title": "Non sai quanto può valere? Controlla la quotazione su TrackDash",
        "paragraphs": [
          "Apri su TrackDash la scheda della stessa edizione che hai trovato in vendita. Se c’è un Riferimento mercato, trovi la nostra stima e il numero di vendite concluse su cui si basa. Con i Prezzi negli annunci puoi vedere quanto chiedono gli altri venditori e capire se l’offerta è in linea."
        ]
      }
    ],
    "imageAlt": "Componenti imbustati di un kit Mini 4WD accanto alla confezione"
  },
  "en": {
    "title": "What is a sealed Mini 4WD kit worth? How to judge the asking price",
    "metaTitle": "What Is a Sealed Mini 4WD Kit Worth? | TrackDash",
    "description": "Found a Mini 4WD online? Learn to read the item number, check whether the kit is sealed and compare prices on TrackDash.",
    "category": "Mini 4WD",
    "answer": "Found a Mini 4WD online and wondering whether the price is fair? Start with the listing photos. Identify the edition, check the condition of the box and compare prices for matching kits.",
    "sections": [
      {
        "title": "Start with the box photos",
        "paragraphs": [
          "Look through the listing photos for ITEM followed by five digits on the side of the box. If the number is hard to read, ask the seller for it through the listing chat.",
          "Use the ITEM number to find the kit in the TrackDash catalogue. If you can read the digits below the barcode in the listing photo, type them into Scanner. If you have the box in front of you, scan the barcode with your camera. If you find several editions, compare the artwork with the catalogue photos."
        ],
        "link": {
          "path": "/find",
          "label": "Explore TrackDash Scanner"
        },
        "image": {
          "src": "/racing-studio/scanner.webp",
          "alt": "A phone scans the barcode on a Mini 4WD box",
          "caption": "Scanner reads the barcode on the box to look up the kit in the TrackDash catalogue."
        }
      },
      {
        "title": "Is the box still closed?",
        "paragraphs": [
          "If the listing just says “new”, ask the seller whether the box has ever been opened. If it has, ask whether the kit is complete and unbuilt."
        ]
      },
      {
        "title": "Not sure what it’s worth? Check the market value on TrackDash",
        "paragraphs": [
          "Open the TrackDash page for the same edition you found for sale. If there is a market reference, you’ll see our estimate and how many completed sales it is based on. Listing prices show what other sellers are asking, so you can judge how the offer compares."
        ]
      }
    ],
    "imageAlt": "Bagged Mini 4WD kit components beside their box"
  }
},
{
  "slug": "come-trackdash-stima-valore-mini-4wd",
  "published": "2026-12-19",
  "image": "/guide/images/come-trackdash-stima-valore-mini-4wd.webp",
  "imageCredit": "TrackDash",
  "relatedPath": "/catalog/dash-1-emperor/releases/18069-dash-1-emperor-premium",
  "relatedLabel": "Dash-1 Emperor Premium",
  "sourceLinks": [
    {
      "label": "Tamiya · #18069",
      "url": "https://www.tamiya.com/english/products/18069/index.html"
    },
    {
      "label": "TrackDash · Dash-1 Emperor Premium",
      "url": "https://trackdash.it/catalog/dash-1-emperor/releases/18069-dash-1-emperor-premium"
    }
  ],
  "it": {
    "title": "Come fa TrackDash a stimare il valore di una Mini 4WD?",
    "metaTitle": "Come TrackDash stima il valore delle Mini 4WD | TrackDash",
    "cta": "Apri la scheda e confronta i prezzi",
    "description": "Da dove arrivano i prezzi Mini 4WD su TrackDash? Scopri come leggere Riferimento mercato, Prezzi negli annunci e offerte dei negozi.",
    "category": "Mini 4WD",
    "answer": "Quando apri una release, puoi trovare due cifre diverse. Il Riferimento mercato riassume le evidenze di vendita quando permettono di formulare una stima. I Prezzi negli annunci indicano quanto chiedono i venditori negli annunci attivi osservati.",
    "sections": [
      {
        "title": "Da dove arrivano i dati",
        "paragraphs": [
          "TrackDash monitora le vendite concluse, gli annunci attivi e le offerte dei negozi. Il primo controllo riguarda la release: il nome del modello è spesso condiviso da più edizioni. Il codice Tamiya e i dettagli della versione aiutano ad associare ciascun dato al kit giusto. Per gli acquisti in negozio conta anche la disponibilità effettiva del prodotto."
        ]
      },
      {
        "title": "Come si leggono le due cifre",
        "image": {
          "src": "/guide/images/dash-1-emperor-prezzi-it.webp",
          "alt": "Dash-1 Emperor Premium con Riferimento mercato e Prezzi negli annunci",
          "caption": "Dati della scheda TrackDash consultati il 19 dicembre 2026. Foto prodotto Tamiya."
        },
        "paragraphs": [
          "Prendiamo la Dash-1 Emperor Premium #18069. Nella verifica del 19 dicembre 2026, la scheda mostrava un Riferimento mercato di circa 16,85 € basato su 53 vendite concluse e Prezzi negli annunci di 24,35 €, spedizione esclusa. Le cifre possono cambiare con i nuovi dati. Se le vendite comparabili sono poche, la scheda può mostrare i prezzi negli annunci in attesa di evidenze sufficienti per una stima.",
          "Parti dalle 53 vendite osservate. I 16,85 € riassumono le vendite attribuite a questa release. Tieni d’occhio il numero di vendite quando confronti due stime.",
          "Poi guarda gli annunci. I 24,35 € rappresentano il valore centrale delle richieste di 10 venditori, con spedizione esclusa. Se stai valutando un acquisto, controlla il totale dell’offerta che hai davanti e da dove parte il pacco.",
          "Se trovi solo gli annunci, puoi comunque confrontare le richieste disponibili. Il riferimento basato sulle vendite diventa disponibile quando ci sono evidenze sufficienti."
        ]
      }
    ],
    "imageAlt": "Una Mini 4WD con due schede di mercato sullo sfondo"
  },
  "en": {
    "title": "How does TrackDash estimate the value of a Mini 4WD kit?",
    "metaTitle": "How TrackDash Estimates Mini 4WD Values | TrackDash",
    "cta": "Open the release and compare prices",
    "description": "See where TrackDash gets Mini 4WD prices and how to read market estimates, active listing prices and shop offers.",
    "category": "Mini 4WD",
    "answer": "A release page can show two different figures. The market reference summarises sales evidence when there is enough to estimate a value. Listing prices show what sellers are asking in the active listings TrackDash has observed.",
    "sections": [
      {
        "title": "Where the data comes from",
        "paragraphs": [
          "TrackDash monitors completed sales, active listings and retailer offers. It starts by identifying the release, since several editions can share the same model name. The Tamiya item number and edition details help match each price to the right kit. For retailer offers, stock availability also matters."
        ]
      },
      {
        "title": "How to read the two figures",
        "image": {
          "src": "/guide/images/dash-1-emperor-prezzi-en.webp",
          "alt": "Dash-1 Emperor Premium with market reference and listing prices",
          "caption": "TrackDash release data checked on 19 December 2026. Tamiya product photo."
        },
        "paragraphs": [
          "Take the Dash-1 Emperor Premium #18069. On 19 December 2026, the release page showed a market reference of about €16.85 based on 53 completed sales, alongside a listing price of €24.35, excluding shipping. These figures can change as new evidence comes in. When comparable sales are scarce, the page may show listing prices while more sales evidence is collected.",
          "Start with the 53 observed sales. The €16.85 figure summarises tracked sales matched to this release. Check the sales count when comparing two estimates.",
          "Then check the listings. The €24.35 figure is the middle asking price across 10 sellers, before shipping. When considering an offer, check the full cost and where the order ships from.",
          "If only listing prices are available, you can still compare current asking prices. TrackDash can provide a sales-based reference once there is enough evidence."
        ]
      }
    ],
    "imageAlt": "Mini 4WD with two market cards in the background"
  }
},
{
  "slug": "mini-4wd-codice-item-telaio",
  "published": "2026-12-16",
  "image": "/guide/images/mini-4wd-codice-item-telaio.svg",
  "imageCredit": "TrackDash",
  "relatedPath": "/catalog",
  "relatedLabel": "Mini 4WD",
  "sourceLinks": [
    {
      "url": "https://www.tamiya.com/japan/products/18107/index.html",
      "label": "Tamiya · #18107"
    },
    {
      "url": "https://www.tamiya.com/japan/products/18630/index.html",
      "label": "Tamiya · #18630"
    }
  ],
  "it": {
    "title": "Come riconoscere una Mini 4WD Tamiya dal codice e dal telaio",
    "category": "Mini 4WD",
    "description": "Dove leggere il codice ITEM, cosa fotografare senza scatola e come distinguere cinque Mini 4WD, dalla Hornet Jr. alla Shooting Star.",
    "imageAlt": "Due codici della Shooting Star a confronto, #18019 Type 3 e #18630 MS",
    "answer": "Hai trovato una Shooting Star a 20 euro e vuoi capire se è quella del 1989? Chiedi due foto, una del lato corto della scatola e una del fondo della macchina. Se leggi ITEM 18630 e vedi un motore centrale, stai guardando la versione PRO con telaio MS.",
    "sections": [
      {
        "title": "Dove si trova il codice ITEM?",
        "paragraphs": [
          "Gira la scatola e cerca la dicitura ITEM seguita da cinque cifre, di solito su un lato vicino al nome del kit. Copia tutte le cifre. Il numero lungo sotto il codice a barre è un altro identificativo. Anche il 3 di Dash-3 indica il numero del modello della serie, non il codice del kit."
        ]
      },
      {
        "title": "Se hai soltanto la macchina",
        "paragraphs": [
          "Appoggiala capovolta su un panno e fotografa il fondo. Cerca una sigla stampata nella plastica. Se manca o è illeggibile, guarda dove si trova il motore e confronta la forma del vano batterie e dei paraurti con le foto della scheda.",
          "Sulla Shooting Star PRO #18630 il motore è al centro e il telaio MS si divide in tre parti. La #18019 del 1989 usa un Type 3 con motore posteriore. Questa differenza si vede anche se gli adesivi sono spariti."
        ]
      },
      {
        "title": "Stesso nome, codici diversi",
        "paragraphs": [
          "Hornet Jr. La #18002 monta il Type 1. Sulla nuova #18107 trovi il VZ. Se la scatola dice 18002 e sotto la macchina leggi VZ, chiedi se il proprietario ha sostituito il telaio.",
          "Burning Sun. Per la Dash-2 #18026 del 1990 cerca un Type 3. Se il venditore parla di motore anteriore, chiedi una foto del fondo prima di attribuirle quel codice."
        ]
      },
      {
        "title": "Quando anche il codice coincide",
        "paragraphs": [
          "Emperor. La Dash-1 #18012 del 1988 e la riedizione del 2007 condividono il codice e il tipo di telaio. Anche per l’Avante Jr. #18014 trovi il Type 2 sia sul modello storico sia sulla riedizione del 2024.",
          "Fotografa i lati della confezione, le istruzioni e le scritte stampate sulla plastica. Una data di copyright può riferirsi al disegno originale. Se mancano riscontri sulla tiratura, lascia l’anno da confermare."
        ]
      },
      {
        "title": "Quanto vale la tua Mini 4WD?",
        "paragraphs": [
          "Cerca il codice nel catalogo e apri la scheda che corrisponde al telaio. Confronta esemplari della stessa edizione e nelle stesse condizioni. Un annuncio da 20 euro per una PRO montata dice poco sul valore di una scatola sigillata del 1989. Per sapere quanto ha pagato un acquirente, controlla le vendite concluse."
        ]
      }
    ]
  },
  "en": {
    "title": "How to identify a Tamiya Mini 4WD by item number and chassis",
    "category": "Mini 4WD",
    "description": "Find the ITEM number, identify a loose car and compare five Tamiya Mini 4WD models, from the Hornet Jr. to the Shooting Star.",
    "imageAlt": "Shooting Star item numbers compared, #18019 Type 3 and #18630 MS",
    "answer": "Could a €20 Shooting Star be the 1989 kit? Ask for photos of the box end and the underside of the car. ITEM 18630 and a central motor point to the PRO edition with an MS chassis.",
    "sections": [
      {
        "title": "Where is the ITEM number?",
        "paragraphs": [
          "Check the side panels of the box near the kit name for ITEM followed by five digits. Copy all five. The longer number under the barcode is a separate identifier. The 3 in Dash-3 simply identifies the model in the series."
        ]
      },
      {
        "title": "Identifying a loose car",
        "paragraphs": [
          "Rest the car upside down on a cloth and look for a chassis marking moulded into the plastic. If it is illegible, compare the motor position, battery compartment and bumpers with reference photos.",
          "The #18630 Shooting Star PRO has a central motor and a three-piece MS chassis. The 1989 #18019 uses a rear-motor Type 3. You can tell these apart even with the stickers missing."
        ]
      },
      {
        "title": "Same name, different kits",
        "paragraphs": [
          "Hornet Jr. The #18002 uses a Type 1 and the new #18107 uses a VZ. If the box reads 18002 but the chassis says VZ, ask whether the owner swapped it.",
          "Burning Sun. Look for a Type 3 on the 1990 Dash-2 #18026. If the seller mentions a front motor, request an underside photo before assigning that number."
        ]
      },
      {
        "title": "What if the numbers match?",
        "paragraphs": [
          "The 1988 Dash-1 Emperor #18012 and the 2007 reissue share their item number and chassis type. Both the early Avante Jr. #18014 and its 2024 reissue use a Type 2.",
          "Photograph the box sides, instructions and moulded markings. A copyright date may refer to the original artwork. Leave the production year open if you cannot establish the production run."
        ]
      },
      {
        "title": "How much is it worth?",
        "paragraphs": [
          "Search the catalog for the number and match the chassis. Compare the same edition in similar condition. A €20 asking price for a built PRO tells you little about a sealed 1989 kit. Check completed sales to see what buyers actually paid."
        ]
      }
    ]
  }
},
{
  "slug": "brocken-gigant-godzilla-95731-black-premium-95512",
  "published": "2026-12-16",
  "image": "/guide/images/brocken-gigant-godzilla-95731-black-premium-95512.webp",
  "imageCredit": "TrackDash",
  "relatedPath": "/catalog/brocken-gigant",
  "relatedLabel": "Brocken Gigant",
  "sourceLinks": [
    {
      "url": "https://www.tamiya.com/japan/products/95731/index.html",
      "label": "Tamiya · #95731"
    },
    {
      "url": "https://www.tamiya.com/japan/products/95512/index.html",
      "label": "Tamiya · #95512"
    }
  ],
  "it": {
    "title": "Brocken Gigant Godzilla #95731 o Black Premium?",
    "description": "Due Mini 4WD nere su telaio FM-A. Ecco cosa guardare nella foto di un annuncio per riconoscere la Godzilla Minus Zero.",
    "answer": "La prima foto che chiederei al venditore è quella del fondo. La Brocken Gigant Godzilla Minus Zero #95731 ha il telaio nero. La Black Premium #95512 lo ha bianco. Se il modello è montato, controlla anche le ruote e il codice sulla scatola prima di identificarlo.",
    "category": "Mini 4WD",
    "imageAlt": "Illustrazione delle Brocken Gigant Godzilla #95731 e Black Premium #95512",
    "sections": [
      {
        "title": "Tre indizi per la Godzilla",
        "paragraphs": [
          "Nella configurazione di scatola la #95731 abbina cerchi a spirale verde fluorescente, gomme Super Hard a basso profilo e grafiche dedicate al film. Il rapporto di trasmissione è 3,5:1. Sulla Black Premium trovi invece cerchi argento scuro e pneumatici rossi. Entrambe hanno il motore anteriore.",
          "Su una Mini usata basta cambiare le ruote per rendere ingannevole una foto. Se la scatola riporta 95512 e i cerchi sono verdi, chiedi se il venditore ha conservato i componenti originali."
        ]
      },
      {
        "title": "Perché si leggono due date di uscita?",
        "paragraphs": [
          "Tamiya indica una vendita anticipata in Giappone dal 3 novembre 2026 nei cinema aderenti e nei Godzilla Store. La distribuzione generale era indicata per il 7 novembre circa. Le due date, da sole, non dimostrano l’esistenza di due varianti."
        ]
      },
      {
        "title": "Quanto vale un esemplare sigillato?",
        "paragraphs": [
          "Il listino giapponese al lancio era di 1.760 yen, imposte incluse. Per stimare il valore in euro cerca vendite concluse del codice 95731 in condizioni equivalenti. Se trovi solo offerte attive, annota il prezzo con la spedizione e tienilo separato da quanto è stato effettivamente pagato."
        ]
      }
    ]
  },
  "en": {
    "title": "Brocken Gigant Godzilla #95731 or Black Premium?",
    "description": "Two dark FM-A cars, two different kits. Here is how to spot the Godzilla Minus Zero edition in a listing.",
    "answer": "Ask for an underside photo first. The Godzilla Minus Zero #95731 has a black chassis. The Black Premium #95512 has a white one. On a built car, check the wheels and the box number before settling on an identification.",
    "category": "Mini 4WD",
    "imageAlt": "Illustration of the Brocken Gigant Godzilla #95731 and Black Premium #95512",
    "sections": [
      {
        "title": "Three clues to the Godzilla kit",
        "paragraphs": [
          "As supplied, #95731 pairs fluorescent green spiral wheels with low-profile Super Hard tyres and film graphics. Its gear ratio is 3.5:1. The Black Premium comes with dark silver wheels and red tyres. Both have a front motor.",
          "A wheel swap can make a used car look convincing in a single photo. If the box says 95512 but the wheels are green, ask whether the seller kept the original parts."
        ]
      },
      {
        "title": "Why are there two release dates?",
        "paragraphs": [
          "Tamiya lists early sales at participating Japanese cinemas and Godzilla Stores from 3 November 2026. General distribution was scheduled for around 7 November. Those two dates alone do not establish two separate editions."
        ]
      },
      {
        "title": "What is a sealed kit worth?",
        "paragraphs": [
          "The Japanese launch price was ¥1,760 including tax. For a value in euros, compare completed sales of sealed #95731 kits. If only active listings are available, record the asking price with shipping separately from verified sale prices."
        ]
      }
    ]
  }
},
{
  "slug": "tamiya-hornet-jr-vz-18107-uscita",
  "published": "2026-12-10",
  "image": "/guide/images/hornet-18107-racing.jpg",
  "imageCredit": "TrackDash",
  "relatedPath": "/catalog",
  "relatedLabel": "Mini 4WD",
  "sourceLinks": [
    {
      "label": "Tamiya Japan · Hornet Jr. #18107",
      "url": "https://www.tamiya.com/japan/products/18107/index.html"
    },
    {
      "label": "Tamiya Global · Hornet Jr. #18107",
      "url": "https://www.tamiya.com/english/products/18107/index.html"
    }
  ],
  "it": {
    "title": "Tamiya Hornet Jr. VZ #18107: quando esce e cosa include",
    "metaTitle": "Tamiya Hornet Jr. VZ #18107: uscita e kit | TrackDash",
    "description": "Scopri quando esce la Mini 4WD Tamiya Hornet Jr. #18107, cosa contiene il kit con telaio VZ e come riconoscere la versione giusta negli annunci.",
    "category": "Mini 4WD · Nuove uscite",
    "answer": "Tamiya indica il 12 dicembre 2026 circa per l’uscita giapponese della Hornet Jr. #18107. La nuova Mini 4WD riprende la carrozzeria del buggy radiocomandato Hornet del 1984 e la abbina al telaio VZ. Il codice da cercare è 18107.",
    "sections": [
      {
        "title": "Cosa trovi nella scatola?",
        "paragraphs": [
          "Il kit da montare include il motore, gli ingranaggi con rapporto 4,2:1 e gomme slick nere di grande diametro. Servono due pile AA, da acquistare a parte. La carrozzeria riprende il muso con i fari del buggy e include la figura del pilota."
        ]
      },
      {
        "title": "Cosa controllare se la cerchi in Italia",
        "paragraphs": [
          "1. Cerca Tamiya 18107 e controlla che nell’annuncio compaia il telaio VZ. Il nome Hornet, da solo, può portarti anche alla versione radiocomandata.",
          "2. Prima di prenotare, verifica che il negozio distingua tra preordine e disponibilità e riporti una data di spedizione per l’Italia. Il 12 dicembre è il riferimento pubblicato da Tamiya per il Giappone.",
          "3. Se confronti un’offerta d’importazione con una italiana, guarda il totale con spedizione ed eventuali costi d’importazione."
        ]
      }
    ],
    "imageAlt": "Illustrazione editoriale TrackDash di Hornet Jr. VZ #18107"
  },
  "en": {
    "title": "Tamiya Hornet Jr. VZ #18107: release date and kit contents",
    "metaTitle": "Tamiya Hornet Jr. VZ #18107: Release Date | TrackDash",
    "description": "Find the Tamiya Hornet Jr. #18107 launch date in Japan, see what comes in the VZ chassis Mini 4WD kit, and learn what to check in listings.",
    "category": "Mini 4WD · New releases",
    "answer": "Tamiya lists around December 12, 2026, for the Hornet Jr. #18107 launch in Japan. This Mini 4WD takes its styling from the 1984 Hornet R/C buggy and uses the VZ chassis. Search for item number 18107.",
    "sections": [
      {
        "title": "What comes in the box?",
        "paragraphs": [
          "The assembly kit includes a motor, 4.2:1 gearing and large-diameter black slick tires. You’ll need two AA batteries separately. The body brings over the buggy’s distinctive nose and lights, and the kit includes a driver figure."
        ]
      },
      {
        "title": "What to check before placing an order",
        "paragraphs": [
          "1. Search for Tamiya 18107 and check that the listing specifies the VZ chassis. Searching for Hornet alone may also bring up the R/C buggy.",
          "2. Check whether your retailer has stock or takes pre-orders, and ask when it expects to ship to your country. December 12 is Tamiya’s approximate date for Japan.",
          "3. If comparing import and domestic listings, include shipping and any import charges in the total."
        ]
      }
    ],
    "imageAlt": "TrackDash editorial illustration of Hornet Jr. VZ #18107"
  }
},
{
  "slug": "rapporti-mini-4wd-35-4",
  "published": "2026-12-01",
  "image": "https://www.tamiya.com/japan_contents/img/usr/item/1/15349/15349_1.jpg",
  "relatedPath": "/catalog",
  "relatedLabel": "Mini 4WD",
  "sourceLinks": [
    {
      "label": "Tamiya · Mini 4WD Setup Guide",
      "url": "https://www.tamiya.com/english/mini4wd/setupguide/setupguide.htm"
    },
    {
      "label": "Tamiya #15349 · 3.5:1",
      "url": "https://www.tamiya.com/english/products/15349/index.html"
    },
    {
      "label": "Tamiya #15355 · 4:1",
      "url": "https://www.tamiya.com/english/products/15355/index.html"
    }
  ],
  "it": {
    "title": "Rapporti Mini 4WD: cosa cambia tra 3,5:1 e 4:1?",
    "metaTitle": "Rapporti Mini 4WD: 3,5:1 o 4:1? | TrackDash",
    "description": "Scopri cosa cambia tra 3,5:1 e 4:1 su una Mini 4WD, come controllare gli ingranaggi compatibili e come confrontare i due rapporti in pista.",
    "category": "Ingranaggi e assetto",
    "imageAlt": "Set di ingranaggi Tamiya #15349 con rapporto 3,5:1",
    "answer": "A parità di giri del motore, il 3,5:1 fa girare più velocemente le ruote, mentre il 4:1 moltiplica maggiormente la coppia. Il numero indica quanti giri fa il motore per ogni giro delle ruote. A 14.000 giri/minuto del motore, la ruota gira a 4.000 giri/minuto con il 3,5:1 e a 3.500 con il 4:1. In pista contano anche il carico sul motore, le gomme e il tracciato.",
    "sections": [
      {
        "title": "Come scegliere il rapporto",
        "paragraphs": [
          "1. Controlla il telaio e parti dal rapporto del kit. Il manuale ti aiuta a identificare gli ingranaggi di serie e a riconoscere la combinazione corretta.",
          "2. Verifica il codice del set prima di comprarlo. Per esempio, Tamiya indica i set #15349 (3,5:1) e #15355 (4:1) per MA e MS. Per il #15349 specifica gomme di piccolo diametro.",
          "3. Prova un cambio alla volta. Tieni uguali motore, gomme e condizioni delle batterie. Sullo stesso tracciato annota i tempi dei giri completati e quante volte la macchina esce. Un rapporto che fa guadagnare sul rettilineo può costarti tempo quando devi riprendere velocità o affrontare un salto."
        ]
      }
    ]
  },
  "en": {
    "title": "Mini 4WD gear ratios: what changes between 3.5:1 and 4:1?",
    "metaTitle": "Mini 4WD gear ratios: 3.5:1 or 4:1? | TrackDash",
    "description": "Learn what changes between 3.5:1 and 4:1 Mini 4WD gears, how to check compatibility, and how to compare both ratios on the track.",
    "category": "Gears and setup",
    "imageAlt": "Tamiya #15349 gear set with a 3.5:1 ratio",
    "answer": "At the same motor speed, 3.5:1 spins the wheels faster, while 4:1 provides more torque multiplication. The ratio tells you how many times the motor turns for one wheel revolution. At 14,000 motor RPM, the wheels turn at 4,000 RPM with 3.5:1 or 3,500 RPM with 4:1. Actual track performance also depends on motor load, tires and course layout.",
    "sections": [
      {
        "title": "How to choose a ratio",
        "paragraphs": [
          "1. Identify the chassis and start with the kit gearing. The kit instructions help you identify the stock ratio and matched gears.",
          "2. Check the gear set number before buying. Tamiya lists #15349 (3.5:1) and #15355 (4:1) for the MA and MS chassis. It specifies small-diameter tires for #15349.",
          "3. Change one thing at a time. Keep the motor, tires and battery condition comparable. Record lap times and how often the car leaves the track. Time gained on a straight can be lost when the car has to build speed again or clear a jump."
        ]
      }
    ]
  }
},
{
  "slug": "gomme-mini-4wd-standard-hard-super-hard",
  "published": "2026-11-24",
  "image": "https://www.tamiya.com/japan_contents/img/usr/item/1/15542/15542_1.jpg",
  "relatedPath": "/catalog/mach-frame",
  "relatedLabel": "Mach Frame",
  "sourceLinks": [
    {
      "label": "Tamiya · Mini 4WD Setup Guide",
      "url": "https://www.tamiya.com/english/mini4wd/setupguide/setupguide.htm"
    },
    {
      "label": "Tamiya · Super Hard 26 mm e cerchi #15542",
      "url": "https://www.tamiya.com/english/products/15542/index.html"
    },
    {
      "label": "Tamiya · Hard 26 mm e cerchi #15545",
      "url": "https://www.tamiya.com/english/products/15545index.html"
    },
    {
      "label": "Tamiya · Mach Frame #18714",
      "url": "https://www.tamiya.com/english/products/18714/index.html"
    }
  ],
  "it": {
    "title": "Gomme Mini 4WD: standard, hard o super hard?",
    "description": "Scopri cosa cambia tra gomme standard, hard e super hard per Mini 4WD: aderenza, curve, salti e controlli prima di scegliere un nuovo set.",
    "category": "Gomme e assetto",
    "imageAlt": "Set Tamiya #15542: gomme super hard a basso profilo da 26 mm e cerchi rinforzati",
    "answer": "Parti dalle gomme del kit e scegli la mescola in base al comportamento in pista. Le hard e super hard offrono generalmente meno aderenza delle gomme standard più morbide: possono aiutare in curva, ma la scelta va verificata insieme a diametro, cerchi e assetto.",
    "sections": [
      {
        "title": "Cosa cambia tra standard, hard e super hard?",
        "paragraphs": [
          "Standard indica le gomme fornite in una determinata versione del kit, non una mescola unica per tutte le Mini 4WD. Alcune release includono già gomme super hard: è il caso della Mach Frame #18714. Controlla quindi le specifiche della tua release prima di comprare un ricambio.",
          "Hard e super hard identificano mescole più dure. Un esempio documentato è il set hard #15545, che Tamiya descrive come meno aderente delle gomme standard; il set super hard #15542 è proposto anche per limitare il rimbalzo dopo i salti."
        ]
      },
      {
        "title": "Perché meno aderenza può aiutare in curva?",
        "paragraphs": [
          "Nelle Mini 4WD i rulli guidano la macchina lungo le sponde. La guida Tamiya spiega che una gomma meno aderente può ridurre la perdita di velocità in curva. Il risultato dipende anche da larghezza e forma del pneumatico: la sola durezza non descrive tutto l’assetto."
        ]
      },
      {
        "title": "Le super hard risolvono i problemi nei salti?",
        "paragraphs": [
          "Possono essere una modifica da provare, non una soluzione universale. Nella scheda #15542 Tamiya associa queste gomme a un minore rimbalzo, ma per una macchina che esce dopo un salto vanno osservati anche velocità d’ingresso, freni e mass damper. Il consiglio pratico è capire prima in quale punto perde stabilità."
        ]
      },
      {
        "title": "Cosa controllare prima di acquistare?",
        "paragraphs": [
          "Verifica il codice del set, il diametro esterno, la misura e il profilo del cerchio, lo spazio sotto la carrozzeria e la compatibilità dichiarata per il telaio. Due gomme dello stesso colore possono avere specifiche diverse. Per alcuni abbinamenti Tamiya segnala la necessità di modifiche: leggi le istruzioni del componente esatto."
        ]
      },
      {
        "title": "Come fare una prova utile?",
        "paragraphs": [
          "Metodo pratico TrackDash: annota il set iniziale, prova più giri e cambia una sola variabile. Tieni confrontabili batterie e condizioni della pista, quindi confronta tempi e giri completati. Scegli il set che funziona sul tuo percorso, rispettando il regolamento dell’evento."
        ]
      }
    ]
  },
  "en": {
    "title": "Mini 4WD tires: standard, hard or super hard?",
    "description": "Compare standard, hard and super hard Mini 4WD tires: grip, cornering, jumps and the compatibility checks to make before choosing a new set.",
    "category": "Tires and setup",
    "imageAlt": "Tamiya #15542 set: 26 mm super hard low-profile tires and reinforced wheels",
    "answer": "Start with the kit tires and choose a compound based on track behavior. Hard and super hard tires generally provide less grip than softer standard tires. They can help cornering, but diameter, wheel compatibility and the complete setup matter too.",
    "sections": [
      {
        "title": "How do standard, hard and super hard differ?",
        "paragraphs": [
          "Standard means the tires supplied with a particular kit version, not one universal compound. Some releases already include super hard tires: Mach Frame #18714 is an example. Check the specifications of your release before buying replacements.",
          "Hard and super hard describe harder compounds. Tamiya describes the hard #15545 set as having less grip than standard tires, while the super hard #15542 set is also intended to reduce bounce after jumps."
        ]
      },
      {
        "title": "Why can less grip help cornering?",
        "paragraphs": [
          "Mini 4WD rollers guide the car along the lane walls. Tamiya’s setup guide explains that less grippy tires can reduce cornering speed loss. Width and tire shape also matter, so hardness alone does not describe the whole setup."
        ]
      },
      {
        "title": "Will super hard tires solve jumping problems?",
        "paragraphs": [
          "They are a change to test rather than a universal fix. Tamiya associates the #15542 tires with less bounce, but entry speed, brakes and mass dampers also deserve attention when a car leaves the course after a jump. First observe exactly where stability is lost."
        ]
      },
      {
        "title": "What should you check before buying?",
        "paragraphs": [
          "Check the set’s item number, outer diameter, wheel size and profile, body clearance and stated chassis compatibility. Matching colors do not establish identical specifications. Tamiya notes that some combinations require modifications: read the instructions for the exact component."
        ]
      },
      {
        "title": "How should you test a new set?",
        "paragraphs": [
          "TrackDash practical method: record the starting setup, run several laps and change one variable at a time. Keep batteries and track conditions comparable, then compare lap times and completed laps. Choose what works on your course and complies with the event rules."
        ]
      }
    ]
  }
},
{
  "slug": "telaio-ma-fm-a-differenze-mini-4wd",
  "published": "2026-11-24",
  "image": "https://www.tamiya.com/japan_contents/img/usr/item/1/18714/18714_1.jpg",
  "relatedPath": "/catalog/dcr-01",
  "relatedLabel": "DCR-01",
  "sourceLinks": [
    {
      "label": "Tamiya · Mini 4WD Chassis & Compatible Parts",
      "url": "https://www.tamiya.com/english/cms/mini4wd_chassis_select.html"
    },
    {
      "label": "Tamiya · DCR-01 #18646, telaio MA",
      "url": "https://www.tamiya.com/english/products/18646/index.html"
    },
    {
      "label": "Tamiya · Mach Frame #18714, telaio FM-A",
      "url": "https://www.tamiya.com/english/products/18714/index.html"
    },
    {
      "label": "Tamiya · Motor Guide",
      "url": "https://www.tamiya.com/cms/english/mini4wd/setupguide/motorguide.pdf"
    },
    {
      "label": "Tamiya · Atomic-Tuned 2 PRO #15489",
      "url": "https://www.tamiya.com/english/products/15489/index.html"
    }
  ],
  "it": {
    "title": "Telaio MA o FM-A: differenze e quale scegliere",
    "description": "MA e FM-A a confronto: posizione del motore, compatibilità e consigli per iniziare. Gli esempi DCR-01 #18646 e Mach Frame #18714.",
    "category": "Telai e modelli",
    "imageAlt": "Tamiya Mach Frame #18714, esempio di Mini 4WD con telaio FM-A e motore anteriore",
    "answer": "Il MA ha il motore al centro e usa motori PRO a doppio albero; il FM-A lo colloca davanti e usa motori a singolo albero. Entrambi sono basi valide per iniziare: scegli il kit che ti interessa e controlla i componenti previsti per il suo telaio.",
    "sections": [
      {
        "title": "Qual è la differenza più importante?",
        "paragraphs": [
          "È la disposizione della trasmissione. Sul MA il motore centrale a doppio albero aziona la trasmissione anteriore e posteriore. Sul FM-A il motore è anteriore. Prima di scegliere un upgrade, identifica il telaio e confronta il codice del componente con le istruzioni."
        ]
      },
      {
        "title": "Cosa offre il telaio MA?",
        "paragraphs": [
          "MA significa Midship AERO. Tamiya ne evidenzia il telaio monoscocca in un solo pezzo, pensato per agevolare assemblaggio e manutenzione. La DCR-01 #18646 è un esempio di kit MA: nella scelta del motore serve la variante PRO.",
          "Per riconoscere un ricambio concreto, l’Atomic-Tuned 2 PRO #15489 è indicato da Tamiya per il MA. La parola PRO identifica qui la famiglia di motori compatibili; non significa che il kit sia riservato a piloti esperti."
        ]
      },
      {
        "title": "Cosa offre il telaio FM-A?",
        "paragraphs": [
          "La posizione anteriore del motore porta il baricentro verso il davanti. Nella Mach Frame #18714 Tamiya presenta questo schema per percorsi anche con frequenti cambi di quota; l’accesso al motore dal fondo facilita gli interventi. Sono caratteristiche del progetto, da valutare con l’assetto completo."
        ]
      },
      {
        "title": "Quale scegliere per iniziare?",
        "paragraphs": [
          "Consiglio pratico TrackDash: parti da un modello che ti piace e dai ricambi che riesci a trovare. La DCR-01 #18646 permette di iniziare sul MA; la Mach Frame #18714 sul FM-A. Monta il kit seguendo le istruzioni e prova la configurazione di partenza prima di cercare più velocità.",
          "Il nome del telaio da solo non stabilisce quale macchina vincerà: confronta la configurazione effettiva sulla stessa pista. Per una gara, controlla anche categoria e regolamento dell’organizzatore."
        ]
      },
      {
        "title": "Motori, carrozzerie e accessori sono intercambiabili?",
        "paragraphs": [
          "I motori PRO a doppio albero del MA non sostituiscono quelli a singolo albero del FM-A. Per carrozzerie, supporti e altri accessori controlla invece la compatibilità del codice specifico: alcuni pezzi coprono più telai, altri richiedono componenti o adattamenti dedicati.",
          "Nel catalogo TrackDash apri la release precisa e controlla il campo telaio. È il punto di partenza per organizzare la collezione e cercare le informazioni del tuo kit."
        ]
      }
    ]
  },
  "en": {
    "title": "MA or FM-A chassis: differences and how to choose",
    "description": "Compare MA and FM-A motor layouts, compatibility and beginner choices, using the DCR-01 #18646 and Mach Frame #18714 as practical examples.",
    "category": "Chassis and models",
    "imageAlt": "Tamiya Mach Frame #18714, an example of a Mini 4WD with a front-motor FM-A chassis",
    "answer": "MA places a double-shaft PRO motor in the center; FM-A places a single-shaft motor at the front. Both can be starting points for a beginner. Choose a kit you like and check the components specified for its chassis.",
    "sections": [
      {
        "title": "What is the main difference?",
        "paragraphs": [
          "The drivetrain layout. MA uses a central double-shaft motor to drive the front and rear transmission, while FM-A places the motor at the front. Identify the chassis and check the component’s item number against the instructions before choosing an upgrade."
        ]
      },
      {
        "title": "What does the MA chassis offer?",
        "paragraphs": [
          "MA stands for Midship AERO. Tamiya highlights its single-piece monocoque frame, designed to make assembly and maintenance approachable. DCR-01 #18646 is an MA kit: motor upgrades need the compatible PRO version.",
          "For a specific replacement example, Tamiya lists the Atomic-Tuned 2 PRO #15489 as compatible with MA. PRO identifies the compatible motor family here; it does not mean the kit is only for expert racers."
        ]
      },
      {
        "title": "What does the FM-A chassis offer?",
        "paragraphs": [
          "The front motor shifts the center of gravity forward. For Mach Frame #18714, Tamiya describes this layout as suitable for courses including frequent elevation changes. Motor access from underneath simplifies servicing. Assess these design features together with the complete setup."
        ]
      },
      {
        "title": "Which should a beginner choose?",
        "paragraphs": [
          "TrackDash practical advice: start with a model you enjoy and replacement parts you can obtain. DCR-01 #18646 offers an MA starting point; Mach Frame #18714 offers FM-A. Follow the kit instructions and test the original setup before chasing more speed.",
          "A chassis name alone does not determine which car will win. Compare the actual setups on the same course, and check the organizer’s class and event rules before racing."
        ]
      },
      {
        "title": "Are motors, bodies and accessories interchangeable?",
        "paragraphs": [
          "MA’s double-shaft PRO motors cannot replace FM-A’s single-shaft motors. For bodies, stays and other accessories, check compatibility for the exact item number. Some parts fit multiple chassis; others need dedicated components or adaptations.",
          "Open the precise release in the TrackDash catalog and check its chassis field. This is a useful starting point for organizing your collection and finding information about your kit."
        ]
      }
    ]
  }
},
  {
    slug: "quale-motore-scegliere-mini-4wd", published: "2026-11-16",
    image: "https://www.tamiya.com/japan_contents/img/usr/item/1/18646/18646_1.jpg",
    relatedPath: "/catalog/dcr-01", relatedLabel: "DCR-01",
    sourceLinks: [
      { label: "Tamiya · Mini 4WD Motor Guide", url: "https://www.tamiya.com/cms/english/mini4wd/setupguide/motorguide.pdf" },
      { label: "Tamiya · Atomic-Tuned 2 #15486", url: "https://www.tamiya.com/english/products/15486/index.html" },
      { label: "Tamiya · Atomic-Tuned 2 PRO #15489", url: "https://www.tamiya.com/english/products/15489/index.html" },
      { label: "Tamiya · DCR-01 #18646", url: "https://www.tamiya.com/english/products/18646/index.html" },
    ],
    it: {
      title: "Quale motore scegliere per una Mini 4WD? Guida per iniziare",
      description: "Motore normale o PRO? Parti dal telaio, confronta Torque, Atomic e Rev Tuned e scegli il primo upgrade per la tua Mini 4WD.",
      category: "Motori e pista", imageAlt: "Tamiya DCR-01 #18646 con telaio MA, per motori a doppio albero",
      answer: "Per iniziare, prova il motore del kit. Quando vuoi un primo upgrade, valuta la serie Tuned nella versione compatibile con il tuo telaio. L’Atomic-Tuned 2 è un buon punto di partenza se cerchi equilibrio tra velocità e coppia.",
      sections: [
        { title: "Motore normale o PRO: cosa cambia?", paragraphs: ["Prima del nome, controlla gli alberi: i motori PRO ne hanno due, uno per lato. Le versioni a singolo albero e quelle PRO non sono intercambiabili. Il telaio e le istruzioni del kit sono il riferimento per scegliere.", "Un esempio concreto: la DCR-01 #18646 ha telaio MA e un motore a doppio albero. Per un Atomic-Tuned 2, la versione PRO è la #15489; la #15486 è quella a singolo albero. Due nomi quasi uguali, due prodotti diversi."] },
        { title: "Torque, Atomic o Rev Tuned?", paragraphs: ["Torque-Tuned 2: privilegia la coppia. Atomic-Tuned 2: cerca un equilibrio tra coppia e velocità. Rev-Tuned 2: privilegia il regime di rotazione. Sono tre punti di partenza da provare sulla propria pista, scegliendo sempre la variante compatibile.", "Nella guida Tamiya, la serie Tuned è indicata per chi comincia a migliorare le prestazioni. Il consiglio pratico di TrackDash: cambia un componente alla volta e osserva come si comporta la macchina per diversi giri."] },
        { title: "Come capisco se il nuovo motore va meglio?", paragraphs: ["Confronta i giri sulla stessa pista, con la stessa configurazione e batterie in condizioni comparabili. Annota tempo e numero di giri completati: il risultato interessante è una macchina veloce che riesce a finire il percorso.", "Se dopo il cambio esce spesso, torna alla configurazione precedente e lavora sull’assetto. Scegliere subito un motore più potente rende più difficile capire quale modifica ha migliorato davvero il comportamento."] },
        { title: "Posso usarlo in gara?", paragraphs: ["Controlla il regolamento dell’evento prima di acquistare: categorie e organizzatori possono prevedere motori ammessi specifici. Porta con te il codice esatto del motore, compresa l’eventuale dicitura PRO."] },
        { title: "Cosa controllare prima dell’acquisto?", paragraphs: ["Tre cose: il telaio della tua release, il codice del motore compatibile e le regole della pista in cui correrai. Poi scegli il tuo primo upgrade: Atomic per partire da un compromesso, Torque o Rev quando vuoi confrontare un comportamento diverso."] },
      ],
    },
    en: {
      title: "Which motor should you choose for a Mini 4WD? A beginner’s guide",
      description: "Single-shaft or PRO? Check your chassis, compare Torque, Atomic and Rev Tuned, and choose your first Mini 4WD motor upgrade.",
      category: "Motors and racing", imageAlt: "Tamiya DCR-01 #18646 with MA chassis for double-shaft motors",
      answer: "Start with the kit motor. For your first upgrade, consider a Tuned-series motor that fits your chassis. The Atomic-Tuned 2 is a useful starting point for a balance of speed and torque.",
      sections: [
        { title: "What is different about a PRO motor?", paragraphs: ["PRO motors have two shafts, one at each end. Single-shaft motors and PRO motors are not interchangeable: check your chassis and kit instructions before buying.", "For example, the DCR-01 #18646 uses an MA chassis and a double-shaft motor. The Atomic-Tuned 2 PRO is item #15489; item #15486 is the single-shaft version."] },
        { title: "Torque, Atomic or Rev Tuned?", paragraphs: ["Torque-Tuned 2 prioritizes torque, Atomic-Tuned 2 balances torque and speed, and Rev-Tuned 2 prioritizes rotational speed. Choose the compatible version and compare its behavior on your track.", "Tamiya’s motor guide positions the Tuned series as an entry point for performance upgrades. Our practical advice: change one component at a time and observe several laps."] },
        { title: "How can I compare performance?", paragraphs: ["Use the same track and setup, with batteries in comparable condition. Record both lap times and completed laps. Consistent finishes matter alongside speed.", "If the car frequently leaves the track after a change, return to the previous setup before making further adjustments. This makes it easier to identify which change actually helped."] },
        { title: "Can I use it in a race?", paragraphs: ["Check the event rules before buying. Classes and organizers may specify eligible motors. Use the exact item number, including whether it is a PRO version."] },
        { title: "What should I check before buying?", paragraphs: ["Check your release’s chassis, the compatible motor’s item number and your local event rules. Atomic offers a balanced starting point; Torque and Rev let you explore different characteristics."] },
      ],
    },
  },
  {
    slug: "mini-4wd-prima-edizione-o-ristampa", published: "2026-11-16",
    image: "https://www.tamiya.com/japan_contents/img/usr/item/1/18014/18014_1.jpg",
    relatedPath: "/catalog/avante-jr", relatedLabel: "Avante Jr.",
    sourceLinks: [{ label: "Tamiya · Avante Jr. #18014", url: "https://www.tamiya.com/japan/products/18014/index.html" }],
    it: {
      title: "Come riconoscere una Mini 4WD originale da una ristampa?",
      description: "Prima edizione o ristampa Tamiya? Ecco cosa controllare su codice, scatola e contenuto per identificare la release della tua Mini 4WD.",
      category: "Release e collezionismo", imageAlt: "Avante Jr. #18014 nella foto del catalogo Tamiya attuale: illustrazione del modello, non prova di un esemplare del 1988",
      answer: "Una ristampa Tamiya è comunque un prodotto originale. Per distinguere una prima edizione da una produzione successiva, confronta la release precisa, le fotografie della scatola e il contenuto: il nome del modello, da solo, non basta.",
      sections: [
        { title: "Originale, prima edizione e ristampa: cosa significano?", paragraphs: ["Quando un annuncio dice “originale”, chiedi cosa intende: prodotto autentico Tamiya oppure esemplare della prima produzione? Sono due informazioni diverse. Una ristampa ufficiale può riproporre un modello storico senza appartenere alla sua prima edizione.", "Per cercare e confrontare gli esemplari, parti da una domanda precisa: quale release voglio identificare? Nome, codice articolo ed eventuale edizione speciale aiutano a restringere la ricerca."] },
        { title: "Il codice articolo basta per conoscere l’anno?", paragraphs: ["Non sempre. L’Avante Jr. #18014 è un esempio utile: la pagina attuale Tamiya presenta una ristampa e ricorda il debutto del modello nel dicembre 1988. Il solo numero 18014 non dimostra che una scatola in vendita sia stata prodotta nel 1988.", "Usa quindi il codice per trovare il prodotto e poi confronta le informazioni della specifica edizione. Quando il catalogo distingue più release con lo stesso codice, apri le singole schede prima di attribuire un anno al tuo esemplare."] },
        { title: "Quali foto chiedere al venditore?", paragraphs: ["Chiedi una foto nitida del coperchio, dei lati della scatola con codici e scritte, delle istruzioni e del contenuto, se la confezione è già aperta. Sono i dettagli su cui basare un confronto, insieme alle informazioni documentate della release.", "Puoi scrivere: “Mi mandi una foto dei codici sui lati della scatola e, se è già aperta, delle istruzioni e dei pezzi? Vorrei capire a quale edizione appartiene.” È una richiesta semplice e molto più utile di una sola foto generica del modellino."] },
        { title: "Come confronto scatola e contenuto?", paragraphs: ["Tieni davanti le foto dell’esemplare e la scheda della release: confronta codice, dicitura dell’edizione, telaio e componenti documentati. Una corrispondenza di colore o forma è un indizio da approfondire, non una datazione completa.", "Se alcuni dettagli non coincidono, chiedi se sono stati sostituiti componenti o se la scatola appartiene a un altro esemplare. Conserva le foto e il riferimento usato per il confronto nella tua documentazione di collezionista."] },
        { title: "Una prima edizione vale sempre di più?", paragraphs: ["Per valutarla, identifica prima la release e le condizioni dell’esemplare. Poi confronta dati riferiti a quella versione: su TrackDash trovi distinti il Riferimento mercato e i Prezzi negli annunci. Un prezzo richiesto descrive ciò che chiede il venditore; una vendita documentata racconta un risultato diverso.", "Se l’edizione resta incerta, completa l’identificazione prima di trattare il prezzo come quello di una prima produzione. È il modo più utile per confrontare acquisti davvero simili."] },
      ],
    },
    en: {
      title: "How can you tell a first-edition Mini 4WD from a reissue?",
      description: "Check the item number, packaging and contents to identify a Tamiya Mini 4WD release and distinguish a first edition from an official reissue.",
      category: "Releases and collecting", imageAlt: "Avante Jr. #18014 in Tamiya’s current catalog photo; model illustration, not evidence of a 1988 specimen",
      answer: "An official Tamiya reissue is still a genuine product. To identify a first edition, compare the exact release, box photographs and contents. The model name alone does not establish when a particular kit was produced.",
      sections: [
        { title: "Does original mean first edition?", paragraphs: ["Ask what the seller means by original: genuine Tamiya, or from the first production run? Those are different claims. An official reissue can reproduce a classic model without being a first edition.", "Start with the specific release you want to identify. Its name, item number and special-edition designation help narrow the search."] },
        { title: "Does the item number establish the year?", paragraphs: ["Not always. Tamiya’s current Avante Jr. #18014 page describes a reissue and recalls the model’s December 1988 debut. The number 18014 alone does not prove that a particular box was made in 1988.", "Find the product first, then compare the documented release details. If several releases share an item number, inspect their individual records before assigning a year."] },
        { title: "Which photos should I request?", paragraphs: ["Ask for clear photographs of the lid, box sides with codes and text, instructions and contents if the box is already open. Compare these with documentation for the specific release.", "A simple message works: “Could you send photos of the codes on the box sides and, if already open, the instructions and parts? I would like to identify the edition.”"] },
        { title: "How should I compare the contents?", paragraphs: ["Compare the item number, edition wording, chassis and documented components against the release record. A matching color or shape is a starting point rather than a complete production date.", "If details differ, ask whether components were replaced or the box came from another kit. Keep the photographs and the references used for your identification."] },
        { title: "Is a first edition always worth more?", paragraphs: ["Identify the release and condition before comparing prices. TrackDash distinguishes Market reference from Listing prices. A seller’s asking price and a documented sale provide different information.", "When the edition remains uncertain, resolve the identification before valuing it as a first production. This helps you compare like-for-like examples."] },
      ],
    },
  },
]
