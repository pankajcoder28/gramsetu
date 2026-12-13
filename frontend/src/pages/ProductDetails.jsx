import { useEffect, useLayoutEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Clock3,
  Leaf,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAuthToken,
  getAuthenticatedUser,
} from "../auth/user/authService";
import {
  fetchApprovedProduct,
  products as featuredProducts,
} from "../data/products";
import mfpProducts from "../data/mfpProducts";

const localProducts = [...featuredProducts, ...mfpProducts];
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const checkoutInputClass =
  "w-full rounded-xl border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/15";

async function mfpOrderRequest(path, { method = "GET", body } = {}) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the MFP order service.", {
        cause: error,
      });
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result.data;
}

function ProductDetails() {
  const { productId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const user = getAuthenticatedUser();

  useLayoutEffect(() => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousScrollBehavior;
  }, [productId]);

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
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdering, setIsOrdering] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [checkoutError, setCheckoutError] = useState("");
  const [isBulkRequestOpen, setIsBulkRequestOpen] = useState(false);
  const [mfpProducts, setMfpProducts] = useState([]);
  const [selectedMfpProductId, setSelectedMfpProductId] = useState("");
  const [mfpGrades, setMfpGrades] = useState([]);
  const [selectedMfpGradeId, setSelectedMfpGradeId] = useState("");
  const [mfpQuantity, setMfpQuantity] = useState("");
  const [mfpUnit, setMfpUnit] = useState("tonne");
  const [isMfpCatalogLoading, setIsMfpCatalogLoading] = useState(false);
  const [isMfpGradesLoading, setIsMfpGradesLoading] = useState(false);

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
  const isMfpProduct = String(visibleProduct?.id || "").startsWith("mfp-");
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
  const availableQuantity = Number(visibleProduct?.availableQuantity);
  const hasOrderableProductId = /^[a-f\d]{24}$/i.test(
    String(visibleProduct?.id || ""),
  );
  const hasValidInventory = Number.isInteger(availableQuantity);
  const canPurchase =
    hasOrderableProductId && hasValidInventory && availableQuantity > 0;
  const orderUnavailableReason = !hasOrderableProductId
    ? "This showcase item has no orderable inventory record. Only approved artisan products can be purchased."
    : !hasValidInventory
      ? "Stock information is unavailable for this product."
      : "This product is currently out of stock.";

  const openCheckout = () => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    if (!["buyer", "user"].includes(user.role)) {
      toast.error("Sign in with a buyer account to place an order.");
      return;
    }

    setCheckoutError("");
    setIsCheckoutOpen(true);
  };

  const openMfpBulkRequest = async () => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    if (user.role !== "buyer") {
      toast.error("Sign in with a buyer account to request MFP produce in bulk.");
      return;
    }

    setCheckoutError("");
    setIsBulkRequestOpen(true);
    setIsMfpCatalogLoading(true);
    setIsMfpGradesLoading(false);
    setSelectedMfpProductId("");
    setMfpGrades([]);
    setSelectedMfpGradeId("");
    try {
      const products = await mfpOrderRequest(
        "/mfp-orders/buyer-requests/catalog/products",
      );
      const availableProducts = Array.isArray(products) ? products : [];
      setMfpProducts(availableProducts);

      const matchingProduct = availableProducts.find(
        (item) =>
          item.name.trim().toLowerCase() ===
          visibleProduct.name.trim().toLowerCase(),
      );
      setSelectedMfpProductId(matchingProduct?._id || "");
      setIsMfpGradesLoading(Boolean(matchingProduct));
    } catch (requestError) {
      setIsMfpGradesLoading(false);
      setCheckoutError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load MFP products.",
      );
    } finally {
      setIsMfpCatalogLoading(false);
    }
  };

  useEffect(() => {
    if (!isBulkRequestOpen || !selectedMfpProductId) {
      return undefined;
    }

    let isCurrent = true;
    mfpOrderRequest(
      `/mfp-orders/buyer-requests/catalog/products/${encodeURIComponent(selectedMfpProductId)}/grades`,
    )
      .then((grades) => {
        if (!isCurrent) return;
        const availableGrades = Array.isArray(grades) ? grades : [];
        setMfpGrades(availableGrades);
        setSelectedMfpGradeId(
          availableGrades.length === 1 ? availableGrades[0]._id : "",
        );
      })
      .catch((requestError) => {
        if (isCurrent) {
          setCheckoutError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load grades for this product.",
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsMfpGradesLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [isBulkRequestOpen, selectedMfpProductId]);

  const submitMfpBulkRequest = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const token = getAuthToken();
    if (!token) {
      setCheckoutError("Your session has expired. Please sign in again.");
      return;
    }

    setIsOrdering(true);
    setCheckoutError("");
    try {
      const result = await mfpOrderRequest("/mfp-orders/buyer-requests", {
        method: "POST",
        body: {
          mfpProductId: selectedMfpProductId,
          gradeId: selectedMfpGradeId,
          requestedQuantity: Number(mfpQuantity),
          quantityUnit: mfpUnit,
          deliveryLocation: {
            addressLine1: formData.get("bulkAddressLine1"),
            addressLine2: formData.get("bulkAddressLine2") || "",
            village: formData.get("bulkVillage") || "",
            district: formData.get("bulkDistrict"),
            state: formData.get("bulkState"),
            pincode: formData.get("bulkPincode"),
          },
          notes: formData.get("bulkNotes") || "",
        },
      });

      const requestNumber = result.request?.requestNumber;
      toast.success(
        requestNumber
          ? `Bulk request ${requestNumber} submitted.`
          : "Bulk order request submitted.",
      );
      navigate("/user", { state: { section: "orders" } });
    } catch (requestError) {
      setCheckoutError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to submit your bulk order request.",
      );
    } finally {
      setIsOrdering(false);
    }
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const token = getAuthToken();
    if (!token) {
      setCheckoutError("Your session has expired. Please sign in again.");
      return;
    }

    setIsOrdering(true);
    setCheckoutError("");

    try {
      const response = await fetch(`${API_BASE_URL}/artisan-orders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: [
            {
              productId: visibleProduct.id,
              quantity: Number(quantity),
            },
          ],
          paymentMethod: "cod",
          deliveryAddress: {
            recipientName: formData.get("recipientName"),
            phone: formData.get("phone"),
            addressLine1: formData.get("addressLine1"),
            addressLine2: formData.get("addressLine2") || null,
            village: formData.get("village") || null,
            city: formData.get("city"),
            district: formData.get("district") || null,
            state: formData.get("state"),
            pincode: formData.get("pincode"),
          },
        }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success || !result.data?.orders?.length) {
        throw new Error(result?.message || `Order failed (${response.status}).`);
      }

      toast.success("Order placed. Pay cash when it is delivered.");
      navigate("/user", { state: { section: "orders" } });
    } catch (requestError) {
      setCheckoutError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to place this order.",
      );
    } finally {
      setIsOrdering(false);
    }
  };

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
              {visibleProduct.priceUnit && ` /${visibleProduct.priceUnit}`}
            </p>
            {isMfpProduct && (
              <p className="mt-1 text-xs text-gray-500">
                Final bulk pricing may vary with quantity and producer availability.
              </p>
            )}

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
              <button
                type="button"
                onClick={isMfpProduct ? openMfpBulkRequest : openCheckout}
                disabled={!isMfpProduct && !canPurchase}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d563b] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {isMfpProduct
                  ? "Request in bulk"
                  : canPurchase
                    ? "Buy now · Cash on delivery"
                    : "Not available to order"}
              </button>
            </div>
            {!isMfpProduct && !canPurchase && (
              <p className="mt-2 text-xs text-gray-500">
                {orderUnavailableReason}
              </p>
            )}

            {isBulkRequestOpen && (
              <section
                id="mfp-bulk-request"
                className="mt-6 rounded-2xl border border-[#dfe5dc] bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold">Request a bulk order</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      SHGs will be matched to your requested produce and quantity.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close bulk order request"
                    onClick={() => {
                      setIsBulkRequestOpen(false);
                      setCheckoutError("");
                    }}
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                  >
                    <X size={18} />
                  </button>
                </div>

                {isMfpCatalogLoading ? (
                  <p className="py-6 text-center text-sm text-gray-500">
                    Loading available MFP products…
                  </p>
                ) : (
                  <form onSubmit={submitMfpBulkRequest} className="space-y-4">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-semibold">
                        Forest produce
                      </span>
                      <select
                        required
                        value={selectedMfpProductId}
                        onChange={(event) => {
                          setSelectedMfpProductId(event.target.value);
                          setIsMfpGradesLoading(Boolean(event.target.value));
                          setMfpGrades([]);
                          setSelectedMfpGradeId("");
                        }}
                        className={checkoutInputClass}
                      >
                        <option value="">Select an available MFP product</option>
                        {mfpProducts.map((item) => (
                          <option key={item._id} value={item._id}>
                            {item.name} ({item.code})
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="block sm:col-span-1">
                        <span className="mb-1.5 block text-sm font-semibold">
                          Grade
                        </span>
                        <select
                          required
                          value={selectedMfpGradeId}
                          onChange={(event) =>
                            setSelectedMfpGradeId(event.target.value)
                          }
                          disabled={!selectedMfpProductId || isMfpGradesLoading}
                          className={checkoutInputClass}
                        >
                          <option value="">
                            {isMfpGradesLoading ? "Loading grades…" : "Select grade"}
                          </option>
                          {mfpGrades.map((grade) => (
                            <option key={grade._id} value={grade._id}>
                              {grade.name} ({grade.code})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block sm:col-span-1">
                        <span className="mb-1.5 block text-sm font-semibold">
                          Quantity
                        </span>
                        <input
                          type="number"
                          min="0.001"
                          step="0.001"
                          required
                          value={mfpQuantity}
                          onChange={(event) => setMfpQuantity(event.target.value)}
                          className={checkoutInputClass}
                        />
                      </label>
                      <label className="block sm:col-span-1">
                        <span className="mb-1.5 block text-sm font-semibold">
                          Unit
                        </span>
                        <select
                          value={mfpUnit}
                          onChange={(event) => setMfpUnit(event.target.value)}
                          className={checkoutInputClass}
                        >
                          <option value="kg">Kilograms</option>
                          <option value="quintal">Quintals</option>
                          <option value="tonne">Tonnes</option>
                        </select>
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <CheckoutField
                        label="Address line 1"
                        name="bulkAddressLine1"
                        required
                        autoComplete="address-line1"
                      />
                      <CheckoutField
                        label="Address line 2"
                        name="bulkAddressLine2"
                        autoComplete="address-line2"
                      />
                      <CheckoutField
                        label="Village (optional)"
                        name="bulkVillage"
                      />
                      <CheckoutField
                        label="District"
                        name="bulkDistrict"
                        required
                      />
                      <CheckoutField
                        label="State"
                        name="bulkState"
                        required
                        autoComplete="address-level1"
                      />
                      <CheckoutField
                        label="PIN code"
                        name="bulkPincode"
                        required
                        autoComplete="postal-code"
                      />
                    </div>

                    <CheckoutField
                      label="Notes (optional)"
                      name="bulkNotes"
                    />

                    {mfpProducts.length === 0 && !checkoutError && (
                      <p
                        role="status"
                        className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"
                      >
                        No active MFP products are available for bulk ordering yet.
                      </p>
                    )}
                    {checkoutError && (
                      <p
                        role="alert"
                        className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                      >
                        {checkoutError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={
                        isOrdering ||
                        isMfpCatalogLoading ||
                        isMfpGradesLoading ||
                        !selectedMfpProductId ||
                        !selectedMfpGradeId ||
                        mfpProducts.length === 0
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isOrdering ? "Submitting request…" : "Submit bulk request"}
                    </button>
                  </form>
                )}
              </section>
            )}

            {isCheckoutOpen && (
              <section
                id="product-checkout"
                className="mt-6 rounded-2xl border border-[#dfe5dc] bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold">Delivery details</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Place your order with cash on delivery.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close checkout"
                    onClick={() => setIsCheckoutOpen(false)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="mb-4 flex items-center justify-between rounded-xl bg-[#f4f6f1] p-3 text-sm">
                  <label htmlFor="order-quantity" className="font-semibold">
                    Quantity
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      id="order-quantity"
                      type="number"
                      min="1"
                      max={availableQuantity}
                      step="1"
                      value={quantity}
                      onChange={(event) =>
                        setQuantity(Math.max(1, Number(event.target.value) || 1))
                      }
                      className="w-20 rounded-lg border border-[#dfe5dc] bg-white px-2 py-1.5 text-center"
                    />
                    <span className="font-extrabold text-[#1d563b]">
                      ₹{(Number(visibleProduct.price) * quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <form onSubmit={submitOrder} className="space-y-3">
                  <CheckoutField
                    label="Recipient name"
                    name="recipientName"
                    required
                    defaultValue={user?.name || ""}
                  />
                  <CheckoutField
                    label="Phone number"
                    name="phone"
                    type="tel"
                    required
                    defaultValue={user?.phone || ""}
                  />
                  <CheckoutField
                    label="Address line 1"
                    name="addressLine1"
                    required
                    autoComplete="address-line1"
                  />
                  <CheckoutField
                    label="Address line 2"
                    name="addressLine2"
                    autoComplete="address-line2"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <CheckoutField label="Village (optional)" name="village" />
                    <CheckoutField
                      label="City"
                      name="city"
                      required
                      autoComplete="address-level2"
                    />
                    <CheckoutField label="District (optional)" name="district" />
                    <CheckoutField
                      label="State"
                      name="state"
                      required
                      autoComplete="address-level1"
                    />
                    <CheckoutField
                      label="PIN code"
                      name="pincode"
                      required
                      autoComplete="postal-code"
                    />
                  </div>
                  {checkoutError && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                    >
                      {checkoutError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={isOrdering || quantity > availableQuantity}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isOrdering
                      ? "Placing order…"
                      : `Place order · ₹${(
                          Number(visibleProduct.price) * quantity
                        ).toLocaleString("en-IN")}`}
                  </button>
                </form>
              </section>
            )}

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

function CheckoutField({
  label,
  name,
  type = "text",
  required = false,
  defaultValue = "",
  autoComplete,
  onChange,
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-[#183b2b]">
        {label}
        {required && <span className="ml-1 text-red-600">*</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        onChange={onChange}
        className={checkoutInputClass}
      />
    </label>
  );
}

export default ProductDetails;