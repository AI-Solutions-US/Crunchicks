"""What the picture service is asked for.

Staff give a name and, if they like, a note; everything about light, angle, and
background is fixed here, so that all pictures of the menu belong together.
"""

from __future__ import annotations

import re
from typing import Literal

from app.features.ingredients.models import Kind

Subject = Literal["dish"] | Kind

_LOOK = (
    "Photorealistic high-end commercial food photograph, looks like a real photo. "
    "Soft daylight from the upper left, true-to-life colours, crisp natural texture, "
    "rich depth and volume, sharp focus on the food, 85mm lens."
)
_DISH_FRAME = (
    "Three-quarter view from slightly above. The whole dish is centred and completely "
    "in the frame with empty space around it, on a plain seamless warm cream background "
    "with one soft shadow under it. Plain unbranded tableware, no lettering anywhere."
)
# Blue is the one colour food does not have, so the CMS can cut it away.
_CUT_OUT_FRAME = (
    "Seen from the front and a little from above. The one object is centred and completely "
    "in the frame with empty space around it, floating on a perfectly uniform pure blue "
    "#0000FF studio background without shadow, floor, or reflection. No lettering anywhere."
)
_SHAPES: dict[str, str] = {
    "bread": "{name}, freshly baked and toasted, one piece on its own",
    "protein": "{name}, freshly cooked, one restaurant portion on its own without a plate",
    "topping": "{name}, fresh, the small amount that goes into one sandwich, on its own without a plate",
    "sauce": "{name} dipping sauce in one small round plain white cup, thick and glossy",
    "side": "One small serving of {name} on its own",
    "drink": "One glass of {name}, cold, with fine condensation",
    "other": "{name}, one portion on its own",
}
# "Combo adds a small side, buttermilk biscuit, and drink." is not in the picture.
_EXTRAS = re.compile(r"^(the )?(combo|meal)\b|\bcombo (adds|has)\b", re.IGNORECASE)


def build_prompt(
    subject: Subject, name: str, *, description: str, details: str, guided: bool
) -> str:
    name = _sentence(name)
    if subject == "dish":
        content = " ".join(
            sentence
            for sentence in re.split(r"(?<=[.!?])\s+", description.strip())
            if sentence and not _EXTRAS.search(sentence)
        )
        parts = [f"{name}, freshly made and ready to serve."]
        if content:
            parts.append(f"It is made of exactly this and nothing else: {_sentence(content)}.")
        frame = _DISH_FRAME
    else:
        parts = [f"{_SHAPES[subject].format(name=name)}."]
        frame = _CUT_OUT_FRAME
    if details.strip():
        parts.append(f"{_sentence(details)}.")
    if guided:
        parts.append(
            f"Image 1 shows the real {name}. Keep the same food: the same ingredients, amounts, "
            "shapes, and colours. Make it a new, sharper photograph with the light, angle, and "
            "background described here."
        )
    # The food comes first: the model gives the first words the most weight.
    return " ".join([*parts, _LOOK, frame])


def _sentence(text: str) -> str:
    return " ".join(text.split()).rstrip(".")
