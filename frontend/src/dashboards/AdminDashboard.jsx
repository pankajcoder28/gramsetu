import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  FileText,
  MapPin,
  PackagePlus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { DashboardMenuButton, DashboardSidebar } from "./DashboardNavigation";
import { getAuthToken, getAuthenticatedUser } from "../auth/user/authService";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const ADMIN_API_BASE_URL = `${API_BASE_URL.replace(/\/v1$/, "")}/admin`;
const PAGE_SIZE = 10;

const statusOptions = [
  { value: "all", label: "All applications" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "resubmission_required", label: "Resubmission required" },
  { value: "not_submitted", label: "Not submitted" },
];

const statusLabels = {
  uploaded: "Uploaded",
  verified: "Verified",
  missing: "Missing document",
  not_submitted: "Not submitted",
  pending: "Pending review",
  submitted: "New request",
  matching: "Matching",
  allocation_pending: "Allocation pending",
  partially_allocated: "Partially allocated",
  awaiting_shg_acceptance: "Awaiting SHG acceptance",
  partially_accepted: "Partially accepted",
  fully_accepted: "Fully accepted",
  replacement_pending: "Replacement pending",
  fulfilled: "Fulfilled",
  cancelled: "Cancelled",
  failed: "Failed",
  approved: "Approved",
  rejected: "Rejected",
  resubmission_required: "Resubmission required",
  draft: "Draft",
};

const statusClasses = {
  uploaded: "bg-sky-100 text-sky-800",
  verified: "bg-emerald-100 text-emerald-800",
  missing: "bg-gray-100 text-gray-700",
  not_submitted: "bg-gray-100 text-gray-700",
  pending: "bg-amber-100 text-amber-800",
  submitted: "bg-amber-100 text-amber-800",
  matching: "bg-sky-100 text-sky-800",
  allocation_pending: "bg-sky-100 text-sky-800",
  partially_allocated: "bg-blue-100 text-blue-800",
  awaiting_shg_acceptance: "bg-amber-100 text-amber-800",
  partially_accepted: "bg-blue-100 text-blue-800",
  fully_accepted: "bg-emerald-100 text-emerald-800",
  replacement_pending: "bg-orange-100 text-orange-800",
  fulfilled: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-gray-100 text-gray-700",
  failed: "bg-red-100 text-red-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  resubmission_required: "bg-orange-100 text-orange-800",
  draft: "bg-gray-100 text-gray-700",
};

