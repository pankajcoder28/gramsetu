import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Boxes,
  Building2,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { DashboardMenuButton, DashboardSidebar } from "./DashboardNavigation";
import {
  getAuthToken,
  getAuthenticatedUser,
  logoutUser,
} from "../auth/user/authService";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const statusLabels = {
  not_submitted: "Not submitted",
  pending: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  resubmission_required: "Resubmission required",
};

const statusStyles = {
  not_submitted: "bg-gray-100 text-gray-700",
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  resubmission_required: "bg-orange-100 text-orange-800",
};

async function shgRequest(path, { method = "GET", body } = {}) {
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
      throw new Error("Unable to reach the GramSetu backend.", {
        cause: error,
      });
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (response.status === 404 && path === "/shgs/profile/me") {
    return null;
  }

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  return result.data;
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

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ShgDashboard() {
  const user = getAuthenticatedUser();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [activeSection, setActiveSection] = useState("overview");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const fetchProfile = useCallback(
    () => shgRequest("/shgs/profile/me"),
    [],
  );

  const loadProfile = useCallback(async () => {
    try {
      const result = await fetchProfile();
      setProfile(result);
      setLoadError("");
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load your SHG profile.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchProfile]);

  useEffect(() => {
    let isMounted = true;

    fetchProfile()
      .then((result) => {
        if (isMounted) {
          setProfile(result);
          setLoadError("");
        }
      })
      .catch((error) => {
        if (isMounted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load your SHG profile.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [fetchProfile]);

  if (!user) {
    return <Navigate to="/login" replace state={{ from: "/shg" }} />;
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

  const verificationStatus = profile?.verificationStatus || "not_submitted";
  const canEditProfile =
    !profile ||
    ["not_submitted", "resubmission_required"].includes(verificationStatus);
  const applicationHistory = [...(profile?.applicationHistory || [])].reverse();
  const address = profile?.address || {};
  const location = [
    profile?.village || address.village,
    profile?.district || address.district,
    profile?.state || address.state,
  ]
    .filter(Boolean)
    .join(", ");

  const refreshProfile = () => {
    setIsLoading(true);
    loadProfile();
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const totalMembers = formData.get("totalMembers");
    const profileData = {
      groupName: formData.get("groupName"),
      name: formData.get("name") || undefined,
      registrationNumber: formData.get("registrationNumber") || undefined,
      formationDate: formData.get("formationDate") || undefined,
      description: formData.get("description") || undefined,
      totalMembers: totalMembers ? Number(totalMembers) : undefined,
      presidentName: formData.get("presidentName") || undefined,
      secretaryName: formData.get("secretaryName") || undefined,
      contactPerson: formData.get("contactPerson") || undefined,
      contactPhone: formData.get("contactPhone") || undefined,
      contactEmail: formData.get("contactEmail") || undefined,
      phone: formData.get("contactPhone") || undefined,
      email: formData.get("contactEmail") || undefined,
      address: {
        village: formData.get("village") || undefined,
        gramPanchayat: formData.get("gramPanchayat") || undefined,
        block: formData.get("block") || undefined,
        district: formData.get("district") || undefined,
        state: formData.get("state") || undefined,
        pincode: formData.get("pincode") || undefined,
      },
      village: formData.get("village") || undefined,
      gramPanchayat: formData.get("gramPanchayat") || undefined,
      block: formData.get("block") || undefined,
      district: formData.get("district") || undefined,
      state: formData.get("state") || undefined,
      pincode: formData.get("pincode") || undefined,
    };

    setIsSaving(true);
    try {
      const savedProfile = await shgRequest(
        profile ? "/shgs/profile/me" : "/shgs/profile",
        {
          method: profile ? "PATCH" : "POST",
          body: profileData,
        },
      );
      setProfile(savedProfile);
      toast.success("SHG profile saved.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save the profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplicationSubmit = async () => {
    setIsSubmitting(true);
    try {
      const updatedProfile = await shgRequest("/shgs/verification/submit", {
        method: "POST",
      });
      setProfile(updatedProfile);
      toast.success("Your SHG application was submitted for verification.");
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

  const handleLogout = () => {
    logoutUser();
    toast.success("You have been signed out.");
    navigate("/login", { replace: true });
  };

  const sections = [
    { id: "overview", label: "Overview", icon: Building2 },
    { id: "profile", label: "Group profile", icon: Users },
    { id: "application", label: "Verification", icon: FileCheck2 },
  ];

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f4] text-sm text-gray-600">
        <RefreshCw size={18} className="mr-2 animate-spin" />
        Loading your SHG dashboard…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-[#183b2b] lg:flex">
      <DashboardSidebar
        id="shg-dashboard-menu"
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      >
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#e3aa62]">
            <Users size={23} />
          </span>
          <span>
            <span className="block text-lg font-extrabold">Gramsetu</span>
            <span className="text-xs text-green-100/70">SHG WORKSPACE</span>
          </span>
        </Link>

        <nav aria-label="SHG dashboard" className="mt-8 flex flex-col gap-2">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveSection(id);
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
          {verificationStatus === "approved" && (
            <Link
              to="/inventory"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-green-100/80 transition hover:bg-white/10 hover:text-white"
            >
              <Boxes size={18} />
              Inventory
            </Link>
          )}
        </nav>

        <div className="mt-auto border-t border-white/15 pt-5">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="mt-1 truncate text-xs text-green-100/70">{user.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 w-full rounded-xl border border-white/20 px-4 py-3 text-left text-sm font-semibold text-green-50 transition hover:bg-white/10"
          >
            Log out
          </button>
        </div>
      </DashboardSidebar>

      <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <DashboardMenuButton
              controls="shg-dashboard-menu"
              expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(true)}
            />
            <span className="text-sm font-bold text-[#1d563b]">SHG workspace</span>
          </div>

          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c1843e]">
                Self-help group workspace
              </p>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                {activeSection === "overview"
                  ? `Welcome, ${profile?.groupName || user.name}`
                  : sections.find((section) => section.id === activeSection)?.label}
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Manage your group profile and track its verification application.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={refreshProfile}
                className="inline-flex items-center gap-2 rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-[#f4f6f1]"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
              {verificationStatus === "approved" && (
                <Link
                  to="/inventory"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-sm font-semibold text-[#1d563b] transition hover:bg-[#f4f6f1]"
                >
                  <Building2 size={16} />
                  Inventory
                </Link>
              )}
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16452f]"
              >
                Visit shop <ArrowUpRight size={16} />
              </Link>
            </div>
          </header>

          {loadError && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={refreshProfile}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {activeSection === "overview" && (
            <>
              <section className="grid gap-4 sm:grid-cols-2">
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-500">
                      Group members
                    </span>
                    <Users size={19} className="text-[#347548]" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold">
                    {profile?.totalMembers ?? "—"}
                  </p>
                </article>
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-500">
                      Verification status
                    </span>
                    {verificationStatus === "approved" ? (
                      <CheckCircle2 size={19} className="text-emerald-600" />
                    ) : (
                      <Clock3 size={19} className="text-amber-600" />
                    )}
                  </div>
                  <div className="mt-3">
                    <StatusBadge status={verificationStatus} />
                  </div>
                </article>
              </section>

              <section className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold">Group details</h2>
                      <p className="mt-1 text-sm text-gray-500">
                        Your registered SHG information.
                      </p>
                    </div>
                    <Building2 size={22} className="text-[#347548]" />
                  </div>
                  {profile ? (
                    <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                      <Detail label="Group name" value={profile.groupName} />
                      <Detail
                        label="Registration number"
                        value={profile.registrationNumber}
                      />
                      <Detail label="Contact person" value={profile.contactPerson} />
                      <Detail label="Contact phone" value={profile.contactPhone || profile.phone} />
                      <Detail label="Location" value={location} />
                      <Detail
                        label="Formation date"
                        value={formatDate(profile.formationDate)}
                      />
                    </dl>
                  ) : (
                    <p className="mt-5 text-sm text-gray-600">
                      Create your group profile to get started.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveSection("profile")}
                    className="mt-6 text-sm font-semibold text-[#347548] hover:underline"
                  >
                    {profile ? "View group profile" : "Create group profile"}
                  </button>
                </article>

                <article className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf3e9] text-[#347548]">
                      <ShieldCheck size={22} />
                    </span>
                    <div>
                      <h2 className="font-bold">Verification</h2>
                      <p className="text-xs text-gray-500">
                        Submitted {formatDate(profile?.applicationHistory?.at(-1)?.changedAt)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-gray-600">
                    {profile?.latestAdminRemarks ||
                      (verificationStatus === "approved"
                        ? "Your SHG is verified."
                        : "Complete your group profile and submit it for admin verification.")}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveSection("application")}
                    className="mt-4 text-sm font-semibold text-[#347548] hover:underline"
                  >
                    View application
                  </button>
                </article>
              </section>
            </>
          )}

          {activeSection === "profile" && (
            <section className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6">
                <h2 className="text-lg font-bold">
                  {profile ? "Group profile" : "Create your group profile"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {canEditProfile
                    ? "Keep your group details up to date before submitting for verification."
                    : "Profile editing is locked while your application is being reviewed or after a decision."}
                </p>
              </div>
              <form
                key={`${profile?._id || "new"}-${profile?.updatedAt || ""}`}
                onSubmit={handleProfileSave}
                className="grid gap-4 sm:grid-cols-2"
              >
                <Field
                  label="Group name"
                  name="groupName"
                  required
                  defaultValue={profile?.groupName}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Display name"
                  name="name"
                  defaultValue={profile?.name}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Registration number"
                  name="registrationNumber"
                  defaultValue={profile?.registrationNumber}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Number of members"
                  name="totalMembers"
                  type="number"
                  min="1"
                  defaultValue={profile?.totalMembers}
                  disabled={!canEditProfile}
                />
                <Field
                  label="President"
                  name="presidentName"
                  defaultValue={profile?.presidentName}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Secretary"
                  name="secretaryName"
                  defaultValue={profile?.secretaryName}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Contact person"
                  name="contactPerson"
                  defaultValue={profile?.contactPerson || user.name}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Phone"
                  name="contactPhone"
                  type="tel"
                  defaultValue={profile?.contactPhone || profile?.phone || user.phone}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Email"
                  name="contactEmail"
                  type="email"
                  defaultValue={profile?.contactEmail || profile?.email || user.email}
                  disabled={!canEditProfile}
                />
                <Field
                  label="Formation date"
                  name="formationDate"
                  type="date"
                  defaultValue={profile?.formationDate?.slice(0, 10)}
                  disabled={!canEditProfile}
                />
                {[
                  ["village", "Village"],
                  ["gramPanchayat", "Gram Panchayat"],
                  ["block", "Block"],
                  ["district", "District"],
                  ["state", "State"],
                  ["pincode", "PIN code"],
                ].map(([name, label]) => (
                  <Field
                    key={name}
                    label={label}
                    name={name}
                    defaultValue={profile?.[name] || address[name]}
                    disabled={!canEditProfile}
                  />
                ))}
                <label className="block text-sm font-semibold sm:col-span-2">
                  About the group
                  <textarea
                    name="description"
                    rows={4}
                    maxLength={2000}
                    defaultValue={profile?.description || ""}
                    disabled={!canEditProfile}
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none transition focus:border-[#347548] disabled:bg-gray-50"
                  />
                </label>
                {canEditProfile && (
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:opacity-60"
                    >
                      {isSaving ? "Saving…" : "Save group profile"}
                    </button>
                  </div>
                )}
              </form>
            </section>
          )}

          {activeSection === "application" && (
            <section className="rounded-2xl border border-[#e4e8df] bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">Verification application</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Track the review status of your SHG profile.
                  </p>
                </div>
                <StatusBadge status={verificationStatus} />
              </div>
              {profile?.latestAdminRemarks && (
                <p className="mt-5 rounded-xl border border-[#e4e8df] bg-[#f8faf6] p-4 text-sm text-gray-700">
                  <span className="font-semibold">Admin note: </span>
                  {profile.latestAdminRemarks}
                </p>
              )}
              {!profile && (
                <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Create your group profile before submitting an application.
                </p>
              )}
              {profile && ["not_submitted", "resubmission_required"].includes(verificationStatus) && (
                <div className="mt-5 rounded-xl border border-[#e4e8df] bg-[#f8faf6] p-4">
                  <p className="text-sm text-gray-700">
                    {verificationStatus === "resubmission_required"
                      ? "Update the requested details in your group profile, then submit it again."
                      : "Your profile is ready. Submit it when the details are complete."}
                  </p>
                  <button
                    type="button"
                    onClick={handleApplicationSubmit}
                    disabled={isSubmitting || !canEditProfile}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <FileText size={17} />
                    {isSubmitting ? "Submitting…" : "Submit for verification"}
                  </button>
                </div>
              )}
              <div className="mt-7 border-t border-[#edf0e9] pt-6">
                <h3 className="font-bold">Application history</h3>
                {applicationHistory.length ? (
                  <ol className="mt-4 space-y-4">
                    {applicationHistory.map((entry, index) => (
                      <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex gap-3">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#edf3e9] text-[#347548]">
                          <FileCheck2 size={16} />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={entry.status} />
                            <span className="text-xs text-gray-500">
                              {formatDate(entry.changedAt)}
                            </span>
                          </div>
                          {entry.remarks && (
                            <p className="mt-1 text-sm text-gray-600">{entry.remarks}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-gray-500">
                    No application history yet.
                  </p>
                )}
              </div>
              {location && (
                <p className="mt-6 flex items-center gap-2 text-sm text-gray-500">
                  <MapPin size={16} />
                  {location}
                </p>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required = false,
  min,
  disabled = false,
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue || ""}
        required={required}
        min={min}
        disabled={disabled}
        className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none transition focus:border-[#347548] disabled:bg-gray-50"
      />
    </label>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold text-[#183b2b]">{value || "—"}</dd>
    </div>
  );
}

export default ShgDashboard;