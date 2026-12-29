# Rewards: how Popeyes does it

Research from 2026-12-29, read in a browser with Playwright. It describes the
reference only. What Crunchicks should build is in
[`rewards-plan.md`](./rewards-plan.md). Do not reuse Popeyes names, text,
prices, or pictures.

**Labels.** *Observed*: read on an official Popeyes US page. *Platform*: read in
the public help center of RBI, the company that owns Popeyes; it shows what its
CMS can do for all its brands, not what Popeyes US has switched on. *Secondary*:
read on a third-party site. *Unknown*: not seen.

How the page looks and moves is documented separately:
[hero](./frontend/hero-banner.md),
[sections and animations](./frontend/sections-and-animations.md).

## The program in short

| Rule | Popeyes US | Label |
|---|---|---|
| Earning | 10 points per $1 | Observed |
| Counted amount | What was paid after discounts, without tax or delivery, service, and small-cart fees | Observed |
| Rounding | Down: $2.76 earns 27 points | Observed |
| Who | Account holders; registering joins the program; one account per person | Observed |
| Daily limit | 3 earning purchases per day | Observed (terms) |
| When points show | Within 48 hours | Observed |
| Refunds | Points from a refunded or voided purchase are taken back | Observed |
| Expiry | The whole balance, 180 days after the last qualifying purchase | Observed (terms) |
| Value | No cash value, cannot be transferred | Observed |
| Tiers (silver, gold) | None found | Secondary |

### Reward list

| Points | Reward | Spend needed |
|---|---|---|
| 300 | 2 biscuits | $30 |
| 300 | Regular fries | $30 |
| 600 | Chicken sandwich | $60 |
| 900 | 2-piece combo | $90 |
| 1200 | 3-piece combo | $120 |

Observed on the campaign page. "Spend needed" is calculated. The page may show
only a selection; the full signed-in list is unknown.

### Using a reward

Observed in the FAQ and terms:

- The reward item earns no points; the other items in the order do.
- Paid extras on a reward item are charged.
- There is no maximum number of rewards per order.
- A coupon cannot be used on the reward item. One digital coupon can be used on
  the rest of the order.
- Points are taken off within 48 hours. Rewards can be changed, substituted,
  limited, or paused.

### Other ways to earn

Observed in the terms: scanning a code or using a linked card in the restaurant;
claiming a receipt within 48 hours (one per day); and Uber Eats for linked
members. Missing points can be reported within 60 days. Gift card purchases and
catering through ezCater do not count.

### Extras on top of points

| Extra | What it is | Label |
|---|---|---|
| Welcome reward | A free apple pie, small drink, or regular side with a $5 purchase | Observed |
| Birthday reward | Needs the birthday in the profile | Observed |
| | A free apple pie, once a year in the birthday month | Secondary |
| Bonus points | More points on certain items | Observed |
| | +50 on some combos, +100 on family meals | Secondary |
| Challenges | For example, 2 purchases in a month for 250 bonus points | Observed |
| Happy Hour | Tuesday and Thursday | Observed |
| | 5–9 PM, regular side for $2 | Secondary |
| Personal offers | Chosen per member; some must be activated first | Observed |

### Where Popeyes contradicts itself

- The FAQ says there is no limit on points. The terms allow 3 earning purchases a
  day. These can both be true, but the FAQ does not mention the daily limit.
- The FAQ says points last if you buy something every six months. The terms say
  180 days.
- The terms describe earning through Uber Eats; a disclaimer in them says digital
  orders only. The secondary guide says Uber Eats does not earn.

## Screens

### Signed out, on the website (observed)

1. A campaign page: join, earn, redeem, then reward cards and an FAQ with four tabs
   (General, Earning, Point Balances, Redemptions).
2. A reward card has a photo on cream, a "Free" stamp, a points badge with a coin,
   and the name.
3. Buttons lead to sign-up and to the menu.

### Signed in (platform screenshots)

The help center shows the Popeyes app for Switzerland. Layout is useful; the numbers
are not the US ones.

```text
Home                      Redeem Rewards             Reward
+----------------------+  +----------------------+  +------------------+
| (o) 1000   [Rewards] |  | 200                ^ |  |     [photo]      |
| Available Points     |  |  [img] Sauce A   200 |  |     Sauce A      |
| o---o----o---O---o   |  |  [img] Sauce B   200 |  |    (Reward)      |
| 0  200  500 900 1500 |  | 500                v |  |  (o) 200 points  |
|                      |  | 900                v |  | [Redeem Reward]  |
+----------------------+  +----------------------+  +------------------+
```

- The balance sits at the top with a bar that shows how far the next level is.
- Rewards are grouped by points in sections that open and close.
- A reward opens a detail sheet with one button. Redeeming puts it in the bag.
- Signed out, rewards look locked and the button asks the person to sign up.
- The bag tells people when they lack points or pass the reward limit.
- The history lists each order with points earned and used, bonus points, expired
  points, and the next expiry. Cancelled orders are left out.
- In a restaurant, a QR code or a six-digit code identifies the member.

## How staff configure it (platform)

RBI keeps the program in its CMS, in these parts.

| Part | What staff set |
|---|---|
| Program rules | Points per dollar, rounding, minimum spend, wait between purchases, starting balance, excluded items, daily and yearly limits, expiry, rewards per order, optional tiers |
| Moment of earning | After payment, or when the order is picked up. RBI recommends pickup, against fraud. Spent points are taken off at payment either way. |
| Reward | Name, internal name, description, photo, points, the menu item or discount it gives, app or restaurant or both, test only, published, position |
| Category | A label such as "300", the points range it accepts, and ordered rewards |
| Bonus promotion | Name, bag message, either extra points or a multiplier (never both), conditions |
| Conditions | Dates, times, weekdays, use limits, first order, items in the bag, restaurants, pickup or delivery, minimum spend, birthday, number of purchases |

Its advice: 5 or 6 levels, at least 4 items per level, an easy first level, and round
numbers. For expiry it recommends counting from when points were earned, because
people find that easier to predict. Popeyes US counts from the last purchase instead.

## Not seen

- The signed-in rewards list, balance, and history on popeyes.com. This needs an
  account; the signed-out address goes back to the home page.
- The current birthday reward and Happy Hour details on an official page.
- Whether points return at once when an order with a reward is cancelled.
- The help center's page about the rewards list, which did not load.

## Sources

| Source | Used for |
|---|---|
| <https://campaign.popeyes.com/rewards> | Reward list, steps, FAQ (shown inside `popeyes.com/rewards`) |
| <https://www.popeyes.com/terms-conditions-rewards> | Terms, last revised 2026-01-26 |
| <https://www.popeyes.com/offers> | Welcome offers |
| <https://loyaltyrewardco.com> | Secondary: guide dated 2026-04-30 |
| [Program rules](https://rbictg.atlassian.net/wiki/spaces/help/pages/4987257061) | Platform: earning and expiry settings |
| [Configuration guide](https://rbictg.atlassian.net/wiki/spaces/help/pages/4962287661) | Platform: reward and category fields, level advice |
| [Rulesets](https://rbictg.atlassian.net/wiki/spaces/help/pages/4862509059) | Platform: conditions |
| [Bonus promotions](https://rbictg.atlassian.net/wiki/spaces/help/pages/5019041927) | Platform: bonus points |
| [User interface](https://rbictg.atlassian.net/wiki/spaces/help/pages/4987486341), [history page](https://rbictg.atlassian.net/wiki/spaces/help/pages/5950406883) | Platform: screens |
