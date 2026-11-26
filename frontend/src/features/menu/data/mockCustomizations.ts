import type {
  ModifierGroup,
  ModifierOption,
  ProductCustomization,
  RecommendedAddOn,
} from "../types/customization.types";
import type { MenuItem } from "../types/menu.types";

const honeyDescription =
  "Popeyes famous juicy chicken breast, marinated in Louisiana seasonings and coated in our crunchy southern breading, served on a warm buttermilk biscuit with honey sauce packets on the side";

const classicDescription =
  "A juicy chicken breast fillet marinated in Popeyes seasonings, hand battered and breaded in our buttermilk system, fried until golden brown. Sandwiched between two buttery toasted brioche buns, topped with our barrel cured pickle slices, classic mayo, and your choice of one of our signature spreads.";

const baconDescription =
  "A juicy chicken breast fillet marinated in Popeyes seasonings, hand battered and breaded in our buttermilk system, fried until golden brown. Sandwiched between two buttery toasted brioche buns, topped with our barrel cured pickle slices, classic mayo, Havarti cheese and bacon.";

export const recommendedAddOns: RecommendedAddOn[] = [
  { id: "family-mac", label: "Family Homestyle Mac & Cheese", calories: 850, priceDelta: 7.99, art: "sides" },
  { id: "large-diet-coke", label: "Large Diet Coke", calories: 0, priceDelta: 5.29, art: "drink" },
  { id: "small-coke", label: "Small Coca-Cola", calories: 200, priceDelta: 2.49, art: "drink" },
  { id: "jalapenos", label: "3 Jalapeño Peppers", calories: 5, priceDelta: 1.19, art: "sauce" },
  { id: "family-fries", label: "Family Cajun Fries", calories: 740, priceDelta: 6.99, art: "fries" },
  { id: "apple-pie", label: "Cinnamon Apple Pie", calories: 280, priceDelta: 1.99, art: "pie" },
];

const baconRecommendedAddOns: RecommendedAddOn[] = [
  { id: "wild-honey-mustard", label: "Wild Honey Mustard", calories: 110, priceDelta: 0.5, art: "sauce" },
  { id: "strawberry-unsweet-tea", label: "Strawberry Unsweet Tea", calories: 40, priceDelta: 4.69, art: "drink" },
  { id: "frozen-premium-lemonade", label: "Frozen Premium Lemonade", calories: 430, priceDelta: 4.69, art: "drink" },
  { id: "jalapenos", label: "3 Jalapeño Peppers", calories: 5, priceDelta: 1.19, art: "sauce" },
  { id: "classic-chicken-sandwich", label: "Classic Chicken Sandwich", calories: 284, priceDelta: 5.99, art: "sandwich" },
  { id: "spicy-chicken-sandwich", label: "Spicy Chicken Sandwich", calories: 696, priceDelta: 5.99, art: "spicy-sandwich" },
];

function radioGroup(
  id: string,
  heading: string,
  options: Array<{ id: string; label: string; calories?: number }>,
  helperText?: string,
): ModifierGroup {
  return {
    id,
    heading,
    helperText,
    required: true,
    min: 1,
    max: 1,
    layout: "radio",
    options: options.map((option) => ({
      ...option,
      art: "sauce",
    })),
  };
}

function mealGroup(options: ModifierOption[]): ModifierGroup {
  return {
    id: "meal",
    heading: "Choose Your Meal",
    required: true,
    min: 1,
    max: 1,
    layout: "cards",
    options,
  };
}

const standardMealOptions = (art: string): ModifierOption[] => [
  { id: "a-la-carte", label: "A La Carte", description: "Sandwich Only", art },
  {
    id: "regular-combo",
    label: "Regular Combo",
    description: "1 Regular Side & 1 Regular Drink",
    art: "meal",
  },
  {
    id: "large-combo",
    label: "Large Combo",
    description: "2 Regular Sides & 1 Large Drink",
    art: "family",
  },
];

