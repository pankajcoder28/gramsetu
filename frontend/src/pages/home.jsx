
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  Search,
  SlidersHorizontal,
  Star,
  ArrowRight,
} from "lucide-react";

import GramSetuHero from "../components/GramSetuHero";
import { getAuthenticatedUser } from "../auth/user/authService";
import {
  fetchApprovedProducts,
  products as featuredProducts,
} from "../data/products";

const categories = [
  "All",
  "Home Decor",
  "Kitchen & Living",
  "Kitchenware",
  "Textiles",
];

function Home({
  heroHeading,
  heroDescription,
  heroFeatures,
  heroVariant,
  catalogEyebrow = "Made with purpose",
  catalogHeading = "Explore Our Products",
  catalogDescription = "Discover handcrafted products made by rural artisans and traditional producer communities.",
  catalogCategories = categories,
  catalogProducts = featuredProducts,
  productSearchPlaceholder = "Search handcrafted products...",
  loadApprovedArtisanProducts = true,
  bulkHeading = "Looking for products in bulk?",
  bulkDescription = "Connect with registered SHGs and discover collective procurement opportunities through Gramsetu.",
}) {
  const user = getAuthenticatedUser();
  const favoritesStorageKey = `gramsetu.favorites.${user?.id || "guest"}`;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [artisanProducts, setArtisanProducts] = useState([]);
  const [artisanProductsError, setArtisanProductsError] = useState("");
  const [favorites, setFavorites] = useState(() => {
    try {
      const savedFavorites = JSON.parse(
        window.localStorage.getItem(favoritesStorageKey) || "[]",
      );
      return Array.isArray(savedFavorites)
        ? savedFavorites.filter(
            (id) => Number.isInteger(id) || typeof id === "string",
          )
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!loadApprovedArtisanProducts) return undefined;

    let isMounted = true;

    fetchApprovedProducts()
      .then((loadedProducts) => {
        if (isMounted) {
          setArtisanProducts(loadedProducts);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setArtisanProductsError(
            error instanceof Error
              ? error.message
              : "Unable to load approved artisan products.",
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, [loadApprovedArtisanProducts]);

  const allProducts = useMemo(
    () => [
      ...catalogProducts,
      ...(loadApprovedArtisanProducts ? artisanProducts : []),
    ],
    [artisanProducts, catalogProducts, loadApprovedArtisanProducts],
  );
  const categoryOptions = useMemo(
    () => [
      ...new Set([
        ...catalogCategories,
        ...(loadApprovedArtisanProducts
          ? artisanProducts.map((item) => item.category)
          : []),
      ]),
    ],
    [
      artisanProducts,
      catalogCategories,
      loadApprovedArtisanProducts,
    ],
  );

  // Search, filter and sort products.
  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const matches = allProducts.filter((product) => {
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
      if (sortBy === "rating") {
        return (second.rating || 0) - (first.rating || 0);
      }

      return (first.featuredOrder ?? first.id) -
        (second.featuredOrder ?? second.id);
    });
  }, [allProducts, category, search, sortBy]);

  // Add or remove products from favourites.
  const toggleFavorite = (productId) => {
    const updatedFavorites = favorites.includes(productId)
      ? favorites.filter((id) => id !== productId)
      : [...favorites, productId];
    setFavorites(updatedFavorites);
    window.localStorage.setItem(
      favoritesStorageKey,
      JSON.stringify(updatedFavorites),
    );
  };

  return (
    <main className="bg-[#faf9f5] text-[#183b2b]">

      {/* HERO SECTION */}
      <GramSetuHero
        heading={heroHeading}
        description={heroDescription}
        features={heroFeatures}
        variant={heroVariant}
      />

      {/* PRODUCTS SECTION */}
      <section
        id="products"
        className="scroll-mt-24 px-5 py-12 sm:px-8 sm:py-16 lg:px-12"
      >
        <div className="mx-auto max-w-7xl">

          {/* Heading */}
          <header>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c1843e]">
              {catalogEyebrow}
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              {catalogHeading}
            </h2>

            <p className="mt-3 max-w-2xl leading-7 text-gray-600">
              {catalogDescription}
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
                placeholder={productSearchPlaceholder}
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
            {categoryOptions.map((item) => (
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

          {loadApprovedArtisanProducts && artisanProductsError && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              Approved artisan products could not be loaded: {artisanProductsError}
            </p>
          )}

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

                      {Number.isFinite(product.rating) && (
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
                      )}

                      <div className="mt-auto flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm font-extrabold text-[#1d563b] sm:text-xl">
                          ₹{product.price.toLocaleString("en-IN")}
                          {product.priceUnit && ` /${product.priceUnit}`}
                        </span>

                        <Link
                          to={`/products/${product.id}`}
                          state={{ product }}
                          className="w-full rounded-lg bg-[#1d563b] px-2 py-2 text-xs font-semibold text-white transition hover:bg-[#143d2a] sm:w-auto sm:px-4 sm:py-2.5 sm:text-sm"
                        >
                          View Product
                        </Link>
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
              {bulkHeading}
            </h2>

            <p className="mt-3 text-sm leading-7 text-green-100/75">
              {bulkDescription}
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
