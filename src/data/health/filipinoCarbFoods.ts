/**
 * Filipino Food Carbohydrate Reference Database (Educational Estimates).
 * Stored as a standalone data module so entries can be expanded or refined easily.
 * Reference sources: DOST-FNRI Philippine Food Composition Tables (PhilFCT) & ADA Exchange Lists.
 */

export type CarbFoodGroup =
  | 'Rice & Grains'
  | 'Bread & Bakery'
  | 'Noodles & Pasta'
  | 'Ulam (Main Dishes)'
  | 'Fruits'
  | 'Merienda & Drinks';

export interface FilipinoCarbFood {
  id: string;
  name: string;
  group: CarbFoodGroup;
  servingLabel: string;
  carbsG: number;
  fiberG: number;
  note: string;
}

export const FILIPINO_CARB_FOODS: FilipinoCarbFood[] = [
  // Rice & Grains
  { id: 'white-rice-1cup', name: 'Steamed White Rice (Kanin)', group: 'Rice & Grains', servingLabel: '1 cup cooked (~160 g)', carbsG: 45, fiberG: 0.6, note: 'Standard carinderia cup is ~1 cup; half-cup (~22–23 g carbs) is a common meal-plan swap.' },
  { id: 'brown-rice-1cup', name: 'Brown Rice (Cooked)', group: 'Rice & Grains', servingLabel: '1 cup cooked (~160 g)', carbsG: 42, fiberG: 3.5, note: 'Similar total carbs to white rice, with higher fiber that slows post-meal glucose rise.' },
  { id: 'red-rice-1cup', name: 'Red / Black Rice (Cooked)', group: 'Rice & Grains', servingLabel: '1 cup cooked (~160 g)', carbsG: 41, fiberG: 3.2, note: 'Whole-grain option with anthocyanins and more fiber than polished white rice.' },
  { id: 'adlai-1cup', name: 'Adlai (Job’s Tears, Cooked)', group: 'Rice & Grains', servingLabel: '1 cup cooked (~155 g)', carbsG: 36, fiberG: 3.8, note: 'Philippine heritage grain with lower glycemic load and higher protein/fiber than white rice.' },
  { id: 'sinangag-1cup', name: 'Garlic Fried Rice (Sinangag)', group: 'Rice & Grains', servingLabel: '1 cup cooked (~165 g)', carbsG: 46, fiberG: 0.7, note: 'Similar carbs to plain rice plus added cooking oil.' },
  { id: 'lugaw-1bowl', name: 'Plain Lugaw / Congee', group: 'Rice & Grains', servingLabel: '1 medium bowl (~240 ml)', carbsG: 28, fiberG: 0.4, note: 'Higher water content per bowl, but digests quickly; pair with egg or chicken.' },
  { id: 'arroz-caldo-1bowl', name: 'Arroz Caldo (with Chicken & Egg)', group: 'Rice & Grains', servingLabel: '1 medium bowl (~280 ml)', carbsG: 32, fiberG: 0.6, note: 'Protein from chicken and boiled egg helps blunt the glucose spike vs. plain lugaw.' },
  { id: 'champorado-1bowl', name: 'Champorado (Sweetened)', group: 'Rice & Grains', servingLabel: '1 medium bowl (~240 ml)', carbsG: 48, fiberG: 1.8, note: 'Glutinous rice plus sugar/milk; high glycemic load.' },
  { id: 'corn-grits-1cup', name: 'Mais / Corn Grits (Cooked)', group: 'Rice & Grains', servingLabel: '1 cup cooked (~160 g)', carbsG: 34, fiberG: 2.8, note: 'Traditional Visayan/Mindanao staple with lower carbs per cup than white rice.' },
  { id: 'oatmeal-1cup', name: 'Rolled Oats (Cooked in Water)', group: 'Rice & Grains', servingLabel: '1 cup cooked (~230 g)', carbsG: 27, fiberG: 4.0, note: 'Rich in soluble beta-glucan fiber.' },

  // Bread & Bakery
  { id: 'pandesal-1pc', name: 'Pandesal (Regular Bakery Size)', group: 'Bread & Bakery', servingLabel: '1 piece (~35 g)', carbsG: 18, fiberG: 0.9, note: '2 pieces ≈ 36 g carbs (almost one cup of rice).' },
  { id: 'tasty-bread-1slice', name: 'White Loaf Bread (Tasty)', group: 'Bread & Bakery', servingLabel: '1 slice (~28 g)', carbsG: 15, fiberG: 0.6, note: 'Watch sweet fillings like jam or condensed milk.' },
  { id: 'wheat-bread-1slice', name: 'Whole Wheat Bread', group: 'Bread & Bakery', servingLabel: '1 slice (~30 g)', carbsG: 13, fiberG: 2.0, note: 'Check label for whole-wheat flour as first ingredient.' },
  { id: 'pan-de-coco-1pc', name: 'Pan de Coco (Bakery Size)', group: 'Bread & Bakery', servingLabel: '1 piece (~60 g)', carbsG: 34, fiberG: 2.2, note: 'Sweetened coconut filling adds extra sugar on top of the white roll.' },
  { id: 'spanish-bread-1pc', name: 'Spanish Bread', group: 'Bread & Bakery', servingLabel: '1 piece (~50 g)', carbsG: 29, fiberG: 0.8, note: 'Sweet butter-sugar breadcrumb filling raises glycemic load.' },
  { id: 'ensaymada-1pc', name: 'Ensaymada (Medium)', group: 'Bread & Bakery', servingLabel: '1 piece (~65 g)', carbsG: 36, fiberG: 1.0, note: 'High in refined flour, sugar, and butter.' },
  { id: 'skyflakes-1pack', name: 'Soda Crackers (e.g., SkyFlakes)', group: 'Bread & Bakery', servingLabel: '1 single pack (3 crackers, 25 g)', carbsG: 18, fiberG: 0.7, note: 'Convenient portion-controlled snack; pair with cheese or peanut butter.' },

  // Noodles & Pasta
  { id: 'pancit-bihon-1cup', name: 'Pancit Bihon Guisado', group: 'Noodles & Pasta', servingLabel: '1 cup (~140 g)', carbsG: 34, fiberG: 1.8, note: 'Rice noodles with vegetables; avoid pairing with white rice on the same plate.' },
  { id: 'pancit-canton-1cup', name: 'Pancit Canton (Guisado)', group: 'Noodles & Pasta', servingLabel: '1 cup (~150 g)', carbsG: 38, fiberG: 2.0, note: 'Wheat egg noodles; instant pack (60 g dry) is ~40 g carbs.' },
  { id: 'sotanghon-soup-1bowl', name: 'Sotanghon Chicken Soup', group: 'Noodles & Pasta', servingLabel: '1 medium bowl (~260 ml)', carbsG: 29, fiberG: 0.8, note: 'Mung-bean glass noodles have a lower glycemic index than wheat noodles.' },
  { id: 'mami-noodle-soup-1bowl', name: 'Beef / Chicken Mami Noodle Soup', group: 'Noodles & Pasta', servingLabel: '1 regular bowl (~350 ml)', carbsG: 42, fiberG: 2.0, note: 'Count as your main carb; skip pairing with siopao or extra rice.' },
  { id: 'filipino-spaghetti-1cup', name: 'Filipino-Style Sweet Spaghetti', group: 'Noodles & Pasta', servingLabel: '1 cup (~180 g)', carbsG: 44, fiberG: 2.2, note: 'Sweetened banana-ketchup sauce adds extra simple sugars.' },
  { id: 'palabok-1cup', name: 'Pancit Palabok', group: 'Noodles & Pasta', servingLabel: '1 cup (~175 g)', carbsG: 37, fiberG: 1.5, note: 'Rice noodles with thickened annatto sauce.' },

  // Ulam (Main Dishes)
  { id: 'chicken-adobo-1srv', name: 'Chicken / Pork Adobo (Classic)', group: 'Ulam (Main Dishes)', servingLabel: '1 serving (~120 g meat)', carbsG: 4, fiberG: 0.2, note: 'Low-carb unless prepared with added sugar or potatoes.' },
  { id: 'chicken-inasal-1pc', name: 'Chicken Inasal (Leg / Quarter, Grilled)', group: 'Ulam (Main Dishes)', servingLabel: '1 piece (~160 g)', carbsG: 3, fiberG: 0.1, note: 'High-protein, low-carb anchor; watch unlimited rice refills.' },
  { id: 'sinigang-baboy-1bowl', name: 'Sinigang na Baboy / Bangus (with veggies)', group: 'Ulam (Main Dishes)', servingLabel: '1 bowl (~250 ml)', carbsG: 9, fiberG: 2.5, note: 'Mostly broth, protein, and non-starchy vegetables; gabi adds ~6–8 g carbs per piece.' },
  { id: 'tinola-1bowl', name: 'Chicken Tinola (with sayote/papaya)', group: 'Ulam (Main Dishes)', servingLabel: '1 bowl (~250 ml)', carbsG: 7, fiberG: 2.0, note: 'Naturally low-carb and diabetes-friendly ulam.' },
  { id: 'chop-suey-1cup', name: 'Chop Suey (Mixed Stir-Fry Veggies)', group: 'Ulam (Main Dishes)', servingLabel: '1 cup (~150 g)', carbsG: 10, fiberG: 3.2, note: 'High-volume, fiber-rich vegetable side with light cornstarch glaze.' },
  { id: 'laing-halfcup', name: 'Laing (Taro Leaves in Coconut Milk)', group: 'Ulam (Main Dishes)', servingLabel: '1/2 cup (~110 g)', carbsG: 9, fiberG: 3.8, note: 'Low-carb, high-fiber Bicolano vegetable dish; rich in coconut fat.' },
  { id: 'bicol-express-halfcup', name: 'Bicol Express (Pork & Chilies in Gata)', group: 'Ulam (Main Dishes)', servingLabel: '1/2 cup (~120 g)', carbsG: 6, fiberG: 1.2, note: 'Low in carbs; watch saturated fat and sodium from bagoong.' },
  { id: 'pinakbet-1cup', name: 'Pinakbet (Mixed Vegetables)', group: 'Ulam (Main Dishes)', servingLabel: '1 cup (~150 g)', carbsG: 12, fiberG: 3.5, note: 'Kalabasa contributes most of the carbs; ampalaya & okra are very low-carb.' },
  { id: 'ginisang-monggo-1cup', name: 'Ginisang Monggo (Mung Bean Stew)', group: 'Ulam (Main Dishes)', servingLabel: '1 cup (~200 g)', carbsG: 24, fiberG: 7.5, note: 'Plant protein + high fiber; count as a partial starch swap for rice.' },
  { id: 'kare-kare-1cup', name: 'Kare-Kare (with Peanut Sauce)', group: 'Ulam (Main Dishes)', servingLabel: '1 cup (~200 g)', carbsG: 16, fiberG: 3.0, note: 'Toasted rice powder thickener and peanut sauce add moderate carbs.' },
  { id: 'menudo-afritada-1cup', name: 'Menudo / Afritada (with Potato & Carrots)', group: 'Ulam (Main Dishes)', servingLabel: '1 cup (~180 g)', carbsG: 18, fiberG: 2.5, note: 'Potatoes, carrots, and tomato sauce add carbs.' },
  { id: 'inihaw-bangus-1srv', name: 'Grilled Bangus / Tilapia', group: 'Ulam (Main Dishes)', servingLabel: '1 medium fillet (~120 g)', carbsG: 0, fiberG: 0, note: 'Virtually zero carbs; great protein anchor for balanced plates.' },
  { id: 'tortang-talong-1pc', name: 'Tortang Talong (Eggplant Omelette)', group: 'Ulam (Main Dishes)', servingLabel: '1 medium piece', carbsG: 8, fiberG: 3.0, note: 'Low-carb vegetable + egg dish.' },
  { id: 'lumpiang-shanghai-3pcs', name: 'Lumpiang Shanghai (Fried)', group: 'Ulam (Main Dishes)', servingLabel: '3 small pieces (~75 g)', carbsG: 14, fiberG: 0.8, note: 'Wrapper + sweet chili dipping sauce add carbs.' },

  // Fruits
  { id: 'mango-ripe-half', name: 'Ripe Carabao Mango', group: 'Fruits', servingLabel: '1/2 medium cheek (~85 g)', carbsG: 15, fiberG: 1.5, note: '1 whole medium mango is ~30 g carbs (2 fruit exchanges).' },
  { id: 'banana-lakatan-1med', name: 'Banana (Lakatan / Latundan)', group: 'Fruits', servingLabel: '1 small-medium piece (~90 g)', carbsG: 21, fiberG: 2.3, note: 'Smaller saba/latundan pieces are closer to 15 g carbs.' },
  { id: 'saba-boiled-1pc', name: 'Boiled Saba Banana', group: 'Fruits', servingLabel: '1 medium piece (~70 g)', carbsG: 18, fiberG: 2.0, note: 'Avoid sugar-coated banana cue if limiting simple sugars.' },
  { id: 'lanzones-10pcs', name: 'Lanzones', group: 'Fruits', servingLabel: '10 small pieces (~100 g edible)', carbsG: 15, fiberG: 2.0, note: 'Easy to overeat—portion out 8–10 pieces in a small bowl.' },
  { id: 'rambutan-6pcs', name: 'Rambutan', group: 'Fruits', servingLabel: '6 medium pieces (~90 g edible)', carbsG: 16, fiberG: 1.0, note: 'Portion-friendly seasonal fruit (~1 fruit exchange).' },
  { id: 'pomelo-suha-3seg', name: 'Pomelo / Suha (Davao)', group: 'Fruits', servingLabel: '3 medium segments (~150 g)', carbsG: 14, fiberG: 1.8, note: 'Low-glycemic, refreshing Philippine citrus option.' },
  { id: 'guava-1med', name: 'Guava (Bayabas, Fresh)', group: 'Fruits', servingLabel: '1 medium piece (~100 g)', carbsG: 14, fiberG: 5.4, note: 'One of the highest-fiber local fruits; gentle on post-meal glucose.' },
  { id: 'papaya-1slice', name: 'Ripe Papaya', group: 'Fruits', servingLabel: '1 cup cubed (~140 g)', carbsG: 15, fiberG: 2.5, note: 'Gentle portion-friendly Filipino fruit.' },
  { id: 'apple-1small', name: 'Apple / Pear (Small)', group: 'Fruits', servingLabel: '1 small piece (~130 g)', carbsG: 18, fiberG: 3.2, note: 'Eat with skin for maximum fiber.' },

  // Merienda & Drinks
  { id: 'turon-1pc', name: 'Turon (Banana Spring Roll with Sugar)', group: 'Merienda & Drinks', servingLabel: '1 piece (~95 g)', carbsG: 35, fiberG: 2.2, note: 'Saba + lumpia wrapper + caramelized sugar.' },
  { id: 'suman-malagkit-1pc', name: 'Suman Malagkit (Plain, 1 roll)', group: 'Merienda & Drinks', servingLabel: '1 small roll (~90 g)', carbsG: 38, fiberG: 1.0, note: 'Glutinous rice is dense in carbs; skip extra latik/sugar dipping.' },
  { id: 'bibingka-puto-2pcs', name: 'Puto (Steamed Rice Cake)', group: 'Merienda & Drinks', servingLabel: '2 medium pieces (~80 g)', carbsG: 34, fiberG: 0.6, note: 'Made from rice flour and sugar.' },
  { id: 'taho-small-cup', name: 'Taho (Silken Tofu with Arnibal & Sago)', group: 'Merienda & Drinks', servingLabel: '1 small cup (~200 ml)', carbsG: 28, fiberG: 0.6, note: 'Request half-arnibal (less syrup) and no sago to cut carbs nearly in half.' },
  { id: 'halo-halo-regular', name: 'Halo-Halo (Regular Cup)', group: 'Merienda & Drinks', servingLabel: '1 regular glass (~350 ml)', carbsG: 62, fiberG: 3.0, note: 'Sweetened beans, leche flan, ube halaya, and evaporated milk make this a high-carb treat.' },
  { id: 'kamote-boiled-1med', name: 'Boiled Kamote (Sweet Potato)', group: 'Merienda & Drinks', servingLabel: '1 small-medium (~100 g)', carbsG: 20, fiberG: 3.0, note: 'Higher fiber complex carb alternative to pastries.' },
  { id: 'calamansi-unsweetened', name: 'Fresh Calamansi Juice (Unsweetened)', group: 'Merienda & Drinks', servingLabel: '1 glass (250 ml, 3–4 pcs)', carbsG: 4, fiberG: 0.2, note: 'Refreshing zero-added-sugar swap for iced tea or soda.' },
  { id: '3in1-coffee-1sachet', name: '3-in-1 Instant Coffee Sachet', group: 'Merienda & Drinks', servingLabel: '1 sachet (~20 g)', carbsG: 15, fiberG: 0, note: 'Mostly added sugar and creamer; black coffee is 0 g carbs.' },
  { id: 'milk-tea-regular', name: 'Milk Tea with Pearls (100% Sugar, Medium)', group: 'Merienda & Drinks', servingLabel: '1 medium cup (~500 ml)', carbsG: 58, fiberG: 0, note: 'Very high liquid sugar load; 0–25% sugar without pearls drops carbs sharply.' },
];
