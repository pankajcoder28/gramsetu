import { Palette, Users, Wheat, ArrowRight } from "lucide-react";

const producerTypes = [
  {
    icon: Palette,
    title: "Traditional Artisans",
    location: "Raghurajpur and other craft communities",
    description:
      "We help traditional artisans showcase handmade products, build digital stores and connect directly with buyers.",
    services: [
      "Digital store and product catalogue",
      "Individual order management",
      "Product QR traceability",
      "Packaging and delivery coordination",
    ],
  },
  {
    icon: Users,
    title: "Self-Help Groups",
    location: "Women-led groups and rural cooperatives",
    description:
      "We help SHGs manage collective inventory and participate in larger commercial orders.",
    services: [
      "Digital group registration",
      "Inventory and quality records",
      "Collective bulk-order matching",
      "Warehouse and logistics coordination",
    ],
  },
  {
    icon: Wheat,
    title: "Forest Produce Collectors",
    location: "Rural and tribal producer communities",
    description:
      "We connect forest-produce suppliers with suitable buyers and coordinated procurement opportunities.",
    services: [
      "Commodity stock registration",
      "Quality and batch records",
      "Storage recommendations",
      "Bulk procurement coordination",
    ],
  },
];

function Producers() {
  return (
    <div className="bg-[#faf9f5] px-5 py-20 text-[#183b2b] lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c1843e]">
          Our Producer Network
        </p>

        <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
          Every producer deserves a better opportunity.
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-600">
          Gramsetu brings different rural producer communities into one
          connected marketplace and supply network.
        </p>

        <div className="mt-14 space-y-6">
          {producerTypes.map((producer) => {
            const Icon = producer.icon;

            return (
              <article
                key={producer.title}
                className="grid gap-8 rounded-3xl border border-[#e9e9df] bg-white p-7 md:grid-cols-[1fr_1fr] md:p-10"
              >
                <div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf1e8] text-[#347548]">
                    <Icon size={28} />
                  </div>

                  <h2 className="mt-6 text-2xl font-bold">
                    {producer.title}
                  </h2>

                  <p className="mt-2 text-sm font-medium text-[#c1843e]">
                    {producer.location}
                  </p>

                  <p className="mt-5 max-w-xl leading-8 text-gray-600">
                    {producer.description}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#f5f6f0] p-6">
                  <h3 className="font-bold">What Gramsetu provides</h3>

                  <ul className="mt-5 space-y-4">
                    {producer.services.map((service) => (
                      <li key={service} className="flex items-start gap-3 text-sm text-gray-600">
                        <ArrowRight
                          size={17}
                          className="mt-0.5 shrink-0 text-[#347548]"
                        />
                        {service}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Producers;