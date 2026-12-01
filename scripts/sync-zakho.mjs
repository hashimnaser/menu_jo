import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
}

const headers = {
  apikey: serviceRoleKey,
  Authorization: `Bearer ${serviceRoleKey}`,
  "Content-Type": "application/json",
};

const weekDays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const workingHours = Object.fromEntries(weekDays.map((day) => [day, { open: "11:00", close: "02:00" }]));

const categories = [
  {
    name: "سندويشات الشاورما",
    items: [
      ["شاورما عادي", 0.75, "شاورما"],
      ["شاورما عادي تشيز", 0.9, "شاورما"],
      ["شاورما سوبر", 1.25, "شاورما"],
      ["شاورما سوبر تشيز", 1.5, "شاورما"],
      ["شاورما خبز فرنسي سوبر", 1.5, "شاورما"],
      ["شاورما مكسيكي", 1.5, "شاورما"],
      ["شاورما مكسيكي سوبر", 1.75, "شاورما"],
      ["شاورما زاخو", 1.5, "شاورما"],
    ],
  },
  {
    name: "وجبات الشاورما",
    items: [
      ["شاورما عربي عادي", 2, "شاورما"],
      ["شاورما عربي تشيز", 2.25, "شاورما"],
      ["شاورما عربي سوبر", 2.5, "شاورما"],
      ["شاورما عربي سوبر تشيز", 3, "شاورما"],
      ["شاورما دبل", 3.25, "شاورما"],
      ["شاورما دبل تشيز", 4, "شاورما"],
      ["شاورما حلبي عادي", 3.5, "شاورما"],
      ["شاورما حلبي سوبر", 4.75, "شاورما"],
      ["شاورما إيطالي", 3, "شاورما"],
      ["شاورما زاخو المميزة", 3.25, "شاورما"],
      ["نصف كيلو شاورما", 5, "شاورما"],
      ["كيلو شاورما", 10, "شاورما"],
    ],
  },
  {
    name: "سدر الشاورما",
    items: [["سدر شاورما عائلي", 6.5, "شاورما"]],
  },
  {
    name: "سندويشات السناك",
    items: [
      ["بيف برغر", 1.25, "برغر"],
      ["تشكن برغر", 1.25, "برغر"],
      ["سكالوب", 1.25, "سناك"],
      ["زاخو جولدن", 2, "سناك"],
      ["زنجر خبز فرنسي تشيز", 1.8, "زنجر"],
      ["زنجر خبز حمام تشيز", 1.25, "زنجر"],
      ["زنجر صاج تشيز", 1.8, "زنجر"],
      ["زنجر صاج سوبر تشيز", 2.2, "زنجر"],
      ["مايتي زنجر", 1.5, "زنجر"],
      ["بطاطا خبز حمام", 0.75, "مقبلات"],
      ["بطاطا خبز حمام تشيز", 1, "مقبلات"],
      ["بطاطا صاج", 1, "مقبلات"],
      ["بطاطا صاج تشيز", 1.2, "مقبلات"],
      ["بطاطا فرنسي", 1.25, "مقبلات"],
      ["بطاطا خبز فرنسي تشيز", 1.5, "مقبلات"],
      ["ستريبس", 2, "بروستد"],
      ["فاهيتا خبز حمام تشيز", 1.25, "فاهيتا"],
      ["فاهيتا صاج تشيز", 1.8, "فاهيتا"],
      ["فاهيتا صاج سوبر تشيز", 2.2, "فاهيتا"],
      ["فاهيتا فرنسي تشيز", 1.8, "فاهيتا"],
      ["كوردن بلو صاج", 1.8, "سناك"],
      ["كوردن بلو خبز فرنسي", 1.8, "سناك"],
    ],
  },
  {
    name: "وجبات السناك",
    items: [
      ["وجبة ستريبس", 3.5, "بروستد"],
      ["وجبة بيف برغر تشيز", 3, "برغر"],
      ["وجبة تشكن برغر تشيز", 3, "برغر"],
      ["وجبة سكالوب تشيز", 3, "سناك"],
      ["وجبة فاهيتا", 3, "فاهيتا"],
      ["وجبة فاهيتا سوبر", 3.5, "فاهيتا"],
      ["وجبة فاهيتا فرنسي", 3.75, "فاهيتا"],
      ["وجبة فاهيتا إيطالي", 3.5, "فاهيتا"],
      ["وجبة كوردن بلو", 3, "سناك"],
      ["وجبة كوردن بلو سوبر", 3.5, "سناك"],
      ["وجبة زنجر", 3, "زنجر"],
    ],
  },
  {
    name: "المقبلات",
    items: [
      ["صحن بطاطا صغير", 0.75, "مقبلات"],
      ["صحن بطاطا كبير", 1.75, "مقبلات"],
      ["صحن سلطة صغير", 1, "مقبلات"],
      ["صحن سلطة كبير", 1.5, "مقبلات"],
      ["علبة جبنة كبيرة 250 غ", 1, "مقبلات"],
      ["علبة جبنة صغير", 0.35, "مقبلات"],
      ["علبة لبن صغير", 0.3, "مقبلات"],
      ["كبة مقلية 3 حبات", 1, "مقبلات"],
      ["علبة مايونيز كبير", 0.75, "مقبلات"],
      ["علبة مايونيز صغير", 0.25, "مقبلات"],
      ["علبة مايونيز مدخن كبير", 0.75, "مقبلات"],
      ["علبة مايونيز مدخن صغير", 0.25, "مقبلات"],
      ["علبة باربكيو كبير", 1, "مقبلات"],
      ["علبة باربكيو صغير", 0.35, "مقبلات"],
    ],
  },
  {
    name: "دجاج الشواية",
    items: [
      ["نصف دجاجة شواية", 3.5, "دجاج مشوي"],
      ["دجاجة شواية", 6.5, "دجاج مشوي"],
    ],
  },
  {
    name: "أرز رمع الدجاج",
    items: [
      ["صحن أرز + صوص", 1.25, "أرز ودجاج"],
      ["نصف دجاجة + صحن أرز + سلطة أو لبن + صوص", 3.75, "أرز ودجاج"],
      ["سدر أرز + دجاجة عدد 1", 9, "أرز ودجاج"],
      ["سدر أرز + دجاجة ونصف", 12, "أرز ودجاج"],
      ["سدر أرز + دجاجة عدد 2", 15, "أرز ودجاج"],
      ["سدر أرز + دجاجة عدد 3", 22, "أرز ودجاج"],
      ["سدر أرز + دجاجة عدد 4", 30, "أرز ودجاج"],
    ],
  },
  {
    name: "البروستد",
    items: [
      ["الوجبة الفردية", 3.25, "بروستد"],
      ["بروستد 12 قطعة", 9.5, "بروستد"],
      ["بروستد 16 قطعة", 13, "بروستد"],
      ["بروستد 20 قطعة", 16, "بروستد"],
      ["بروستد 24 قطعة", 18.5, "بروستد"],
    ],
  },
  {
    name: "منسف لحم",
    items: [
      ["وجبة منسف فردية", 5, "منسف"],
      ["سدر منسف شخصين", 10, "منسف"],
      ["سدر منسف 3 أشخاص", 15, "منسف"],
      ["سدر منسف 2 كيلو", 28, "منسف"],
      ["سدر منسف 3 كيلو", 35, "منسف"],
      ["سدر منسف 4 كيلو", 40, "منسف"],
      ["سدر منسف 5 كيلو", 50, "منسف"],
      ["إضافات منسف - صحن أرز", 1.25, "منسف"],
      ["إضافات منسف - صحن لبن منسف", 0.75, "منسف"],
      ["إضافات منسف - قطعة لحم 350 غم", 3, "منسف"],
    ],
  },
  {
    name: "المشروبات",
    items: [
      ["ماتركس 330 مل", 0.4, "مشروبات"],
      ["ماتركس 250 مل", 0.3, "مشروبات"],
      ["كينزا 330 مل", 0.5, "مشروبات"],
      ["عصير المراعي طبيعي 100%", 0.6, "مشروبات"],
      ["ماتركس 2 لتر عائلي", 1, "مشروبات"],
      ["شنينة", 0.4, "مشروبات"],
      ["مياه صغيرة", 0.25, "مشروبات"],
      ["مياه كبيرة", 0.4, "مشروبات"],
      ["عيران 300 مل", 0.5, "مشروبات"],
      ["ماتركس لتر", 0.6, "مشروبات"],
    ],
  },
];

