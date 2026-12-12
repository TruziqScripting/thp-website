# Project THP — The Heart Pulse

Publieke website voor Project THP. Nederlands, met een EN-schakelaar. Merktermen blijven Engels.

Beoogde live URL: https://truziqscripting.github.io/thp-website/

De site staat op `main`. GitHub weigert vanuit deze automatisering het aanzetten van Pages (`403 Resource not accessible by integration`). Eén keer handmatig:

1. Open https://github.com/TruziqScripting/thp-website/settings/pages
2. Bij Build and deployment kies **GitHub Actions** en sla op.
3. Draai daarna de workflow [Deploy GitHub Pages](https://github.com/TruziqScripting/thp-website/actions/workflows/pages.yml) opnieuw.

Alternatief: kies daar **Deploy from a branch**, branch `main`, map `/ (root)`. De bestanden, inclusief `.nojekyll`, staan al op `main`.

De pagina's zijn statisch. `src/pages/` bevat de inhoud; `python3 scripts/render_pages.py` zet de shell eromheen.

## Pagina's

- Home — slogan, visie, fundament, drie pijlers, THP Apparel als fashion-lijn
- Filosofie — Moment, Shock, Pulse, fundamentals, core values
- THP Academy — courses, levels, tools
- THP Lifestyle — THP Daily, THP Quotes, THP Insights
- THP Movement — community, events, experiences
- THP Apparel — fashion- en merchandise-lijn, PULSE is de collectie, vitrine op dezelfde pagina (`apparel.html#shop`)
- Diensten — aanbod van Academy, Lifestyle en Movement, zonder prijslijst
- Apply Now — aanmeldformulier (`apply.html`)

Leden loggen in via https://truziqscripting.github.io/thp-members/

Nieuwe mensen melden zich aan via Apply Now. Die pagina schrijft naar de live tabel `public.applications` in het Supabase-project uit `config.js`. `anon` mag alleen INSERT op `full_name`, `email`, `motivation`, `consent` en de optionele velden `phone`, `instagram`, `age`, `city`, `goal` en `source`. Er is geen SELECT voor `anon`. De insert gebruikt `return=minimal` en stuurt geen `status`, `reviewed_by`, `reviewed_at` of `admin_notes`. Voor die tabel staat geen migratie in deze repo.

## Shop beheren

De vitrine staat op `apparel.html#shop`. Geen winkelwagen, geen prijs op de pagina, geen bestellen. Elk product houdt het label Binnenkort. Op de productpagina is de knop **Volg de drop op Instagram** (`@projectthp`). Apply Now staat ernaast. `shop.html` stuurt door naar `apparel.html` en houdt het hash-anker (bijvoorbeeld `shop.html#oversized-hoodie`).

De catalogus staat in `assets/shop-products.json` en wordt geladen door `js/shop.js`. De shop leest geen Supabase-tabel. Laadt de JSON niet, dan toont de pagina een foutmelding. Zonder foto toont de pagina de SVG.

`price_cents` mag gevuld zijn. De site toont het nooit.

### Product of foto toevoegen

In `assets/shop-products.json` staat elk product één keer. THP Apparel en PULSE zijn varianten van hetzelfde product.

| Veld | Wat je invult |
|---|---|
| `slug` | klein, cijfers en streepjes, uniek. Dit is ook de slug van de THP Apparel-variant |
| `name` | naam, zonder lijn ervoor |
| `category` | korte tekst, bijvoorbeeld `t-shirt`, `hoodie` of `accessoire` |
| `sizes` | voor kleding `XS`, `S`, `M`, `L`, `XL`, `XXL`. Leeg voor een accessoire |
| `colors` | namen. Elke naam wordt een chip. Leeg mag |
| `images` | https-URL's, of een pad zoals `assets/img/shop/apparel/hoodie.webp`. De eerste foto telt. Leeg toont de SVG |
| `price_cents` | leeg of een getal. Wordt niet getoond |
| `published` | `true` om het product te tonen |
| `sort` | lager getal staat eerder |
| `variants` | lijst met per lijn: `line` (`apparel` of `pulse`), `slug` (de pagina is `apparel.html#slug`), `description` en `description_en`. Optioneel per variant: eigen `images`, `sizes` of `colors`; anders gelden die van het product |

`art` is `tee`, `hoodie` of `cap` als er geen foto is. `name_en` en `description_en` zijn de Engelse tekst voor de taalwisselaar.

Foto: leg een bestand neer en zet het pad vooraan in `images`, of gebruik een https-adres (een publieke Storage-URL mag). De shop zet `width` en `height` op de foto en een zwarte achtergrond, zodat er geen witte flits is. In het grid staat `loading="lazy"` op de foto's. Laadt de foto niet, dan komt de SVG terug.

De JSON heeft 9 producten, elk met de varianten THP Apparel en PULSE, met de foto's uit `assets/img/shop/apparel/` (1000×1000, zwart op donker). Hoodie en tee: S, M, L, XL. Cap: Eén maat. Sokken: 39-42 en 43-46. Duffel bag, rugzak, drinkfles, sleutelhanger en portemonnee hebben geen maat. Kleur: Zwart. Elk product houdt het label Binnenkort. `collection-flatlay.webp` (1500×1000) staat op `apparel.html`. Er staat geen prijs op.

Het grid toont elk product één keer. Bovenaan zet de knop THP Apparel of PULSE de lijn voor alle kaarten; op elke kaart en op de productpagina wissel je de lijn per product (knoppen met `aria-pressed`). Ankers: `#shop` is het grid, `#apparel` en `#pulse` zetten de lijn voor alle kaarten, `#oversized-hoodie` opent het product als THP Apparel en `#pulse-oversized-hoodie` hetzelfde product als PULSE. Het label Binnenkort staat op elke kaart op dezelfde plek, linksboven op de foto.

Na een wijziging aan `src/pages/`, `js/shop.js` of `styles.css`: `python3 scripts/render_pages.py`. Cache-bust is `v=27`, in `V` van dat script en in `ASSET` in `js/shop.js`.

## Schermen van het ledenplatform

De publieke site toont geen app-schermen. De bron-PNG's blijven in `assets/members-src/`. `assets/members/manifest.json` noemt per scherm het bestand, de alt-tekst, de kop en het bijschrift. `python3 scripts/render_pages.py` kan die PNG's nog steeds naar WebP en AVIF schrijven, maar plaatst ze niet op een pagina.

## config.js

Laat de waarden leeg tot je ze invult. Een lege config toont een melding en slaat niets op.

| Veld | Wat je invult |
|---|---|
| `supabaseUrl` | `https://JOUW-PROJECT.supabase.co` |
| `supabaseKey` | alleen de publieke anon key of publishable key |
| `contactEmail` | optioneel. Als dit een echt adres is, verschijnt een mailto-fallback |

Zet nooit een service-role of secret key in dit bestand.

Het ledenplatform gebruikt al een Supabase-project. De URL en publishable key in `config.js` horen bij dat project. Apply Now schrijft daar naar `public.applications`.

