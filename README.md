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

- Home — slogan, purpose, mission, vision, filosofie, vier pijlers
- Filosofie — Moment, Shock, Pulse, fundamentals, core values
- THP Academy — courses, levels, tools
- THP Lifestyle — THP Daily, THP Quotes, THP Insights
- THP Movement — community, events, experiences
- THP Apparel — fashion en PULSE
- Diensten — aanbod en aanvraagformulier

Leden loggen in via https://truziqscripting.github.io/thp-members/

## Schermen van het ledenplatform

De home toont echte schermen uit de ledenapp. De bron-PNG's staan in `assets/members-src/`. `assets/members/manifest.json` noemt per scherm het bestand, de alt-tekst en het bijschrift.

Een nieuw scherm is een bestandsvervanging:

1. Vervang de PNG in `assets/members-src/` en houd dezelfde bestandsnaam.
2. Draai `python3 scripts/render_pages.py`.

Dat script slaat een scherm over als `"enabled": false`. Het snijdt hoge schermen bovenaan af tot 1688 px, en schrijft WebP en AVIF op 390 en 780 px naar `assets/members/`. Een scherm kan een eigen `cropHeight` hebben. De les stopt vóór de kop Werkbladen. De site laadt de beelden via srcset. Alleen lichte schermen.

`home` staat uit, omdat het huidige bestand een echte naam toont. Zet `"enabled": true` pas nadat `assets/members-src/home.png` een nieuw bestand is zonder persoonsnaam. De hero gebruikt de schermen met `"hero": true`.

## config.js

Laat de waarden leeg tot je ze invult. Een lege config toont een melding en slaat niets op.

| Veld | Wat je invult |
|---|---|
| `supabaseUrl` | `https://JOUW-PROJECT.supabase.co` |
| `supabaseKey` | alleen de publieke anon key of publishable key |
| `contactEmail` | optioneel. Als dit een echt adres is, verschijnt een mailto-fallback |

Zet nooit een service-role of secret key in dit bestand.

Het ledenplatform gebruikt al een Supabase-project. Alleen als deze site op hetzelfde project moet schrijven, kun je URL en publishable key daaruit overnemen. Doe dat pas nadat de migratie hieronder op dat project is toegepast.

## Migratie

Bestand: `supabase/migrations/20261130195000_create_service_requests.sql`

Dit bestand is niet uitgevoerd. Pas het zelf toe in de SQL-editor van het Supabase-project, of met `supabase db push`.

De tabel `public.service_requests` krijgt RLS. `anon` mag alleen INSERT. `anon` heeft geen SELECT. Als `private.is_admin()` al bestaat, mogen ingelogde admins lezen via die helper. Anders wordt `public.is_admin()` gebruikt als die bestaat (zoals in het ledenplatform). Bestaat geen van beide, dan maakt de migratie geen lees-policy en kun je die later toevoegen:

```sql
create policy service_requests_admin_read
  on public.service_requests
  for select
  to authenticated
  using ((select private.is_admin()));
```