async function request(path, { method = "GET", body, prefer } = {}) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      ...headers,
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let result;
  try {
    result = text ? JSON.parse(text) : null;
  } catch {
    result = text;
  }
  if (!response.ok) {
    throw new Error(`${method} ${path} failed (${response.status}): ${result?.message ?? text}`);
  }
  return result;
}

function selectRows(table, filters, select = "*") {
  const params = new URLSearchParams({ select, ...filters });
  return request(`${table}?${params}`);
}

async function findRestaurant() {
  const values = [
    ["slug", "zakho"],
    ["name_ar", "مطعم زاخو"],
    ["name_ar", "زاخو"],
    ["name", "مطعم زاخو"],
    ["name", "زاخو"],
    ["name_en", "Zakho Restaurant"],
  ];
  const matches = await Promise.all(values.map(([column, value]) =>
    selectRows("restaurants", { [column]: `eq.${value}` }, "id,slug,name,name_ar,name_en"),
  ));
  const unique = new Map(matches.flat().map((row) => [row.id, row]));
  if (unique.size > 1) {
    throw new Error(`Found multiple possible Zakho restaurant records (${unique.size}); refusing to merge them automatically.`);
  }
  return [...unique.values()][0] ?? null;
}

async function saveRestaurant(existing) {
  const values = {
    name: "مطعم زاخو",
    name_ar: "مطعم زاخو",
    name_en: "Zakho Restaurant",
    slug: "zakho",
    description: "أشهى وجبات الشاورما، البروستد، والمنسف البلدي.",
    description_en: null,
    cuisine: "شاورما، بروستد، ومنسف بلدي",
    cuisine_en: "Shawarma, Broasted & Traditional Mansaf",
    location: "إربد - شارع الثلاثين",
    location_en: "Irbid - Al Thalathin Street",
    latitude: 32.561222,
    longitude: 35.862861,
    google_maps_url: "https://maps.app.goo.gl/3XQR8fgpXTC39aw6",
    phone: "0788824411",
    whatsapp: "0788824411",
    price_level: 2,
    service_types: ["dine_in", "takeaway", "delivery"],
    instagram_url: null,
    facebook_url: null,
    tiktok_url: null,
    cover_image: null,
    cover_url: null,
    logo: null,
    logo_url: null,
    working_hours: workingHours,
    is_open_now: true,
  };

  const result = existing
    ? await request(`restaurants?id=eq.${existing.id}&select=id`, {
      method: "PATCH",
      body: values,
      prefer: "return=representation",
    })
    : await request("restaurants?select=id", {
      method: "POST",
      body: values,
      prefer: "return=representation",
    });

  if (!result?.[0]?.id) throw new Error("Supabase did not return the saved Zakho restaurant ID.");
  return result[0].id;
}

