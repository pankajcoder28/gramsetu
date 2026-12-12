
import { useEffect, useMemo, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import {
  Heart,
  Search,
  SlidersHorizontal,
  Star,
  ArrowRight,
} from "lucide-react";

import GramSetuHero from "../components/GramSetuHero";
import clayImage from "../assets/clay .jpeg";
import homeDecorImage from "../assets/home decor.jpeg";
import kitchenImage from "../assets/kitchen.jpeg";
import textileImage from "../assets/textile.jpeg";

const products = [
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

const categories = [
  "All",
  "Home Decor",
  "Kitchen & Living",
  "Kitchenware",
  "Textiles",
];

function Home() {
  const location = useLocation();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [favorites, setFavorites] = useState([]);

  // Search, filter and sort products.
  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const matches = products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.category.toLowerCase().includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });

    return [...matches].sort((first, second) => {
      if (sortBy === "price-low") return first.price - second.price;
      if (sortBy === "price-high") return second.price - first.price;
      if (sortBy === "rating") return second.rating - first.rating;

      return first.id - second.id;
    });
  }, [category, search, sortBy]);

  // Add or remove products from favourites.
  const toggleFavorite = (productId) => {
    setFavorites((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    );
  };

  return (
    <main className="bg-[#faf9f5] text-[#183b2b]">

      {/* HERO SECTION */}
      <GramSetuHero />

      {/* PRODUCTS SECTION */}
      <section
        id="products"
        className="scroll-mt-24 px-5 py-12 sm:px-8 sm:py-16 lg:px-12"
      >
        <div className="mx-auto max-w-7xl">

          {/* Heading */}
          <header>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c1843e]">
              Made with purpose
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Explore Our Products
            </h2>

            <p className="mt-3 max-w-2xl leading-7 text-gray-600">
              Discover handcrafted products made by rural artisans
              and traditional producer communities.
            </p>
          </header>

          {/* Search and Sorting */}
          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#e4e3d9] bg-white p-3 sm:p-4 lg:flex-row lg:items-center">

            <label className="relative flex-1">
              <span className="sr-only">Search products</span>

              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search handcrafted products..."
                className="w-full rounded-xl border border-[#deddd3] bg-[#faf9f5] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/15"
              />
            </label>

            <div className="flex items-center gap-3">
              <SlidersHorizontal
                size={18}
                className="shrink-0 text-[#347548]"
              />

              <label className="sr-only" htmlFor="sort-products">
                Sort products
              </label>

              <select
                id="sort-products"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full rounded-xl border border-[#deddd3] bg-white px-4 py-3 text-sm font-medium outline-none focus:border-[#347548] lg:w-auto"
              >
                <option value="featured">Featured</option>
                <option value="rating">Highest rated</option>
                <option value="price-low">Price: Low to high</option>
                <option value="price-high">Price: High to low</option>
              </select>
            </div>
          </div>

          {/* Category Filters */}
          <div className="-mx-5 mt-6 flex gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  category === item
                    ? "bg-[#1d563b] text-white"
                    : "border border-[#deddd3] bg-white text-[#183b2b] hover:border-[#1d563b]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Results Count */}
          <div className="mt-3 flex items-center justify-between">
            

            {favorites.length > 0 && (
              <p className="flex items-center gap-1 text-xs font-semibold text-[#a84637]">
                <Heart size={14} fill="currentColor" />
                {favorites.length} favourites
              </p>
            )}
          </div>

          {/* PRODUCT GRID */}
          {filteredProducts.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-3 sm:gap-5">

              {filteredProducts.map((product) => {
                const isFavorite = favorites.includes(product.id);

                return (
                  <article
                    key={product.id}
                    className="group flex w-[calc(50%-6px)] flex-col overflow-hidden rounded-xl border border-[#e4e3d9] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl md:w-[calc(33.333%-14px)] xl:w-[calc(25%-15px)]"
                  >

                    {/* Product Image */}
                    <div className="relative aspect-square overflow-hidden bg-[#f2eee5]">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />

                      <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-[#183b2b] sm:left-4 sm:top-4 sm:px-3 sm:text-xs">
                        Handmade
                      </span>

                      {/* Favourite Button */}
                      <button
                        type="button"
                        onClick={() => toggleFavorite(product.id)}
                        className="absolute right-2 top-2 rounded-full bg-white/90 p-2 text-[#183b2b] shadow-sm transition hover:bg-white sm:right-4 sm:top-4 sm:p-2.5"
                        aria-label={
                          isFavorite
                            ? `Remove ${product.name} from favourites`
                            : `Add ${product.name} to favourites`
                        }
                        aria-pressed={isFavorite}
                      >
                        <Heart
                          size={16}
                          fill={isFavorite ? "currentColor" : "none"}
                          className={isFavorite ? "text-[#a84637]" : ""}
                        />
                      </button>
                    </div>

                    {/* Product Details */}
                    <div className="flex flex-1 flex-col gap-2 p-2.5 sm:gap-3 sm:p-4">

                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#c1843e] sm:text-xs">
                        {product.category}
                      </p>

                      <h3 className="line-clamp-2 min-h-10 text-xs font-bold leading-5 sm:min-h-12 sm:text-base">
                        {product.name}
                      </h3>

                      <div className="flex items-center gap-1 text-xs text-gray-600">
                        <Star
                          size={13}
                          fill="currentColor"
                          className="shrink-0 text-[#d58b42]"
                        />

                        <strong className="text-[#183b2b]">
                          {product.rating}
                        </strong>

                        <span className="text-[10px] sm:text-xs">
                          ({product.reviews})
                        </span>
                      </div>

                      <div className="mt-auto flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm font-extrabold text-[#1d563b] sm:text-xl">
                          ₹{product.price.toLocaleString("en-IN")}
                        </span>

                        <button
                          type="button"
                          className="w-full rounded-lg bg-[#1d563b] px-2 py-2 text-xs font-semibold text-white transition hover:bg-[#143d2a] sm:w-auto sm:px-4 sm:py-2.5 sm:text-sm"
                        >
                          View Product
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

            </div>
          ) : (
            <div className="mt-8 rounded-3xl border border-dashed border-[#cbcbbd] bg-white px-6 py-16 text-center">
              <Search
                className="mx-auto text-[#347548]"
                size={34}
              />

              <h3 className="mt-4 text-xl font-bold">
                No products found
              </h3>

              <p className="mt-2 text-sm text-gray-600">
                Try another search term or category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="mt-5 font-semibold text-[#347548] hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}

        </div>
      </section>

      {/* BULK PROCUREMENT SECTION */}
      <section className="px-5 pb-16 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-[#1d563b] p-7 text-white sm:p-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="text-sm font-bold uppercase tracking-[0.15em] text-[#e3aa62]">
              For Wholesale & Institutional Buyers
            </p>

            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              Looking for products in bulk?
            </h2>

            <p className="mt-3 text-sm leading-7 text-green-100/75">
              Connect with registered SHGs and discover collective
              procurement opportunities through Gramsetu.
            </p>
          </div>

          <Link
            to="/register"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#e3aa62] px-6 py-3 font-bold text-[#183b2b] transition hover:bg-[#efbd7d]"
          >
            Join as a Buyer <ArrowRight size={17} />
          </Link>
        </div>
      </section>

    </main>
  );
}

export default Home;