async function adminRequest(
  path,
  { method = "GET", body, baseUrl = API_BASE_URL } = {},
) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Your admin session has expired. Please sign in again.");
  }

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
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

  return result;
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        statusClasses[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {statusLabels[status] || status}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function AdminDashboard() {
  const user = getAuthenticatedUser();
  const [applications, setApplications] = useState([]);
  const [products, setProducts] = useState([]);
  const [bulkOrders, setBulkOrders] = useState([]);
  const [bulkOrdersTotal, setBulkOrdersTotal] = useState(0);
  const [isBulkOrdersLoading, setIsBulkOrdersLoading] = useState(true);
  const [bulkOrdersError, setBulkOrdersError] = useState("");
  const knownBulkOrderIds = useRef(null);
  const [shgApplications, setShgApplications] = useState([]);
  const [shgStatusFilter, setShgStatusFilter] = useState("pending");
  const [shgPage, setShgPage] = useState(1);
  const [shgPagination, setShgPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });
  const [shgCounts, setShgCounts] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    resubmission_required: 0,
    not_submitted: 0,
  });
  const [shgReviewRemarks, setShgReviewRemarks] = useState({});
  const [shgBusyAction, setShgBusyAction] = useState("");
  const [isShgsLoading, setIsShgsLoading] = useState(true);
  const [shgLoadError, setShgLoadError] = useState("");
  const [shgReloadKey, setShgReloadKey] = useState(0);
  const [productStatusFilter, setProductStatusFilter] = useState("pending");
  const [productRemarks, setProductRemarks] = useState("");
  const [productBusyAction, setProductBusyAction] = useState("");
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    resubmission_required: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [documentPreview, setDocumentPreview] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    const listQuery = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (statusFilter !== "all") {
      listQuery.set("status", statusFilter);
    }

    const countedStatuses = [
      "pending",
      "approved",
      "rejected",
      "resubmission_required",
    ];

    try {
      const [listResult, allResult, ...statusResults] = await Promise.all([
        adminRequest(`/artisans/verification?${listQuery.toString()}`),
        adminRequest("/artisans/verification?limit=1"),
        ...countedStatuses.map((status) =>
          adminRequest(
            `/artisans/verification?status=${status}&limit=1`,
          ),
        ),
      ]);

      setApplications(listResult.applications || []);
      setPagination(listResult.pagination || { page, total: 0, totalPages: 1 });
      setStats({
        total: allResult.pagination?.total || 0,
        ...Object.fromEntries(
          countedStatuses.map((status, index) => [
            status,
            statusResults[index].pagination?.total || 0,
          ]),
        ),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load admin data.";
      setLoadError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter]);

  const loadBulkOrders = useCallback(async ({ notify = false } = {}) => {
    setIsBulkOrdersLoading(true);
    try {
      const result = await adminRequest(
        "/mfp-orders/buyer-requests/admin?limit=50",
      );
      const requests = result.data?.requests || [];
      const previousIds = knownBulkOrderIds.current;

      if (notify && previousIds) {
        requests
          .filter((request) => !previousIds.has(request._id))
          .forEach((request) =>
            toast.success(
              `New bulk order received: ${request.requestNumber}`,
            ),
          );
      }

      knownBulkOrderIds.current = new Set(
        requests.map((request) => request._id),
      );
      setBulkOrders(requests);
      setBulkOrdersTotal(result.data?.pagination?.total || 0);
      setBulkOrdersError("");
    } catch (error) {
      setBulkOrdersError(
        error instanceof Error
          ? error.message
          : "Unable to load bulk orders.",
      );
    } finally {
      setIsBulkOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (user?.role !== "admin") return undefined;

    const initialLoadId = window.setTimeout(() => loadBulkOrders(), 0);
    const intervalId = window.setInterval(
      () => loadBulkOrders({ notify: true }),
      30000,
    );

    return () => {
      window.clearTimeout(initialLoadId);
      window.clearInterval(intervalId);
    };
  }, [loadBulkOrders, user?.role]);

  const loadProducts = useCallback(async () => {
    try {
      const query = new URLSearchParams({
        page: "1",
        limit: "100",
      });
      if (productStatusFilter !== "all") {
        query.set("status", productStatusFilter);
      }

      const result = await adminRequest(`/products?${query.toString()}`, {
        baseUrl: ADMIN_API_BASE_URL,
      });
      setProducts(result.products || []);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load artisan products.",
      );
    }
  }, [productStatusFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    let isCurrent = true;
    const query = new URLSearchParams({
      status: shgStatusFilter,
      page: String(shgPage),
      limit: "10",
    });

    adminRequest(`/shgs/verification?${query.toString()}`, {
      baseUrl: ADMIN_API_BASE_URL,
    })
      .then((result) => {
        if (!isCurrent) return;
        setShgApplications(result.applications || []);
        setShgPagination(
          result.pagination || { page: shgPage, total: 0, totalPages: 1 },
        );
        setShgCounts(result.counts || {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          resubmission_required: 0,
          not_submitted: 0,
        });
        setShgLoadError("");
      })
      .catch((error) => {
        if (!isCurrent) return;
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load SHG applications.";
        setShgLoadError(message);
        toast.error(message);
      })
      .finally(() => {
        if (isCurrent) {
          setIsShgsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [shgPage, shgReloadKey, shgStatusFilter]);

  const reviewSHG = async (shgId, status) => {
    const remarks = shgReviewRemarks[shgId]?.trim() || "";
    if (status !== "approved" && !remarks) {
      toast.error("Add a remark before rejecting or requesting resubmission.");
      return;
    }

    setShgBusyAction(`${shgId}-${status}`);
    try {
      const result = await adminRequest(`/shgs/${shgId}/review`, {
        method: "PATCH",
        baseUrl: ADMIN_API_BASE_URL,
        body: { status, remarks },
      });
      setShgReviewRemarks((current) => {
        const next = { ...current };
        delete next[shgId];
        return next;
      });
      toast.success(result.message || "SHG application review saved.");
      setIsShgsLoading(true);
      setShgReloadKey((current) => current + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to review the SHG application.",
      );
    } finally {
      setShgBusyAction("");
    }
  };

  const visibleApplications = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return applications;

    return applications.filter((application) => {
      const applicant = application.user || {};
      return [
        applicant.name,
        applicant.email,
        application.craftCategory,
        application.district,
        application.village,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [applications, search]);

  const updateApplication = (updatedApplication) => {
    const existingApplication =
      applications.find(
        (application) => application._id === updatedApplication._id,
      ) || selected;
    const applicationWithUser = {
      ...updatedApplication,
      user:
        updatedApplication.user?.name
          ? updatedApplication.user
          : existingApplication?.user,
    };

    setApplications((current) =>
      current.map((application) =>
        application._id === applicationWithUser._id
          ? applicationWithUser
          : application,
      ),
    );
    setSelected(applicationWithUser);
  };

  const viewDocument = async (applicationId, documentType, certificateIndex) => {
    const documentKey =
      documentType === "identity" ? "identity" : `${documentType}-${certificateIndex}`;
    const actionId = `view-${documentKey}`;
    setBusyAction(actionId);

    try {
      const path =
        documentType === "identity"
          ? `/artisans/verification/${applicationId}/documents/identity`
          : `/artisans/verification/${applicationId}/documents/certificates/${certificateIndex}`;
      const result = await adminRequest(path);
      setDocumentPreview({
        url: result.data.accessUrl,
        name: result.data.originalName,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to open the document.",
      );
    } finally {
      setBusyAction("");
    }
  };

  const reviewDocument = async (
    applicationId,
    documentType,
    status,
    certificateIndex,
    documentRemarks,
  ) => {
    const documentKey =
      documentType === "identity" ? "identity" : `${documentType}-${certificateIndex}`;
    const actionId = `document-${documentKey}`;
    setBusyAction(actionId);

    try {
      const path =
        documentType === "identity"
          ? `/artisans/verification/${applicationId}/documents/identity/review`
          : `/artisans/verification/${applicationId}/documents/certificates/${certificateIndex}/review`;
      const result = await adminRequest(path, {
        method: "PATCH",
        body: { status, remarks: documentRemarks.trim() || undefined },
      });
      updateApplication(result.data);
      toast.success("Document review saved.");
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to review the document.",
      );
      return false;
    } finally {
      setBusyAction("");
    }
  };

  const reviewApplication = async (decision) => {
    if (decision !== "approve" && !remarks.trim()) {
      toast.error("Add a remark before rejecting or requesting resubmission.");
      return;
    }

    setBusyAction(decision);
    try {
      const result = await adminRequest(
        `/artisans/verification/${selected._id}/${decision === "request-resubmission" ? "request-resubmission" : decision}`,
        {
          method: "PATCH",
          body: { remarks: remarks.trim() || undefined },
        },
      );
      updateApplication(result.data);
      setRemarks("");
      toast.success(result.message || "Application review saved.");
      await loadDashboard();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update the application.",
      );
    } finally {
      setBusyAction("");
    }
  };

  const reviewProduct = async (productId, status) => {
    if (status === "rejected" && !productRemarks.trim()) {
      toast.error("Add a remark before rejecting a product.");
      return;
    }

    setProductBusyAction(`${productId}-${status}`);
    try {
      const result = await adminRequest(
        `/products/${productId}/review`,
        {
          method: "PATCH",
          baseUrl: ADMIN_API_BASE_URL,
          body: {
            status,
            remarks: productRemarks.trim() || undefined,
          },
        },
      );
      setProducts((currentProducts) =>
        currentProducts.filter((product) => product._id !== productId),
      );
      setProductRemarks("");
      toast.success(result.message || "Product review saved.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to review the product.",
      );
    } finally {
      setProductBusyAction("");
    }
  };

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const selectedIsPending = selected?.verificationStatus === "pending";
  const identityVerified =
    selected?.identityDocument?.uploadStatus === "verified";
  const certificatesVerified =
    selected?.certificates?.every(
      (certificate) => certificate.uploadStatus === "verified",
    ) ?? true;
  const newBulkOrdersCount = bulkOrders.filter(
    (order) => order.status === "submitted",
  ).length;

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-[#183b2b] lg:flex">
      <DashboardSidebar
        id="admin-dashboard-menu"
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
            <ShieldCheck size={24} className="text-[#e3aa62]" />
          </div>
          <div>
            <p className="text-lg font-extrabold">Gramsetu</p>
            <p className="text-xs text-green-100/70">ADMIN CONSOLE</p>
          </div>
        </div>

        <nav aria-label="Admin dashboard" className="mt-8 flex flex-col gap-2">
          <a
            href="#overview"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold"
          >
            <ShieldCheck size={18} />
            Overview
          </a>
          <a
            href="#applications"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-green-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <UserRound size={18} />
            Artisan applications
          </a>
          <a
            href="#bulk-orders"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-green-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <Bell size={18} />
            Bulk Orders
            {newBulkOrdersCount > 0 && (
              <span className="ml-auto rounded-full bg-[#e3aa62] px-2 py-0.5 text-xs font-bold text-[#183b2b]">
                {newBulkOrdersCount}
              </span>
            )}
          </a>
          <a
            href="#shgs"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-green-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <Users size={18} />
            SHG applications
          </a>
          <a
            href="#products"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-green-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <PackagePlus size={18} />
            Artisan products
          </a>
        </nav>

        <div className="mt-8 border-t border-white/15 pt-5 lg:mt-12">
          <p className="text-sm font-semibold">{user.name}</p>
          <p className="mt-1 truncate text-xs text-green-100/70">{user.email}</p>
          <a
            href="/"
            className="mt-5 inline-flex rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold transition hover:bg-white/10"
          >
            Back to website
          </a>
        </div>
      </DashboardSidebar>

      <main id="overview" className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        <div className="mb-6 flex items-center gap-3 lg:hidden">
          <DashboardMenuButton
            controls="admin-dashboard-menu"
            expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(true)}
          />
          <span className="text-sm font-bold text-[#1d563b]">Admin console</span>
        </div>
        <div className="mx-auto max-w-7xl">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#c1843e]">
                Administration
              </p>
              <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                Dashboard
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Review artisan and SHG applications and verification documents.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                loadDashboard();
                setIsShgsLoading(true);
                setShgReloadKey((current) => current + 1);
              }}
              disabled={isLoading || isShgsLoading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-[#f4f6f1] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
            >
              <RefreshCw
                size={16}
                className={isLoading || isShgsLoading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </header>

          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              {
                label: "All applications",
                value: stats.total,
                icon: UserRound,
                tint: "bg-[#edf3e9] text-[#1d563b]",
              },
              {
                label: "Pending review",
                value: stats.pending,
                icon: Clock3,
                tint: "bg-amber-50 text-amber-700",
              },
              {
                label: "Approved",
                value: stats.approved,
                icon: CheckCircle2,
                tint: "bg-emerald-50 text-emerald-700",
              },
              {
                label: "Rejected",
                value: stats.rejected,
                icon: XCircle,
                tint: "bg-red-50 text-red-700",
              },
              {
                label: "Total SHGs",
                value: shgCounts.total,
                icon: Users,
                tint: "bg-blue-50 text-blue-700",
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <article
                  key={stat.label}
                  className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.tint}`}>
                      <Icon size={20} />
                    </span>
                  </div>
                  <p className="mt-4 text-3xl font-extrabold">{stat.value}</p>
                </article>
              );
            })}
          </section>

          <section
            id="bulk-orders"
            className="mt-8 rounded-2xl border border-[#e4e8df] bg-white shadow-sm"
          >
            <div className="flex flex-col gap-4 border-b border-[#edf0e9] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Bell size={19} className="text-[#c1843e]" />
                  Bulk Orders
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {bulkOrdersTotal} request{bulkOrdersTotal === 1 ? "" : "s"} ·{" "}
                  {newBulkOrdersCount} new
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadBulkOrders({ notify: true })}
                disabled={isBulkOrdersLoading}
                className="inline-flex items-center gap-2 self-start rounded-lg border border-[#dfe5dc] px-3 py-2 text-sm font-semibold hover:bg-[#f7f8f5] disabled:opacity-50 sm:self-auto"
              >
                <RefreshCw
                  size={15}
                  className={isBulkOrdersLoading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {bulkOrdersError && (
              <div className="m-5 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{bulkOrdersError}</p>
              </div>
            )}

            {isBulkOrdersLoading && bulkOrders.length === 0 ? (
              <div className="flex items-center justify-center gap-3 px-5 py-12 text-sm text-gray-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading bulk orders…
              </div>
            ) : bulkOrders.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <Bell size={32} className="mx-auto text-gray-400" />
                <h3 className="mt-3 font-semibold">No bulk orders yet</h3>
                <p className="mt-1 text-sm text-gray-500">
                  New buyer requests will appear here.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 p-5 lg:grid-cols-2">
                {bulkOrders.map((order) => (
                  <article
                    key={order._id}
                    className={`rounded-xl border p-4 ${
                      order.status === "submitted"
                        ? "border-amber-200 bg-amber-50/40"
                        : "border-[#e4e8df]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold">
                          {order.mfpProduct?.name || order.mfpType || "MFP order"}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          Request {order.requestNumber} · {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="mt-4 grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
                      <p>
                        Buyer: {order.buyer?.name || "Unknown buyer"}
                        {order.buyer?.email ? ` · ${order.buyer.email}` : ""}
                      </p>
                      <p>
                        Quantity: {Number(order.requestedQuantity).toLocaleString("en-IN")}{" "}
                        {order.quantityUnit}
                      </p>
                      <p>Grade: {order.grade?.name || "—"}</p>
                      <p>
                        Delivery:{" "}
                        {[
                          order.deliveryLocation?.village,
                          order.deliveryLocation?.district,
                          order.deliveryLocation?.state,
                        ]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section
            id="applications"
            className="mt-8 rounded-2xl border border-[#e4e8df] bg-white shadow-sm"
          >
            <div className="flex flex-col gap-4 border-b border-[#edf0e9] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold">Artisan applications</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {pagination.total} record{pagination.total === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="relative">
                  <span className="sr-only">Search applications</span>
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search applicants"
                    className="w-full rounded-lg border border-[#dfe5dc] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#347548] sm:w-56"
                  />
                </label>
                <label>
                  <span className="sr-only">Filter by application status</span>
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      setPage(1);
                      setStatusFilter(event.target.value);
                      setSelected(null);
                    }}
                    className="w-full rounded-lg border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#347548] sm:w-52"
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {loadError && (
              <div className="m-5 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{loadError}</p>
              </div>
            )}

            {isLoading ? (
              <div className="flex items-center justify-center gap-3 px-5 py-16 text-sm text-gray-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading applications…
              </div>
            ) : visibleApplications.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <FileText size={34} className="mx-auto text-gray-400" />
                <h3 className="mt-3 font-semibold">No applications found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Try another status or search term.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-190 text-left text-sm">
                  <thead className="bg-[#f8f9f6] text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Applicant</th>
                      <th className="px-5 py-3 font-semibold">Craft</th>
                      <th className="px-5 py-3 font-semibold">Location</th>
                      <th className="px-5 py-3 font-semibold">Submitted</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0e9]">
                    {visibleApplications.map((application) => (
                      <tr key={application._id} className="hover:bg-[#fbfcfa]">
                        <td className="px-5 py-4">
                          <p className="font-semibold">
                            {application.user?.name || "Unknown applicant"}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {application.user?.email || "No email"}
                          </p>
                        </td>
                        <td className="px-5 py-4 capitalize">
                          {application.craftCategory || "—"}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 text-gray-600">
                            <MapPin size={14} />
                            {[application.village, application.district]
                              .filter(Boolean)
                              .join(", ") || "—"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                          {formatDate(application.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={application.verificationStatus} />
                        </td>
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(application);
                              setRemarks("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe5dc] px-3 py-2 text-xs font-semibold text-[#1d563b] transition hover:bg-[#edf3e9]"
                          >
                            <Eye size={14} />
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#edf0e9] px-5 py-4">
              <p className="text-xs text-gray-500">
                Page {pagination.page || page} of {pagination.totalPages || 1}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || isLoading}
                  aria-label="Previous page"
                  className="rounded-lg border border-[#dfe5dc] p-2 disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) =>
                      Math.min(pagination.totalPages || 1, current + 1),
                    )
                  }
                  disabled={page >= (pagination.totalPages || 1) || isLoading}
                  aria-label="Next page"
                  className="rounded-lg border border-[#dfe5dc] p-2 disabled:opacity-40"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </section>

          <section
            id="shgs"
            className="mt-8 rounded-2xl border border-[#e4e8df] bg-white shadow-sm"
          >
            <div className="flex flex-col gap-4 border-b border-[#edf0e9] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold">SHG applications</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {shgCounts.total} registered SHG
                  {shgCounts.total === 1 ? "" : "s"} · {shgCounts.pending || 0} pending review
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                    Approved: {shgCounts.approved || 0}
                  </span>
                  <span className="rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-700">
                    Rejected: {shgCounts.rejected || 0}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 font-semibold text-gray-700">
                    Not submitted: {shgCounts.not_submitted || 0}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <label>
                  <span className="sr-only">Filter SHG application status</span>
                  <select
                    value={shgStatusFilter}
                    onChange={(event) => {
                      setIsShgsLoading(true);
                      setShgPage(1);
                      setShgStatusFilter(event.target.value);
                    }}
                    className="rounded-lg border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#347548]"
                  >
                    <option value="pending">Pending review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="resubmission_required">Resubmission required</option>
                    <option value="not_submitted">Not submitted</option>
                    <option value="all">All SHGs</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsShgsLoading(true);
                    setShgReloadKey((current) => current + 1);
                  }}
                  disabled={isShgsLoading}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#dfe5dc] px-3 py-2 text-sm font-semibold hover:bg-[#f7f8f5] disabled:opacity-50"
                >
                  <RefreshCw
                    size={15}
                    className={isShgsLoading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>
            </div>

            {shgLoadError && (
              <div className="m-5 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{shgLoadError}</p>
              </div>
            )}

            {isShgsLoading ? (
              <div className="flex items-center justify-center gap-3 px-5 py-16 text-sm text-gray-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading SHG applications…
              </div>
            ) : shgApplications.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <Users size={34} className="mx-auto text-gray-400" />
                <h3 className="mt-3 font-semibold">No SHG applications found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Try another status filter or refresh the list.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 p-5 lg:grid-cols-2">
                {shgApplications.map((shg) => {
                  const submittedAt =
                    shg.applicationHistory?.filter(
                      (entry) => entry.status === "pending",
                    ).at(-1)?.changedAt || shg.createdAt;
                  const shgLocation = [
                    shg.village || shg.address?.village,
                    shg.district || shg.address?.district,
                    shg.state || shg.address?.state,
                  ]
                    .filter(Boolean)
                    .join(", ");
                  const isPending = shg.verificationStatus === "pending";

                  return (
                    <article
                      key={shg._id}
                      className="rounded-xl border border-[#e4e8df] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold">
                            {shg.groupName || shg.name || "Unnamed SHG"}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            {shg.user?.name || shg.contactPerson || "Contact not provided"}
                            {shg.user?.email ? ` · ${shg.user.email}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={shg.verificationStatus} />
                      </div>

                      <div className="mt-4 grid gap-2 text-xs text-gray-600 sm:grid-cols-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={14} />
                          {shg.totalMembers
                            ? `${shg.totalMembers} members`
                            : "Member count not provided"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={14} />
                          {shgLocation || "Location not provided"}
                        </span>
                        <span>
                          Registration: {shg.registrationNumber || "Not provided"}
                        </span>
                        <span>Submitted: {formatDate(submittedAt)}</span>
                      </div>

                      {shg.latestAdminRemarks && (
                        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                          Previous review: {shg.latestAdminRemarks}
                        </p>
                      )}

                      {isPending && (
                        <div className="mt-4 border-t border-[#edf0e9] pt-4">
                          <label className="block text-xs font-semibold">
                            Review remarks
                            <textarea
                              rows={2}
                              value={shgReviewRemarks[shg._id] || ""}
                              onChange={(event) =>
                                setShgReviewRemarks((current) => ({
                                  ...current,
                                  [shg._id]: event.target.value,
                                }))
                              }
                              placeholder="Required to reject or request changes"
                              className="mt-2 w-full resize-y rounded-lg border border-[#dfe5dc] px-3 py-2 text-sm font-normal outline-none focus:border-[#347548]"
                            />
                          </label>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => reviewSHG(shg._id, "approved")}
                              disabled={shgBusyAction !== ""}
                              className="rounded-lg bg-[#1d563b] px-3 py-2 text-xs font-semibold text-white hover:bg-[#16452f] disabled:opacity-50"
                            >
                              {shgBusyAction === `${shg._id}-approved`
                                ? "Approving…"
                                : "Approve"}
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewSHG(shg._id, "rejected")}
                              disabled={shgBusyAction !== ""}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              {shgBusyAction === `${shg._id}-rejected`
                                ? "Rejecting…"
                                : "Reject"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                reviewSHG(shg._id, "resubmission_required")
                              }
                              disabled={shgBusyAction !== ""}
                              className="rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-50 disabled:opacity-50"
                            >
                              {shgBusyAction ===
                              `${shg._id}-resubmission_required`
                                ? "Requesting…"
                                : "Request changes"}
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#edf0e9] px-5 py-4">
              <p className="text-xs text-gray-500">
                Page {shgPagination.page || shgPage} of {shgPagination.totalPages || 1}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsShgsLoading(true);
                    setShgPage((current) => Math.max(1, current - 1));
                  }}
                  disabled={shgPage <= 1 || isShgsLoading}
                  aria-label="Previous SHG page"
                  className="rounded-lg border border-[#dfe5dc] p-2 disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsShgsLoading(true);
                    setShgPage((current) =>
                      Math.min(shgPagination.totalPages || 1, current + 1),
                    );
                  }}
                  disabled={
                    shgPage >= (shgPagination.totalPages || 1) || isShgsLoading
                  }
                  aria-label="Next SHG page"
                  className="rounded-lg border border-[#dfe5dc] p-2 disabled:opacity-40"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </section>

          <section
            id="products"
            className="mt-8 rounded-2xl border border-[#e4e8df] bg-white shadow-sm"
          >
            <div className="flex flex-col gap-4 border-b border-[#edf0e9] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold">Artisan product approvals</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Review products submitted by verified artisans.
                </p>
              </div>
              <div className="flex gap-2">
                <label>
                  <span className="sr-only">Filter product status</span>
                  <select
                    value={productStatusFilter}
                    onChange={(event) =>
                      setProductStatusFilter(event.target.value)
                    }
                    className="rounded-lg border border-[#dfe5dc] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#347548]"
                  >
                    <option value="pending">Pending approval</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="all">All products</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={loadProducts}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#dfe5dc] px-3 py-2 text-sm font-semibold hover:bg-[#f7f8f5]"
                >
                  <RefreshCw size={15} />
                  Refresh
                </button>
              </div>
            </div>

            {products.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <PackagePlus size={34} className="mx-auto text-gray-400" />
                <h3 className="mt-3 font-semibold">No products found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Submitted products will appear here for review.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 p-5 lg:grid-cols-2">
                {products.map((product) => {
                  const artisan = product.artisan || {};
                  const artisanUser = artisan.user || {};
                  const isPending = product.approvalStatus === "pending";

                  return (
                    <article
                      key={product._id}
                      className="overflow-hidden rounded-xl border border-[#e4e8df]"
                    >
                      {product.images?.[0]?.url && (
                        <img
                          src={product.images[0].url}
                          alt={product.name}
                          className="h-48 w-full object-cover"
                        />
                      )}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-bold">{product.name}</h3>
                            <p className="mt-1 text-xs text-gray-500">
                              {artisanUser.name || "Unknown artisan"} ·{" "}
                              {artisanUser.email || "No email"}
                            </p>
                          </div>
                          <StatusBadge status={product.approvalStatus} />
                        </div>

                        <p className="mt-3 line-clamp-3 text-sm text-gray-600">
                          {product.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                          <span>₹{Number(product.price).toLocaleString("en-IN")}</span>
                          <span>{product.availableQuantity} in stock</span>
                          <span className="capitalize">{product.category}</span>
                          <span>{formatDate(product.createdAt)}</span>
                        </div>

                        {isPending && (
                          <div className="mt-4 border-t border-[#edf0e9] pt-4">
                            <label>
                              <span className="mb-2 block text-xs font-semibold">
                                Review remarks
                              </span>
                              <textarea
                                rows={2}
                                value={productRemarks}
                                onChange={(event) =>
                                  setProductRemarks(event.target.value)
                                }
                                placeholder="Add notes for the artisan"
                                className="w-full resize-y rounded-lg border border-[#dfe5dc] px-3 py-2 text-sm outline-none focus:border-[#347548]"
                              />
                            </label>
                            <div className="mt-3 flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  reviewProduct(product._id, "approved")
                                }
                                disabled={productBusyAction !== ""}
                                className="rounded-lg bg-[#1d563b] px-3 py-2 text-xs font-semibold text-white hover:bg-[#16452f] disabled:opacity-50"
                              >
                                {productBusyAction ===
                                `${product._id}-approved`
                                  ? "Approving…"
                                  : "Approve"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  reviewProduct(product._id, "rejected")
                                }
                                disabled={productBusyAction !== ""}
                                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                              >
                                {productBusyAction ===
                                `${product._id}-rejected`
                                  ? "Rejecting…"
                                  : "Reject"}
                              </button>
                            </div>
                          </div>
                        )}

                        {!isPending && product.adminRemarks && (
                          <p className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                            Review: {product.adminRemarks}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {selected && (
            <section key={selected._id} className="mt-6 rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-bold">
                      {selected.user?.name || "Artisan application"}
                    </h2>
                    <StatusBadge status={selected.verificationStatus} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-2">
                      <UserRound size={15} />
                      {selected.craftCategory}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <MapPin size={15} />
                      {[selected.village, selected.district].filter(Boolean).join(", ")}
                    </span>
                    {selected.user?.email && (
                      <span className="inline-flex items-center gap-2">
                        {selected.user.email}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close application review"
                  className="self-end rounded-lg p-2 text-gray-500 hover:bg-gray-100 sm:self-auto"
                >
                  <X size={19} />
                </button>
              </div>

              {selected.latestAdminRemarks && (
                <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  Previous review: {selected.latestAdminRemarks}
                </p>
              )}

              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                <DocumentReviewCard
                  title="Identity document"
                  document={selected.identityDocument}
                  onView={() =>
                    viewDocument(selected._id, "identity")
                  }
                  onReview={(status, reviewRemarks) =>
                    reviewDocument(
                      selected._id,
                      "identity",
                      status,
                      undefined,
                      reviewRemarks,
                    )
                  }
                  busyAction={busyAction}
                  actionKey="identity"
                  isPending={selectedIsPending}
                />

                <div className="rounded-xl border border-[#e4e8df] p-4">
                  <h3 className="font-semibold">Certificates</h3>
                  {selected.certificates?.length ? (
                    <div className="mt-3 space-y-3">
                      {selected.certificates.map((certificate, index) => (
                        <DocumentReviewCard
                          key={`${certificate.certificateNumber || index}`}
                          title={certificate.certificateType || `Certificate ${index + 1}`}
                          document={certificate}
                          onView={() =>
                            viewDocument(selected._id, "certificate", index)
                          }
                          onReview={(status, reviewRemarks) =>
                            reviewDocument(
                              selected._id,
                              "certificate",
                              status,
                              index,
                              reviewRemarks,
                            )
                          }
                          busyAction={busyAction}
                          actionKey={`certificate-${index}`}
                          isPending={selectedIsPending}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-gray-500">
                      No certificates were submitted.
                    </p>
                  )}
                </div>
              </div>

              {selectedIsPending && (
                <div className="mt-6 border-t border-[#edf0e9] pt-5">
                  <label
                    htmlFor="application-remarks"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Review remarks
                  </label>
                  <textarea
                    id="application-remarks"
                    rows={3}
                    value={remarks}
                    onChange={(event) => setRemarks(event.target.value)}
                    placeholder="Add notes for the applicant"
                    className="w-full resize-y rounded-xl border border-[#dfe5dc] px-4 py-3 text-sm outline-none focus:border-[#347548]"
                  />
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => reviewApplication("approve")}
                      disabled={
                        busyAction !== "" ||
                        !identityVerified ||
                        !certificatesVerified
                      }
                      className="rounded-lg bg-[#1d563b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Approve application
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewApplication("request-resubmission")}
                      disabled={busyAction !== ""}
                      className="rounded-lg border border-amber-300 px-4 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-50 disabled:opacity-50"
                    >
                      Request resubmission
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewApplication("reject")}
                      disabled={busyAction !== ""}
                      className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject application
                    </button>
                  </div>
                  {!identityVerified || !certificatesVerified ? (
                    <p className="mt-3 text-xs text-gray-500">
                      Verify the identity document and all certificates before approving.
                    </p>
                  ) : null}
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      {documentPreview && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Identity document preview"
        >
          <div className="flex h-full max-h-225 w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <p className="truncate pr-4 text-sm font-semibold">
                {documentPreview.name}
              </p>
              <button
                type="button"
                onClick={() => setDocumentPreview(null)}
                aria-label="Close document preview"
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <X size={19} />
              </button>
            </div>
            <iframe
              src={documentPreview.url}
              title={documentPreview.name}
              className="min-h-0 flex-1"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function DocumentReviewCard({
  title,
  document,
  onView,
  onReview,
  busyAction,
  actionKey,
  isPending,
}) {
  const [reviewRemarks, setReviewRemarks] = useState("");
  const status = document?.uploadStatus || "missing";
  const actionIsBusy =
    busyAction === `view-${actionKey}` ||
    busyAction === `document-${actionKey}`;

  const submitReview = async (reviewStatus) => {
    const saved = await onReview(reviewStatus, reviewRemarks);
    if (saved) setReviewRemarks("");
  };

  return (
    <div className="rounded-xl border border-[#e4e8df] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        <StatusBadge status={status} />
      </div>
      {document ? (
        <>
          <p className="mt-2 truncate text-sm text-gray-600">
            {document.originalName || document.certificateNumber || "Uploaded document"}
          </p>
          {document.remarks && (
            <p className="mt-1 text-xs text-gray-500">{document.remarks}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onView}
              disabled={busyAction !== ""}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe5dc] px-3 py-2 text-xs font-semibold hover:bg-[#f7f8f5] disabled:opacity-50"
            >
              <Eye size={14} />
              View document
            </button>
            {isPending && (
              <>
                <button
                  type="button"
                  onClick={() => submitReview("verified")}
                  disabled={busyAction !== ""}
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Mark verified
                </button>
                <button
                  type="button"
                  onClick={() => submitReview("rejected")}
                  disabled={busyAction !== ""}
                  className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Reject document
                </button>
              </>
            )}
          </div>
          {isPending && (
            <label className="mt-3 block">
              <span className="sr-only">Document review remark</span>
              <input
                type="text"
                value={reviewRemarks}
                onChange={(event) => setReviewRemarks(event.target.value)}
                placeholder="Optional document remark"
                className="w-full rounded-lg border border-[#dfe5dc] px-3 py-2 text-xs outline-none focus:border-[#347548]"
              />
            </label>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-gray-500">No document provided.</p>
      )}
      {actionIsBusy && (
        <p className="mt-2 text-xs text-gray-500">Processing…</p>
      )}
    </div>
  );
}

export default AdminDashboard;