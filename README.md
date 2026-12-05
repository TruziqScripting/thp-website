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

De pagina leest `public.products` in het Supabase-project uit `config.js`:

```
GET /rest/v1/products?select=*&published=eq.true&order=sort.asc
```

De publishable key gaat mee als `apikey` en `Authorization`. `anon` ziet alleen rijen met `published = true`. De lees-policy voor `anon` is `using (published)` en roept `private.is_admin()` niet aan. Die functie mag `anon` niet uitvoeren; doet de policy dat wel, dan faalt de hele aanvraag en valt de shop terug op JSON.

Lukt de aanroep niet, of komt er geen rij terug, dan laadt `assets/shop-products.json`. Zelfde velden. Zonder foto toont de pagina de SVG. PULSE blijft op die SVG tot er mockups zijn.

`price_cents` mag gevuld zijn. De site toont het nooit.

### Product of foto toevoegen

In de tabel, of in de JSON als de tabel leeg is:

| Veld | Wat je invult |
|---|---|
| `collection` | `apparel` (THP Apparel) of `pulse` (PULSE) |
| `slug` | klein, cijfers en streepjes, uniek. De pagina is `apparel.html#slug` |
| `name` | naam |
| `category` | korte tekst, bijvoorbeeld `t-shirt`, `hoodie` of `accessoire` |
| `description` | tekst |
| `sizes` | voor kleding `XS`, `S`, `M`, `L`, `XL`, `XXL`. Leeg voor een accessoire |
| `colors` | namen. Elke naam wordt een chip. Leeg mag |
| `images` | https-URL's, of een pad zoals `assets/img/shop/apparel/hoodie.webp`. De eerste foto telt. Leeg toont de SVG |
| `price_cents` | leeg of een getal. Wordt niet getoond |
| `published` | `true` om het product te tonen |
| `sort` | lager getal staat eerder |

Alleen in de JSON: `art` is `tee`, `hoodie` of `cap` als er geen foto is. `name_en` en `description_en` zijn de Engelse tekst voor de taalwisselaar. Een rij in de database heeft één naam en één beschrijving.

Foto: leg een bestand neer en zet het pad vooraan in `images`, of gebruik een https-adres (een publieke Storage-URL mag). De shop zet `width` en `height` op de foto en een zwarte achtergrond, zodat er geen witte flits is. In het grid staat `loading="lazy"` op de foto's. Laadt de foto niet, dan komt de SVG terug.

De JSON-fallback zet dezelfde artikelen in THP Apparel en in PULSE, met de foto's uit `assets/img/shop/apparel/` (1000×1000, zwart op donker). Hoodie en tee: S, M, L, XL. Cap: Eén maat. Sokken: 39-42 en 43-46. Duffel bag, rugzak, drinkfles, sleutelhanger en portemonnee hebben geen maat. Kleur: Zwart. Elk product houdt het label Binnenkort. `collection-flatlay.webp` (1500×1000) staat op `apparel.html`. Er staat geen prijs op.

Filters op de shop: Alles, THP Apparel, PULSE.

Na een wijziging aan `src/pages/`, `js/shop.js` of `styles.css`: `python3 scripts/render_pages.py`. Cache-bust is `v=24`, in `V` van dat script en in `ASSET` in `js/shop.js`.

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

## Oudere service_requests-migraties

De bestanden onder `supabase/migrations/` beschrijven `public.service_requests`. De publieke site schrijft daar niet meer naartoe. Die bestanden blijven ongewijzigd in de repo en zijn niet het schema van Apply Now.

`20261130195000_create_service_requests.sql` zet RLS op `public.service_requests`. `anon` mag daar alleen INSERT. `anon` heeft geen SELECT. Als `private.is_admin()` al bestaat, mogen ingelogde admins lezen via die helper. Anders wordt `public.is_admin()` gebruikt als die bestaat (zoals in het ledenplatform). Bestaat geen van beide, dan maakt de migratie geen lees-policy en kun je die later toevoegen:

```sql
create policy service_requests_admin_read
  on public.service_requests
  for select
  to authenticated
  using ((select private.is_admin()));
```
