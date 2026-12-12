import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Leaf, Menu, X, ArrowUpRight } from "lucide-react";

const navigation = [
  { name: "Home", path: "/" },

  { name: "Producers", path: "/producers" },
  { name: "About", path: "/about" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const navLinkClass = ({ isActive }) =>
    `relative py-2 text-sm font-medium transition-colors duration-200 after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:rounded-full after:bg-[#d58b42] after:transition-all after:duration-200 ${
      isActive
        ? "text-[#1d563b] font-bold after:w-full"
        : "text-gray-600 hover:text-[#1d563b] after:w-0 hover:after:w-full"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-[#e9e9df] bg-[#faf9f5]/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

        {/* Logo */}
        <NavLink
          to="/"
          end
          onClick={closeMenu}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d563b] text-white">
            <Leaf size={23} />
          </div>

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#183b2b]">
              Gram<span className="text-[#d58b42]">setu</span>
            </h1>

            <p className="text-[10px] font-medium tracking-[0.16em] text-gray-500">
              CONNECTING RURAL INDIA
            </p>
          </div>
        </NavLink>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 md:flex">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={navLinkClass}
            >
              {item.name}
            </NavLink>
          ))}
        </div>

        {/* Desktop Action Buttons */}
        <div className="hidden items-center gap-3 md:flex">
          <NavLink
            to="/login"
            className="rounded-full border border-[#1d563b] px-5 py-2.5 text-sm font-semibold text-[#1d563b] transition hover:bg-[#edf3e9]"
          >
            Sign In
          </NavLink>

          <NavLink
            to="/register"
            className="flex items-center gap-2 rounded-full bg-[#1d563b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16452f]"
          >
            Join Gramsetu
            <ArrowUpRight size={16} />
          </NavLink>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg p-2 text-[#183b2b] hover:bg-[#edf3e9] md:hidden"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="border-t border-[#e9e9df] bg-[#faf9f5] px-5 py-5 md:hidden">
          <div className="flex flex-col gap-5">

            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={closeMenu}
                className={navLinkClass}
              >
                {item.name}
              </NavLink>
            ))}

            <div className="flex flex-col gap-3 border-t border-[#e9e9df] pt-5">
              <NavLink
                to="/login"
                onClick={closeMenu}
                className="rounded-full border border-[#1d563b] px-5 py-3 text-center text-sm font-semibold text-[#1d563b]"
              >
                Sign In
              </NavLink>

              <NavLink
                to="/register"
                onClick={closeMenu}
                className="rounded-full bg-[#1d563b] px-5 py-3 text-center text-sm font-semibold text-white"
              >
                Join Gramsetu
              </NavLink>
            </div>

          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;