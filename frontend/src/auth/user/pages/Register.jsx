import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Palette,
  Users,
  Warehouse,
  Eye,
  EyeOff,
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  MapPin,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAuthenticatedUser,
  registerUser,
  submitArtisanApplication,
  submitSHGProfile,
} from "../authService";

const OpenStreetMapPicker = lazy(
  () => import("../../../components/OpenStreetMapPicker"),
);

const roles = [
  {
    value: "artisan",
    label: "Artisan",
    description: "Sell traditional crafts",
    icon: Palette,
  },
  {
    value: "shg",
    label: "SHG",
    description: "Manage group inventory",
    icon: Users,
  },
  {
    value: "warehouse_owner",
    label: "Warehouse",
    description: "Offer storage capacity",
    icon: Warehouse,
  },
];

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

const identityDocumentMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const warehouseDocumentFields = [
  { name: "aadhaarVerificationDocument", label: "Aadhaar verification" },
  { name: "propertyDocument", label: "Property document" },
  { name: "leaseAgreement", label: "Lease agreement" },
  { name: "warehousePhoto", label: "Warehouse photo" },
  { name: "otherDocument", label: "Other document" },
];

const shgAddressFields = [
  { name: "village", label: "Village" },
  { name: "gramPanchayat", label: "Gram Panchayat" },
  { name: "block", label: "Block" },
  { name: "district", label: "District" },
  { name: "state", label: "State", defaultValue: "Odisha" },
  { name: "pincode", label: "PIN Code" },
];

