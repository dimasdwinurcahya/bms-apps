"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Leaf, Plus, Search, Trash2, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { FOOD_ALLERGENS, FoodMenuItem } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  FieldLabel,
  FilterToolbar,
  Input,
  KpiStrip,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";

const CATEGORIES = ["Breakfast", "Lunch Sets", "Dinner", "Bento Boxes", "Rice Bowls", "Noodles", "Appetizers", "Salads", "Drinks", "Desserts"];
const DIETARY_TAGS = [
  { id: "Vegan", ja: "ビーガン" },
  { id: "Vegetarian", ja: "ベジタリアン" },
  { id: "Pescatarian", ja: "ペスカタリアン" },
  { id: "Halal", ja: "ハラール" },
  { id: "Kosher", ja: "コーシャ" },
  { id: "Keto", ja: "ケトジェニック" },
  { id: "Low Sodium", ja: "低塩分" },
  { id: "Low Carb", ja: "低糖質" },
  { id: "Gluten Free", ja: "グルテンフリー" },
  { id: "Dairy Free", ja: "乳製品不使用" },
];

export default function FoodServicePage() {
  const {
    buildings,
    foodItems,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    addFoodItem,
    updateFoodItem,
  } = useAppStore();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [availFilter, setAvailFilter] = useState("All");
  const [viewMode, setViewMode] = useState("card");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState<FoodMenuItem | null>(null);
  const [allergenSearch, setAllergenSearch] = useState("");

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;
  const [form, setForm] = useState<Omit<FoodMenuItem, "id">>({
    buildingId: defaultBuilding,
    nameEn: "",
    nameJa: "",
    prepTimeMinutes: 15,
    categories: ["Lunch Sets"],
    dietaryTags: [],
    basePrice: 1500,
    pricingType: "Fixed",
    availability: "Available",
    ingredients: "",
    calories: 500,
    protein: 25,
    carbs: 60,
    fat: 15,
    allergens: [],
    modifiers: [],
  });

  const scoped = filterByBuilding(foodItems);
  const filtered = useMemo(
    () =>
      scoped.filter((item) => {
        const q = search.toLowerCase();
        const matchesQ =
          !q ||
          item.nameEn.toLowerCase().includes(q) ||
          item.nameJa.toLowerCase().includes(q);
        const matchesCat = categoryFilter === "All" || item.categories.includes(categoryFilter);
        const matchesAvail = availFilter === "All" || item.availability === availFilter;
        return matchesQ && matchesCat && matchesAvail;
      }),
    [scoped, search, categoryFilter, availFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      buildingId: defaultBuilding,
      nameEn: "",
      nameJa: "",
      prepTimeMinutes: 15,
      categories: ["Lunch Sets"],
      dietaryTags: [],
      basePrice: 1500,
      pricingType: "Fixed",
      availability: "Available",
      ingredients: "",
      calories: 500,
      protein: 25,
      carbs: 60,
      fat: 15,
      allergens: [],
      modifiers: [],
    });
    setWizardOpen(true);
  };

  const openEdit = (item: FoodMenuItem) => {
    setEditing(item);
    const { id: _id, ...rest } = item;
    // Properly retains buildingId in Edit mode (fixes legacy common.selectBuilding empty bug!)
    setForm(rest);
    setWizardOpen(true);
  };

  const toggleArr = (key: "categories" | "dietaryTags" | "allergens", val: string) => {
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val],
    }));
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Amenities & Catalog" }, { label: "Food Service — Smart Menu" }]}
        title="Food Service — Smart Menu"
        description="Bilingual EN/JA dining menu with 32 Japan+International allergens, nutrition, and modifiers"
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Menu Item
          </Button>
        }
      />

      <KpiStrip
        items={[
          { label: "Total Items", value: scoped.length, active: availFilter === "All", onClick: () => setAvailFilter("All") },
          { label: "Available", value: scoped.filter((i) => i.availability === "Available").length, tone: "success", active: availFilter === "Available", onClick: () => setAvailFilter("Available") },
          { label: "Sold Out", value: scoped.filter((i) => i.availability === "Sold Out").length, tone: "danger", active: availFilter === "Sold Out", onClick: () => setAvailFilter("Sold Out") },
          { label: "Dietary Tagged", value: scoped.filter((i) => i.dietaryTags.length > 0).length, tone: "info" },
          { label: "With Modifiers", value: scoped.filter((i) => i.modifiers.length > 0).length },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search menu item (EN or 日本語)..."
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      >
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="sm:w-44">
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          {/* Fixed leaked key common.availability and lowercase labels */}
          <Select value={availFilter} onChange={(e) => setAvailFilter(e.target.value)} className="sm:w-44">
            <option value="All">All Availability</option>
            <option value="Available">Available</option>
            <option value="Sold Out">Sold Out</option>
          </Select>
        </div>
      </FilterToolbar>

      {viewMode === "list" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Item</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Nutrition</th>
                <th className="px-5 py-3.5">Allergens</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--surface-subtle)]/40">
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{item.nameEn}</div>
                    <div className="text-[13px] text-[var(--fg-subtle)]">{item.nameJa} · {getBuildingName(item.buildingId)}</div>
                  </td>
                  <td className="px-5 py-3.5">{item.categories.join(", ")}</td>
                  <td className="px-5 py-3.5 font-semibold tabular-nums">{formatJPY(item.basePrice)}</td>
                  <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">{item.calories} kcal</td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">
                    {item.allergens.length === 0 ? "None" : `${item.allergens.length} ${item.allergens.length === 1 ? "Allergen" : "Allergens"}`}
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={item.availability} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <Button size="xs" variant="secondary" onClick={() => openEdit(item)}>
                      <Edit3 className="h-4 w-4" /> Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((item) => (
            <Card key={item.id} className="p-5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="mb-2.5 flex h-20 items-center justify-between rounded-xl bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-rose-500/15 px-3 border border-[var(--border)]">
                  <UtensilsCrossed className="h-6 w-6 text-amber-500/80" />
                  <StatusBadge status={item.availability} />
                </div>
                <div className="text-sm font-semibold text-[var(--fg)]">{item.nameEn}</div>
                <div className="text-[13px] text-[var(--fg-subtle)]">{item.nameJa}</div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {/* Fixed "0" without kcal, singular "1 Allergen", and clear dietary label instead of cryptic green number */}
                  <Badge>{item.calories} kcal</Badge>
                  <Badge tone={item.allergens.length > 0 ? "warning" : "neutral"}>
                    {item.allergens.length} {item.allergens.length === 1 ? "Allergen" : "Allergens"}
                  </Badge>
                  {item.dietaryTags.length > 0 && (
                    <Badge tone="success">
                      <Leaf className="h-4 w-4" /> {item.dietaryTags[0]}{item.dietaryTags.length > 1 ? ` +${item.dietaryTags.length - 1}` : ""}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-2">
                <span className="text-sm font-semibold tabular-nums">{formatJPY(item.basePrice)}</span>
                <Button size="xs" variant="secondary" onClick={() => openEdit(item)}>Edit</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Consolidated 4-Step Smart Menu Wizard (Modifiers INCLUDED in Step 4 Review!) */}
      <WizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        mode={editing ? "edit" : "create"}
        title={editing ? `Edit Menu Item — ${editing.nameEn}` : "New Menu Item"}
        subtitle="4-step Smart Menu builder with searchable EN/JA allergens and complete modifier review"
        submitLabel={editing ? "Save Item" : "Create Item"}
        maxWidth="max-w-3xl"
        onSubmit={() => {
          if (editing) {
            updateFoodItem({ ...form, id: editing.id });
            toast.success(`Updated "${form.nameEn}"`);
          } else {
            addFoodItem(form);
            toast.success(`Added "${form.nameEn}" to Smart Menu`);
          }
          setWizardOpen(false);
        }}
        steps={[
          {
            id: "basic",
            title: "Basic, Pricing & Diet",
            validate: () => {
              if (!form.buildingId || !form.nameEn.trim()) {
                toast.error("Building and English Name are required");
                return false;
              }
              return true;
            },
          },
          { id: "nutrition", title: "Nutrition & Allergens" },
          { id: "modifiers", title: "Modifiers" },
          { id: "review", title: "Complete Review" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Building" required>
                    <Select value={form.buildingId} onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value }))}>
                      <option value="">Select a building</option>
                      {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Availability">
                    <Select value={form.availability} onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value as FoodMenuItem["availability"] }))}>
                      <option value="Available">Available</option>
                      <option value="Sold Out">Sold Out</option>
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Name (English)" required>
                    <Input value={form.nameEn} onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))} placeholder="e.g., Chicken Teriyaki Bowl" />
                  </FieldLabel>
                  <FieldLabel label="Name (日本語)">
                    <Input value={form.nameJa} onChange={(e) => setForm((f) => ({ ...f, nameJa: e.target.value }))} placeholder="例: チキン照り焼き丼" />
                  </FieldLabel>
                  <FieldLabel label="Base Price (¥)" required>
                    <Input type="number" min={0} value={form.basePrice} onChange={(e) => setForm((f) => ({ ...f, basePrice: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Prep Time (Minutes)">
                    <Input type="number" min={1} value={form.prepTimeMinutes} onChange={(e) => setForm((f) => ({ ...f, prepTimeMinutes: Number(e.target.value) }))} />
                  </FieldLabel>
                </div>

                <div className="space-y-1.5">
                  <div className="text-sm font-medium">Categories</div>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleArr("categories", c)}
                        className={`rounded-xl border px-2 py-1 text-[13px] cursor-pointer transition-colors ${
                          form.categories.includes(c)
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                            : "border-[var(--border)] text-[var(--fg-muted)]"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-sm font-medium">Dietary Tags (EN / 日本語)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {DIETARY_TAGS.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleArr("dietaryTags", tag.id)}
                        className={`rounded-xl border px-2 py-1 text-[13px] cursor-pointer transition-colors ${
                          form.dietaryTags.includes(tag.id)
                            ? "border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300 font-medium"
                            : "border-[var(--border)] text-[var(--fg-muted)]"
                        }`}
                      >
                        {tag.id} ({tag.ja})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          }
          if (step === 1) {
            const visibleAllergens = FOOD_ALLERGENS.filter(
              (a) =>
                a.en.toLowerCase().includes(allergenSearch.toLowerCase()) ||
                a.ja.includes(allergenSearch)
            );
            return (
              <div className="space-y-4">
                <FieldLabel label="Ingredients">
                  <Textarea rows={2} value={form.ingredients} onChange={(e) => setForm((f) => ({ ...f, ingredients: e.target.value }))} placeholder="Helps residents verify dietary safety..." />
                </FieldLabel>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <FieldLabel label="Calories (kcal)">
                    <Input type="number" min={0} value={form.calories} onChange={(e) => setForm((f) => ({ ...f, calories: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Protein (g)">
                    <Input type="number" min={0} value={form.protein} onChange={(e) => setForm((f) => ({ ...f, protein: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Carbs (g)">
                    <Input type="number" min={0} value={form.carbs} onChange={(e) => setForm((f) => ({ ...f, carbs: Number(e.target.value) }))} />
                  </FieldLabel>
                  <FieldLabel label="Fat (g)">
                    <Input type="number" min={0} value={form.fat} onChange={(e) => setForm((f) => ({ ...f, fat: Number(e.target.value) }))} />
                  </FieldLabel>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">Allergens ({form.allergens.length} selected · 32 EN/JP items)</span>
                    <div className="relative w-48">
                      <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
                      <Input value={allergenSearch} onChange={(e) => setAllergenSearch(e.target.value)} placeholder="Filter allergens..." className="h-7 pl-6 text-[13px]" />
                    </div>
                  </div>
                  <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                    {visibleAllergens.map((a) => (
                      <div key={a.id} className="rounded border border-[var(--border)] px-2 py-1.5 flex items-center justify-between gap-1">
                        <Checkbox
                          checked={form.allergens.includes(a.id)}
                          onChange={() => toggleArr("allergens", a.id)}
                          label={`${a.en} (${a.ja})`}
                        />
                        {a.jpSpecific && <span className="text-sm" title="Japan-specific allergen">🇯🇵</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          }
          if (step === 2) {
            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Modifier Groups ({form.modifiers.length})</span>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        modifiers: [
                          ...f.modifiers,
                          {
                            nameEn: "",
                            nameJa: "",
                            type: "Single Select",
                            required: false,
                            options: [{ nameEn: "Regular", nameJa: "普通", priceDelta: 0, isDefault: true }],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-4 w-4" /> Add Modifier Group
                  </Button>
                </div>
                {form.modifiers.length === 0 ? (
                  <p className="text-sm text-[var(--fg-subtle)]">No modifier groups configured yet (e.g., Rice Portion, Spice Level, Toppings).</p>
                ) : (
                  form.modifiers.map((grp, gIdx) => (
                    <Card key={gIdx} className="p-3 space-y-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <Input
                          placeholder="Group Name (En)"
                          value={grp.nameEn}
                          onChange={(e) => {
                            const next = [...form.modifiers];
                            next[gIdx] = { ...grp, nameEn: e.target.value };
                            setForm((f) => ({ ...f, modifiers: next }));
                          }}
                        />
                        <Input
                          placeholder="グループ名 (Ja)"
                          value={grp.nameJa}
                          onChange={(e) => {
                            const next = [...form.modifiers];
                            next[gIdx] = { ...grp, nameJa: e.target.value };
                            setForm((f) => ({ ...f, modifiers: next }));
                          }}
                        />
                        <div className="flex items-center gap-2">
                          <Select
                            value={grp.type}
                            onChange={(e) => {
                              const next = [...form.modifiers];
                              next[gIdx] = { ...grp, type: e.target.value as "Single Select" | "Multi Select" };
                              setForm((f) => ({ ...f, modifiers: next }));
                            }}
                          >
                            <option value="Single Select">Single Select</option>
                            <option value="Multi Select">Multi Select</option>
                          </Select>
                          <Button type="button" size="xs" variant="ghost" onClick={() => setForm((f) => ({ ...f, modifiers: f.modifiers.filter((_, i) => i !== gIdx) }))}>
                            <Trash2 className="h-4 w-4 text-rose-500" />
                          </Button>
                        </div>
                      </div>
                      <Checkbox
                        checked={grp.required}
                        onChange={(v) => {
                          const next = [...form.modifiers];
                          next[gIdx] = { ...grp, required: v };
                          setForm((f) => ({ ...f, modifiers: next }));
                        }}
                        label="Selection required"
                      />
                      <div className="space-y-1.5 pl-2 border-l-2 border-[var(--border)]">
                        {grp.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex flex-wrap items-center gap-2">
                            <Input className="w-48" placeholder="Option (En)" value={opt.nameEn} onChange={(e) => {
                              const next = [...form.modifiers];
                              const opts = [...grp.options];
                              opts[oIdx] = { ...opt, nameEn: e.target.value };
                              next[gIdx] = { ...grp, options: opts };
                              setForm((f) => ({ ...f, modifiers: next }));
                            }} />
                            <Input className="w-44" placeholder="オプション" value={opt.nameJa} onChange={(e) => {
                              const next = [...form.modifiers];
                              const opts = [...grp.options];
                              opts[oIdx] = { ...opt, nameJa: e.target.value };
                              next[gIdx] = { ...grp, options: opts };
                              setForm((f) => ({ ...f, modifiers: next }));
                            }} />
                            <Input className="w-20" type="number" placeholder="+¥" value={opt.priceDelta} onChange={(e) => {
                              const next = [...form.modifiers];
                              const opts = [...grp.options];
                              opts[oIdx] = { ...opt, priceDelta: Number(e.target.value) };
                              next[gIdx] = { ...grp, options: opts };
                              setForm((f) => ({ ...f, modifiers: next }));
                            }} />
                            {/* Fixed unlabeled default checkbox! */}
                            <Checkbox
                              checked={opt.isDefault}
                              onChange={(v) => {
                                const next = [...form.modifiers];
                                const opts = [...grp.options];
                                opts[oIdx] = { ...opt, isDefault: v };
                                next[gIdx] = { ...grp, options: opts };
                                setForm((f) => ({ ...f, modifiers: next }));
                              }}
                              label="Default"
                            />
                          </div>
                        ))}
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => {
                            const next = [...form.modifiers];
                            next[gIdx] = {
                              ...grp,
                              options: [...grp.options, { nameEn: "", nameJa: "", priceDelta: 0, isDefault: false }],
                            };
                            setForm((f) => ({ ...f, modifiers: next }));
                          }}
                        >
                          <Plus className="h-4 w-4" /> Add Option
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            );
          }
          // Step 4: Complete Review INCLUDING Modifiers (fixes audit bug!)
          return (
            <div className="space-y-3 text-sm">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{form.nameEn || "Untitled Item"} {form.nameJa ? `(${form.nameJa})` : ""}</span>
                  <span className="font-semibold tabular-nums">{formatJPY(form.basePrice)}</span>
                </div>
                <div className="text-[13px] text-[var(--fg-muted)]">
                  {getBuildingName(form.buildingId)} · {form.categories.join(", ")} · {form.prepTimeMinutes} min prep
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Card className="p-3 space-y-1">
                  <div className="font-semibold">Nutrition & Safety</div>
                  <div className="text-[13px] text-[var(--fg-muted)]">
                    {form.calories} kcal · P {form.protein}g · C {form.carbs}g · F {form.fat}g
                  </div>
                  <div className="text-[13px]">
                    Allergens: {form.allergens.length > 0 ? form.allergens.join(", ") : "None"}
                  </div>
                  <div className="text-[13px]">
                    Dietary: {form.dietaryTags.length > 0 ? form.dietaryTags.join(", ") : "None"}
                  </div>
                </Card>
                <Card className="p-3 space-y-1">
                  <div className="font-semibold">Modifiers ({form.modifiers.length})</div>
                  {form.modifiers.length === 0 ? (
                    <div className="text-[13px] text-[var(--fg-subtle)]">No modifiers configured.</div>
                  ) : (
                    form.modifiers.map((m, i) => (
                      <div key={i} className="text-[13px]">
                        <strong>{m.nameEn || "Group"}</strong> ({m.type}):{" "}
                        {m.options.map((o) => `${o.nameEn || "Opt"}${o.priceDelta ? ` (+${formatJPY(o.priceDelta)})` : ""}`).join(", ")}
                      </div>
                    ))
                  )}
                </Card>
              </div>
            </div>
          );
        }}
      </WizardModal>
    </div>
  );
}
