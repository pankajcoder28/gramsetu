import { useState } from "react";
import { Link } from "react-router-dom";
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

function Register() {
  const [role, setRole] = useState("artisan");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedCraftCategories, setSelectedCraftCategories] = useState([]);

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10";

  const iconClass =
    "absolute left-4 top-1/2 -translate-y-1/2 text-gray-400";

  const handleSubmit = (e) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    if (role === "artisan" && selectedCraftCategories.length === 0) {
      toast.error("Select at least one craft category.");
      return;
    }

    const registrationData = {
      role,
      ...Object.fromEntries(formData.entries()),
      craftCategories: formData.getAll("craftCategory"),
    };

    // Backend integration will be added later.
    console.log("Registration Data:", registrationData);

    toast.success("Registration form submitted successfully!");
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

        {/* Artisan and SHG Details */}
        {role !== "buyer" && (
          <>
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-semibold"
              >
                {role === "shg" ? "Contact Person Name" : "Full Name"}
              </label>

              <div className="relative">
                <UserRound size={19} className={iconClass} />

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="Enter your name"
                  required
                  className={inputClass}
                />
              </div>
            </div>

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
                  required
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
          <div>
            <p className="mb-2 text-sm font-semibold">
              Craft Category
            </p>
            <p className="mb-3 text-xs text-gray-500">
              Select one or more crafts you work with.
            </p>

            <div className="grid gap-2 sm:grid-cols-2">
              {craftCategories.map((category) => {
                const isSelected = selectedCraftCategories.includes(category.value);

                return (
                  <label
                    key={category.value}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                      isSelected
                        ? "border-[#347548] bg-[#edf3e9] text-[#1d563b]"
                        : "border-gray-200 bg-white text-gray-600 hover:border-[#b8cdb8]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="craftCategory"
                      value={category.value}
                      checked={isSelected}
                      onChange={() =>
                        setSelectedCraftCategories((current) =>
                          current.includes(category.value)
                            ? current.filter((value) => value !== category.value)
                            : [...current, category.value],
                        )
                      }
                      className="h-4 w-4 accent-[#347548]"
                    />
                    {category.label}
                  </label>
                );
              })}
            </div>
          </div>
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
                required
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
                required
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
                  required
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
                required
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
          className="w-full rounded-xl bg-[#1d563b] py-3.5 text-sm font-bold text-white transition hover:bg-[#16452f] active:scale-[0.99]"
        >
          Create Account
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