/**
 * Filipino Food Potassium (K) & Phosphorus (P) Reference Database (Educational Estimates).
 * Stored as a standalone data module so entries can be expanded or refined easily.
 * Reference sources: NKF KDOQI Nutrition Guidelines, USDA FoodData Central, & DOST-FNRI PhilFCT.
 * Note: Actual potassium and phosphorus content varies by soil, ripeness, cooking method, and brand additives.
 */

export type PotassiumLevel = 'low' | 'moderate' | 'high';

export type RenalFoodGroup =
  | 'Staples & Grains'
  | 'Vegetables'
  | 'Fruits'
  | 'Proteins & Ulam'
  | 'Beverages & Condiments';

export interface FilipinoRenalFood {
  id: string;
  name: string;
  group: RenalFoodGroup;
  servingLabel: string;
  potassiumMg: number;
  phosphorusMg: number;
  potassiumFlag: PotassiumLevel;
  note: string;
}

export const FILIPINO_RENAL_FOODS: FilipinoRenalFood[] = [
  // Staples & Grains
  { id: 'white-rice-1cup', name: 'Steamed White Rice (Kanin)', group: 'Staples & Grains', servingLabel: '1 cup cooked (~160 g)', potassiumMg: 55, phosphorusMg: 68, potassiumFlag: 'low', note: 'Often preferred over brown rice in strict potassium/phosphorus renal plans.' },
  { id: 'brown-rice-1cup', name: 'Brown Rice (Cooked)', group: 'Staples & Grains', servingLabel: '1 cup cooked (~160 g)', potassiumMg: 154, phosphorusMg: 162, potassiumFlag: 'moderate', note: 'Higher phosphorus and potassium than white rice.' },
  { id: 'pandesal-1pc', name: 'Pandesal (Plain, 1 pc)', group: 'Staples & Grains', servingLabel: '1 piece (~35 g)', potassiumMg: 45, phosphorusMg: 42, potassiumFlag: 'low', note: 'Check bakery labels for phosphate baking powders if on strict P limits.' },
  { id: 'white-bread-1slice', name: 'White Loaf Bread (Tasty, 1 slice)', group: 'Staples & Grains', servingLabel: '1 slice (~28 g)', potassiumMg: 32, phosphorusMg: 28, potassiumFlag: 'low', note: 'Lower in potassium and phosphorus than whole-wheat loaves.' },
  { id: 'bihon-noodles-1cup', name: 'Bihon / Rice Noodles (Cooked)', group: 'Staples & Grains', servingLabel: '1 cup cooked (~140 g)', potassiumMg: 15, phosphorusMg: 35, potassiumFlag: 'low', note: 'Very low in both potassium and phosphorus; watch salty sauces.' },
  { id: 'sotanghon-1cup', name: 'Sotanghon / Glass Noodles (Cooked)', group: 'Staples & Grains', servingLabel: '1 cup cooked (~140 g)', potassiumMg: 18, phosphorusMg: 22, potassiumFlag: 'low', note: 'Very low K and P staple for clear soups and stir-fries.' },
  { id: 'kamote-1med', name: 'Boiled Kamote (Sweet Potato)', group: 'Staples & Grains', servingLabel: '1 medium (~115 g)', potassiumMg: 390, phosphorusMg: 54, potassiumFlag: 'high', note: 'High potassium; peeling, cubing, and double-boiling lowers K but does not eliminate it.' },
  { id: 'potato-boiled-1med', name: 'Boiled Potato (Patatas)', group: 'Staples & Grains', servingLabel: '1 medium (~135 g)', potassiumMg: 440, phosphorusMg: 55, potassiumFlag: 'high', note: 'High potassium staple; common hidden source in menudo/caldereta/nilaga.' },

  // Vegetables
  { id: 'sayote-halfcup', name: 'Sayote (Chayote, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~80 g)', potassiumMg: 105, phosphorusMg: 18, potassiumFlag: 'low', note: 'Renal-friendly vegetable for tinola and ginisa.' },
  { id: 'upo-halfcup', name: 'Upo (Bottle Gourd, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~75 g)', potassiumMg: 120, phosphorusMg: 10, potassiumFlag: 'low', note: 'Low in potassium and phosphorus.' },
  { id: 'repolyo-halfcup', name: 'Repolyo (Cabbage, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~75 g)', potassiumMg: 145, phosphorusMg: 24, potassiumFlag: 'low', note: 'Classic low-potassium vegetable for nilaga and stir-fries.' },
  { id: 'pipino-halfcup', name: 'Pipino (Cucumber, Peeled)', group: 'Vegetables', servingLabel: '1/2 cup sliced (~60 g)', potassiumMg: 85, phosphorusMg: 14, potassiumFlag: 'low', note: 'Refreshing low-potassium side.' },
  { id: 'labanos-halfcup', name: 'Labanos (Radish, Sliced in Sinigang)', group: 'Vegetables', servingLabel: '1/2 cup (~60 g)', potassiumMg: 135, phosphorusMg: 12, potassiumFlag: 'low', note: 'Low K and P; skip drinking concentrated sinigang broth.' },
  { id: 'singkamas-halfcup', name: 'Singkamas (Jicama, Raw Slices)', group: 'Vegetables', servingLabel: '1/2 cup (~65 g)', potassiumMg: 98, phosphorusMg: 12, potassiumFlag: 'low', note: 'Crisp low-potassium merienda; skip salty bagoong dip.' },
  { id: 'talong-halfcup', name: 'Talong (Eggplant, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~50 g)', potassiumMg: 120, phosphorusMg: 15, potassiumFlag: 'low', note: 'Low potassium in 1/2-cup portions.' },
  { id: 'sitaw-halfcup', name: 'Sitaw (String Beans, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~60 g)', potassiumMg: 135, phosphorusMg: 25, potassiumFlag: 'low', note: 'Low-to-moderate potassium when portioned to 1/2 cup.' },
  { id: 'okra-halfcup', name: 'Okra (Boiled / Steamed)', group: 'Vegetables', servingLabel: '1/2 cup (~80 g)', potassiumMg: 108, phosphorusMg: 26, potassiumFlag: 'low', note: 'Low potassium in half-cup portions; great in sinigang or steamed sides.' },
  { id: 'pechay-halfcup', name: 'Pechay Tagalog (Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~85 g)', potassiumMg: 165, phosphorusMg: 24, potassiumFlag: 'moderate', note: 'Moderate potassium; boiling and draining cooking water lowers K.' },
  { id: 'ampalaya-halfcup', name: 'Ampalaya (Bitter Gourd, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~65 g)', potassiumMg: 210, phosphorusMg: 24, potassiumFlag: 'moderate', note: 'Moderate-to-high K; keep portions modest and avoid bitter gourd juices/concentrates.' },
  { id: 'kangkong-halfcup', name: 'Kangkong (Water Spinach, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~50 g)', potassiumMg: 180, phosphorusMg: 22, potassiumFlag: 'moderate', note: 'Moderate potassium; avoid drinking the cooking broth.' },
  { id: 'malunggay-halfcup', name: 'Malunggay Leaves (Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~35 g)', potassiumMg: 230, phosphorusMg: 38, potassiumFlag: 'high', note: 'Nutrient-dense but relatively high in potassium per cooked portion.' },
  { id: 'kalabasa-halfcup', name: 'Kalabasa (Squash, Cooked)', group: 'Vegetables', servingLabel: '1/2 cup (~100 g)', potassiumMg: 350, phosphorusMg: 36, potassiumFlag: 'high', note: 'High potassium; limit portion size in pinakbet or ginataan.' },
  { id: 'tomato-1med', name: 'Fresh Tomato (Kamatis)', group: 'Vegetables', servingLabel: '1 medium (~120 g)', potassiumMg: 290, phosphorusMg: 29, potassiumFlag: 'high', note: 'Tomato sauces and pastes are even more concentrated in potassium.' },
  { id: 'monggo-halfcup', name: 'Ginisang Monggo (Mung Beans)', group: 'Vegetables', servingLabel: '1/2 cup cooked (~100 g)', potassiumMg: 266, phosphorusMg: 100, potassiumFlag: 'high', note: 'Beans and legumes are high in both potassium and phosphorus.' },

  // Fruits
  { id: 'apple-1small', name: 'Apple (Peeled, Small)', group: 'Fruits', servingLabel: '1 small (~130 g)', potassiumMg: 125, phosphorusMg: 14, potassiumFlag: 'low', note: 'Reliable low-potassium fruit choice.' },
  { id: 'grapes-halfcup', name: 'Grapes (Ubas)', group: 'Fruits', servingLabel: '1/2 cup (~75 g)', potassiumMg: 145, phosphorusMg: 15, potassiumFlag: 'low', note: 'Low potassium and low phosphorus.' },
  { id: 'pineapple-halfcup', name: 'Pineapple (Pinya, Fresh)', group: 'Fruits', servingLabel: '1/2 cup chunks (~80 g)', potassiumMg: 90, phosphorusMg: 7, potassiumFlag: 'low', note: 'Low-potassium tropical fruit option.' },
  { id: 'pomelo-halfcup', name: 'Pomelo / Suha (2–3 Segments)', group: 'Fruits', servingLabel: '1/2 cup (~95 g)', potassiumMg: 195, phosphorusMg: 17, potassiumFlag: 'moderate', note: 'Moderate K; check with your doctor if taking medications interacting with citrus/grapefruit.' },
  { id: 'watermelon-1cup', name: 'Watermelon (Pakwan)', group: 'Fruits', servingLabel: '1 cup diced (~150 g)', potassiumMg: 170, phosphorusMg: 17, potassiumFlag: 'moderate', note: 'Low-to-moderate potassium, but counts toward fluid limits if restricted.' },
  { id: 'mango-halfcup', name: 'Ripe Mango (Sliced)', group: 'Fruits', servingLabel: '1/2 cup (~85 g)', potassiumMg: 140, phosphorusMg: 12, potassiumFlag: 'low', note: 'Low potassium at 1/2 cup; a whole large mango moves into high-K range.' },
  { id: 'guava-1med', name: 'Guava (Bayabas, 1 Medium)', group: 'Fruits', servingLabel: '1 medium (~100 g)', potassiumMg: 417, phosphorusMg: 40, potassiumFlag: 'high', note: 'Surprisingly high in potassium—limit on strict low-K renal plans.' },
  { id: 'banana-lakatan-1med', name: 'Banana (Lakatan / Saba, 1 pc)', group: 'Fruits', servingLabel: '1 medium (~110 g)', potassiumMg: 400, phosphorusMg: 25, potassiumFlag: 'high', note: 'Classic high-potassium fruit—typically limited on low-K diets.' },
  { id: 'avocado-half', name: 'Avocado (1/2 Medium)', group: 'Fruits', servingLabel: '1/2 medium (~75 g)', potassiumMg: 365, phosphorusMg: 39, potassiumFlag: 'high', note: 'Very high potassium even in half-fruit portions.' },
  { id: 'papaya-1cup', name: 'Ripe Papaya', group: 'Fruits', servingLabel: '1 cup cubed (~140 g)', potassiumMg: 260, phosphorusMg: 14, potassiumFlag: 'high', note: 'High potassium in full-cup servings.' },

  // Proteins & Ulam
  { id: 'egg-white-2pcs', name: 'Egg Whites (2 Large)', group: 'Proteins & Ulam', servingLabel: '2 egg whites (~66 g)', potassiumMg: 108, phosphorusMg: 10, potassiumFlag: 'low', note: 'Gold-standard low-phosphorus, high-biological-value protein.' },
  { id: 'whole-egg-1pc', name: 'Whole Boiled Egg (1 Large)', group: 'Proteins & Ulam', servingLabel: '1 large egg (~50 g)', potassiumMg: 63, phosphorusMg: 96, potassiumFlag: 'low', note: 'Yolk contains nearly all of the egg’s phosphorus.' },
  { id: 'chicken-breast-90g', name: 'Fresh Chicken Breast (Plain Cooked)', group: 'Proteins & Ulam', servingLabel: '3 oz / ~90 g cooked', potassiumMg: 220, phosphorusMg: 190, potassiumFlag: 'moderate', note: 'Choose fresh un-enhanced poultry; avoid phosphate-injected processed meats.' },
  { id: 'lean-pork-90g', name: 'Fresh Lean Pork Loin (Plain Cooked)', group: 'Proteins & Ulam', servingLabel: '3 oz / ~90 g cooked', potassiumMg: 270, phosphorusMg: 195, potassiumFlag: 'high', note: 'Keep to prescribed protein portion; fresh pork avoids phosphate preservatives.' },
  { id: 'bangus-tilapia-90g', name: 'Fresh Tilapia / Bangus (Plain)', group: 'Proteins & Ulam', servingLabel: '3 oz / ~90 g cooked', potassiumMg: 260, phosphorusMg: 185, potassiumFlag: 'high', note: 'Good protein; portion size matters for both K and P.' },
  { id: 'tokwa-halfcup', name: 'Firm Tofu (Tokwa)', group: 'Proteins & Ulam', servingLabel: '1/2 cup (~85 g)', potassiumMg: 120, phosphorusMg: 110, potassiumFlag: 'low', note: 'Plant phosphorus is absorbed less efficiently (~30–50%) than phosphate additives.' },
  { id: 'sardines-canned-1srv', name: 'Canned Sardines (with Bones)', group: 'Proteins & Ulam', servingLabel: '1/2 can (~75 g)', potassiumMg: 295, phosphorusMg: 360, potassiumFlag: 'high', note: 'Very high in phosphorus (edible bones) and sodium.' },
  { id: 'hotdog-processed-1pc', name: 'Processed Hotdog / Tocino / Corned Beef', group: 'Proteins & Ulam', servingLabel: '1 serving (~60 g)', potassiumMg: 160, phosphorusMg: 195, potassiumFlag: 'moderate', note: 'Often contains inorganic phosphate additives (~90–100% absorbed).' },

  // Beverages & Condiments
  { id: 'buko-water-1cup', name: 'Buko Juice (Coconut Water)', group: 'Beverages & Condiments', servingLabel: '1 cup (~240 ml)', potassiumMg: 580, phosphorusMg: 48, potassiumFlag: 'high', note: 'Extremely high in potassium—important caution for CKD/hyperkalemia.' },
  { id: 'brewed-coffee-1cup', name: 'Black Brewed Coffee (1 Cup)', group: 'Beverages & Condiments', servingLabel: '1 cup (~240 ml)', potassiumMg: 116, phosphorusMg: 7, potassiumFlag: 'low', note: 'Low K/P when plain; avoid 3-in-1 creamer sachets containing phosphate stabilizers.' },
  { id: 'calamansi-water-1cup', name: 'Diluted Calamansi Water (Unsweetened)', group: 'Beverages & Condiments', servingLabel: '1 cup (240 ml, 2 pcs)', potassiumMg: 35, phosphorusMg: 5, potassiumFlag: 'low', note: 'Very low potassium and phosphorus; still counts toward fluid limits if prescribed.' },
  { id: 'cola-1can', name: 'Dark Cola Soda', group: 'Beverages & Condiments', servingLabel: '1 can (~330 ml)', potassiumMg: 10, phosphorusMg: 55, potassiumFlag: 'low', note: 'Contains phosphoric acid (inorganic phosphorus, near-100% absorption).' },
  { id: 'patis-toyo-1tbsp', name: 'Soy Sauce / Patis (1 tbsp)', group: 'Beverages & Condiments', servingLabel: '1 tbsp (15 ml)', potassiumMg: 65, phosphorusMg: 24, potassiumFlag: 'low', note: 'Low K/P, but very high sodium—use sparingly if managing blood pressure or fluid.' },
  { id: 'gata-quartercup', name: 'Coconut Milk (Gata)', group: 'Beverages & Condiments', servingLabel: '1/4 cup (~60 ml)', potassiumMg: 158, phosphorusMg: 60, potassiumFlag: 'moderate', note: 'Potassium adds up quickly in rich ginataan dishes.' },
];
