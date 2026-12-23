import type { SelectedImg } from "@/features/cart/types";

export interface ProductType {
  id: string;
  name: string;
  images: SelectedImg[];
}