import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Clock3,
  Leaf,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  fetchApprovedProduct,
  products as featuredProducts,
} from "../data/products";
import mfpProducts from "../data/mfpProducts";

const localProducts = [...featuredProducts, ...mfpProducts];

function ProductDetails() {
  const { productId } = useParams();
  const location = useLocation();
  const localProduct = localProducts.find(
    (item) => String(item.id) === productId,
  );
  const routeProduct =
    location.state?.product &&
    String(location.state.product.id) === productId
      ? location.state.product
      : null;
  const fallbackProduct = localProduct || routeProduct;

  const [product, setProduct] = useState(fallbackProduct);
  const [isLoading, setIsLoading] = useState(!fallbackProduct);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (localProduct) return undefined;

    let isCurrent = true;
    fetchApprovedProduct(productId)
      .then((loadedProduct) => {
        if (isCurrent) {
          setProduct(loadedProduct);
          setError("");
        }
      })
      .catch((requestError) => {
        if (isCurrent) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load this product.",
          );
          if (!routeProduct) {
            setProduct(null);
          }
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [localProduct, productId, routeProduct]);

  const visibleProduct =
    product && String(product.id) === productId ? product : fallbackProduct;
  const images = visibleProduct?.images?.length
    ? visibleProduct.images
    : visibleProduct?.image
      ? [visibleProduct.image]
      : [];
  const heroImage = images[selectedImage] || images[0];
  const hasRating = Number.isFinite(visibleProduct?.rating);
  const hasInventory = Number.isFinite(visibleProduct?.availableQuantity);
  const inStock = hasInventory && visibleProduct.availableQuantity > 0;
  const dimensions = visibleProduct?.dimensions || {};
  const dimensionSummary = [
    dimensions.length && `L ${dimensions.length}`,
    dimensions.width && `W ${dimensions.width}`,
    dimensions.height && `H ${dimensions.height}`,
  ]
    .filter(Boolean)
    .join(" × ");
  const weight = visibleProduct?.weight?.value
    ? `${visibleProduct.weight.value} ${visibleProduct.weight.unit || ""}`.trim()
    : "";
  const artisanLocation = [
    visibleProduct?.artisan?.village,
    visibleProduct?.artisan?.district,
  ]
    .filter(Boolean)
    .join(", ");

  if (isLoading && !visibleProduct) {
    return (
      <main className="min-h-[65vh] bg-[#faf9f5] px-5 py-20 text-[#183b2b]">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="h-4 w-44 rounded bg-[#e6e9e1]" />
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <div className="aspect-square rounded-3xl bg-[#e6e9e1]" />
            <div className="space-y-5 py-5">
              <div className="h-4 w-28 rounded bg-[#e6e9e1]" />
              <div className="h-10 w-3/4 rounded bg-[#e6e9e1]" />
              <div className="h-7 w-36 rounded bg-[#e6e9e1]" />
              <div className="h-24 rounded bg-[#e6e9e1]" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!visibleProduct) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#faf9f5] px-5 py-16 text-center text-[#183b2b]">
        <div className="max-w-md">
          <PackageCheck size={42} className="mx-auto text-[#347548]" />
          <h1 className="mt-5 text-2xl font-extrabold">Product unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            {error || "This product may have been removed from the collection."}
          </p>
          <Link
            to="/#products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f]"
          >
            <ArrowLeft size={16} />
            Back to products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#faf9f5] px-5 py-8 text-[#183b2b] sm:px-8 sm:py-12 lg:px-12">
      <div className="mx-auto max-w-7xl">
        

        {error && (
          <p
            role="status"
            className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            Showing available product information. {error}
          </p>
        )}

        <section className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <div className="group relative overflow-hidden rounded-3xl border border-[#ece9df] bg-[#f0ede4]">
              {heroImage ? (
                <img
                  src={heroImage}
                  alt={visibleProduct.name}
                  className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex aspect-square items-center justify-center text-[#347548]">
                  <PackageCheck size={64} strokeWidth={1.2} />
                </div>
              )}
              <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-bold text-[#1d563b] shadow-sm backdrop-blur">
                <Leaf size={15} />
                Thoughtfully made
              </span>
            </div>

            {images.length > 1 && (
              <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      selectedImage === index
                        ? "border-[#347548]"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={image}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col py-1 lg:py-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c1843e]">
              {visibleProduct.category}
            </p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              {visibleProduct.name}
            </h1>

            {hasRating && (
              <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                <Star size={17} fill="currentColor" className="text-[#d58b42]" />
                <span className="font-bold text-[#183b2b]">
                  {visibleProduct.rating}
                </span>
                {visibleProduct.reviews > 0 && (
                  <span>({visibleProduct.reviews} reviews)</span>
                )}
              </div>
            )}

            <p className="mt-5 text-3xl font-extrabold text-[#1d563b]">
              ₹{Number(visibleProduct.price).toLocaleString("en-IN")}
            </p>

            {hasInventory && (
              <p
                className={`mt-4 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  inStock
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {inStock ? <Check size={14} /> : <Clock3 size={14} />}
                {inStock
                  ? `${visibleProduct.availableQuantity} available`
                  : "Currently unavailable"}
              </p>
            )}

            <p className="mt-6 max-w-2xl leading-7 text-gray-600">
              {visibleProduct.description ||
                "A carefully selected piece from the GramSetu collection, made with care by rural producers."}
            </p>

            {visibleProduct.artisan && (
              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#e5e9e0] bg-white p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#edf3e9] text-[#347548]">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Made by
                  </p>
                  <p className="mt-1 font-bold">
                    {visibleProduct.artisan.name || "GramSetu artisan"}
                  </p>
                  {artisanLocation && (
                    <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                      <MapPin size={14} />
                      {artisanLocation}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/#products"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d563b] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#16452f]"
              >
                Buy now
              </Link>
            </div>

            <div className="mt-8 grid gap-3 border-t border-[#e7e7dd] pt-6 sm:grid-cols-2">
              {visibleProduct.makingDurationDays && (
                <Detail
                  label="Making time"
                  value={`${visibleProduct.makingDurationDays} days`}
                />
              )}
              {visibleProduct.materials?.length > 0 && (
                <Detail
                  label="Materials"
                  value={visibleProduct.materials.join(", ")}
                />
              )}
              {dimensionSummary && (
                <Detail
                  label={`Dimensions (${dimensions.unit || "cm"})`}
                  value={dimensionSummary}
                />
              )}
              {weight && (
                <Detail label="Weight" value={weight} />
              )}
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[#edf3e9] p-4 text-sm leading-6 text-[#315d42]">
              <PackageCheck size={19} className="mt-0.5 shrink-0" />
              <p>
                Every purchase supports rural producers and helps bring their
                work directly to the GramSetu community.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Detail({ label, value }) {
  return (
    <div className="rounded-xl bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-[#183b2b]">{value}</p>
    </div>
  );
}

export default ProductDetails;