import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Palette,
  Users,
  ShoppingBag,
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
} from "../authService";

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
    value: "buyer",
    label: "Buyer",
    description: "Purchase products",
    icon: ShoppingBag,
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

function Register() {
  const [role, setRole] = useState("artisan");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10";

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
      } else {
        const user = await registerUser(account);
        toast.success(`Account created for ${user.name}.`);
      }

      navigate(role === "artisan" ? "/artisan" : "/", { replace: true });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unable to create your account.";
      toast.error(
        role === "artisan" && accountCreated
          ? `Your account is created, but the artisan application failed: ${errorMessage} You can correct the details and retry.`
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
          Create your account
        </h2>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          Join Gramsetu and connect with new opportunities.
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
            {role === "shg" ? "Contact Person Name" : "Full Name"}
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

        {/* Artisan and SHG Phone */}
        {role !== "buyer" && (
          <>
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
          </>
        )}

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
          <>
            <div>
              <label
                htmlFor="groupName"
                className="mb-2 block text-sm font-semibold"
              >
                SHG / Group Name
              </label>

              <input
                id="groupName"
                name="groupName"
                type="text"
                placeholder="Enter your group name"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none focus:border-[#347548]"
              />
            </div>

            <div>
              <label
                htmlFor="groupType"
                className="mb-2 block text-sm font-semibold"
              >
                Group Category
              </label>

              <select
                id="groupType"
                name="groupType"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none focus:border-[#347548]"
              >
                <option value="">Select group category</option>
                <option value="women_shg">Women-led SHG</option>
                <option value="mfp">Forest Produce Group</option>
                <option value="cooperative">Producer Cooperative</option>
                <option value="other">Other</option>
              </select>
            </div>
          </>
        )}

        {/* Location - Artisan and SHG only */}
        {role !== "buyer" && (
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
          {isSubmitting ? "Creating Account..." : "Create Account"}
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