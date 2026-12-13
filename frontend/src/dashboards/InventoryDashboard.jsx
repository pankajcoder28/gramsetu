import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpFromLine,
  Boxes,
  Check,
  Filter,
  History,
  Leaf,
  LoaderCircle,
  LogOut,
  MapPin,
  PackagePlus,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Warehouse,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { DashboardMenuButton, DashboardSidebar } from "./DashboardNavigation";
import {
  getAuthToken,
  getAuthenticatedUser,
  logoutUser,
} from "../auth/user/authService";

const NearbyWarehousesMap = lazy(
  () => import("../components/NearbyWarehousesMap"),
);

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const INVENTORY_API_URL = API_BASE_URL.endsWith("/api/v1")
  ? `${API_BASE_URL.slice(0, -7)}/api/inventory`
  : `${API_BASE_URL}/api/inventory`;

const inventoryUnits = [
  "kg",
  "gram",
  "quintal",
  "tonne",
  "litre",
  "ml",
  "metre",
  "piece",
  "dozen",
  "packet",
  "bundle",
];
const inputClassName =
  "w-full rounded-xl border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/15";

const movementLabels = {
  stock_in: "Stock received",
  stock_out: "Stock issued",
  consumption: "Consumed",
  adjustment: "Adjusted",
  transfer_in: "Transfer in",
  transfer_out: "Transfer out",
  return: "Returned",
  reservation: "Reserved for order",
  reservation_release: "Reservation released",
};

async function inventoryRequest(path, { method = "GET", body } = {}) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let response;
  try {
    response = await fetch(`${INVENTORY_API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the GramSetu inventory service.", {
        cause: error,
      });
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result;
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMovementDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStockStatus(batch) {
  if (batch.status !== "active") return batch.status;
  const usable = Math.max(
    0,
    Number(batch.quantityAvailable || 0) - Number(batch.quantityReserved || 0),
  );
  if (usable <= Number(batch.reorderLevel || 0)) return "low stock";
  return "in stock";
}

function statusStyle(status) {
  if (status === "in stock") return "bg-emerald-50 text-emerald-800";
  if (status === "low stock") return "bg-amber-50 text-amber-800";
  if (status === "depleted" || status === "expired") {
    return "bg-red-50 text-red-700";
  }
  return "bg-gray-100 text-gray-700";
}

function StatCard({ label, value, note, icon: Icon, tone = "green" }) {
  const iconTone =
    tone === "amber"
      ? "bg-amber-50 text-amber-700"
      : tone === "blue"
        ? "bg-blue-50 text-blue-700"
        : "bg-emerald-50 text-emerald-700";

  return (
    <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-3 text-3xl font-extrabold text-[#183b2b]">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{note}</p>
        </div>
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconTone}`}>
          <Icon size={20} />
        </span>
      </div>
    </article>
  );
}

