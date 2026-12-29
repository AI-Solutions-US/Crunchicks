# Rewards Frontend

With API data, `LiveRewards` shows the settings and rewards from the CMS, grouped by
points (`RewardLevels`), or that rewards are coming soon while the program is off. It
shares `RewardsPresenter` with the mock demo, which the rest of this document
describes. See [`../backend/reward-list.md`](../backend/reward-list.md). Signed-in customers
see their points in the hero (`LiveHeroActions`), and their history on `/account`
(`AccountRewards`); see [`../backend/points.md`](../backend/points.md). Points cannot be
used yet. Backend responsibilities are documented in
[`../backend/README.md`](../backend/README.md).

The `/rewards` route presents a reference-aligned rewards acquisition page:

- In-page navigation for Freebies, Rewards, How it Works, and FAQ
- Brand-orange hero with simulated join and sign-in actions; the hero is a
  tall, full-bleed campaign banner (see [`hero-banner.md`](./hero-banner.md))
- Freebie cards
- Points explainer and earning steps
- Redemption tiers
- FAQ accordion

## Components

- `RewardsPresenter`: the page around the rewards, for the demo and for real data.
- `DemoRewardStack`, `DemoSignIn`: the demo's sticky cards, account state, and
  simulated join dialog.
- `RewardsContainer`: binds mock data and `useRewardsAuth` to them.

## Related documents

- [`../rewards-plan.md`](../rewards-plan.md): the plan for customers and the CMS
- [`../reference-research.md`](../reference-research.md): how the Popeyes program works
- [`hero-banner.md`](./hero-banner.md): required hero banner height and
  responsive sizing
- [`sections-and-animations.md`](./sections-and-animations.md): observed
  freebies/points/FAQ structure, sticky stack, carousel behavior, and local gaps
- [`../../../reference/animations.md`](../../../reference/animations.md):
  reference motion measurements and Motion Brew MCP setup/notes
- [`../../foundation/frontend/ui-refinements.md`](../../foundation/frontend/ui-refinements.md):
  cross-cutting interaction states, Google Material icons, radius and spacing


## Hook

`useRewardsAuth` owns the simulated sign-in modal and local account state.
"Continue as guest" only changes rendered mock UI; no credentials, identity
provider, account service, or redemption action is implemented.

## Data

`mockRewards.ts` provides the account, redemption tiers, freebie cards, and
FAQ content. Each visual reward includes an `art` key mapped to the original
`FoodIllustration` variants.

## Interactions

- The `Sign Up` button and `Already have an account? Sign in` link open the
  simulated join dialog.
- Continuing as a guest shows a local points card and a sign-out action.
- FAQ items use native disclosure elements and can be keyboard-operated.

## Known Limitations

In the demo, points, tiers, and account state are mock values. With API data, points
cannot be used yet.
Campaign artwork is original and does not reuse licensed brand assets. The
hero was increased to `794px` at `lg` and uses the documented headline, support
line, and gradient; see [`hero-banner.md`](./hero-banner.md). The entrance
animation, mobile freebies carousel, sticky scale/dim card stack, and tabbed FAQ
behavior remain reference gaps; see
[`sections-and-animations.md`](./sections-and-animations.md).


