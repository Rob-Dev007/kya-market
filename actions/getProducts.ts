import prisma from "@/libs/prismadb";
import { Product, Review } from "@prisma/client";
import { PublicUser, publicUserSelect } from "@/types";

interface Params {
  category: string | null;
  searchTerm: string;
}


export interface ExtendedProduct extends Product {
  reviews: (Review & {
    user: PublicUser;
  })[];
}

export default async function getProducts({ category, searchTerm }: Params ){
  try {

    const query: any = {};

    if (category) {
      query.category = category;
    }

    const products = await prisma.product.findMany({
      where: {
        ...query,
        OR: [
          {
            name: {
              contains: searchTerm,
              mode: 'insensitive',
            },
          },
          {
            description: {
              contains: searchTerm,
              mode: 'insensitive',
            },
          },
        ],
      },
      include: {
        reviews: {
          include: {
            user: { select: publicUserSelect },
          },
          orderBy: {
            createdData: 'desc', 
          },
        },
      },
    });

    return products;
  } catch (error: any) {
    console.error('Error getting products:', error);
    throw new Error(error.message || "Error fetching products");
  }
}
