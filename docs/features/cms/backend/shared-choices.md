# CMS: shared choices

Status: **Done** (issue #24). Code: `backend/app/features/shared_choices/`,
`frontend/src/features/cms/components/SharedChoices.tsx`. Tests:
`backend/tests/test_shared_choices_api.py`.

Sauces, sides, and drinks are the same in many products. A shared list keeps them
once, under **Shared choices** in the CMS.

## How it works

- `shared_choice_lists` holds a list's name and its choices with their extra price.
- A question (option group) names its list in `listId`. Title, minimum, maximum, and
  the sizes that ask it stay with the product.
- `with_lists` fills in the choices wherever a menu is read, so an edit is live at
  once in every product, and in an earlier menu that is restored. Orders are checked
  against the same choices.
- Choice IDs are `{question}-{choice}`, as the CSV import makes them, so bags saved
  before a question used a list stay valid. Renaming a choice keeps its ID.
- A shared list has no preselected choices.

The CMS finds choices that several products repeat and offers to share them.
Sharing changes nothing for customers: only questions with exactly the same choices,
prices, and order are put on the list. In a product's options, **Choices** switches
between a shared list and choices for that product only.

## Endpoints

Admins only, under `/api/v1/cms/choice-lists`.

| Endpoint | Body | Result |
|---|---|---|
| `GET /` | none | `{ items[] }`, each with `options[]` and `uses[]` |
| `POST /` | `{ name, options[], releaseId, useWhereSame }` | The list |
| `PUT /{id}` | `{ name, options[], updatedAt }` | The list |
| `DELETE /{id}?updatedAt=` | none | `204`, only when nothing on the menu uses it |

| Error | When |
|---|---|
| `409 edit_conflict` | Someone else changed the list or the menu first |
| `409 choice_list_exists` | The name is taken |
| `409 choice_list_in_use` | A product still uses it |
| `422 invalid_edit` | Two choices with one name, or fewer choices than a question asks for |

Audit actions: `choice_list.created`, `choice_list.updated`, `choice_list.removed`.
