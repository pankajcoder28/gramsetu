import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  LayoutDashboard,
  LogOut,
  Package,
  Pencil,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import { DashboardMenuButton, DashboardSidebar } from "./DashboardNavigation";
import {
  getAuthToken,
  getAuthenticatedUser,
  logoutUser,
  updateUserProfile,
} from "../auth/user/authService";
import {
  fetchApprovedProducts,
  products as featuredProducts,
} from "../data/products";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "favorites", label: "Favourites", icon: Heart },
  { id: "orders", label: "My orders", icon: Package },
  { id: "profile", label: "Edit profile", icon: Pencil },
];

const favoritesKey = (userId) => `gramsetu.favorites.${userId}`;

function readFavorites(userId) {
  try {
    const savedFavorites = JSON.parse(
      window.localStorage.getItem(favoritesKey(userId)) || "[]",
    );
    return Array.isArray(savedFavorites)
      ? savedFavorites.filter(
          (id) => Number.isInteger(id) || typeof id === "string",
        )
      : [];
  } catch {
    return [];
  }
}

async function fetchBuyerOrders() {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let response;
  try {
    response = await fetch(
      `${API_BASE_URL}/artisan-orders/my-orders?limit=50`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the GramSetu order service.", {
        cause: error,
      });
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !result.data?.orders) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result.data;
}

async function fetchMFPBuyerActivity(path, expectedKey) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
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
  if (!response.ok || !result?.success || !result.data?.[expectedKey]) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result.data;
}

