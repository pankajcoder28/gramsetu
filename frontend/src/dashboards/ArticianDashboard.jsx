import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Clock3,
  FileCheck2,
  FileText,
  MapPin,
  PackagePlus,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import { DashboardMenuButton, DashboardSidebar } from "./DashboardNavigation";
import { getAuthToken, getAuthenticatedUser } from "../auth/user/authService";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const PRODUCT_API_BASE_URL = `${API_BASE_URL.replace(/\/v1$/, "")}/artisan/products`;

const craftCategories = [
  { value: "pattachitra", label: "Pattachitra" },
  { value: "sambalpuri", label: "Sambalpuri Handloom" },
  { value: "dokra", label: "Dhokra Metal Craft" },
  { value: "handicrafts", label: "Other Handicrafts" },
];

const identityDocumentTypes = [
  { value: "aadhaar", label: "Aadhaar Card" },
  { value: "voter_id", label: "Voter ID" },
  { value: "passport", label: "Passport" },
  { value: "driving_license", label: "Driving Licence" },
  { value: "other", label: "Other Government ID" },
];

const allowedDocumentTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const statusLabels = {
  not_submitted: "Not submitted",
  pending: "Under review",
  approved: "Verified artisan",
  rejected: "Rejected",
  resubmission_required: "Resubmission required",
  uploaded: "Awaiting review",
  verified: "Verified",
  missing: "Not provided",
};

const statusStyles = {
  not_submitted: "bg-gray-100 text-gray-700",
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  resubmission_required: "bg-orange-100 text-orange-800",
  uploaded: "bg-sky-100 text-sky-800",
  verified: "bg-emerald-100 text-emerald-800",
  missing: "bg-gray-100 text-gray-700",
};

async function artisanRequest(path, { method = "GET", body } = {}) {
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
        ...(body && !(body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
      },
      ...(body
        ? { body: body instanceof FormData ? body : JSON.stringify(body) }
        : {}),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the GramSetu backend.");
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (response.status === 404 && path === "/artisans/verification/me") {
    return null;
  }

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result.data;
}

async function artisanProductRequest(path, { method = "GET", body } = {}) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let response;
  try {
    response = await fetch(`${PRODUCT_API_BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body && !(body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
      },
      ...(body
        ? { body: body instanceof FormData ? body : JSON.stringify(body) }
        : {}),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the GramSetu backend.");
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result.data;
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatFileSize(value) {
  if (!value) return "Size unavailable";
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        statusStyles[status] || statusStyles.not_submitted
      }`}
    >
      {statusLabels[status] || status}
    </span>
  );
}

