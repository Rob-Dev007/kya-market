/**
 * Variantes (color + stock) de un producto, con lectura tolerante:
 * un producto todavía sin migrar no tiene filas en ProductVariant, así
 * que se derivan de `images` + `inStock` con stock desconocido (null).
 */
export interface CatalogVariant {
  /** null = producto sin migrar: no hay fila de la que descontar stock. */
  id: string | null;
  sku: string | null;
  color: string;
  colorCode: string;
  image: string;
  /** null = desconocido (producto sin migrar con inStock = true). */
  stock: number | null;
}

interface VariantSource {
  inStock: boolean;
  images: { color: string; colorCode: string; image: string }[];
  variants?: { id: string; sku: string; color: string; colorCode: string; image: string; stock: number }[];
}

export function resolveVariants(product: VariantSource): CatalogVariant[] {
  if (product.variants && product.variants.length > 0) {
    return product.variants.map(({ id, sku, color, colorCode, image, stock }) => ({
      id,
      sku,
      color,
      colorCode,
      image,
      stock,
    }));
  }
  return product.images.map(({ color, colorCode, image }) => ({
    id: null,
    sku: null,
    color,
    colorCode,
    image,
    stock: product.inStock ? null : 0,
  }));
}

export const isVariantAvailable = (variant: Pick<CatalogVariant, "stock">): boolean =>
  variant.stock === null || variant.stock > 0;

/** Cuántas unidades se pueden pedir de una variante (stock desconocido = sin límite propio). */
export const variantMaxQuantity = (variant: Pick<CatalogVariant, "stock">, cap: number): number =>
  variant.stock === null ? cap : Math.min(cap, variant.stock);

/** SKU determinista: <productId>-<COLOR>, sin tildes ni espacios. El script de migración usa la misma regla. */
export function buildSku(productId: string, color: string): string {
  const slug = color
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${productId}-${slug || "VAR"}`;
}
