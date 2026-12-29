# Supporting customer pages

Phase 8 adds lightweight customer-information routes for FAQs, support,
company and story content, gift cards, foundation, nutrition and allergen
information, terms, and privacy.

The pages say only what is true today. The privacy policy and the terms are marked
as drafts, there is no nutrition or allergen data, and gift cards are "coming
soon". They need approved copy before release.

The routes share `InformationalPage` for consistent layout. Static legal and
company content may remain frontend-owned when versioned and approved; dynamic
nutrition, gift-card services, support workflows, and CMS-published content
require an approved API/content contract before production use.