const honeyMealGroup = mealGroup([
  { id: "a-la-carte", label: "A La Carte", description: "Sandwich Only", art: "biscuit" },
  {
    id: "regular-combo",
    label: "Regular Combo",
    description: "1 Regular Side & 1 Regular Drink",
    art: "meal",
  },
  {
    id: "large-combo",
    label: "Large Combo",
    description: "2 Regular Sides & 1 Large Drink",
    art: "family",
  },
]);

const honeyCustomizeGroup = radioGroup(
  "honey",
  "Customize",
  [
    { id: "honey-yes", label: "Yes" },
    { id: "honey-no", label: "No" },
  ],
  "Honey",
);

const sideOptions: ModifierOption[] = [
  { id: "cajun-fries", label: "Cajun Fries", calories: 270, art: "fries" },
  { id: "red-beans-rice", label: "Red Beans & Rice", calories: 260, art: "sides" },
  {
    id: "mashed-potatoes",
    label: "Mashed Potatoes with Cajun Gravy",
    calories: 110,
    art: "sides",
  },
  { id: "coleslaw", label: "Coleslaw", calories: 160, art: "sides" },
  {
    id: "mac-cheese",
    label: "Homestyle Mac & Cheese",
    calories: 280,
    priceDelta: 0.5,
    art: "sides",
  },
];

function sideGroup(
  id = "side",
  heading = "Choose Your Side",
  helperText?: string,
): ModifierGroup {
  return {
    id,
    heading,
    helperText,
    required: true,
    min: 1,
    max: 1,
    layout: "horizontal-rail",
    options: sideOptions,
  };
}

const drinkOptions: ModifierOption[] = [
  {
    id: "pineapple-lemonade-chilled",
    label: "Chilled Pineapple Premium Lemonade",
    calories: 420,
    priceDelta: 1.7,
    art: "drink",
  },
  {
    id: "pineapple-lemonade-frozen",
    label: "Frozen Pineapple Premium Lemonade",
    calories: 550,
    priceDelta: 1.7,
    art: "drink",
  },
  { id: "pineapple-sweet-tea", label: "Pineapple Sweet Tea", calories: 220, art: "drink" },
  { id: "pineapple-unsweet-tea", label: "Pineapple Unsweet Tea", calories: 80, art: "drink" },
  { id: "coca-cola", label: "Coca-Cola", calories: 270, art: "drink" },
  { id: "sprite", label: "Sprite", calories: 260, art: "drink" },
  { id: "cane-tea", label: "Cane Sweeeet Iced Tea", calories: 180, art: "drink" },
  { id: "dr-pepper", label: "Dr Pepper", calories: 260, art: "drink" },
  { id: "fanta-strawberry", label: "Fanta Strawberry", calories: 300, art: "drink" },
  { id: "minute-maid-lemonade", label: "Minute Maid Lemonade", calories: 270, art: "drink" },
  { id: "diet-coke", label: "Diet Coke", calories: 0, art: "drink" },
  { id: "hi-c", label: "Hi-C Flashin’ Fruit Punch", calories: 330, art: "drink" },
];

function drinkGroup(
  id = "drink",
  heading = "Choose Your Drink",
  helperText?: string,
  options = drinkOptions,
): ModifierGroup {
  return {
    id,
    heading,
    helperText,
    required: true,
    min: 1,
    max: 1,
    layout: "horizontal-rail",
    options,
  };
}

const largeDrinkOptions: ModifierOption[] = [
  { id: "large-coca-cola", label: "Large Coca-Cola", calories: 540, art: "drink" },
  { id: "large-cane-tea", label: "Large Cane Sweeeet Iced Tea", calories: 360, art: "drink" },
  { id: "large-diet-coke", label: "Large Diet Coke", calories: 0, art: "drink" },
  { id: "large-sprite", label: "Large Sprite", calories: 520, art: "drink" },
  { id: "large-dr-pepper", label: "Large Dr Pepper", calories: 530, art: "drink" },
];

