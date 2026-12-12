import { Link } from "react-router-dom";
import { Leaf, Mail, MapPin } from "lucide-react";

function Footer() {
  return (
    <footer className="bg-[#143e2b] px-5 py-12 text-white lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <Leaf size={25} className="text-[#e3aa62]" />
            <h2 className="text-2xl font-extrabold">
              Gram<span className="text-[#e3aa62]">setu</span>
            </h2>
          </Link>

          <p className="mt-4 max-w-sm text-sm leading-7 text-green-100/70">
            Connecting rural producers to better markets through shared
            infrastructure, transparent records and collective opportunities.
          </p>
        </div>

        <div>
          <h3 className="font-bold">Explore</h3>

          <div className="mt-4 flex flex-col gap-3 text-sm text-green-100/70">
            <Link to="/about" className="hover:text-white">About Us</Link>
            <Link to="/producers" className="hover:text-white">Producers</Link>
            <Link to="/products" className="hover:text-white">Products</Link>
          </div>
        </div>

        <div>
          <h3 className="font-bold">Contact & Location</h3>

          <div className="mt-4 space-y-4 text-sm text-green-100/70">
            <p className="flex items-center gap-3">
              <MapPin size={17} />
              Odisha, India
            </p>
            <p className="flex items-center gap-3">
              <Mail size={17} />
              Contact details coming soon
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-7xl border-t border-white/15 pt-6 text-xs text-green-100/50">
        © {new Date().getFullYear()} Gramsetu · Team Astitva
      </div>
    </footer>
  );
}

export default Footer;