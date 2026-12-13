import Home from "./home";
import mfpProducts from "../data/mfpProducts";

function MfpPages() {
  return (
    <Home
      heroHeading="Nature's bounty, gathered with care."
      heroDescription="Explore seasonal forest foods and leaf products sourced through rural producer communities."
      heroFeatures={[
        "Rooted in forest livelihoods",
        "Seasonal community produce",
        "From gatherers to your table",
      ]}
      heroVariant="forest"
      catalogEyebrow="Minor Forest Produce"
      catalogHeading="Discover Forest Produce"
      catalogDescription="Browse mahua, forest honey, sal leaf goods and other produce gathered and prepared by local communities."
      catalogCategories={[
        "All",
        "Forest Honey",
        "Mahua Products",
        "Leaf Products",
        "Fruits & Seeds",
      ]}
      catalogProducts={mfpProducts}
      productSearchPlaceholder="Search forest produce..."
      loadApprovedArtisanProducts={false}
      bulkHeading="Looking for forest produce in bulk?"
      bulkDescription="Connect with producer groups for community-sourced forest produce and collective procurement."
    />
  );
}

export default MfpPages;