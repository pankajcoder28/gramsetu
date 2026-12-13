const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const connectDB = require("../config/database");
const MFPProduct = require("../modules/mfp/models/mfpProductModel");
const MFPGrade = require("../modules/mfp/models/mfpGradeModel");

const products = [
    {
        name: "Wild Forest Honey",
        code: "MFP-HONEY",
        description:
            "Wild forest honey sourced through local producer communities.",
        category: "Forest Honey",
        standardUnit: "kg",
    },
    {
        name: "Sun-dried Mahua Flowers",
        code: "MFP-MAHUA",
        description:
            "Sun-dried mahua flowers gathered and prepared by forest communities.",
        category: "Mahua Products",
        standardUnit: "kg",
    },
    {
        name: "Sal Leaf Plates",
        code: "MFP-SAL-PLATES",
        description:
            "Naturally shaped sal leaf plates made by local producer groups.",
        category: "Leaf Products",
        standardUnit: "kg",
    },
    {
        name: "Forest Tamarind",
        code: "MFP-TAMARIND",
        description:
            "Seasonal forest tamarind prepared for everyday cooking.",
        category: "Fruits & Seeds",
        standardUnit: "kg",
    },
];

const seedMFPProducts = async () => {
    await connectDB();

    try {
        for (const product of products) {
            const savedProduct = await MFPProduct.findOneAndUpdate(
                { code: product.code },
                { $set: { ...product, isActive: true } },
                { upsert: true, new: true, runValidators: true }
            );

            await MFPGrade.findOneAndUpdate(
                {
                    mfpProduct: savedProduct._id,
                    code: `${product.code}-STANDARD`,
                },
                {
                    $set: {
                        mfpProduct: savedProduct._id,
                        name: "Standard",
                        code: `${product.code}-STANDARD`,
                        description: `Standard grade for ${product.name}.`,
                        isActive: true,
                    },
                },
                { upsert: true, new: true, runValidators: true }
            );
        }

        console.log(`Seeded ${products.length} MFP products and grades.`);
    } finally {
        await mongoose.disconnect();
    }
};

seedMFPProducts().catch((error) => {
    console.error("MFP product seeding failed:", error.message);
    process.exitCode = 1;
});
