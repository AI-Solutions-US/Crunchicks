# Store Locator Map and Results

Reference: `https://www.popeyes.com/store-locator`, Chrome `1440x900` and
`390x844`.

## Initial empty state

Observed before searching:

- `No Nearby Locations`
- `No nearby locations were found. Try entering a new address or city by tapping
  the magnifying glass.`
- `Restaurant changes may affect prices or availability.`

The map canvas still rendered with a blue water/gray land map style and a near-me
control.

## Search behavior

1. Search input placeholder: `Search for a location`.
2. Typing `10001` opened an autocomplete list with non-store geocoder results,
   including:
   - `10001 Lima Road Hoffman Data Center, Claude, TX, USA`
   - `10001 New York, NY, USA`
   - `10001 South Eastern Avenue Henderson, NV, USA`
   - `10001 Westheimer Road Houston, TX, USA`
3. Selecting `10001 New York, NY, USA` populated nearby store results.

Do not treat geocoder suggestions as restaurants.

## Result rows

Observed result rows after searching `10001 New York, NY, USA`:

- `358 7th Ave`, `New York, NY 10001`, `Currently Closed • Order Ahead 10:30 AM -
  11:00 PM EST`
- `240 W 40th St`, `New York, NY 10018`, `Currently Closed • Order Ahead 10:30 AM
  - 4:00 AM EST`
- `252 8th Avenue`, `New York, NY 10011`, `Currently Closed • Order Ahead 10:30
  AM - 12:00 AM EST`
- `1530 Broadway`, `New York, NY 10036`, `Currently Closed • Order Ahead 10:00
  AM - 6:00 AM EST`
- `14 E 23rd St`, `New York, NY 10010`, `Currently Closed • Order Ahead 10:00 AM
  - 1:00 AM EST`
- `934 8th Avenue`, `New York, NY 10019`
- `75 Lexington Ave`, `New York, NY 10013`
- `34 E 14th St`, `New York, NY 10003`
- `444 E 14th St`, `New York, NY 10009`
- `1150 6th Ave`, `New York, NY 10036`
- `800 3rd Ave`, `New York, NY 10022`
- `165 W 125th St`, `New York, NY 10027`
- `240 E 10th St`, `New York, NY 10003`
- `40-24 235th St`, `Douglaston, NY 11363`
- `29-13 Broadway`, `Astoria, NY 11102`

Result card details:

- Width `376`, height `132`.
- Restaurant name/link is bold; address is two lines.
- Status line uses `Currently Closed` / `Currently Open` and `Order Ahead`
  hours.
- `Pick Up Here` button `120x37`, orange pill, radius `9999px`.
- `View Menu` link appears in some cards.

## Selection outcome

Clicking `Pick Up Here` on `358 7th Ave` closed the locator and navigated to
`/menu`. The selected store banner showed:

```text
Pick Up
Pick Up Later
Change
358 7th Ave, New York, 10001
```

The selected store then made the previously unavailable product picker route
render normally.

## Map implementation notes

Observed DOM clues:

- `mk-map-view` container.
- `canvas.syrup-canvas` at `480x769` desktop and `388x745` mobile.
- Pins are canvas annotations, not DOM buttons.
- Near-me control: `48x48`, `aria-label="Near me"`, bottom-right of map.
- Search and near-me controls are `48x48` square buttons.

Local implementation should use a provider-agnostic `MapSurface` component with
a neutral/stylized map placeholder and DOM-accessible pin buttons layered over
it. This preserves accessibility while avoiding a hard dependency on Apple
MapKit.

## Mobile details

- Dialog `388x825`, map `388x745`.
- Search collapses to an icon and small input near the top-right.
- `List View` control appears at `x=293 y=597`, `84x28`.
- Result cards stack below/over the map depending on the active view.
- `Pick Up Here` remains `120x37` and is the primary action on each card.
