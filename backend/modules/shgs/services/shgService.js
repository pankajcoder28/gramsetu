
const SHG = require("../models/shgModel");
const AppError = require("../../../shared/utils/AppError");

const {
    validateSHGLocation,
    convertToGeoJSON
} = require("../validators/shgValidator");

const PROFILE_FIELDS = [
    "name",
    "groupName",
    "registrationNumber",
    "registrationDate",
    "formationDate",
    "description",
    "totalMembers",
    "presidentName",
    "secretaryName",
    "contactPerson",
    "contactPhone",
    "contactEmail",
    "phone",
    "email",
    "address",
    "village",
    "gramPanchayat",
    "block",
    "district",
    "state",
    "pincode"
];

class SHGService {

    // Validate and prepare SHG profile data
    prepareProfileData(data) {
        const profileData = {};

        PROFILE_FIELDS.forEach((field) => {
            if (data[field] !== undefined) {
                profileData[field] = data[field];
            }
        });

        if (data.location !== undefined) {
            if (!validateSHGLocation(data.location)) {
                throw new AppError(
                    "Invalid location. Provide valid longitude and latitude.",
                    400
                );
            }

            profileData.location = convertToGeoJSON(
                data.location
            );
        }

        return profileData;
    }

    // Create SHG profile
    async createProfile(userId, data) {
        const existingSHG = await SHG.findOne({ user: userId });

        if (existingSHG) {
            throw new AppError(
                "An SHG profile already exists for this account.",
                409
            );
        }

        const profileData = this.prepareProfileData(data);

        try {
            const shg = await SHG.create({
                ...profileData,
                user: userId,
                verificationStatus: "not_submitted"
            });

            return shg;
        } catch (error) {
            if (error.code === 11000) {
                throw new AppError(
                    "An SHG profile already exists for this account.",
                    409
                );
            }

            throw error;
        }
    }

    // Get logged-in user's SHG profile
    async getMyProfile(userId) {
        const shg = await SHG.findOne({ user: userId });

        if (!shg) {
            throw new AppError(
                "SHG profile not found. Please create your profile first.",
                404
            );
        }

        return shg;
    }

    // Update SHG profile and location
    async updateProfile(userId, data) {
        const shg = await SHG.findOne({ user: userId });

        if (!shg) {
            throw new AppError(
                "SHG profile not found.",
                404
            );
        }

        if (
            ![
                "not_submitted",
                "resubmission_required"
            ].includes(shg.verificationStatus)
        ) {
            throw new AppError(
                "Your profile cannot be edited while the application is pending, approved or rejected.",
                403
            );
        }

        const profileData = this.prepareProfileData(data);

        Object.keys(profileData).forEach((field) => {
            shg.set(field, profileData[field]);
        });

        await shg.save();

        return shg;
    }

    // Submit or resubmit SHG application
    async submitApplication(userId) {
        const shg = await SHG.findOne({ user: userId });

        if (!shg) {
            throw new AppError(
                "Create your SHG profile before submitting an application.",
                404
            );
        }

        if (
            ![
                "not_submitted",
                "resubmission_required"
            ].includes(shg.verificationStatus)
        ) {
            throw new AppError(
                "Your application cannot be submitted in its current status.",
                400
            );
        }

        shg.verificationStatus = "pending";
        shg.latestAdminRemarks = null;
        shg.reviewedBy = null;
        shg.reviewedAt = null;

        shg.applicationHistory.push({
            status: "pending",
            remarks: "SHG application submitted for verification.",
            changedBy: userId,
            changedAt: new Date()
        });

        await shg.save();

        return shg;
    }
}

module.exports = new SHGService();