const pickleMayoBaconCheeseGroups: ModifierGroup[] = [
  radioGroup(
    "pickle",
    "Pickle",
    [
      { id: "pickle-no", label: "No" },
      { id: "pickle-light", label: "Light" },
      { id: "pickle-regular", label: "Regular" },
      { id: "pickle-extra", label: "Extra" },
    ],
    "1 Cal",
  ),
  radioGroup(
    "mayo",
    "Mayo",
    [
      { id: "mayo-no", label: "No" },
      { id: "mayo-light", label: "Light" },
      { id: "mayo-regular", label: "Regular" },
      { id: "mayo-extra", label: "Extra" },
    ],
    "206 Cal",
  ),
  radioGroup(
    "bacon",
    "Bacon",
    [
      { id: "bacon-no", label: "No" },
      { id: "bacon-yes", label: "Yes" },
    ],
    "0 Cal",
  ),
  radioGroup(
    "cheese",
    "Cheese",
    [
      { id: "cheese-no", label: "No" },
      { id: "cheese-yes", label: "Yes" },
    ],
    "0 Cal",
  ),
];

const pickleMayoGroups: ModifierGroup[] = pickleMayoBaconCheeseGroups.slice(0, 2);

const sandwichPreparationGroup = radioGroup(
  "sandwich-preparation",
  "Choose Your Sandwich Preparation",
  [
    { id: "classic", label: "Classic" },
    { id: "spicy", label: "Spicy" },
    { id: "honey-bbq", label: "Honey BBQ" },
  ],
);

const wrapPreparationGroup = radioGroup(
  "tender-preparation",
  "Choose Your Tender Preparation",
  [
    { id: "classic", label: "Classic" },
    { id: "blackened", label: "Blackened" },
  ],
);

const wrapFlavorGroup = radioGroup(
  "wrap-flavor",
  "Choose Your Wrap Flavor",
  [
    { id: "mayo", label: "Mayo" },
    { id: "spicy", label: "Spicy" },
  ],
);

const wrapCustomizeGroups: ModifierGroup[] = [
  radioGroup(
    "pickle",
    "Pickle",
    [
      { id: "pickle-no", label: "No" },
      { id: "pickle-regular", label: "Regular" },
    ],
    "1 Cal",
  ),
  radioGroup(
    "cheese",
    "Cheese",
    [
      { id: "cheese-no", label: "No" },
      { id: "cheese-yes", label: "Yes" },
    ],
    "55 Cal",
  ),
  radioGroup(
    "lettuce",
    "Shredded Lettuce",
    [
      { id: "lettuce-no", label: "No" },
      { id: "lettuce-regular", label: "Regular" },
    ],
  ),
  radioGroup(
    "mayo",
    "Mayo",
    [
      { id: "mayo-no", label: "No" },
      { id: "mayo-regular", label: "Regular" },
      { id: "mayo-light", label: "Light" },
      { id: "mayo-extra", label: "Extra" },
    ],
    "154 Cal",
  ),
  radioGroup(
    "bacon",
    "Bacon",
    [
      { id: "bacon-no", label: "No" },
      { id: "bacon-yes", label: "Yes" },
    ],
    "0 Cal",
  ),
];

const wrapRegularSideGroup = sideGroup("side", "Choose Your Side", undefined);
const wrapLargeSideOneGroup = sideGroup(
  "side-1",
  "Choose Your Sides",
  "First side",
);
const wrapLargeSideTwoGroup = sideGroup(
  "side-2",
  "Choose Your Sides",
  "Second side",
);
const wrapDrinkGroup = drinkGroup("drink", "Choose Your Drink", undefined);
const largeDrinkGroup = drinkGroup(
  "drink",
  "Choose Your Drink",
  undefined,
  largeDrinkOptions,
);

