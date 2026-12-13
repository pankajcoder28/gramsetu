
const mongoose = require("mongoose");

const mfpGradeSchema = new mongoose.Schema(
    {
        mfpProduct: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPProduct",
            required: true,
            index: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        code: {
            type: String,
            required: true,
            trim: true,
            uppercase: true
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        qualityParameters: [
            {
                parameter: {
                    type: String,
                    required: true,
                    trim: true
                },

                minimumValue: {
                    type: Number,
                    default: null
                },

                maximumValue: {
                    type: Number,
                    default: null
                },

                unit: {
                    type: String,
                    trim: true,
                    default: null
                }
            }
        ],

        isActive: {
            type: Boolean,
            default: true,
            index: true
        }
    },
    { timestamps: true }
);

mfpGradeSchema.index(
    { mfpProduct: 1, code: 1 },
    { unique: true }
);

mfpGradeSchema.index(
    { mfpProduct: 1, isActive: 1 }
);

module.exports = mongoose.model("MFPGrade", mfpGradeSchema);