async function saveBranch(restaurantId, areaId) {
  const existing = await selectRows("branches", { restaurant_id: `eq.${restaurantId}` }, "id,branch_name_ar,area_id");
  const exact = existing.filter((branch) => branch.branch_name_ar === "فرع شارع الثلاثين" && branch.area_id === areaId);
  const branch = exact[0] ?? (existing.length === 1 ? existing[0] : null);
  const values = {
    restaurant_id: restaurantId,
    area_id: areaId,
    branch_name_ar: "فرع شارع الثلاثين",
    branch_name_en: "Al Thalathin Street Branch",
    address_ar: "إربد - شارع الثلاثين",
    address_en: "Irbid - Al Thalathin Street",
    google_maps_url: "https://maps.app.goo.gl/3XQR8fgpXTC39aw6",
    latitude: 32.561222,
    longitude: 35.862861,
    phone: "0788824411",
    whatsapp: "0788824411",
    working_hours: workingHours,
    is_open: true,
  };

  if (branch) {
    await request(`branches?id=eq.${branch.id}`, { method: "PATCH", body: values, prefer: "return=minimal" });
    const duplicates = exact.filter((candidate) => candidate.id !== branch.id);
    for (const duplicate of duplicates) {
      await request(`branches?id=eq.${duplicate.id}`, { method: "DELETE", prefer: "return=minimal" });
    }
    return;
  }

  await request("branches", { method: "POST", body: values, prefer: "return=minimal" });
}