function UserDashboard() {
  const [user, setUser] = useState(() => getAuthenticatedUser());
  const location = useLocation();
  const [activeSection, setActiveSection] = useState(() =>
    location.state?.section === "orders" ? "orders" : "overview",
  );
  const [favoriteIds, setFavoriteIds] = useState(() =>
    user?.id ? readFavorites(user.id) : [],
  );
  const [artisanProducts, setArtisanProducts] = useState([]);
  const [artisanProductsError, setArtisanProductsError] = useState("");
  const [orders, setOrders] = useState([]);
  const [orderTotal, setOrderTotal] = useState(0);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [ordersRefresh, setOrdersRefresh] = useState(0);
  const [mfpRequests, setMfpRequests] = useState([]);
  const [mfpRequestTotal, setMfpRequestTotal] = useState(0);
  const [mfpOrders, setMfpOrders] = useState([]);
  const [mfpActivityLoading, setMfpActivityLoading] = useState(
    () => user?.role === "buyer",
  );
  const [mfpActivityError, setMfpActivityError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (!user || !["buyer", "user"].includes(user.role)) {
      return undefined;
    }

    let isMounted = true;
    fetchBuyerOrders()
      .then((result) => {
        if (isMounted) {
          setOrders(Array.isArray(result.orders) ? result.orders : []);
          setOrderTotal(result.pagination?.totalOrders || 0);
          setOrdersError("");
        }
      })
      .catch((error) => {
        if (isMounted) {
          setOrdersError(
            error instanceof Error
              ? error.message
              : "Unable to load your orders.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setOrdersLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [ordersRefresh, user]);

  useEffect(() => {
    if (!user || user.role !== "buyer") {
      return undefined;
    }

    let isMounted = true;
    Promise.all([
      fetchMFPBuyerActivity(
        "/mfp-orders/buyer-requests/my-requests?limit=50",
        "requests",
      ),
      fetchMFPBuyerActivity("/mfp-orders/my-orders?limit=50", "orders"),
    ])
      .then(([requestResult, orderResult]) => {
        if (!isMounted) return;
        setMfpRequests(requestResult.requests || []);
        setMfpRequestTotal(requestResult.pagination?.total || 0);
        setMfpOrders(orderResult.orders || []);
        setMfpActivityError("");
      })
      .catch((error) => {
        if (isMounted) {
          setMfpActivityError(
            error instanceof Error
              ? error.message
              : "Unable to load your MFP order activity.",
          );
        }
      })
      .finally(() => {
        if (isMounted) setMfpActivityLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [ordersRefresh, user]);

  if (!user) {
    return <Navigate to="/login" replace state={{ from: "/user" }} />;
  }

  if (!["buyer", "user"].includes(user.role)) {
    return (
      <Navigate
        to={
          user.role === "admin"
            ? "/admin"
            : user.role === "artisan"
              ? "/artisan"
              : user.role === "shg"
                ? "/shg"
                : "/"
        }
        replace
      />
    );
  }

  const favorites = [...featuredProducts, ...artisanProducts].filter((product) =>
    favoriteIds.includes(product.id),
  );
  const activeNavigation = navigation.find((item) => item.id === activeSection);

  const removeFavorite = (productId) => {
    const nextFavorites = favoriteIds.filter((id) => id !== productId);
    setFavoriteIds(nextFavorites);
    window.localStorage.setItem(
      favoritesKey(user.id),
      JSON.stringify(nextFavorites),
    );
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSaving(true);

    try {
      const updatedUser = await updateUserProfile({
        name: formData.get("name"),
        phone: formData.get("phone") || null,
      });
      setUser(updatedUser);
      toast.success("Your profile has been updated.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update your profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    toast.success("You have been signed out.");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-[#183b2b] lg:flex">
      <DashboardSidebar
        id="user-dashboard-menu"
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      >
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#e3aa62]">
            <ShoppingBag size={23} />
          </span>
          <span>
            <span className="block text-lg font-extrabold">Gramsetu</span>
            <span className="text-xs text-green-100/70">YOUR ACCOUNT</span>
          </span>
        </Link>

        <nav aria-label="User dashboard" className="mt-8 flex flex-col gap-2">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveSection(id);
                setIsMenuOpen(false);
              }}
              aria-current={activeSection === id ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                activeSection === id
                  ? "bg-white/15 font-semibold text-white"
                  : "font-medium text-green-100/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
              {id === "favorites" && favoriteIds.length > 0 && (
                <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-xs">
                  {favoriteIds.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-6 border-t border-white/15 pt-5 lg:mt-auto">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
              <UserRound size={19} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-green-100/70">{user.email}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 flex w-full items-center gap-3 rounded-xl border border-white/20 px-4 py-3 text-left text-sm font-semibold text-green-50 transition hover:bg-white/10"
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </DashboardSidebar>

      <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <DashboardMenuButton
              controls="user-dashboard-menu"
              expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(true)}
            />
            <span className="text-sm font-bold text-[#1d563b]">Your account</span>
          </div>
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c1843e]">
                Your Gramsetu account
              </p>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                {activeSection === "overview"
                  ? `Welcome, ${user.name.split(" ")[0]}`
                  : activeNavigation?.label}
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Keep track of your saved products and account details.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-[#f4f6f1]"
            >
              <ArrowLeft size={16} />
              Back to shop
            </Link>
          </header>

          {activeSection === "overview" && (
            <>
              <section className="grid gap-4 sm:grid-cols-2">
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-500">Saved favourites</span>
                    <Heart size={19} className="text-[#a84637]" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold">{favorites.length}</p>
                  <button
                    type="button"
                    onClick={() => setActiveSection("favorites")}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#347548] hover:underline"
                  >
                    View favourites <ArrowRight size={15} />
                  </button>
                </article>
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-500">Orders</span>
                    <Package size={19} className="text-[#347548]" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold">
                    {ordersLoading || (user.role === "buyer" && mfpActivityLoading)
                      ? "…"
                      : ordersError || (user.role === "buyer" && mfpActivityError)
                        ? "—"
                        : orderTotal +
                          (user.role === "buyer" ? mfpRequestTotal : 0)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveSection("orders")}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#347548] hover:underline"
                  >
                    View orders <ArrowRight size={15} />
                  </button>
                </article>
              </section>

              <section className="mt-8 rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Your favourites</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Products you have saved from the shop.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection("favorites")}
                    className="text-sm font-semibold text-[#347548] hover:underline"
                  >
                    See all
                  </button>
                </div>
                {favorites.length ? (
                  <ProductGrid products={favorites.slice(0, 3)} onRemove={removeFavorite} />
                ) : (
                  <EmptyFavorites compact onBrowse={() => navigate("/#products")} />
                )}
              </section>

              <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#1d563b] p-6 text-white sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold">Looking for your orders?</h2>
                  <p className="mt-1 text-sm text-green-100/75">
                    Your order history and delivery updates will appear here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection("orders")}
                  className="rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-[#1d563b] transition hover:bg-green-50"
                >
                  Open orders
                </button>
              </section>
            </>
          )}

          {activeSection === "favorites" && (
            <section className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-6">
              {artisanProductsError && (
                <p
                  role="alert"
                  className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
                >
                  Approved artisan products could not be loaded: {artisanProductsError}
                </p>
              )}
              {favorites.length ? (
                <ProductGrid products={favorites} onRemove={removeFavorite} />
              ) : (
                <EmptyFavorites onBrowse={() => navigate("/#products")} />
              )}
            </section>
          )}

          {activeSection === "orders" && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Your orders</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Order status and delivery details from your purchases.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={
                    ordersLoading ||
                    (user.role === "buyer" && mfpActivityLoading)
                  }
                  onClick={() => {
                    setOrdersLoading(true);
                    setOrdersError("");
                    if (user.role === "buyer") {
                      setMfpActivityLoading(true);
                      setMfpActivityError("");
                    }
                    setOrdersRefresh((value) => value + 1);
                  }}
                  className="rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold text-[#1d563b] disabled:opacity-50"
                >
                  Refresh orders
                </button>
              </div>
              {(ordersError || mfpActivityError) && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {ordersError || mfpActivityError}
                </p>
              )}
              {ordersLoading ||
              (user.role === "buyer" && mfpActivityLoading) ? (
                <div className="rounded-2xl border border-[#e4e8df] bg-white px-6 py-16 text-center text-sm text-gray-500">
                  Loading your orders…
                </div>
              ) : orders.length ||
                mfpRequests.length ||
                mfpOrders.length ? (
                <div className="space-y-6">
                  {mfpRequests.length > 0 && (
                    <section className="space-y-3">
                      <div>
                        <h3 className="text-lg font-bold">MFP bulk requests</h3>
                        <p className="mt-1 text-sm text-gray-500">
                          Track producer matching and SHG fulfillment.
                        </p>
                      </div>
                      {mfpRequests.map((request) => {
                        const confirmedOrder = mfpOrders.find(
                          (order) =>
                            String(
                              order.buyerRequest?._id || order.buyerRequest,
                            ) === String(request._id),
                        );
                        const requestStatus = (request.status || "submitted")
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (letter) => letter.toUpperCase());
                        return (
                          <article
                            key={request._id}
                            className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-bold">
                                  {request.mfpProduct?.name ||
                                    request.mfpType ||
                                    "MFP bulk request"}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  {request.requestNumber} ·{" "}
                                  {new Date(request.createdAt).toLocaleDateString(
                                    "en-IN",
                                    {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    },
                                  )}
                                </p>
                              </div>
                              <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                                {requestStatus}
                              </span>
                            </div>
                            <div className="mt-4 grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
                              <p>
                                Requested: {request.requestedQuantity}{" "}
                                {request.quantityUnit} ·{" "}
                                {request.grade?.name || "Grade not set"}
                              </p>
                              <p>
                                Accepted: {request.totalAcceptedQuantity || 0}{" "}
                                {request.quantityUnit}
                              </p>
                              {request.cancellationReason && (
                                <p className="text-red-700 sm:col-span-2">
                                  {request.cancellationReason}
                                </p>
                              )}
                              {confirmedOrder && (
                                <p className="font-semibold text-[#1d563b] sm:col-span-2">
                                  Confirmed order {confirmedOrder.orderNumber}:{" "}
                                  {confirmedOrder.confirmedQuantity}{" "}
                                  {confirmedOrder.quantityUnit}
                                </p>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </section>
                  )}

                  {orders.length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-lg font-bold">Artisan product orders</h3>
                      {orders.map((order) => (
                        <OrderCard key={order._id} order={order} />
                      ))}
                    </section>
                  )}
                </div>
              ) : ordersError || mfpActivityError ? null : (
                <div className="rounded-2xl border border-[#e4e8df] bg-white px-6 py-16 text-center shadow-sm">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#edf3e9] text-[#347548]">
                    <Package size={27} />
                  </span>
                  <h2 className="mt-5 text-xl font-bold">No orders yet</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                    When you place an order, its items, status, and delivery updates will show up here.
                  </p>
                  <Link
                    to="/#products"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#16452f]"
                  >
                    Explore products <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </section>
          )}

          {activeSection === "profile" && (
            <section className="max-w-2xl rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6">
                <h2 className="text-lg font-bold">Personal information</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Update the name and phone number associated with your account.
                </p>
              </div>
              <form onSubmit={handleProfileSubmit} className="space-y-5">
                <div>
                  <label htmlFor="profile-name" className="mb-2 block text-sm font-semibold">
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    name="name"
                    type="text"
                    defaultValue={user.name}
                    maxLength={100}
                    required
                    autoComplete="name"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10"
                  />
                </div>
                <div>
                  <label htmlFor="profile-email" className="mb-2 block text-sm font-semibold">
                    Email address
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={user.email}
                    readOnly
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500"
                  />
                  <p className="mt-1.5 text-xs text-gray-500">
                    Email changes are not available here.
                  </p>
                </div>
                <div>
                  <label htmlFor="profile-phone" className="mb-2 block text-sm font-semibold">
                    Phone number
                  </label>
                  <input
                    id="profile-phone"
                    name="phone"
                    type="tel"
                    defaultValue={user.phone || ""}
                    autoComplete="tel"
                    pattern="\\+?[0-9]{10,15}"
                    title="Enter 10 to 15 digits, optionally starting with +."
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? "Saving changes..." : "Save changes"}
                </button>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function ProductGrid({ products: savedProducts, onRemove }) {
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {savedProducts.map((product) => (
        <article
          key={product.id}
          className="overflow-hidden rounded-xl border border-[#e4e8df] bg-white"
        >
          <div className="relative aspect-4/3 bg-[#f2eee5]">
            <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onRemove(product.id)}
              aria-label={`Remove ${product.name} from favourites`}
              className="absolute right-3 top-3 rounded-full bg-white p-2 text-[#a84637] shadow-sm transition hover:bg-red-50"
            >
              <Heart size={17} fill="currentColor" />
            </button>
          </div>
          <div className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#c1843e]">
              {product.category}
            </p>
            <h3 className="mt-2 font-bold">{product.name}</h3>
            <p className="mt-2 font-extrabold text-[#1d563b]">
              ₹{product.price.toLocaleString("en-IN")}
            </p>
            <Link
              to="/#products"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#347548] hover:underline"
            >
              Browse shop <ArrowRight size={15} />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

function OrderCard({ order }) {
  const statusLabel = (order.orderStatus || "pending_acceptance")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <article className="overflow-hidden rounded-2xl border border-[#e4e8df] bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0eb] px-5 py-4">
        <div>
          <p className="font-bold text-[#183b2b]">{order.orderNumber}</p>
          <p className="mt-1 text-xs text-gray-500">Placed {orderDate}</p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold capitalize text-amber-800">
          {statusLabel}
        </span>
      </header>
      <div className="grid gap-5 p-5 md:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          {order.items?.map((item, index) => (
            <div
              key={`${order._id}-${item.product}-${index}`}
              className="flex items-center gap-3"
            >
              {item.productImage ? (
                <img
                  src={item.productImage}
                  alt=""
                  className="h-16 w-16 rounded-xl bg-[#f2eee5] object-cover"
                />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#edf3e9] text-[#347548]">
                  <Package size={22} />
                </span>
              )}
              <div className="min-w-0">
                <p className="font-semibold">{item.productName}</p>
                <p className="mt-1 text-sm text-gray-500">
                  {item.quantity} × ₹{Number(item.unitPrice).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          ))}
          <p className="text-sm text-gray-500">
            Artisan: {order.artisan?.user?.name || "GramSetu artisan"}
          </p>
        </div>
        <div className="md:min-w-48 md:border-l md:border-[#edf0eb] md:pl-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Total
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#1d563b]">
            ₹{Number(order.totalAmount).toLocaleString("en-IN")}
          </p>
          <p className="mt-3 text-xs text-gray-500">
            {order.payment?.paymentMethod === "cod"
              ? "Cash on delivery"
              : order.paymentStatus}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {order.deliveryAddress?.city}, {order.deliveryAddress?.state}
          </p>
        </div>
      </div>
    </article>
  );
}

function EmptyFavorites({ compact = false, onBrowse }) {
  return (
    <div className={`text-center ${compact ? "py-8" : "py-14"}`}>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#fff1ee] text-[#a84637]">
        <Heart size={25} />
      </span>
      <h2 className="mt-4 text-lg font-bold">No favourites saved yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
        Tap the heart on a product in the shop and it will be saved here.
      </p>
      <button
        type="button"
        onClick={onBrowse}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#16452f]"
      >
        Browse the shop <ArrowRight size={16} />
      </button>
    </div>
  );
}

export default UserDashboard;