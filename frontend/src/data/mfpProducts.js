import mahuaImage from "../assets/mahua harvset.webp";
import honeyImage from "../assets/wildhoney.jpg";
import salLeafImage from "../assets/sal plates.jpg";
import tamarindImage from "../assets/turmaid.webp";

const mfpProducts = [
  {
    id: "mfp-forest-honey",
    name: "Wild Forest Honey",
    category: "Forest Honey",
    price: 380,
    priceUnit: "unit",
    image: honeyImage,
    description:
      "A small-batch forest honey listing sourced through local producer communities. Each harvest reflects the season and the landscape it comes from.",
    featuredOrder: 1,
  },
  {
    id: "mfp-dried-mahua",
    name: "Sun-dried Mahua Flowers",
    category: "Mahua Products",
    price: 240,
    priceUnit: "unit",
    image: mahuaImage,
    description:
      "Seasonally gathered mahua flowers, carefully dried and prepared by forest communities for traditional kitchens and recipes.",
    featuredOrder: 2,
  },
  {
    id: "mfp-sal-leaf-plates",
    name: "Sal Leaf Plates",
    category: "Leaf Products",
    price: 180,
    priceUnit: "unit",
    image: salLeafImage,
    description:
      "Naturally shaped sal leaf plates made by local producer groups. A simple, plant-based option for serving and community gatherings.",
    featuredOrder: 3,
  },
  {
    id: "mfp-tamarind",
    name: "Forest Tamarind",
    category: "Fruits & Seeds",
    price: 160,
    priceUnit: "unit",
    image: tamarindImage,
    description:
      "Tamarind collected in season and prepared for everyday cooking, bringing a bright, tangy flavour to sauces, chutneys and dals.",
    featuredOrder: 4,
  },
];

export default mfpProducts;