async function syncCategoriesAndItems(restaurantId) {
  const current = await selectRows("categories", { restaurant_id: `eq.${restaurantId}` }, "id,name");
  const byName = new Map(current.map((category) => [category.name, category]));
  const saved = [];

  for (const [sortOrder, category] of categories.entries()) {
    const existing = byName.get(category.name);
    const result = existing
      ? await request(`categories?id=eq.${existing.id}&select=id,name`, {
        method: "PATCH",
        body: { name_en: null, sort_order: sortOrder },
        prefer: "return=representation",
      })
      : await request("categories?select=id,name", {
        method: "POST",
        body: { name: category.name, name_en: null, restaurant_id: restaurantId, sort_order: sortOrder },
        prefer: "return=representation",
      });
    if (!result?.[0]?.id) throw new Error(`Could not save category ${category.name}.`);
    saved.push({ ...category, id: result[0].id });
  }

  const retainedIds = new Set(saved.map((category) => category.id));
  for (const oldCategory of current) {
    if (!retainedIds.has(oldCategory.id)) {
      await request(`categories?id=eq.${oldCategory.id}`, { method: "DELETE", prefer: "return=minimal" });
    }
  }

  const totalItems = categories.reduce((total, category) => total + category.items.length, 0);
  if (totalItems !== 102) throw new Error(`Expected 102 curated menu items, found ${totalItems}.`);

  for (const category of saved) {
    await request(`menu_items?category_id=eq.${category.id}`, { method: "DELETE", prefer: "return=minimal" });
    await request(`items?category_id=eq.${category.id}`, { method: "DELETE", prefer: "return=minimal" });

    const legacyItems = category.items.map(([name, price, mealType]) => ({
      name,
      description: null,
      price,
      category_id: category.id,
      meal_type: mealType,
      is_available: true,
    }));
    const hierarchicalItems = category.items.map(([name, price, mealType]) => ({
      name_ar: name,
      name_en: null,
      description_ar: null,
      description_en: null,
      price,
      image_url: null,
      tags: [],
      meal_type: mealType,
      is_available: true,
      category_id: category.id,
    }));

    await request("menu_items", { method: "POST", body: legacyItems, prefer: "return=minimal" });
    await request("items", { method: "POST", body: hierarchicalItems, prefer: "return=minimal" });
  }

  return saved;
}

async function main() {
  const [existing, cities] = await Promise.all([
    findRestaurant(),
    selectRows("cities", { slug: "eq.irbid" }, "id,name_ar,slug"),
  ]);
  if (cities.length !== 1) throw new Error(`Expected one Irbid city record, found ${cities.length}.`);

  const areas = await selectRows("areas", {
    city_id: `eq.${cities[0].id}`,
    slug: "eq.al-thalathin",
  }, "id,name_ar,slug");
  if (areas.length !== 1) throw new Error(`Expected one Al Thalathin area in Irbid, found ${areas.length}.`);

  const restaurantId = await saveRestaurant(existing);
  await saveBranch(restaurantId, areas[0].id);
  const savedCategories = await syncCategoriesAndItems(restaurantId);

  const categoryIds = savedCategories.map((category) => category.id);
  const itemFilters = new URLSearchParams({
    select: "id,meal_type",
    category_id: `in.(${categoryIds.join(",")})`,
  });
  const [restaurants, branches, items, legacyItems] = await Promise.all([
    selectRows("restaurants", { slug: "eq.zakho" }, "id,name,name_ar,name_en,slug,price_level,service_types,phone,whatsapp,cover_url,logo_url"),
    selectRows("branches", { restaurant_id: `eq.${restaurantId}` }, "id,branch_name_ar,area_id,address_ar,latitude,longitude,is_open"),
    request(`items?${itemFilters}`),
    request(`menu_items?${new URLSearchParams({ select: "id", category_id: `in.(${categoryIds.join(",")})` })}`),
  ]);

  if (restaurants.length !== 1 || savedCategories.length !== 11 || items.length !== 102 || legacyItems.length !== 102) {
    throw new Error(`Verification failed: restaurants=${restaurants.length}, categories=${savedCategories.length}, items=${items.length}, legacyItems=${legacyItems.length}.`);
  }
  if (branches.length !== 1 || branches[0].area_id !== areas[0].id) {
    throw new Error(`Verification failed for Zakho branch count or area: ${branches.length}.`);
  }

  const mealTypes = [...new Set(items.map((item) => item.meal_type))].sort();
  console.log(JSON.stringify({
    restaurant: restaurants[0],
    branch: branches[0],
    categories: savedCategories.length,
    hierarchicalItems: items.length,
    legacyItems: legacyItems.length,
    mealTypes,
  }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});