function Register() {
  const [role, setRole] = useState("artisan");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shgCoordinates, setShgCoordinates] = useState({
    latitude: "",
    longitude: "",
  });
  const [warehouseCoordinates, setWarehouseCoordinates] = useState({
    latitude: "",
    longitude: "",
  });
  const navigate = useNavigate();

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10";

  const plainInputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10";

  const iconClass =
    "absolute left-4 top-1/2 -translate-y-1/2 text-gray-400";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const identityDocument = formData.get("identityDocument");

    if (role === "artisan") {
      if (!(identityDocument instanceof File) || identityDocument.size === 0) {
        toast.error("Upload an identity document to continue.");
        return;
      }

      if (identityDocument.size > 5 * 1024 * 1024) {
        toast.error("Identity documents must be 5 MB or smaller.");
        return;
      }

      if (!identityDocumentMimeTypes.includes(identityDocument.type)) {
        toast.error("Upload a PDF, JPG, PNG, or WEBP identity document.");
        return;
      }
    }

    if (role === "warehouse_owner") {
      const totalCapacity = Number(formData.get("totalCapacity"));
      const availableCapacity = Number(formData.get("availableCapacity"));

      if (availableCapacity > totalCapacity) {
        toast.error("Available capacity cannot exceed total capacity.");
        return;
      }

      for (const document of warehouseDocumentFields) {
        const file = formData.get(document.name);
        if (!(file instanceof File) || file.size === 0) continue;

        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${document.label} must be 5 MB or smaller.`);
          return;
        }

        if (!identityDocumentMimeTypes.includes(file.type)) {
          toast.error(`${document.label} must be a PDF, JPG, PNG, or WEBP file.`);
          return;
        }
      }
    }

    if (role === "shg") {
      const longitude = formData.get("longitude");
      const latitude = formData.get("latitude");

      if (Boolean(longitude) !== Boolean(latitude)) {
        toast.error("Enter both longitude and latitude, or leave both blank.");
        return;
      }
    }

    const account = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      role,
      phone: formData.get("phone") || undefined,
    };

    setIsSubmitting(true);
    let accountCreated = false;
    try {
      if (role === "artisan") {
        const signedInUser = getAuthenticatedUser();
        const matchingArtisanAccount =
          signedInUser?.role === "artisan" &&
          signedInUser.email?.toLowerCase() === account.email.toLowerCase();

        if (!matchingArtisanAccount) {
          await registerUser(account);
        }
        accountCreated = true;

        const application = new FormData();
        application.append("craftCategory", formData.get("craftCategory"));
        application.append("village", formData.get("village"));
        application.append("district", formData.get("district"));
        application.append("documentType", formData.get("documentType"));
        application.append("identityDocument", identityDocument);

        await submitArtisanApplication(application);
        toast.success("Your artisan account and verification application are submitted.");
      } else if (role === "shg") {
        const signedInUser = getAuthenticatedUser();
        const matchingSHGAccount =
          signedInUser?.role === "shg" &&
          signedInUser.email?.toLowerCase() === account.email.toLowerCase();

        if (!matchingSHGAccount) {
          await registerUser(account);
        }
        accountCreated = true;

        const address = {
          village: formData.get("village") || undefined,
          gramPanchayat: formData.get("gramPanchayat") || undefined,
          block: formData.get("block") || undefined,
          district: formData.get("district") || undefined,
          state: formData.get("state") || undefined,
          pincode: formData.get("pincode") || undefined,
        };
        const longitude = formData.get("longitude");
        const latitude = formData.get("latitude");
        const totalMembers = formData.get("totalMembers");

        await submitSHGProfile({
          name: formData.get("shgName") || undefined,
          groupName: formData.get("groupName"),
          registrationNumber: formData.get("registrationNumber") || undefined,
          registrationDate: formData.get("registrationDate") || undefined,
          formationDate: formData.get("formationDate") || undefined,
          description: formData.get("description") || undefined,
          totalMembers: totalMembers ? Number(totalMembers) : undefined,
          presidentName: formData.get("presidentName") || undefined,
          secretaryName: formData.get("secretaryName") || undefined,
          contactPerson: account.name,
          contactPhone: account.phone,
          contactEmail: account.email,
          phone: account.phone,
          email: account.email,
          address,
          ...address,
          location:
            longitude && latitude
              ? {
                  longitude: Number(longitude),
                  latitude: Number(latitude),
                }
              : undefined,
        });

        toast.success("Your SHG account and profile have been submitted.");
      } else {
        const user = await registerUser(account);
        toast.success(
          role === "warehouse_owner"
            ? "Warehouse account created. Warehouse details and documents are not saved yet."
            : `Account created for ${user.name}.`,
        );
      }

      navigate(
        role === "artisan" ? "/artisan" : role === "shg" ? "/shg" : "/",
        { replace: true },
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unable to create your account.";
      toast.error(
        role === "artisan" && accountCreated
          ? `Your account is created, but the artisan application failed: ${errorMessage} You can correct the details and retry.`
          : role === "shg" && accountCreated
            ? `Your account is created, but the SHG profile could not be saved: ${errorMessage}`
            : errorMessage,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-widest text-[#c1843e]">
          Join Our Network
        </p>

        <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          {role === "warehouse_owner" ? "Register your warehouse" : "Create your account"}
        </h2>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          {role === "warehouse_owner"
            ? "Create an account to offer storage capacity through Gramsetu."
            : "Join Gramsetu and connect with new opportunities."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Role Selection */}
        <div>
          <label className="mb-3 block text-sm font-semibold">
            I want to join as
          </label>

          <div className="grid grid-cols-3 gap-2">
            {roles.map((item) => {
              const Icon = item.icon;
              const isActive = role === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRole(item.value)}
                  aria-pressed={isActive}
                  className={`flex flex-col items-center rounded-xl border p-3 text-center transition ${
                    isActive
                      ? "border-[#347548] bg-[#edf3e9] text-[#1d563b]"
                      : "border-gray-200 bg-white text-gray-500 hover:border-[#b8cdb8]"
                  }`}
                >
                  <Icon size={22} />

                  <span className="mt-2 text-sm font-bold">
                    {item.label}
                  </span>

                  <span className="mt-1 text-[10px] leading-4">
                    {item.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account Name */}
        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-semibold"
          >
            {role === "shg"
              ? "Contact Person Name"
              : role === "warehouse_owner"
                ? "Owner Name"
                : "Full Name"}
          </label>

          <div className="relative">
            <UserRound size={19} className={iconClass} />

            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter your name"
              required
              autoComplete="name"
              className={inputClass}
            />
          </div>
        </div>

        {/* Phone for artisan, SHG, and warehouse accounts */}
        <div>
          <label
            htmlFor="phone"
            className="mb-2 block text-sm font-semibold"
          >
            Mobile Number
          </label>

          <div className="relative">
            <Phone size={19} className={iconClass} />

            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="Enter your mobile number"
              required={role === "artisan"}
              autoComplete="tel"
              className={inputClass}
            />
          </div>
        </div>

        {/* Email - Common for all */}
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-semibold"
          >
            Email Address
          </label>

          <div className="relative">
            <Mail size={19} className={iconClass} />

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              required
              autoComplete="email"
              className={inputClass}
            />
          </div>
        </div>

        {/* Warehouse Details */}
        {role === "warehouse_owner" && (
          <>
            <section className="space-y-5 rounded-2xl border border-[#e8d8b8] bg-[#fffaf0] p-4 sm:p-5">
              <div>
                <h3 className="font-bold text-[#183b2b]">Warehouse details</h3>
                <p className="mt-1 text-xs leading-5 text-gray-600">
                  These details and selected documents are for the form preview only.
                  The current server can create your account, but cannot save a warehouse
                  profile or upload documents yet.
                </p>
              </div>

              <div>
                <label htmlFor="warehouseName" className="mb-2 block text-sm font-semibold">
                  Warehouse Name
                </label>
                <input
                  id="warehouseName"
                  name="warehouseName"
                  type="text"
                  required
                  placeholder="Enter your warehouse name"
                  className={plainInputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="warehouseType" className="mb-2 block text-sm font-semibold">
                    Warehouse Type
                  </label>
                  <select
                    id="warehouseType"
                    name="warehouseType"
                    required
                    defaultValue=""
                    className={plainInputClass}
                  >
                    <option value="" disabled>Select warehouse type</option>
                    <option value="general">General</option>
                    <option value="dry_storage">Dry storage</option>
                    <option value="cold_storage">Cold storage</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="propertyOwnership" className="mb-2 block text-sm font-semibold">
                    Property Ownership
                  </label>
                  <select
                    id="propertyOwnership"
                    name="propertyOwnership"
                    required
                    defaultValue=""
                    className={plainInputClass}
                  >
                    <option value="" disabled>Select ownership</option>
                    <option value="owned">Owned</option>
                    <option value="leased">Leased</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="address" className="mb-2 block text-sm font-semibold">
                  Address
                </label>
                <textarea
                  id="address"
                  name="address"
                  required
                  rows={2}
                  placeholder="Street, building, or locality"
                  className={plainInputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="village" className="mb-2 block text-sm font-semibold">
                    Village
                  </label>
                  <input
                    id="village"
                    name="village"
                    type="text"
                    required
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="gramPanchayat" className="mb-2 block text-sm font-semibold">
                    Gram Panchayat
                  </label>
                  <input
                    id="gramPanchayat"
                    name="gramPanchayat"
                    type="text"
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="block" className="mb-2 block text-sm font-semibold">
                    Block
                  </label>
                  <input
                    id="block"
                    name="block"
                    type="text"
                    required
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="district" className="mb-2 block text-sm font-semibold">
                    District
                  </label>
                  <input
                    id="district"
                    name="district"
                    type="text"
                    required
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="state" className="mb-2 block text-sm font-semibold">
                    State
                  </label>
                  <input
                    id="state"
                    name="state"
                    type="text"
                    defaultValue="Odisha"
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="pincode" className="mb-2 block text-sm font-semibold">
                    PIN Code
                  </label>
                  <input
                    id="pincode"
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    placeholder="6-digit PIN code"
                    className={plainInputClass}
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Map Coordinates</p>
                <p className="mb-3 text-xs text-gray-500">
                  Search for a place or click the map to fill the coordinates automatically.
                </p>
                <Suspense
                  fallback={
                    <div className="flex h-72 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-500">
                      Loading map...
                    </div>
                  }
                >
                  <OpenStreetMapPicker
                    latitude={
                      warehouseCoordinates.latitude === ""
                        ? undefined
                        : Number(warehouseCoordinates.latitude)
                    }
                    longitude={
                      warehouseCoordinates.longitude === ""
                        ? undefined
                        : Number(warehouseCoordinates.longitude)
                    }
                    onSelect={({ latitude, longitude }) => {
                      setWarehouseCoordinates({
                        latitude: latitude.toFixed(6),
                        longitude: longitude.toFixed(6),
                      });
                    }}
                  />
                </Suspense>
                <p className="mt-3 text-xs text-gray-500">
                  Coordinates are stored as longitude, then latitude.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="longitude" className="mb-2 block text-xs font-medium text-gray-600">
                      Longitude
                    </label>
                    <input
                      id="longitude"
                      name="longitude"
                      type="number"
                      min="-180"
                      max="180"
                      step="any"
                      value={warehouseCoordinates.longitude}
                      onChange={(event) =>
                        setWarehouseCoordinates((coordinates) => ({
                          ...coordinates,
                          longitude: event.target.value,
                        }))
                      }
                      required
                      placeholder="e.g. 85.8245"
                      className={plainInputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="latitude" className="mb-2 block text-xs font-medium text-gray-600">
                      Latitude
                    </label>
                    <input
                      id="latitude"
                      name="latitude"
                      type="number"
                      min="-90"
                      max="90"
                      step="any"
                      value={warehouseCoordinates.latitude}
                      onChange={(event) =>
                        setWarehouseCoordinates((coordinates) => ({
                          ...coordinates,
                          latitude: event.target.value,
                        }))
                      }
                      required
                      placeholder="e.g. 20.2961"
                      className={plainInputClass}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="formattedAddress" className="mb-2 block text-sm font-semibold">
                  Formatted Address
                </label>
                <input
                  id="formattedAddress"
                  name="formattedAddress"
                  type="text"
                  className={plainInputClass}
                />
              </div>

              <div>
                <label htmlFor="locationSource" className="mb-2 block text-sm font-semibold">
                  Location Source
                </label>
                <select
                  id="locationSource"
                  name="locationSource"
                  defaultValue="manual"
                  className={plainInputClass}
                >
                  <option value="manual">Manual entry</option>
                  <option value="gps">GPS</option>
                  <option value="map_pin">Map pin</option>
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="totalCapacity" className="mb-2 block text-sm font-semibold">
                    Total Capacity
                  </label>
                  <input
                    id="totalCapacity"
                    name="totalCapacity"
                    type="number"
                    min="0"
                    step="any"
                    required
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="availableCapacity" className="mb-2 block text-sm font-semibold">
                    Available Capacity
                  </label>
                  <input
                    id="availableCapacity"
                    name="availableCapacity"
                    type="number"
                    min="0"
                    step="any"
                    required
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="capacityUnit" className="mb-2 block text-sm font-semibold">
                    Capacity Unit
                  </label>
                  <select
                    id="capacityUnit"
                    name="capacityUnit"
                    defaultValue="kg"
                    className={plainInputClass}
                  >
                    <option value="kg">Kilograms (kg)</option>
                    <option value="quintal">Quintals</option>
                    <option value="tonne">Tonnes</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold">Warehouse Documents</h4>
                  <p className="mt-1 text-xs text-gray-500">
                    Optional; PDF, JPG, PNG, or WEBP, up to 5 MB each. Files are not uploaded or saved yet.
                  </p>
                </div>
                {warehouseDocumentFields.map((document) => (
                  <div key={document.name}>
                    <label
                      htmlFor={document.name}
                      className="mb-2 block text-sm font-medium"
                    >
                      {document.label}
                    </label>
                    <input
                      id={document.name}
                      name={document.name}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-[#edf3e9] file:px-3 file:py-2 file:font-semibold file:text-[#1d563b]"
                    />
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* Artisan Details */}
        {role === "artisan" && (
          <>
            <div>
              <label
                htmlFor="craftCategory"
                className="mb-2 block text-sm font-semibold"
              >
                Craft Category
              </label>
              <select
                id="craftCategory"
                name="craftCategory"
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none focus:border-[#347548]"
              >
                <option value="">Select your craft</option>
                {craftCategories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="documentType"
                className="mb-2 block text-sm font-semibold"
              >
                Identity Document Type
              </label>
              <select
                id="documentType"
                name="documentType"
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none focus:border-[#347548]"
              >
                <option value="">Select document type</option>
                {identityDocumentTypes.map((document) => (
                  <option key={document.value} value={document.value}>
                    {document.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="identityDocument"
                className="mb-2 block text-sm font-semibold"
              >
                Upload Identity Document
              </label>
              <input
                id="identityDocument"
                name="identityDocument"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-[#edf3e9] file:px-3 file:py-2 file:font-semibold file:text-[#1d563b]"
              />
              <p className="mt-2 text-xs text-gray-500">
                PDF, JPG, PNG, or WEBP; maximum 5 MB.
              </p>
            </div>
          </>
        )}

        {/* SHG Details */}
        {role === "shg" && (
          <section className="space-y-5 rounded-2xl border border-[#e4e8df] bg-white p-4 shadow-sm sm:p-5">
            <div>
              <h3 className="font-bold">SHG identity</h3>
              <p className="mt-1 text-xs text-gray-500">
                Contact person, phone, and email use the account details above.
              </p>
            </div>

            <div>
              <label htmlFor="shgName" className="mb-2 block text-sm font-semibold">
                SHG Display Name
              </label>
              <input
                id="shgName"
                name="shgName"
                type="text"
                className={plainInputClass}
              />
            </div>

            <div>
              <label htmlFor="groupName" className="mb-2 block text-sm font-semibold">
                Registered Group Name
              </label>
              <input
                id="groupName"
                name="groupName"
                type="text"
                required
                className={plainInputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="registrationNumber"
                  className="mb-2 block text-sm font-semibold"
                >
                  Registration Number
                </label>
                <input
                  id="registrationNumber"
                  name="registrationNumber"
                  type="text"
                  className={plainInputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="totalMembers"
                  className="mb-2 block text-sm font-semibold"
                >
                  Total Members
                </label>
                <input
                  id="totalMembers"
                  name="totalMembers"
                  type="number"
                  min="1"
                  step="1"
                  className={plainInputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="registrationDate"
                  className="mb-2 block text-sm font-semibold"
                >
                  Registration Date
                </label>
                <input
                  id="registrationDate"
                  name="registrationDate"
                  type="date"
                  className={plainInputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="formationDate"
                  className="mb-2 block text-sm font-semibold"
                >
                  Formation Date
                </label>
                <input
                  id="formationDate"
                  name="formationDate"
                  type="date"
                  className={plainInputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="presidentName"
                  className="mb-2 block text-sm font-semibold"
                >
                  President Name
                </label>
                <input
                  id="presidentName"
                  name="presidentName"
                  type="text"
                  className={plainInputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="secretaryName"
                  className="mb-2 block text-sm font-semibold"
                >
                  Secretary Name
                </label>
                <input
                  id="secretaryName"
                  name="secretaryName"
                  type="text"
                  className={plainInputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="description" className="mb-2 block text-sm font-semibold">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                className={plainInputClass}
              />
            </div>

            <div>
              <h4 className="text-sm font-semibold">Address</h4>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {shgAddressFields.map(({ name, label, defaultValue }) => (
                  <div key={name}>
                    <label
                      htmlFor={`shg-${name}`}
                      className="mb-2 block text-sm font-medium"
                    >
                      {label}
                    </label>
                    <input
                      id={`shg-${name}`}
                      name={name}
                      type="text"
                      defaultValue={defaultValue}
                      inputMode={name === "pincode" ? "numeric" : undefined}
                      pattern={name === "pincode" ? "[0-9]{6}" : undefined}
                      maxLength={name === "pincode" ? 6 : undefined}
                      className={plainInputClass}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold">Optional map location</h4>
              <p className="mt-1 text-xs text-gray-500">
                Search for a place or click the map to fill the coordinates automatically.
              </p>
              <div className="mt-3">
                <Suspense
                  fallback={
                    <div className="flex h-72 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-500">
                      Loading map...
                    </div>
                  }
                >
                  <OpenStreetMapPicker
                    latitude={
                      shgCoordinates.latitude === ""
                        ? undefined
                        : Number(shgCoordinates.latitude)
                    }
                    longitude={
                      shgCoordinates.longitude === ""
                        ? undefined
                        : Number(shgCoordinates.longitude)
                    }
                    onSelect={({ latitude, longitude }) => {
                      setShgCoordinates({
                        latitude: latitude.toFixed(6),
                        longitude: longitude.toFixed(6),
                      });
                    }}
                  />
                </Suspense>
              </div>
              <p className="mt-3 text-xs text-gray-500">
                Coordinates are stored as longitude, then latitude.
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="longitude"
                    className="mb-2 block text-sm font-medium"
                  >
                    Longitude
                  </label>
                  <input
                    id="longitude"
                    name="longitude"
                    type="number"
                    min="-180"
                    max="180"
                    step="any"
                    value={shgCoordinates.longitude}
                    onChange={(event) =>
                      setShgCoordinates((coordinates) => ({
                        ...coordinates,
                        longitude: event.target.value,
                      }))
                    }
                    className={plainInputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="latitude"
                    className="mb-2 block text-sm font-medium"
                  >
                    Latitude
                  </label>
                  <input
                    id="latitude"
                    name="latitude"
                    type="number"
                    min="-90"
                    max="90"
                    step="any"
                    value={shgCoordinates.latitude}
                    onChange={(event) =>
                      setShgCoordinates((coordinates) => ({
                        ...coordinates,
                        latitude: event.target.value,
                      }))
                    }
                    className={plainInputClass}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Location - Artisan only */}
        {role === "artisan" && (
          <>
            <div>
              <label
                htmlFor="village"
                className="mb-2 block text-sm font-semibold"
              >
                Village / Location
              </label>

              <div className="relative">
                <MapPin size={19} className={iconClass} />

                <input
                  id="village"
                  name="village"
                  type="text"
                  placeholder="Enter your location"
                  required={role === "artisan"}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="district"
                className="mb-2 block text-sm font-semibold"
              >
                District
              </label>

              <input
                id="district"
                name="district"
                type="text"
                placeholder="Enter your district"
                required={role === "artisan"}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none focus:border-[#347548]"
              />
            </div>
          </>
        )}

        {/* Password */}
        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-semibold"
          >
            Create Password
          </label>

          <div className="relative">
            <LockKeyhole size={19} className={iconClass} />

            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
              autoComplete="new-password"
              className={`${inputClass} pr-12`}
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-[#1d563b] py-3.5 text-sm font-bold text-white transition hover:bg-[#16452f] active:scale-[0.99]"
        >
          {isSubmitting
            ? "Creating Account..."
            : role === "warehouse_owner"
              ? "Create Warehouse Account"
              : "Create Account"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-bold text-[#347548] hover:underline"
        >
          Sign In
        </Link>
      </p>
    </div>
  );
}

export default Register;