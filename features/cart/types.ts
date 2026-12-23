/** Variante de color seleccionada de un producto. */
export type SelectedImg = {
  color: string;
  colorCode: string;
  image: string;
};

/**
 * Línea del carrito. En el cliente es solo informativa: el servidor
 * recalcula precio, nombre e imagen desde la base de datos al pagar.
 */
export type CartProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  selectedImg: SelectedImg;
  quantity: number;
  price: number;
};
