import type { MenuCategory, MenuItem, MenuPromotion } from "../types/menu.types";

export const menuCategories: MenuCategory[] = [
  { id: "limited", name: "Limited Time Items", href: "/menu/section/limited", art: "pie" },
  { id: "sandwiches", name: "Sandwiches", href: "/menu/section/sandwiches", art: "sandwich" },
  { id: "bundles", name: "Build Your Own Bundle", href: "/menu/bundle/bundle-1", art: "meal" },
  { id: "chicken", name: "Signature Chicken", href: "/menu/section/chicken", art: "chicken" },
  { id: "tenders", name: "Tenders", href: "/menu/section/tenders", art: "tenders" },
  { id: "wraps", name: "Chicken Wraps", href: "/menu/section/wraps", art: "wrap" },
  { id: "wings", name: "Wings", href: "/menu/section/wings", art: "wings" },
  { id: "seafood", name: "Seafood", href: "/menu/section/seafood", art: "seafood" },
  { id: "family", name: "Family Style Meals", href: "/menu/section/family", art: "meal" },
  { id: "sides", name: "Sides & Sweets", href: "/menu/section/sides", art: "fries" },
  { id: "faves", name: "Crunchicks Faves", href: "/menu/section/faves", art: "sandwich" },
  { id: "drinks", name: "Drinks", href: "/menu/section/drinks", art: "drink" },
  { id: "kids", name: "Kids Meals", href: "/menu/section/kids", art: "meal" },
  { id: "sauces", name: "Sauces", href: "/menu/section/sauces", art: "sauce" },
];

export const menuPromotions: MenuPromotion[] = [
  {
    id: "apple-crisp",
    title: "Sweeten the season",
    description: "Try our NEW Apple Crisp cup",
    href: "/menu/section/limited",
    art: "pie",
  },
  {
    id: "honey-biscuit-promo",
    title: "NEW Honey Chicken Biscuit",
    description: "Get one. Then understand why you need another.",
    href: "/menu/picker/honey-biscuit",
    art: "biscuit",
  },
  {
    id: "apple-pie-promo",
    title: "Free Apple Pie",
    description: "Add a FREE Apple Pie with a $10 minimum purchase.",
    href: "/menu/section/sides",
    art: "pie",
  },
  {
    id: "family-meal-promo",
    title: "Family Meal Deal",
    description: "10 pieces, 2 large sides and 5 biscuits.",
    href: "/menu/section/family",
    art: "family",
  },
];

export const menuItems: MenuItem[] = [
  { id: "spicy-sandwich", name: "Spice City Sandwich", description: "Two crispy chicken fillets, on a buttery toasted brioche. Valid from 11/19-11/22 only.", price: 6.0, categoryId: "limited", art: "spicy-sandwich" },
  { id: "apple-pie", name: "Cinnamon Apple Pie", description: "A warm cinnamon apple pie with a flaky golden crust.", price: 3.49, categoryId: "limited", art: "pie" },
  { id: "classic-sandwich", name: "Classic Chicken Sandwich", description: "Classic crispy chicken fillet on brioche, with pickles & mayo.", price: 5.99, categoryId: "sandwiches", art: "sandwich" },
  { id: "spicy-classic", name: "Spicy Chicken Sandwich", description: "Classic crispy chicken fillet on brioche, with pickles & spicy mayo.", price: 5.99, categoryId: "sandwiches", art: "spicy-sandwich" },
  { id: "bacon-sandwich", name: "Bacon & Cheese Chicken Sandwich", description: "Classic crispy chicken fillet on brioche with bacon & cheese.", price: 7.49, categoryId: "sandwiches", art: "sandwich" },
  { id: "honey-biscuit", name: "Honey Chicken Biscuit", description: "Classic crispy chicken fillet on a buttermilk biscuit with honey.", price: 4.99, categoryId: "sandwiches", art: "biscuit" },
  { id: "signature-3", name: "3Pc Signature Chicken", description: "Three pieces of signature chicken, marinated and battered by hand.", price: 8.99, categoryId: "chicken", art: "chicken" },
  { id: "signature-5", name: "5Pc Signature Chicken", description: "Five pieces of signature chicken for a bigger craving.", price: 12.99, categoryId: "chicken", art: "chicken" },
  { id: "tenders-3", name: "3Pc Tenders", description: "Three crispy tenders with your choice of dipping sauce.", price: 7.99, categoryId: "tenders", art: "tenders" },
  { id: "tenders-5", name: "5Pc Tenders", description: "Five crispy tenders, ready to share or keep all to yourself.", price: 10.99, categoryId: "tenders", art: "tenders" },
  { id: "wrap", name: "Chicken Wrap", description: "A convenient chicken wrap with crunchy slaw and pickles.", price: 5.49, categoryId: "wraps", art: "wrap" },
  { id: "spicy-wrap", name: "Spicy Chicken Wrap", description: "A chicken wrap with a spicy finish and cool slaw.", price: 5.49, categoryId: "wraps", art: "wrap" },
  { id: "wings-6", name: "6Pc Wings", description: "Six pieces of classic bone-in wings.", price: 9.49, categoryId: "wings", art: "wings" },
  { id: "wings-12", name: "12Pc Wings", description: "Twelve classic bone-in wings for the whole table.", price: 17.99, categoryId: "wings", art: "wings" },
  { id: "shrimp", name: "Seafood Shrimp", description: "Golden crispy shrimp with a classic dipping sauce.", price: 6.99, categoryId: "seafood", art: "seafood" },
  { id: "family-8", name: "8Pc Family Meal", description: "Eight pieces of chicken, two large sides and four biscuits.", price: 28.99, categoryId: "family", art: "meal" },
  { id: "family-12", name: "12Pc Family Feast", description: "Twelve pieces of chicken, three large sides and six biscuits.", price: 38.99, categoryId: "family", art: "meal" },
  { id: "fries", name: "Cajun Fries", description: "Seasoned Cajun fries, crispy and golden.", price: 3.49, categoryId: "sides", art: "fries" },
  { id: "biscuit", name: "Buttermilk Biscuit", description: "A warm buttermilk biscuit baked fresh.", price: 1.99, categoryId: "sides", art: "biscuit" },
  { id: "faves-combo", name: "$6 Faves Combo", description: "A fan-favorite combo at a favorite price.", price: 6.0, categoryId: "faves", art: "meal" },
  { id: "drink", name: "Small Drink", description: "A cold fountain drink in your choice of flavor.", price: 1.99, categoryId: "drinks", art: "drink" },
  { id: "lemonade", name: "Lemonade", description: "A refreshing lemonade with ice.", price: 2.49, categoryId: "drinks", art: "drink" },
  { id: "kids-meal", name: "Kids Chicken Meal", description: "A kid-sized chicken meal with a side and drink.", price: 6.49, categoryId: "kids", art: "meal" },
  { id: "sauce-cup", name: "Dipping Sauce", description: "An extra cup of your favorite dipping sauce.", price: 0.49, categoryId: "sauces", art: "sauce" },
];

