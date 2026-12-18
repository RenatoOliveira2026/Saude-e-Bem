"use client";

import { useMemo, useState } from "react";
import { Container } from "@/components/ui/Container";
import type { Recipe, RecipeCategory } from "@/lib/data/recipes";
import { cn } from "@/lib/cn";
import { RecipeCard } from "./RecipeCard";

interface RecipesListingProps {
  recipes: Recipe[];
  categories: RecipeCategory[];
}

export function RecipesListing({ recipes, categories }: RecipesListingProps) {
  const [active, setActive] = useState<RecipeCategory | "Todas">("Todas");

  const visible = useMemo(
    () => (active === "Todas" ? recipes : recipes.filter((r) => r.category === active)),
    [active, recipes],
  );

  const filters: (RecipeCategory | "Todas")[] = [
    "Todas",
    ...categories.filter((c) => recipes.some((r) => r.category === c)),
  ];

  return (
    <section className="py-10 md:py-14">
      <Container>
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filtrar receitas por tipo">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActive(filter)}
              aria-pressed={active === filter}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                active === filter
                  ? "border-forest bg-forest text-off-white"
                  : "border-border-strong bg-surface text-forest hover:bg-sage-muted",
              )}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((recipe) => (
            <RecipeCard key={recipe.slug} recipe={recipe} />
          ))}
        </div>
      </Container>
    </section>
  );
}
