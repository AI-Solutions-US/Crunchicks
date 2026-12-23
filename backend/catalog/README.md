# Crunchicks menu files

The menu from the owner's six menu boards (sent again on 2026-12-23), ready for
the CMS under **Import**. Choose `crunchicks-menu.csv` as the menu and
`crunchicks-options.csv` as the product options. The import replaces the whole
menu in every restaurant. File format:
[`catalog-import.md`](../../docs/features/cms/backend/catalog-import.md).

## Prices that differ between the boards

The owner confirmed the prices used on 2026-12-23. Later changes are made in the
CMS, so these files are the starting menu, not the current one. Importing them
again would undo those changes.

| Item | Used | Other board | Reason |
|---|---|---|---|
| Loaded Fries, Combo | $16.89 | $10.89 | $10.89 is also the price without the combo |
| Fish Sandwich, Sandwich Only | $8.89 | $9.89 | Designed board used |
| Cheesy Fries, Small | $6.99 | $5.89 | Designed board used |

## Assumptions

- Tenders, wings, nuggets, and Loaded Fries can use any of the 14 signature
  sauces, at no extra cost. Loaded Fries has two sauce choices.
- Combo, family, and kids' sides are Cajun Fries, Plain Fries, Beans and Rice,
  Mash Potato, or Classic Rice, at no extra cost.
- Combo drinks are the six sodas on the board. Kids can also pick apple juice.
- "Classic or Spicy" on Shawarma means garlic or spicy garlic sauce.
- Shawarma can have cheese and lettuce, $1 each.
- Family Meal sauces allow different sauces only, up to the number included.
- "11 Lg Sides" on the 8 Pc meal is read as 1, and "Tender Only" on Whole Wing
  as "Wings Only".

Not included: Fountain Drink and sauces sold alone, because no price is shown.

## Restaurants

`crunchicks-restaurants.csv` replaces the three demo New York City restaurants.
Under **Import**, choose it as the restaurants file and tick *Remove restaurants
that are not in the restaurants file*.

- If prices or products were never edited in the CMS, choose the menu and
  options files in the same import.
- If they were, keep those edits: first add the shop under **Restaurants** with
  ID `child-st` and the menu of a demo restaurant, then import the restaurants
  file alone.

| Field | Source, checked 2026-12-23 |
|---|---|
| 355 Child St, Rochester, NY 14611 | Apple Maps; street also on Zabihah; matched by the US Census geocoder, which gave the coordinates |
| 3759 Dewey Ave, Rochester, NY 14616 | Given by the owner on 2026-12-23; matched by the US Census geocoder, which gave the coordinates. Added in the live CMS the same day with the menu of Child St |
| Hours | Left empty. Apple Maps, Zabihah, and search excerpts of the official site disagree, so the owner must confirm them |
| Pickup only | Delivery is not built yet |

Both shops use 8% sales tax and 30 minutes preparation time, set in the CMS under
**Restaurants**, Online ordering. Waiting for the owner: opening hours of both
shops.