const wrapMealGroup = mealGroup([
  {
    id: "a-la-carte",
    label: "A la Carte",
    description: "Entrée Only",
    art: "wrap",
    variant: {
      title: "Classic Wrap",
      price: 3.99,
      caloriesLabel: "480 - 697 Cal",
    },
  },
  {
    id: "regular-combo",
    label: "Regular Combo",
    description: "1 Regular Side & 1 Small Drink",
    art: "meal",
    variant: {
      title: "Classic Wrap Combo",
      price: 7.99,
      caloriesLabel: "590 - 2,217 Cal",
      additionalGroups: [wrapRegularSideGroup, wrapDrinkGroup],
    },
  },
  {
    id: "large-combo",
    label: "Large Combo",
    description: "2 Regular Sides, 1 Large Drink",
    art: "family",
    variant: {
      title: "Classic Wrap Large Combo",
      price: 9.99,
      caloriesLabel: "700 - 3,067 Cal",
      additionalGroups: [
        wrapLargeSideOneGroup,
        wrapLargeSideTwoGroup,
        largeDrinkGroup,
      ],
    },
  },
]);

function buildProductCustomization(
  item: MenuItem,
  groups: ModifierGroup[],
  overrides: Partial<MenuItem> = {},
  caloriesLabel = "See nutrition information",
  addOns: RecommendedAddOn[] = recommendedAddOns,
): ProductCustomization {
  return {
    product: { ...item, ...overrides },
    caloriesLabel,
    groups,
    recommendedAddOns: addOns,
  };
}

export function getMockProductCustomization(
  item: MenuItem,
): ProductCustomization {
  if (item.id === "honey-biscuit") {
    return buildProductCustomization(
      item,
      [honeyMealGroup, honeyCustomizeGroup, sideGroup("side", "Choose Your Side", "Make it a family side for $3.00"), drinkGroup("drink", "Choose Your Drink", "Make it large for $1.50")],
      {
        name: "Honey Chicken Biscuit with Bacon and Cheese Combo",
        description: honeyDescription,
        price: 11.19,
        art: "biscuit",
      },
      "1,000 - 2,410 Cal",
    );
  }

  if (item.id === "classic-sandwich") {
    return buildProductCustomization(
      item,
      [
        mealGroup(standardMealOptions("sandwich")),
        ...pickleMayoBaconCheeseGroups,
        sideGroup("side", "Choose Your Side", "Make it a family side for $3.00"),
        drinkGroup("drink", "Choose Your Drink", "Make it large for $1.50"),
      ],
      {
        name: "Classic Chicken Sandwich Combo",
        description: classicDescription,
        price: 9.99,
        art: "sandwich",
      },
      "602 - 2,326 Cal",
    );
  }

  if (item.id === "wrap") {
    return buildProductCustomization(
      item,
      [wrapMealGroup, wrapPreparationGroup, wrapFlavorGroup, ...wrapCustomizeGroups],
      {
        name: "Classic Wrap",
        description: "A crisp chicken wrap with slaw, pickles and your choice of spread.",
        price: 3.99,
        art: "wrap",
      },
      "480 - 697 Cal",
    );
  }

  if (item.id === "bacon-sandwich") {
    return buildProductCustomization(
      item,
      [
        mealGroup(standardMealOptions("sandwich")),
        sandwichPreparationGroup,
        ...pickleMayoGroups,
        sideGroup("side", "Choose Your Side", "Make it a family side for $3.00"),
        drinkGroup("drink", "Choose Your Drink", "Make it large for $1.50"),
      ],
      {
        name: "Classic Bacon & Cheese Chicken Sandwich Combo",
        description: baconDescription,
        price: 15.79,
        art: "sandwich",
      },
      "940 - 2,453 Cal",
      baconRecommendedAddOns,
    );
  }

  return buildProductCustomization(item, []);
}
