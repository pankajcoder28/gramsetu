import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAuthenticatedUser,
  loginAdmin,
} from "../../user/authService";

function AdminLogin() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const user = getAuthenticatedUser();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);

    try {
      const admin = await loginAdmin(
        {
          email: formData.get("email"),
          password: formData.get("password"),
        },
        formData.get("remember") === "on",
      );
      toast.success(`Welcome back, ${admin.name}.`);
      navigate("/admin", { replace: true });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to sign in as admin.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Link
        to="/"
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#1d563b]"
      >
        <ArrowLeft size={16} />
        Back to website
      </Link>

      <div className="mb-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3e9] text-[#1d563b]">
          <ShieldCheck size={25} />
        </span>
        <p className="mt-6 text-sm font-bold uppercase tracking-[0.16em] text-[#c1843e]">
          Secure administrator access
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#183b2b]">
          Admin sign in
        </h1>
        <p className="mt-3 text-sm leading-6 text-gray-500">
          Sign in with an authorized Gramsetu administrator account to manage the platform.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="admin-email" className="mb-2 block text-sm font-semibold">
            Email address
          </label>
          <div className="relative">
            <Mail
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="admin-email"
              name="email"
              type="email"
              placeholder="Enter your admin email"
              autoComplete="username"
              required
              className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-2 block text-sm font-semibold"
          >
            Password
          </label>
          <div className="relative">
            <LockKeyhole
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-12 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1d563b]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>


        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-[#1d563b] py-3.5 text-sm font-bold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Signing in…" : "Sign in to admin"}
        </button>
      </form>

      <p className="mt-7 border-t border-gray-100 pt-5 text-center text-sm text-gray-500">
        Not an administrator?{" "}
        <Link
          to="/login"
          className="font-bold text-[#347548] hover:underline"
        >
          Use regular sign in
        </Link>
      </p>
    </div>
  );
}

export default AdminLogin;