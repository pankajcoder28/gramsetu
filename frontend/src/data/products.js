import clayImage from "../assets/clay .jpeg";
import homeDecorImage from "../assets/home decor.jpeg";
import kitchenImage from "../assets/kitchen.jpeg";
import textileImage from "../assets/textile.jpeg";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const artisanCategoryLabels = {
  pattachitra: "Pattachitra",
  sambalpuri: "Sambalpuri Handloom",
  dokra: "Dhokra Metal Craft",
  handicrafts: "Other Handicrafts",
};

function normalizeApprovedProduct(product) {
  const images = (product.images || []).map((image) => image.url).filter(Boolean);

  return {
    id: product._id,
    name: product.name,
    category:
      artisanCategoryLabels[product.category] ||
      product.category.replace(/[-_]/g, " "),
    price: Number(product.price),
    image: images[0] || "",
    images,
    description: product.description,
    availableQuantity: product.availableQuantity,
    makingDurationDays: product.makingDurationDays,
    materials: product.materials || [],
    dimensions: product.dimensions,
    weight: product.weight,
    artisan: product.artisan
      ? {
          name: product.artisan.user?.name,
          craftCategory: product.artisan.craftCategory,
          village: product.artisan.village,
          district: product.artisan.district,
        }
      : null,
    featuredOrder: Number.POSITIVE_INFINITY,
  };
}

export const products = [
  {
    id: 1,
    name: "Handwoven Tassel Wall Hanging",
    category: "Home Decor",
    price: 799,
    rating: 4.9,
    reviews: 86,
    image: homeDecorImage,
  },
  {
    id: 2,
    name: "Traditional Bamboo Basket",
    category: "Kitchen & Living",
    price: 649,
    rating: 4.8,
    reviews: 64,
    image: kitchenImage,
  },
  {
    id: 3,
    name: "Handmade Clay Serving Set",
    category: "Kitchenware",
    price: 1099,
    rating: 4.7,
    reviews: 52,
    image: clayImage,
  },
  {
    id: 4,
    name: "Natural Fiber Table Runner",
    category: "Textiles",
    price: 549,
    rating: 4.9,
    reviews: 97,
    image: textileImage,
  },
  {
    id: 5,
    name: "Hand-painted Ceramic Vase",
    category: "Home Decor",
    price: 899,
    rating: 4.6,
    reviews: 41,
    image: homeDecorImage,
  },
  {
    id: 6,
    name: "Woven Storage Organizer",
    category: "Kitchen & Living",
    price: 749,
    rating: 4.8,
    reviews: 73,
    image: kitchenImage,
  },
  {
    id: 7,
    name: "Terracotta Spice Bowls",
    category: "Kitchenware",
    price: 499,
    rating: 4.7,
    reviews: 58,
    image: clayImage,
  },
  {
    id: 8,
    name: "Block-printed Cotton Cushion",
    category: "Textiles",
    price: 699,
    rating: 4.9,
    reviews: 104,
    image: textileImage,
  },
];

export async function fetchApprovedProducts() {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/products`);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the GramSetu backend.", {
        cause: error,
      });
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !Array.isArray(result.data)) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result.data.map(normalizeApprovedProduct);
}

export async function fetchApprovedProduct(productId) {
  let response;
  try {
    response = await fetch(
      `${API_BASE_URL}/products/${encodeURIComponent(productId)}`,
    );
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the GramSetu backend.", {
        cause: error,
      });
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !result.data) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return normalizeApprovedProduct(result.data);
}