function ArticianDashboard() {
  const [user] = useState(() => getAuthenticatedUser());
  const [application, setApplication] = useState(null);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProductSubmitting, setIsProductSubmitting] = useState(false);
  const [submittingProductId, setSubmittingProductId] = useState("");
  const [isProductsLoading, setIsProductsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [productsLoadError, setProductsLoadError] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const loadApplication = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const result = await artisanRequest("/artisans/verification/me");
      setApplication(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load your dashboard.";
      setLoadError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "artisan") {
      loadApplication();
    }
  }, [loadApplication, user]);

  const loadProducts = useCallback(async () => {
    setIsProductsLoading(true);
    setProductsLoadError("");

    try {
      const result = await artisanProductRequest("");
      setProducts(Array.isArray(result) ? result : []);
    } catch (error) {
      setProductsLoadError(
        error instanceof Error
          ? error.message
          : "Unable to load your products.",
      );
    } finally {
      setIsProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (application?.verificationStatus === "approved") {
      loadProducts();
    }
  }, [application?.verificationStatus, loadProducts]);

  const handleApplicationSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const identityDocument = formData.get("identityDocument");

    if (!(identityDocument instanceof File) || identityDocument.size === 0) {
      toast.error("Choose an identity document to continue.");
      return;
    }

    if (identityDocument.size > 5 * 1024 * 1024) {
      toast.error("Identity documents must be 5 MB or smaller.");
      return;
    }

    if (!allowedDocumentTypes.includes(identityDocument.type)) {
      toast.error("Upload a PDF, JPG, PNG, or WEBP identity document.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await artisanRequest("/artisans/verification", {
        method: "POST",
        body: formData,
      });
      setApplication(result);
      form.reset();
      toast.success("Your artisan verification application was submitted.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit your application.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitProductForApproval = async (productId) => {
    setSubmittingProductId(productId);

    try {
      const product = await artisanProductRequest(`/${productId}/submit`, {
        method: "PATCH",
      });
      setProducts((currentProducts) =>
        currentProducts.map((currentProduct) =>
          currentProduct._id === productId ? product : currentProduct,
        ),
      );
      toast.success("Product submitted for admin approval.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit the product.",
      );
    } finally {
      setSubmittingProductId("");
    }
  };

  const handleProductSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const images = formData.getAll("images").filter(
      (image) => image instanceof File && image.size > 0,
    );

    if (images.length === 0) {
      toast.error("Add at least one product image.");
      return;
    }

    if (images.length > 5) {
      toast.error("You can upload up to 5 product images.");
      return;
    }

    if (
      images.some(
        (image) =>
          image.size > 5 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp"].includes(image.type),
      )
    ) {
      toast.error("Each image must be JPG, PNG, or WEBP and no larger than 5 MB.");
      return;
    }

    const materials = formData
      .get("materials")
      ?.toString()
      .split(",")
      .map((material) => material.trim())
      .filter(Boolean);
    const dimensions = {
      length: formData.get("length") || undefined,
      width: formData.get("width") || undefined,
      height: formData.get("height") || undefined,
      unit: formData.get("dimensionUnit") || "cm",
    };

    const weight = {
      value: formData.get("weight") || undefined,
      unit: formData.get("weightUnit") || "g",
    };

    formData.set("materials", JSON.stringify(materials || []));
    formData.set("dimensions", JSON.stringify(dimensions));
    formData.set("weight", JSON.stringify(weight));

    setIsProductSubmitting(true);
    try {
      const product = await artisanProductRequest("", {
        method: "POST",
        body: formData,
      });
      setProducts((currentProducts) => [product, ...currentProducts]);
      form.reset();
      toast.success("Product added as a draft.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to add your product.",
      );
    } finally {
      setIsProductSubmitting(false);
    }
  };

  if (!user) {
    return <Navigate to="/login" replace state={{ from: "/artisan" }} />;
  }

  if (user.role !== "artisan") {
    return <Navigate to="/" replace />;
  }

  const canSubmit =
    !application ||
    ["rejected", "resubmission_required", "not_submitted"].includes(
      application.verificationStatus,
    );
  const status = application?.verificationStatus || "not_submitted";
  const history = [...(application?.applicationHistory || [])].reverse();
  const documentCount =
    (application?.identityDocument ? 1 : 0) +
    (application?.certificates?.length || 0);

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-[#183b2b] lg:flex">
      <DashboardSidebar
        id="artisan-dashboard-menu"
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      >
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#e3aa62]">
            <ShieldCheck size={24} />
          </span>
          <span>
            <span className="block text-lg font-extrabold">Gramsetu</span>
            <span className="text-xs text-green-100/70">ARTISAN STUDIO</span>
          </span>
        </Link>

        <nav aria-label="Artisan dashboard" className="mt-8 flex flex-col gap-2">
          <a
            href="#overview"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold"
          >
            <UserRound size={18} />
            Overview
          </a>
          <a
            href="#verification"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-green-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <FileCheck2 size={18} />
            Verification
          </a>
          <a
            href="#products"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-green-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <PackagePlus size={18} />
            Products
          </a>
        </nav>

        <div className="mt-8 border-t border-white/15 pt-5 lg:mt-12">
          <p className="text-sm font-semibold">{user.name}</p>
          <p className="mt-1 truncate text-xs text-green-100/70">{user.email}</p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold transition hover:bg-white/10"
          >
            Visit marketplace <ArrowUpRight size={14} />
          </Link>
        </div>
      </DashboardSidebar>

      <main
        id="overview"
        className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-9"
      >
        <div className="mb-6 flex items-center gap-3 lg:hidden">
          <DashboardMenuButton
            controls="artisan-dashboard-menu"
            expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(true)}
          />
          <span className="text-sm font-bold text-[#1d563b]">Artisan workspace</span>
        </div>
        <div className="mx-auto max-w-7xl">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#c1843e]">
                Artisan workspace
              </p>
              <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                Namaste, {user.name?.split(" ")[0] || "Artisan"}
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Track your verification and keep your artisan profile up to date.
              </p>
            </div>
            <button
              type="button"
              onClick={loadApplication}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-[#f4f6f1] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </header>

          {loadError && (
            <div className="mt-6 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <p>{loadError}</p>
                <button
                  type="button"
                  onClick={loadApplication}
                  className="mt-2 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="mt-8 flex items-center justify-center gap-3 rounded-2xl border border-[#e4e8df] bg-white px-5 py-16 text-sm text-gray-500">
              <RefreshCw size={18} className="animate-spin" />
              Loading your artisan workspace…
            </div>
          ) : (
            <>
              <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-gray-600">
                    Verification status
                  </p>
                  <div className="mt-4">
                    <StatusBadge status={status} />
                  </div>
                </article>
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-gray-600">Craft category</p>
                  <p className="mt-3 text-xl font-bold capitalize">
                    {application?.craftCategory || "Not set"}
                  </p>
                </article>
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-gray-600">Location</p>
                  <p className="mt-3 flex items-center gap-2 text-base font-bold">
                    <MapPin size={17} className="shrink-0 text-[#347548]" />
                    {[application?.village, application?.district]
                      .filter(Boolean)
                      .join(", ") || "Not set"}
                  </p>
                </article>
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-gray-600">
                    Documents submitted
                  </p>
                  <p className="mt-3 text-2xl font-extrabold">{documentCount}</p>
                </article>
              </section>

              <section
                id="products"
                className="mt-6 rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold uppercase tracking-wide text-[#c1843e]">
                      Your catalogue
                    </p>
                    <h2 className="mt-2 text-xl font-bold">Add a product</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Add a draft product with details and images. It will be
                      submitted for approval separately.
                    </p>
                  </div>
                  <PackagePlus size={28} className="text-[#347548]" />
                </div>

                {status !== "approved" ? (
                  <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <p className="font-semibold">
                      Product management is available after verification.
                    </p>
                    <p className="mt-1">
                      Your current status is{" "}
                      <span className="font-semibold">
                        {statusLabels[status] || status}
                      </span>
                      . Complete the verification process to add products.
                    </p>
                  </div>
                ) : (
                  <>
                    <form
                      onSubmit={handleProductSubmit}
                      className="mt-6 border-t border-[#edf0e9] pt-6"
                    >
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      <label className="block text-sm font-semibold sm:col-span-2 xl:col-span-1">
                        Product name
                        <input
                          name="name"
                          type="text"
                          maxLength={150}
                          required
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Category
                        <select
                          name="category"
                          required
                          defaultValue=""
                          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        >
                          <option value="" disabled>
                            Select category
                          </option>
                          {craftCategories.map((category) => (
                            <option key={category.value} value={category.value}>
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm font-semibold">
                        Price (₹)
                        <input
                          name="price"
                          type="number"
                          min="1"
                          step="0.01"
                          required
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Available quantity
                        <input
                          name="availableQuantity"
                          type="number"
                          min="0"
                          step="1"
                          required
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Making duration (days)
                        <input
                          name="makingDurationDays"
                          type="number"
                          min="1"
                          step="1"
                          required
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Materials
                        <input
                          name="materials"
                          type="text"
                          placeholder="Cotula, natural dye, cloth"
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                        <span className="mt-1 block text-xs font-normal text-gray-500">
                          Separate materials with commas.
                        </span>
                      </label>
                    </div>

                    <label className="mt-4 block text-sm font-semibold">
                      Description
                      <textarea
                        name="description"
                        rows={4}
                        maxLength={2000}
                        required
                        className="mt-2 w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                      />
                    </label>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_0.7fr]">
                      <label className="block text-sm font-semibold">
                        Length
                        <input
                          name="length"
                          type="number"
                          min="0"
                          step="0.01"
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Width
                        <input
                          name="width"
                          type="number"
                          min="0"
                          step="0.01"
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Height
                        <input
                          name="height"
                          type="number"
                          min="0"
                          step="0.01"
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Unit
                        <select
                          name="dimensionUnit"
                          defaultValue="cm"
                          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        >
                          <option value="cm">cm</option>
                          <option value="inch">inch</option>
                        </select>
                      </label>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-semibold">
                        Weight
                        <input
                          name="weight"
                          type="number"
                          min="0"
                          step="0.01"
                          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        />
                      </label>
                      <label className="block text-sm font-semibold">
                        Weight unit
                        <select
                          name="weightUnit"
                          defaultValue="g"
                          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                        >
                          <option value="g">grams</option>
                          <option value="kg">kilograms</option>
                        </select>
                      </label>
                    </div>

                    <label className="mt-4 block text-sm font-semibold">
                      Product images
                      <span className="mt-2 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-[#fbfcfa] px-4 py-3 text-sm font-normal text-gray-600">
                        <Upload size={17} className="shrink-0 text-[#347548]" />
                        <input
                          name="images"
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          multiple
                          required
                          className="min-w-0 flex-1 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#edf3e9] file:px-3 file:py-2 file:font-semibold file:text-[#1d563b]"
                        />
                      </span>
                      <span className="mt-2 block text-xs font-normal text-gray-500">
                        1–5 JPG, PNG, or WEBP images; maximum 5 MB each.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={isProductSubmitting}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isProductSubmitting && (
                        <RefreshCw size={16} className="animate-spin" />
                      )}
                      {isProductSubmitting ? "Adding product…" : "Add product"}
                    </button>
                    </form>

                    <div className="mt-6 border-t border-[#edf0e9] pt-6">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-lg font-bold">Your products</h3>
                        <button
                          type="button"
                          onClick={loadProducts}
                          disabled={isProductsLoading}
                          className="inline-flex items-center gap-2 text-sm font-semibold text-[#347548] disabled:opacity-60"
                        >
                          <RefreshCw
                            size={15}
                            className={isProductsLoading ? "animate-spin" : ""}
                          />
                          Refresh
                        </button>
                      </div>

                      {productsLoadError && (
                        <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
                          {productsLoadError}
                        </p>
                      )}

                      {isProductsLoading && products.length === 0 ? (
                        <p className="mt-4 text-sm text-gray-500">
                          Loading your products…
                        </p>
                      ) : products.length === 0 ? (
                        <p className="mt-4 text-sm text-gray-500">
                          No products added yet.
                        </p>
                      ) : (
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                          {products.map((product) => (
                            <article
                              key={product._id}
                              className="overflow-hidden rounded-xl border border-[#edf0e9]"
                            >
                              {product.images?.[0]?.url && (
                                <img
                                  src={product.images[0].url}
                                  alt={product.name}
                                  className="h-40 w-full object-cover"
                                />
                              )}
                              <div className="p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <h4 className="font-bold">{product.name}</h4>
                                  <StatusBadge
                                    status={product.approvalStatus || "draft"}
                                  />
                                </div>
                                <p className="mt-2 text-sm font-semibold text-[#347548]">
                                  {formatCurrency(product.price)}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  {product.availableQuantity} in stock ·{" "}
                                  {product.category}
                                </p>
                                {["draft", "rejected"].includes(
                                  product.approvalStatus,
                                ) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      submitProductForApproval(product._id)
                                    }
                                    disabled={submittingProductId !== ""}
                                    className="mt-4 w-full rounded-lg bg-[#1d563b] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {submittingProductId === product._id
                                      ? "Submitting…"
                                      : "Submit for approval"}
                                  </button>
                                )}
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>

              <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
                <div className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold uppercase tracking-wide text-[#c1843e]">
                        Your verification
                      </p>
                      <h2 className="mt-2 text-xl font-bold">
                        {application
                          ? "Application progress"
                          : "Get verified on Gramsetu"}
                      </h2>
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    {[
                      { title: "Application submitted", icon: FileText },
                      { title: "Documents reviewed", icon: Clock3 },
                      { title: "Verification decision", icon: BadgeCheck },
                    ].map((step, index) => {
                      const completed =
                        Boolean(application) &&
                        (index === 0 ||
                          (index === 1 && status !== "pending") ||
                          (index === 2 &&
                            [
                              "approved",
                              "rejected",
                              "resubmission_required",
                            ].includes(status)));
                      const Icon = step.icon;

                      return (
                        <div
                          key={step.title}
                          className={`rounded-xl border p-4 ${
                            completed
                              ? "border-emerald-200 bg-emerald-50"
                              : "border-[#edf0e9] bg-[#fbfcfa]"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full ${
                              completed
                                ? "bg-emerald-700 text-white"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {completed ? <Check size={18} /> : <Icon size={18} />}
                          </span>
                          <p className="mt-3 text-sm font-semibold">{step.title}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            {index === 0
                              ? formatDate(application?.createdAt)
                              : index === 1
                                ? application?.reviewedAt
                                  ? formatDate(application.reviewedAt)
                                  : "In progress"
                                : application?.verifiedAt
                                  ? formatDate(application.verifiedAt)
                                  : "Awaiting decision"}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {application?.latestAdminRemarks && (
                    <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                      <p className="font-semibold">Message from the review team</p>
                      <p className="mt-1">{application.latestAdminRemarks}</p>
                    </div>
                  )}

                  {canSubmit && (
                    <form
                      onSubmit={handleApplicationSubmit}
                      className="mt-6 border-t border-[#edf0e9] pt-6"
                    >
                      <h3 className="text-lg font-bold">
                        {application
                          ? "Resubmit your application"
                          : "Submit your application"}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Provide your craft and location details, then upload a valid identity document.
                      </p>

                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-semibold">
                          Craft category
                          <select
                            name="craftCategory"
                            defaultValue={application?.craftCategory || ""}
                            required
                            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                          >
                            <option value="">Select your craft</option>
                            {craftCategories.map((category) => (
                              <option key={category.value} value={category.value}>
                                {category.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-sm font-semibold">
                          Identity document type
                          <select
                            name="documentType"
                            defaultValue={
                              application?.identityDocument?.documentType || ""
                            }
                            required
                            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                          >
                            <option value="">Select document type</option>
                            {identityDocumentTypes.map((document) => (
                              <option key={document.value} value={document.value}>
                                {document.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-sm font-semibold">
                          Village
                          <input
                            name="village"
                            type="text"
                            defaultValue={application?.village || ""}
                            required
                            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                          />
                        </label>
                        <label className="block text-sm font-semibold">
                          District
                          <input
                            name="district"
                            type="text"
                            defaultValue={application?.district || ""}
                            required
                            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-[#347548]"
                          />
                        </label>
                      </div>

                      <label className="mt-4 block text-sm font-semibold">
                        Identity document
                        <span className="mt-2 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-[#fbfcfa] px-4 py-3 text-sm font-normal text-gray-600">
                          <Upload size={17} className="shrink-0 text-[#347548]" />
                          <input
                            name="identityDocument"
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                            required
                            className="min-w-0 flex-1 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#edf3e9] file:px-3 file:py-2 file:font-semibold file:text-[#1d563b]"
                          />
                        </span>
                        <span className="mt-2 block text-xs font-normal text-gray-500">
                          PDF, JPG, PNG, or WEBP; maximum 5 MB.
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSubmitting && (
                          <RefreshCw size={16} className="animate-spin" />
                        )}
                        {isSubmitting ? "Submitting…" : "Submit for verification"}
                      </button>
                    </form>
                  )}
                </div>

                <aside className="space-y-6">
                  <section
                    id="verification"
                    className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm"
                  >
                    <h2 className="text-lg font-bold">Documents</h2>
                    {application ? (
                      <div className="mt-4 space-y-3">
                        <DocumentSummary
                          title="Identity document"
                          document={application.identityDocument}
                        />
                        {application.certificates?.map((certificate, index) => (
                          <DocumentSummary
                            key={`${certificate.certificateNumber || index}`}
                            title={
                              certificate.certificateType ||
                              `Certificate ${index + 1}`
                            }
                            document={certificate}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-gray-500">
                        Your submitted documents and their review status will appear here.
                      </p>
                    )}
                  </section>

                  <section className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-bold">Application history</h2>
                    {history.length ? (
                      <ol className="mt-4 space-y-4">
                        {history.map((item, index) => (
                          <li
                            key={`${item.changedAt}-${index}`}
                            className="flex gap-3"
                          >
                            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#347548]" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={item.status} />
                                <time className="text-xs text-gray-500">
                                  {formatDate(item.changedAt)}
                                </time>
                              </div>
                              {item.remarks && (
                                <p className="mt-1 text-sm text-gray-600">
                                  {item.remarks}
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-2 text-sm text-gray-500">
                        Your review history will appear after you submit an application.
                      </p>
                    )}
                  </section>
                </aside>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function DocumentSummary({ title, document }) {
  return (
    <article className="rounded-xl border border-[#edf0e9] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <FileText size={18} className="mt-0.5 shrink-0 text-[#347548]" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="mt-1 truncate text-xs text-gray-500">
              {document?.originalName || "No document submitted"}
            </p>
            {document?.fileSize > 0 && (
              <p className="mt-1 text-xs text-gray-500">
                {formatFileSize(document.fileSize)}
              </p>
            )}
          </div>
        </div>
        <StatusBadge status={document?.uploadStatus || "missing"} />
      </div>
      {document?.remarks && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {document.remarks}
        </p>
      )}
    </article>
  );
}

export default ArticianDashboard;