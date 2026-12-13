
const mongoose = require("mongoose");

const mfpProductSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            unique: true,
            index: true
        },

        code: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            unique: true,
            index: true
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        category: {
            type: String,
            trim: true,
            default: "minor_forest_produce"
        },

        standardUnit: {
            type: String,
            enum: ["kg", "quintal", "tonne"],
            default: "kg",
            required: true
        },

        isActive: {
            type: Boolean,
            default: true,
            index: true
        }
    },
    { timestamps: true }
);

mfpProductSchema.index({ name: 1, isActive: 1 });

module.exports = mongoose.model("MFPProduct", mfpProductSchema);
