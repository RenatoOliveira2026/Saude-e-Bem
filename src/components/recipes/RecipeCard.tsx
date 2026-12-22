import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import type { Recipe } from "@/lib/data/recipes";
import { recipeImage } from "@/lib/data/recipes";
import { routes } from "@/lib/routes";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link
      href={routes.receita(recipe.slug)}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card transition-all hover:-translate-y-0.5 hover:shadow-elevated"
    >
      <div className="relative aspect-video overflow-hidden bg-sage-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do YouTube ou foto própria */}
        <img
          src={recipeImage(recipe)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
          {recipe.youtubeId ? "▶ Vídeo" : "Receita escrita"}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <Badge variant="default" className="self-start">
          {recipe.category}
        </Badge>
        <h3 className="font-heading text-lg leading-snug text-forest">{recipe.title}</h3>
        <p className="text-sm leading-relaxed text-muted">{recipe.summary}</p>
      </div>
    </Link>
  );
}
