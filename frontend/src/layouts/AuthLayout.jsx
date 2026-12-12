import { Link, Outlet } from "react-router-dom";
import {
  Leaf,
  ArrowLeft,
  Handshake,
  Store,
  Users,
} from "lucide-react";
import { Toaster } from "react-hot-toast";

function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#183b2b] lg:h-screen lg:overflow-hidden">

      <div className="grid min-h-screen lg:h-screen lg:grid-cols-2">

        {/* Left Branding Section - Fixed */}
        <aside className="relative flex flex-col justify-between overflow-hidden bg-[#1d563b] px-7 py-8 text-white sm:px-12 lg:h-screen lg:px-14 lg:py-12">

          <div className="absolute -right-28 top-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-[#d58b42]/10 blur-3xl" />

          {/* Logo */}
          <Link to="/" className="relative z-10 flex shrink-0 items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
              <Leaf size={25} className="text-[#e3aa62]" />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold">
                Gram<span className="text-[#e3aa62]">setu</span>
              </h1>
              <p className="text-[10px] tracking-[0.2em] text-green-100/70">
                CONNECTING RURAL INDIA
              </p>
            </div>
          </Link>

          {/* Branding Content */}
          <div className="relative z-10 my-12 max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#e3aa62]">
              One connected network
            </p>

            <h2 className="mt-6 text-4xl font-extrabold leading-tight sm:text-5xl">
              Local roots.
              <br />
              <span className="text-[#e3aa62]">
                Greater opportunities.
              </span>
            </h2>

            <p className="mt-6 max-w-md text-base leading-8 text-green-100/75">
              Bringing artisans, Self-Help Groups and rural producers closer
              to buyers through a connected marketplace and supply network.
            </p>

            <div className="mt-10 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <Store size={25} className="text-[#e3aa62]" />
                <p className="mt-3 text-xs font-semibold">Artisans</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <Users size={25} className="text-[#e3aa62]" />
                <p className="mt-3 text-xs font-semibold">SHGs</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <Handshake size={25} className="text-[#e3aa62]" />
                <p className="mt-3 text-xs font-semibold">Buyers</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <p className="relative z-10 shrink-0 text-xs text-green-100/50">
            © {new Date().getFullYear()} Gramsetu · Team Astitva
          </p>
        </aside>

        {/* Right Section - Independently Scrollable */}
        <section className="flex flex-col px-5 py-8 sm:px-10 lg:h-screen lg:overflow-y-auto lg:px-16">

          {/* Back Button */}
          <div className="flex shrink-0 justify-end">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#1d563b]"
            >
              <ArrowLeft size={16} />
              Back to website
            </Link>
          </div>

          {/* Form Content */}
          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-xl">
              <Outlet />
            </div>
          </div>

        </section>

      </div>

      <Toaster position="top-right" />
    </div>
  );
}

export default AuthLayout;