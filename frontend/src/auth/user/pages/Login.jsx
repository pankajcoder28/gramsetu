import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import toast from "react-hot-toast";
import { loginUser } from "../authService";

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setIsSubmitting(true);

    try {
      const user = await loginUser(
        {
          email: formData.get("email"),
          password: formData.get("password"),
        },
      );
      toast.success(`Welcome back, ${user.name}!`);
      const returnPath = location.state?.from;
      const canReturnToRequestedPath =
        ["buyer", "user"].includes(user.role) &&
        typeof returnPath === "string" &&
        returnPath.startsWith("/") &&
        !returnPath.startsWith("//");
      navigate(
        canReturnToRequestedPath
          ? returnPath
          : user.role === "admin"
            ? "/admin"
            : user.role === "artisan"
              ? "/artisan"
              : user.role === "shg"
                ? "/shg"
                : ["buyer", "user"].includes(user.role)
                  ? "/user"
                  : "/",
        { replace: true },
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to sign in.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <p className="text-sm font-bold uppercase tracking-widest text-[#c1843e]">
          Welcome Back
        </p>

        <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          Sign in to Gramsetu
        </h2>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          Access your account and continue growing with Gramsetu.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Email */}
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-semibold"
          >
            Email address
          </label>

          <div className="relative">
            <Mail
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              required
              autoComplete="email"
              className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-sm font-semibold"
            >
              Password
            </label>

            <button
              type="button"
              onClick={() => toast("Password recovery will be added later.")}
              className="text-xs font-semibold text-[#347548] hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <div className="relative">
            <LockKeyhole
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-12 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1d563b]"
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
          {isSubmitting ? "Signing In..." : "Sign In"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-500">
        Don't have an account?{" "}
        <Link
          to="/userregister"
          className="font-bold text-[#347548] hover:underline"
        >
          Create an account
        </Link>
      </p>

      <p className="mt-10 text-center text-xs leading-6 text-gray-400">
        By continuing, you agree to Gramsetu's Terms of Service and Privacy Policy.
      </p>
    </div>
  );
}

export default Login;