function InventoryDashboard() {
  const user = getAuthenticatedUser();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("stock");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [batches, setBatches] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [stats, setStats] = useState({
    total: 0,
    lowStock: 0,
    rawMaterial: 0,
    finishedProduct: 0,
  });
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [movements, setMovements] = useState([]);
  const [movementPage, setMovementPage] = useState(1);
  const [movementPages, setMovementPages] = useState(0);
  const [movementType, setMovementType] = useState("");
  const [movementRefresh, setMovementRefresh] = useState(0);
  const [movementLoading, setMovementLoading] = useState(false);
  const [movementError, setMovementError] = useState("");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [mfpProducts, setMfpProducts] = useState([]);
  const [mfpGrades, setMfpGrades] = useState([]);
  const [formReferenceError, setFormReferenceError] = useState("");
  const [addForm, setAddForm] = useState({
    batchNumber: "",
    itemName: "",
    category: "raw_material",
    itemType: "",
    mfpProduct: "",
    grade: "",
    unit: "kg",
    quantityReceived: "",
    reorderLevel: "0",
    unitCost: "0",
    supplierName: "",
    storageLocation: "SHG premises",
    receivedAt: new Date().toISOString().slice(0, 10),
    expiryDate: "",
    notes: "",
  });
  const [stockAction, setStockAction] = useState(null);
  const [actionQuantity, setActionQuantity] = useState("");
  const [actionRemarks, setActionRemarks] = useState("");
  const [isActionSaving, setIsActionSaving] = useState(false);

  const loadBatches = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(pagination.page),
      limit: String(pagination.limit),
    });
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    if (lowStockOnly) params.set("lowStock", "true");
    if (appliedSearch) params.set("search", appliedSearch);

    try {
      const countParams = new URLSearchParams({ limit: "1" });
      const lowParams = new URLSearchParams({ limit: "1", lowStock: "true" });
      const rawParams = new URLSearchParams({
        limit: "1",
        category: "raw_material",
      });
      const finishedParams = new URLSearchParams({
        limit: "1",
        category: "finished_product",
      });
      const [listResult, allResult, lowResult, rawResult, finishedResult] =
        await Promise.all([
          inventoryRequest(`/?${params.toString()}`),
          inventoryRequest(`/?${countParams.toString()}`),
          inventoryRequest(`/?${lowParams.toString()}`),
          inventoryRequest(`/?${rawParams.toString()}`),
          inventoryRequest(`/?${finishedParams.toString()}`),
        ]);

      setBatches(Array.isArray(listResult.data) ? listResult.data : []);
      setPagination((current) => ({
        ...current,
        ...(listResult.pagination || {}),
      }));
      setStats({
        total: allResult.pagination?.total || 0,
        lowStock: lowResult.pagination?.total || 0,
        rawMaterial: rawResult.pagination?.total || 0,
        finishedProduct: finishedResult.pagination?.total || 0,
      });
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load inventory.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    appliedSearch,
    category,
    lowStockOnly,
    pagination.limit,
    pagination.page,
    status,
  ]);

  useEffect(() => {
    if (user?.role !== "shg" || activeSection !== "stock") return undefined;
    const timer = window.setTimeout(() => loadBatches(), 0);
    return () => window.clearTimeout(timer);
  }, [activeSection, loadBatches, user?.role]);

  useEffect(() => {
    if (user?.role !== "shg" || activeSection !== "movements") {
      return undefined;
    }

    let isCurrent = true;
    const params = new URLSearchParams({
      page: String(movementPage),
      limit: "10",
    });
    if (movementType) params.set("movementType", movementType);

    inventoryRequest(`/movements?${params.toString()}`)
      .then((result) => {
        if (!isCurrent) return;
        setMovements(Array.isArray(result.data) ? result.data : []);
        setMovementPages(result.pagination?.totalPages || 0);
      })
      .catch((error) => {
        if (isCurrent) {
          setMovementError(
            error instanceof Error
              ? error.message
              : "Unable to load movement history.",
          );
        }
      })
      .finally(() => {
        if (isCurrent) setMovementLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [activeSection, movementPage, movementRefresh, movementType, user?.role]);

  useEffect(() => {
    if (!isAddOpen || addForm.category !== "raw_material") return undefined;

    let isCurrent = true;
    inventoryRequest("/mfp-products")
      .then((result) => {
        if (isCurrent) {
          setMfpProducts(Array.isArray(result.data) ? result.data : []);
          setFormReferenceError("");
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setFormReferenceError(
            error instanceof Error
              ? error.message
              : "Unable to load MFP products.",
          );
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [addForm.category, isAddOpen]);

  useEffect(() => {
    if (
      !isAddOpen ||
      addForm.category !== "raw_material" ||
      !addForm.mfpProduct
    ) {
      return undefined;
    }

    let isCurrent = true;
    inventoryRequest(
      `/mfp-products/${encodeURIComponent(addForm.mfpProduct)}/grades`,
    )
      .then((result) => {
        if (isCurrent) {
          setMfpGrades(Array.isArray(result.data) ? result.data : []);
          setFormReferenceError("");
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setFormReferenceError(
            error instanceof Error
              ? error.message
              : "Unable to load product grades.",
          );
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [addForm.category, addForm.mfpProduct, isAddOpen]);

  const handleLogout = () => {
    logoutUser();
    toast.success("You have been signed out.");
    navigate("/login", { replace: true });
  };

  const refreshInventory = () => {
    setIsLoading(true);
    setLoadError("");
    loadBatches();
  };

  const refreshMovements = () => {
    setMovementLoading(true);
    setMovementError("");
    setMovementRefresh((refresh) => refresh + 1);
  };

  const selectSection = (sectionId) => {
    if (sectionId === activeSection) return;
    setActiveSection(sectionId);
    if (sectionId === "movements") {
      setMovementLoading(true);
      setMovementError("");
    } else if (sectionId === "stock") {
      setIsLoading(true);
      setLoadError("");
    }
  };

  const updateAddForm = (field, value) => {
    setAddForm((current) => ({ ...current, [field]: value }));
  };

  const resetAddForm = () => {
    setAddForm({
      batchNumber: "",
      itemName: "",
      category: "raw_material",
      itemType: "",
      mfpProduct: "",
      grade: "",
      unit: "kg",
      quantityReceived: "",
      reorderLevel: "0",
      unitCost: "0",
      supplierName: "",
      storageLocation: "SHG premises",
      receivedAt: new Date().toISOString().slice(0, 10),
      expiryDate: "",
      notes: "",
    });
    setFormReferenceError("");
    setMfpGrades([]);
  };

  const handleAddStock = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    const payload = {
      ...addForm,
      quantityReceived: Number(addForm.quantityReceived),
      reorderLevel: Number(addForm.reorderLevel || 0),
      unitCost: Number(addForm.unitCost || 0),
      receivedAt: addForm.receivedAt || undefined,
      expiryDate: addForm.expiryDate || null,
      ...(addForm.category === "finished_product"
        ? { mfpProduct: undefined, grade: undefined }
        : {}),
    };

    try {
      const result = await inventoryRequest("/", {
        method: "POST",
        body: payload,
      });
      toast.success(result.message || "Stock batch added.");
      setIsAddOpen(false);
      resetAddForm();
      if (pagination.page === 1) {
        setIsLoading(true);
        setLoadError("");
        await loadBatches();
      } else {
        setIsLoading(true);
        setLoadError("");
        setPagination((current) => ({ ...current, page: 1 }));
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to add stock.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const openStockAction = (type, batch) => {
    setStockAction({ type, batch });
    setActionQuantity("");
    setActionRemarks("");
  };

  const handleStockAction = async (event) => {
    event.preventDefault();
    if (!stockAction) return;

    setIsActionSaving(true);
    const isConsume = stockAction.type === "consume";
    const path = `/${encodeURIComponent(stockAction.batch._id)}/${
      isConsume ? "consume" : "adjust"
    }`;

    try {
      const result = await inventoryRequest(path, {
        method: isConsume ? "POST" : "PATCH",
        body: isConsume
          ? {
              quantity: Number(actionQuantity),
              remarks: actionRemarks || undefined,
            }
          : {
              newQuantity: Number(actionQuantity),
              remarks: actionRemarks,
            },
      });
      toast.success(
        result.message ||
          (isConsume ? "Stock consumed." : "Stock adjusted."),
      );
      setStockAction(null);
      setIsLoading(true);
      setLoadError("");
      await loadBatches();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update this stock batch.",
      );
    } finally {
      setIsActionSaving(false);
    }
  };

  if (!user) {
    return <Navigate to="/login" replace state={{ from: "/inventory" }} />;
  }

  if (user.role !== "shg") {
    return (
      <Navigate
        to={
          user.role === "admin"
            ? "/admin"
            : user.role === "artisan"
              ? "/artisan"
              : ["buyer", "user"].includes(user.role)
                ? "/user"
                : "/"
        }
        replace
      />
    );
  }

  const sections = [
    { id: "stock", label: "Stock overview", icon: Boxes },
    { id: "movements", label: "Movement history", icon: History },
    { id: "warehouses", label: "Nearby warehouses", icon: MapPin },
  ];

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-[#183b2b] lg:flex">
      <DashboardSidebar
        id="inventory-dashboard-menu"
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      >
        <Link to="/shg" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#e3aa62]">
            <Warehouse size={23} />
          </span>
          <span>
            <span className="block text-lg font-extrabold">Gramsetu</span>
            <span className="text-xs text-green-100/70">INVENTORY WORKSPACE</span>
          </span>
        </Link>

        <nav aria-label="Inventory dashboard" className="mt-8 flex flex-col gap-2">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                selectSection(id);
                setIsMenuOpen(false);
              }}
              aria-current={activeSection === id ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                activeSection === id
                  ? "bg-white/15 font-semibold text-white"
                  : "font-medium text-green-100/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/15 pt-5">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="mt-1 truncate text-xs text-green-100/70">{user.email}</p>
          <Link
            to="/shg"
            className="mt-5 flex w-full items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-semibold text-green-50 transition hover:bg-white/10"
          >
            <ArrowLeft size={16} />
            SHG workspace
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-semibold text-green-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={16} />
            Log out
          </button>
        </div>
      </DashboardSidebar>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <DashboardMenuButton
              controls="inventory-dashboard-menu"
              expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(true)}
            />
            <span className="text-sm font-bold text-[#1d563b]">
              Inventory workspace
            </span>
          </div>

          <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c1843e]">
                SHG operations
              </p>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                {activeSection === "stock"
                  ? "Inventory dashboard"
                  : activeSection === "movements"
                    ? "Stock movements"
                    : "Nearby warehouses"}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
                {activeSection === "warehouses"
                  ? "Search for a place to find approved warehouses within 20 km."
                  : "Track raw materials and finished goods, monitor reorder levels, and keep a clear record of every stock change."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeSection !== "warehouses" && (
                <button
                  type="button"
                  onClick={
                    activeSection === "stock"
                      ? refreshInventory
                      : refreshMovements
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-[#f4f6f1]"
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              )}
              {activeSection === "stock" && (
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16452f]"
                >
                  <PackagePlus size={17} />
                  Receive stock
                </button>
              )}
            </div>
          </header>

          <nav
            aria-label="Inventory sections"
            className="mb-6 flex gap-2 border-b border-[#e1e6de]"
          >
            {sections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => selectSection(id)}
                aria-current={activeSection === id ? "page" : undefined}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  activeSection === id
                    ? "border-[#1d563b] text-[#1d563b]"
                    : "border-transparent text-gray-500 hover:text-[#1d563b]"
                }`}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </nav>

          {activeSection === "stock" ? (
            <>
              <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Inventory batches"
                  value={stats.total}
                  note="All batches in your SHG"
                  icon={Boxes}
                />
                <StatCard
                  label="Low stock"
                  value={stats.lowStock}
                  note="At or below reorder level"
                  icon={ShieldAlert}
                  tone="amber"
                />
                <StatCard
                  label="Raw material batches"
                  value={stats.rawMaterial}
                  note="MFP produce and inputs"
                  icon={Leaf}
                  tone="blue"
                />
                <StatCard
                  label="Finished product batches"
                  value={stats.finishedProduct}
                  note="Ready for sale or fulfilment"
                  icon={PackagePlus}
                />
              </section>

              {loadError && (
                <div
                  role="alert"
                  className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <span>{loadError}</span>
                  <button
                    type="button"
                    onClick={loadBatches}
                    className="font-semibold underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              <section className="overflow-hidden rounded-2xl border border-[#e4e8df] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0eb] p-4 sm:p-5">
                  <div>
                    <h2 className="text-lg font-extrabold">Stock batches</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {pagination.total} batch{pagination.total === 1 ? "" : "es"}
                      {lowStockOnly ? " at or below reorder level" : " in this view"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="relative">
                      <span className="sr-only">Search inventory</span>
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            setIsLoading(true);
                            setLoadError("");
                            setPagination((current) => ({ ...current, page: 1 }));
                            setAppliedSearch(search.trim());
                          }
                        }}
                        placeholder="Search item"
                        className="w-40 rounded-xl border border-[#dfe5dc] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#347548] sm:w-52"
                      />
                    </label>
                    <label className="sr-only" htmlFor="inventory-category">
                      Filter by category
                    </label>
                    <select
                      id="inventory-category"
                      value={category}
                      onChange={(event) => {
                        setIsLoading(true);
                        setLoadError("");
                        setCategory(event.target.value);
                        setPagination((current) => ({ ...current, page: 1 }));
                      }}
                      className="rounded-xl border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#347548]"
                    >
                      <option value="">All categories</option>
                      <option value="raw_material">Raw material</option>
                      <option value="finished_product">Finished product</option>
                    </select>
                    <label className="sr-only" htmlFor="inventory-status">
                      Filter by status
                    </label>
                    <select
                      id="inventory-status"
                      value={status}
                      onChange={(event) => {
                        setIsLoading(true);
                        setLoadError("");
                        setStatus(event.target.value);
                        setPagination((current) => ({ ...current, page: 1 }));
                      }}
                      className="rounded-xl border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#347548]"
                    >
                      <option value="">All statuses</option>
                      <option value="active">Active</option>
                      <option value="depleted">Depleted</option>
                      <option value="expired">Expired</option>
                      <option value="inactive">Inactive</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setIsLoading(true);
                        setLoadError("");
                        setPagination((current) => ({ ...current, page: 1 }));
                        setAppliedSearch(search.trim());
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#dfe5dc] px-3 py-2.5 text-sm font-semibold text-[#1d563b] hover:bg-[#f4f6f1]"
                    >
                      <Filter size={15} />
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsLoading(true);
                        setLoadError("");
                        setLowStockOnly((current) => !current);
                        setPagination((current) => ({ ...current, page: 1 }));
                      }}
                      aria-pressed={lowStockOnly}
                      className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        lowStockOnly
                          ? "bg-amber-100 text-amber-900"
                          : "border border-[#dfe5dc] text-gray-600 hover:bg-[#f4f6f1]"
                      }`}
                    >
                      Low stock
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-[#f8f9f6] text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Item / batch</th>
                        <th className="px-5 py-3 font-semibold">Category</th>
                        <th className="px-5 py-3 font-semibold">Unreserved</th>
                        <th className="px-5 py-3 font-semibold">Reserved</th>
                        <th className="px-5 py-3 font-semibold">Reorder at</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold">Received</th>
                        <th className="px-5 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf0eb]">
                      {isLoading ? (
                        <tr>
                          <td colSpan="8" className="px-5 py-14 text-center text-gray-500">
                            <LoaderCircle size={20} className="mx-auto mb-2 animate-spin text-[#347548]" />
                            Loading inventory…
                          </td>
                        </tr>
                      ) : batches.length ? (
                        batches.map((batch) => {
                          const usable =
                            Number(batch.quantityAvailable || 0) -
                            Number(batch.quantityReserved || 0);
                          const batchStatus = getStockStatus(batch);
                          return (
                            <tr key={batch._id} className="hover:bg-[#fbfcfa]">
                              <td className="px-5 py-4">
                                <p className="font-bold text-[#183b2b]">{batch.itemName}</p>
                                <p className="mt-1 text-xs text-gray-500">{batch.batchNumber}</p>
                              </td>
                              <td className="px-5 py-4 text-gray-600">
                                {batch.category === "raw_material" ? "Raw material" : "Finished product"}
                                {batch.mfpProduct?.name && (
                                  <span className="mt-1 block text-xs text-gray-500">
                                    {batch.mfpProduct.name}
                                  </span>
                                )}
                                {batch.grade?.name && (
                                  <span className="mt-1 block text-xs text-gray-500">
                                    Grade {batch.grade.name}
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-4 font-semibold">
                                {usable.toLocaleString("en-IN")} {batch.unit}
                              </td>
                              <td className="px-5 py-4 text-gray-600">
                                {Number(batch.quantityReserved || 0).toLocaleString("en-IN")} {batch.unit}
                              </td>
                              <td className="px-5 py-4 text-gray-600">
                                {Number(batch.reorderLevel || 0).toLocaleString("en-IN")} {batch.unit}
                              </td>
                              <td className="px-5 py-4">
                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(batchStatus)}`}>
                                  {batchStatus}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-gray-600">{formatDate(batch.receivedAt)}</td>
                              <td className="px-5 py-4">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={batch.status !== "active" || usable <= 0}
                                    onClick={() => openStockAction("consume", batch)}
                                    title="Consume stock"
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfe5dc] text-[#1d563b] hover:bg-[#edf3e9] disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <ArrowUpFromLine size={16} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!["active", "depleted"].includes(batch.status)}
                                    onClick={() => openStockAction("adjust", batch)}
                                    title="Adjust stock"
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfe5dc] text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <SlidersHorizontal size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan="8" className="px-5 py-14 text-center">
                            <Boxes size={30} className="mx-auto text-[#8ca38d]" />
                            <p className="mt-3 font-semibold">No inventory batches found</p>
                            <p className="mt-1 text-sm text-gray-500">
                              Receive a batch or change your filters to see stock here.
                            </p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#edf0eb] px-4 py-3 sm:px-5">
                  <p className="text-xs text-gray-500">
                    Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1 || isLoading}
                      onClick={() => {
                        setIsLoading(true);
                        setLoadError("");
                        setPagination((current) => ({ ...current, page: current.page - 1 }));
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#dfe5dc] px-3 py-2 text-xs font-semibold disabled:opacity-40"
                    >
                      <ArrowLeft size={14} />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages || isLoading}
                      onClick={() => {
                        setIsLoading(true);
                        setLoadError("");
                        setPagination((current) => ({ ...current, page: current.page + 1 }));
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#dfe5dc] px-3 py-2 text-xs font-semibold disabled:opacity-40"
                    >
                      Next
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </section>
            </>
          ) : activeSection === "movements" ? (
            <section className="overflow-hidden rounded-2xl border border-[#e4e8df] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0eb] p-4 sm:p-5">
                <div>
                  <h2 className="text-lg font-extrabold">Movement history</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Receipts, consumption, adjustments and reservations.
                  </p>
                </div>
                <label className="sr-only" htmlFor="movement-type">
                  Filter movement type
                </label>
                <select
                  id="movement-type"
                  value={movementType}
                  onChange={(event) => {
                    setMovementLoading(true);
                    setMovementError("");
                    setMovementType(event.target.value);
                    setMovementPage(1);
                  }}
                  className="rounded-xl border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#347548]"
                >
                  <option value="">All movements</option>
                  {Object.entries(movementLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              {movementError && (
                <p role="alert" className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {movementError}
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-sm">
                  <thead className="bg-[#f8f9f6] text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Movement</th>
                      <th className="px-5 py-3 font-semibold">Item</th>
                      <th className="px-5 py-3 font-semibold">Quantity</th>
                      <th className="px-5 py-3 font-semibold">Stock after</th>
                      <th className="px-5 py-3 font-semibold">By</th>
                      <th className="px-5 py-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0eb]">
                    {movementLoading ? (
                      <tr>
                        <td colSpan="6" className="px-5 py-14 text-center text-gray-500">
                          <LoaderCircle size={20} className="mx-auto mb-2 animate-spin text-[#347548]" />
                          Loading movement history…
                        </td>
                      </tr>
                    ) : movements.length ? (
                      movements.map((movement) => (
                        <tr key={movement._id}>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-[#183b2b]">
                              {movementLabels[movement.movementType] || movement.movementType}
                            </p>
                            {movement.remarks && (
                              <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                                {movement.remarks}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium">{movement.inventoryBatch?.itemName || "Inventory batch"}</p>
                            <p className="mt-1 text-xs text-gray-500">{movement.inventoryBatch?.batchNumber || "—"}</p>
                          </td>
                          <td className="px-5 py-4 font-semibold">
                            {Number(movement.quantity).toLocaleString("en-IN")} {movement.unit}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {Number(movement.newQuantity).toLocaleString("en-IN")} {movement.unit}
                          </td>
                          <td className="px-5 py-4 text-gray-600">{movement.performedBy?.name || "—"}</td>
                          <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                            {formatMovementDate(movement.createdAt || movement.movementDate)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="px-5 py-14 text-center text-gray-500">
                          <History size={28} className="mx-auto text-[#8ca38d]" />
                          <p className="mt-3 font-semibold text-[#183b2b]">No movements recorded yet</p>
                          <p className="mt-1 text-sm">Stock changes will appear here.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-[#edf0eb] px-4 py-3 sm:px-5">
                <p className="text-xs text-gray-500">
                  Page {movementPage} of {Math.max(1, movementPages)}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={movementPage <= 1 || movementLoading}
                    onClick={() => {
                      setMovementLoading(true);
                      setMovementError("");
                      setMovementPage((page) => page - 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dfe5dc] px-3 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    <ArrowLeft size={14} />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={movementPage >= movementPages || movementLoading}
                    onClick={() => {
                      setMovementLoading(true);
                      setMovementError("");
                      setMovementPage((page) => page + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dfe5dc] px-3 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    Next
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <Suspense
              fallback={
                <div className="flex min-h-64 items-center justify-center rounded-2xl border border-[#e4e8df] bg-white text-sm text-gray-500">
                  <LoaderCircle size={20} className="mr-2 animate-spin text-[#347548]" />
                  Loading warehouse map…
                </div>
              }
            >
              <NearbyWarehousesMap />
            </Suspense>
          )}
        </div>
      </main>

      {isAddOpen && (
        <Dialog
          title="Receive inventory"
          subtitle="Add a new batch to your SHG stock."
          onClose={() => {
            setIsAddOpen(false);
            resetAddForm();
          }}
        >
          <form onSubmit={handleAddStock} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Batch number" required>
                <input
                  required
                  maxLength="100"
                  value={addForm.batchNumber}
                  onChange={(event) => updateAddForm("batchNumber", event.target.value)}
                  className={inputClassName}
                  placeholder="e.g. MFP-2026-001"
                />
              </FormField>
              <FormField label="Category" required>
                <select
                  required
                  value={addForm.category}
                  onChange={(event) => {
                    const nextCategory = event.target.value;
                    setMfpGrades([]);
                    setAddForm((current) => ({
                      ...current,
                      category: nextCategory,
                      mfpProduct: "",
                      grade: "",
                      itemName: nextCategory === "raw_material" ? "" : current.itemName,
                      unit: "kg",
                    }));
                  }}
                  className={inputClassName}
                >
                  <option value="raw_material">Raw material / MFP</option>
                  <option value="finished_product">Finished product</option>
                </select>
              </FormField>

              {addForm.category === "raw_material" && (
                <>
                  <FormField label="MFP product" required>
                    <select
                      required
                      value={addForm.mfpProduct}
                      onChange={(event) => {
                        const selected = mfpProducts.find(
                          (item) => item._id === event.target.value,
                        );
                        setMfpGrades([]);
                        setAddForm((current) => ({
                          ...current,
                          mfpProduct: event.target.value,
                          grade: "",
                          itemName: selected?.name || current.itemName,
                          unit: selected?.standardUnit || current.unit,
                        }));
                      }}
                      className={inputClassName}
                    >
                      <option value="">Select an MFP product</option>
                      {mfpProducts.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name} ({item.code})
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Grade" required>
                    <select
                      required
                      value={addForm.grade}
                      onChange={(event) => updateAddForm("grade", event.target.value)}
                      className={inputClassName}
                      disabled={!addForm.mfpProduct}
                    >
                      <option value="">Select a grade</option>
                      {mfpGrades.map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.name} ({item.code})
                        </option>
                      ))}
                    </select>
                  </FormField>
                </>
              )}

              <FormField label="Item name" required>
                <input
                  required
                  maxLength="150"
                  value={addForm.itemName}
                  onChange={(event) => updateAddForm("itemName", event.target.value)}
                  className={inputClassName}
                  placeholder="Name shown in inventory"
                />
              </FormField>
              <FormField label="Item type">
                <input
                  value={addForm.itemType}
                  onChange={(event) => updateAddForm("itemType", event.target.value)}
                  className={inputClassName}
                  placeholder="Optional variety or type"
                />
              </FormField>
              <FormField label="Unit" required>
                <select
                  required
                  value={addForm.unit}
                  onChange={(event) => updateAddForm("unit", event.target.value)}
                  className={inputClassName}
                >
                  {inventoryUnits.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Quantity received" required>
                <input
                  required
                  type="number"
                  min="0.001"
                  step="any"
                  value={addForm.quantityReceived}
                  onChange={(event) => updateAddForm("quantityReceived", event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Reorder level">
                <input
                  type="number"
                  min={stockAction.type === "consume" ? "0.001" : "0"}
                  step="any"
                  value={addForm.reorderLevel}
                  onChange={(event) => updateAddForm("reorderLevel", event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Unit cost (₹)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={addForm.unitCost}
                  onChange={(event) => updateAddForm("unitCost", event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Supplier / source">
                <input
                  value={addForm.supplierName}
                  onChange={(event) => updateAddForm("supplierName", event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Storage location">
                <input
                  value={addForm.storageLocation}
                  onChange={(event) => updateAddForm("storageLocation", event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Received date">
                <input
                  type="date"
                  value={addForm.receivedAt}
                  onChange={(event) => updateAddForm("receivedAt", event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Expiry date">
                <input
                  type="date"
                  value={addForm.expiryDate}
                  onChange={(event) => updateAddForm("expiryDate", event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <FormField label="Notes" className="sm:col-span-2">
                <textarea
                  rows="2"
                  value={addForm.notes}
                  onChange={(event) => updateAddForm("notes", event.target.value)}
                  className={`${inputClassName} resize-y`}
                />
              </FormField>
            </div>

            {formReferenceError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {formReferenceError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-[#edf0eb] pt-4">
              <button
                type="button"
                onClick={() => {
                  setIsAddOpen(false);
                  resetAddForm();
                }}
                className="rounded-xl border border-[#dfe5dc] px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
                {isSaving ? "Saving…" : "Save batch"}
              </button>
            </div>
          </form>
        </Dialog>
      )}

      {stockAction && (
        <Dialog
          title={stockAction.type === "consume" ? "Consume stock" : "Adjust stock"}
          subtitle={`${stockAction.batch.itemName} · batch ${stockAction.batch.batchNumber}`}
          onClose={() => setStockAction(null)}
        >
          <form onSubmit={handleStockAction} className="space-y-4">
            <div className="rounded-xl bg-[#f4f6f1] p-4 text-sm">
              <p>
                Total quantity:{" "}
                <strong>
                  {Number(stockAction.batch.quantityAvailable || 0).toLocaleString("en-IN")} {stockAction.batch.unit}
                </strong>
              </p>
              <p className="mt-1 text-gray-600">
                Reserved: {Number(stockAction.batch.quantityReserved || 0).toLocaleString("en-IN")} {stockAction.batch.unit}
              </p>
            </div>
            <FormField
              label={stockAction.type === "consume" ? `Quantity to consume (${stockAction.batch.unit})` : `New available quantity (${stockAction.batch.unit})`}
              required
            >
              <input
                required
                type="number"
                min={stockAction.type === "consume" ? "0.001" : "0"}
                step="any"
                max={
                  stockAction.type === "consume"
                    ? Math.max(
                        0,
                        Number(stockAction.batch.quantityAvailable || 0) -
                          Number(stockAction.batch.quantityReserved || 0),
                      )
                    : undefined
                }
                value={actionQuantity}
                onChange={(event) => setActionQuantity(event.target.value)}
                className={inputClassName}
              />
            </FormField>
            <FormField
              label={stockAction.type === "consume" ? "Remarks" : "Reason for adjustment"}
              required={stockAction.type === "adjust"}
            >
              <textarea
                rows="3"
                required={stockAction.type === "adjust"}
                value={actionRemarks}
                onChange={(event) => setActionRemarks(event.target.value)}
                className={`${inputClassName} resize-y`}
                placeholder={
                  stockAction.type === "consume"
                    ? "Optional note"
                    : "Explain why the stock count is changing"
                }
              />
            </FormField>
            <div className="flex justify-end gap-2 border-t border-[#edf0eb] pt-4">
              <button
                type="button"
                onClick={() => setStockAction(null)}
                className="rounded-xl border border-[#dfe5dc] px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isActionSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isActionSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
                {isActionSaving ? "Saving…" : "Confirm"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function Dialog({ title, subtitle, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="inventory-dialog-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
      >
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="inventory-dialog-title" className="text-xl font-extrabold text-[#183b2b]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={19} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function FormField({ label, required, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-[#183b2b]">
        {label}
        {required && <span className="ml-1 text-red-600">*</span>}
      </span>
      {children}
    </label>
  );
}

export default InventoryDashboard;