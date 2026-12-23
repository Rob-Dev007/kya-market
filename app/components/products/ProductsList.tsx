import type { ProductWithReviews } from "@/features/catalog/types";
import ProductCard from './ProductCard';

interface ProductListProps {
    products: ProductWithReviews[];
    title?: string;
}

/** Componente de servidor: recibe los productos ya ordenados. */
export default function ProductList({ products, title }: ProductListProps) {
    return (
      <div className="p-8">
        {title && <h2 className="text-2xl font-bold mb-4 capitalize">{title}</h2>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-8">
          {products.map((product) => (
            <ProductCard key={product.id} data={product} />
          ))}
        </div>
      </div>
    );
}
