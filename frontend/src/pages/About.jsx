import {
  ArrowRight,
  ClipboardList,
  Eye,
  Handshake,
  PackageCheck,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Target,
  Truck,
  UserPlus,
  Warehouse,
} from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  {
    icon: Store,
    title: "Digital Marketplace",
    description:
      "Artisans can create digital stores, showcase handmade products and receive orders directly from buyers.",
    category: "MARKET ACCESS",
  },
  {
    icon: ShoppingBasket,
    title: "Collective Bulk Orders",
    description:
      "Our inventory matching system helps multiple SHGs combine available stock to fulfil larger buyer requirements.",
    category: "SMART PROCUREMENT",
  },
  {
    icon: Warehouse,
    title: "Warehouse Coordination",
    description:
      "Find suitable storage facilities based on commodity compatibility, location and available capacity.",
    category: "STORAGE",
  },
  {
    icon: ShieldCheck,
    title: "Producer Verification",
    description:
      "Admin-reviewed producer profiles help buyers identify registered suppliers and their details.",
    category: "TRUST",
  },
  {
    icon: QrCode,
    title: "QR Traceability",
    description:
      "Registered QR codes provide access to product batch information and producer details.",
    category: "TRANSPARENCY",
  },
  {
    icon: Truck,
    title: "Logistics Coordination",
    description:
      "Coordinate packaging, collection and transportation through existing logistics providers.",
    category: "DELIVERY",
  },
];

const steps = [
  {
    number: "01",
    icon: UserPlus,
    title: "Register and Get Verified",
    description:
      "Artisans and SHGs create their profiles and submit the required information for admin verification.",
  },
  {
    number: "02",
    icon: ClipboardList,
    title: "Add Products and Inventory",
    description:
      "Producers list their products or register commodity batches with available quantity, quality and pricing details.",
  },
  {
    number: "03",
    icon: Search,
    title: "Connect with Buyers",
    description:
      "Buyers browse products or submit bulk requirements. Gramsetu identifies suitable producers and available stock.",
  },
  {
    number: "04",
    icon: PackageCheck,
    title: "Coordinate Fulfilment",
    description:
      "Orders are confirmed, stock is reserved, and quality checks, packaging and collection are coordinated.",
  },
  {
    number: "05",
    icon: Truck,
    title: "Deliver and Track",
    description:
      "Logistics partners handle transportation while Gramsetu maintains shipment and transaction records.",
  },
];

function About() {
  return (
    <div className="bg-[#faf9f5] px-5 py-20 text-[#183b2b] lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c1843e]">
          About Gramsetu
        </p>

        <h1 className="mt-5 max-w-4xl text-4xl font-extrabold leading-tight sm:text-6xl">
          Connecting rural producers to better market opportunities.
        </h1>

        <p className="mt-7 max-w-3xl text-lg leading-8 text-gray-600">
          Gramsetu is an integrated marketplace and supply network designed
          to connect rural artisans, Self-Help Groups and forest-produce
          collectors with buyers, suitable storage and coordinated logistics.
        </p>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl bg-[#1d563b] p-8 text-white">
            <Target size={32} className="text-[#e3aa62]" />
            <h2 className="mt-6 text-2xl font-bold">Our Mission</h2>
            <p className="mt-4 leading-8 text-green-100/80">
              To improve market connectivity for rural producers through
              transparent digital records, collective selling and better
              coordination of storage and logistics.
            </p>
          </div>

          <div className="rounded-3xl border border-[#e9e9df] bg-white p-8">
            <Eye size={32} className="text-[#d58b42]" />
            <h2 className="mt-6 text-2xl font-bold">Our Vision</h2>
            <p className="mt-4 leading-8 text-gray-600">
              A connected rural economy where small producers can participate
              in larger commercial markets while maintaining the value and
              identity of their products.
            </p>
          </div>
        </div>

        <section className="mt-16">
          <h2 className="text-3xl font-extrabold">
            The challenge we want to address
          </h2>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              "Limited access to verified buyers",
              "Fragmented supply and inventory",
              "Storage and coordination difficulties",
              "Limited price and quality transparency",
            ].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-[#e9e9df] bg-white p-6"
              >
                <Handshake className="text-[#347548]" size={25} />
                <p className="mt-4 font-semibold leading-6">{item}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-20">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c1843e]">
            Platform Capabilities
          </p>
          <h2 className="mt-4 max-w-3xl text-3xl font-extrabold sm:text-4xl">
            Everything producers need to reach better markets.
          </h2>
          <p className="mt-5 max-w-2xl leading-8 text-gray-600">
            A connected set of services that brings marketplace access,
            inventory visibility, storage and supply coordination together.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-3xl border border-[#e9e9df] bg-white p-8 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-green-950/5"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf1e8] text-[#347548]">
                    <Icon size={27} />
                  </div>
                  <p className="mt-7 text-xs font-bold tracking-[0.15em] text-[#c1843e]">
                    {feature.category}
                  </p>
                  <h3 className="mt-3 text-xl font-bold">{feature.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-gray-600">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-20">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c1843e]">
              Our Process
            </p>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              How Gramsetu works
            </h2>
            <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-600">
              From producer registration to buyer delivery, Gramsetu coordinates
              the different stages of the rural supply network.
            </p>
          </div>

          <div className="relative mx-auto mt-12 max-w-5xl">
            <div className="absolute bottom-10 left-7 top-10 hidden w-px bg-[#dce6d9] sm:block" />
            <div className="space-y-8">
              {steps.map((step) => {
                const Icon = step.icon;

                return (
                  <article
                    key={step.number}
                    className="relative flex gap-5 rounded-3xl border border-[#e9e9df] bg-white p-6 sm:gap-8 sm:p-8"
                  >
                    <div className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1d563b] text-white">
                      <Icon size={25} />
                    </div>
                    <div>
                      <p className="text-xs font-bold tracking-widest text-[#c1843e]">
                        STEP {step.number}
                      </p>
                      <h3 className="mt-2 text-xl font-bold">{step.title}</h3>
                      <p className="mt-3 text-sm leading-7 text-gray-600">
                        {step.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <Link
          to="/producers"
          className="mt-12 inline-flex items-center gap-2 rounded-full bg-[#1d563b] px-7 py-3.5 font-semibold text-white hover:bg-[#16452f]"
        >
          Meet Our Producers <ArrowRight size={17} />
        </Link>
      </div>
    </div>
  );
}

export default About;