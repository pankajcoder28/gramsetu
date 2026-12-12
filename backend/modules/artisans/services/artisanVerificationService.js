
const Artisan = require("../models/artisanModel");
const AppError = require("../../../shared/utils/AppError");
const {
    uploadPrivateDocument,
    deletePrivateDocument,
    getPrivateDocumentUrl,
} = require("../utils/imagekit");

/**
 * Submit or resubmit an artisan verification application.
 *
 * Expected files:
 * - identityDocument: one file
 * - certificates: zero or more files
 *
 * Certificate metadata is supplied as a JSON array in req.body.certificateMetadata.
 */
const submitApplication = async (userId, body, files = {}) => {
    const {
        craftCategory,
        village,
        district,
        documentType,
        certificateMetadata,
    } = body;

    if (!craftCategory || !village || !district || !documentType) {
        throw new AppError(
            "Craft category, village, district and document type are required.",
            400
        );
    }

    const identityFiles = files.identityDocument || [];
    const certificateFiles = files.certificates || [];

    if (identityFiles.length !== 1) {
        throw new AppError("Exactly one identity document is required.", 400);
    }

    const artisan = await Artisan.findOne({ user: userId })
        .select(
            "+identityDocument.storageKey " +
            "+identityDocument.storagePath " +
            "+certificates.storageKey " +
            "+certificates.storagePath"
        );

    if (
        artisan &&
        artisan.verificationStatus !== "rejected" &&
        artisan.verificationStatus !== "resubmission_required" &&
        artisan.verificationStatus !== "not_submitted"
    ) {
        throw new AppError(
            "You cannot submit a new application while your current application is being processed or is already approved.",
            400
        );
    }

    let parsedCertificateMetadata = [];

    try {
        parsedCertificateMetadata = certificateMetadata
            ? JSON.parse(certificateMetadata)
            : [];
    } catch {
        throw new AppError("Certificate metadata must be valid JSON.", 400);
    }

    if (!Array.isArray(parsedCertificateMetadata)) {
        throw new AppError("Certificate metadata must be an array.", 400);
    }

    if (parsedCertificateMetadata.length !== certificateFiles.length) {
        throw new AppError(
            "Each certificate file must have matching certificate metadata.",
            400
        );
    }

    const uploadedStorageKeys = [];

    try {
        // Upload identity document to ImageKit.
        const identityUpload = await uploadPrivateDocument(
            identityFiles[0],
            `artisans/${userId}/identity`
        );

        uploadedStorageKeys.push(identityUpload.fileId);

        // Upload certificates to ImageKit.
        const uploadedCertificates = [];

        for (let index = 0; index < certificateFiles.length; index++) {
            const file = certificateFiles[index];
            const metadata = parsedCertificateMetadata[index];

            const certificateUpload = await uploadPrivateDocument(
                file,
                `artisans/${userId}/certificates`
            );

            uploadedStorageKeys.push(certificateUpload.fileId);

            uploadedCertificates.push({
                certificateType: metadata.certificateType || "other",
                issuingAuthority: metadata.issuingAuthority || null,
                certificateNumber: metadata.certificateNumber || null,

                storageKey: certificateUpload.fileId,
                storagePath: certificateUpload.filePath,

                originalName: file.originalname,
                mimeType: file.mimetype,
                fileSize: file.size,

                uploadStatus: "uploaded",
                remarks: null,
                reviewedBy: null,
                reviewedAt: null,
            });
        }

        const identityDocument = {
            documentType,

            storageKey: identityUpload.fileId,
            storagePath: identityUpload.filePath,

            originalName: identityFiles[0].originalname,
            mimeType: identityFiles[0].mimetype,
            fileSize: identityFiles[0].size,

            uploadStatus: "uploaded",
            remarks: null,
            reviewedBy: null,
            reviewedAt: null,
        };

        const applicationHistoryEntry = {
            status: "pending",
            remarks: "Verification application submitted.",
            changedAt: new Date(),
        };

        if (!artisan) {
            const newArtisan = new Artisan({
                user: userId,
                craftCategory,
                village,
                district,
                identityDocument,
                certificates: uploadedCertificates,
                verificationStatus: "pending",
                applicationHistory: [applicationHistoryEntry],
            });

            await newArtisan.save();

            return newArtisan;
        }

        // Keep old storage keys so the old documents can be deleted after
        // the new application has been saved successfully.
        const oldStorageKeys = [];

        if (artisan.identityDocument?.storageKey) {
            oldStorageKeys.push(artisan.identityDocument.storageKey);
        }

        for (const certificate of artisan.certificates || []) {
            if (certificate.storageKey) {
                oldStorageKeys.push(certificate.storageKey);
            }
        }

        artisan.craftCategory = craftCategory;
        artisan.village = village;
        artisan.district = district;

        artisan.identityDocument = identityDocument;

        // This implementation replaces the existing certificate list.
        artisan.certificates = uploadedCertificates;

        artisan.verificationStatus = "pending";
        artisan.latestAdminRemarks = null;
        artisan.reviewedBy = null;
        artisan.reviewedAt = null;
        artisan.verifiedAt = null;

        artisan.applicationHistory.push(applicationHistoryEntry);

        await artisan.save();

        // Delete old documents only after the new application is saved.
        for (const storageKey of oldStorageKeys) {
            try {
                await deletePrivateDocument(storageKey);
            } catch (error) {
                console.error(
                    `Could not delete old ImageKit file ${storageKey}:`,
                    error.message
                );
            }
        }

        return artisan;
    } catch (error) {
        // Clean up newly uploaded files if the application fails.
        for (const storageKey of uploadedStorageKeys) {
            try {
                await deletePrivateDocument(storageKey);
            } catch (cleanupError) {
                console.error(
                    `Could not clean up ImageKit file ${storageKey}:`,
                    cleanupError.message
                );
            }
        }

        throw error;
    }
};


/**
 * Get the logged-in artisan's application.
 */
const getMyApplication = async (userId) => {
    const artisan = await Artisan.findOne({ user: userId });

    if (!artisan) {
        throw new AppError("No artisan verification application found.", 404);
    }

    return artisan;
};


/**
 * Get all artisan applications for admin.
 */
const getAllApplications = async (filters = {}) => {
    const {
        status,
        page = 1,
        limit = 10,
    } = filters;

    const query = {};

    if (status) {
        query.verificationStatus = status;
    }

    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const limitNumber = Math.min(
        Math.max(parseInt(limit, 10) || 10, 1),
        100
    );

    const skip = (pageNumber - 1) * limitNumber;

    const [applications, total] = await Promise.all([
        Artisan.find(query)
            .populate("user", "name email phone")
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNumber),

        Artisan.countDocuments(query),
    ]);

    return {
        applications,
        pagination: {
            total,
            page: pageNumber,
            limit: limitNumber,
            totalPages: Math.ceil(total / limitNumber),
        },
    };
};


/**
 * Get one artisan application by its MongoDB ID.
 */
const getApplicationById = async (artisanId) => {
    const artisan = await Artisan.findById(artisanId)
        .populate("user", "name email phone")
        .populate("reviewedBy", "name email");

    if (!artisan) {
        throw new AppError("Artisan application not found.", 404);
    }

    return artisan;
};


/**
 * Generate a temporary access URL for an identity document or certificate.
 *
 * documentType: "identity" or "certificate"
 * certificateIndex: required when documentType is "certificate"
 */
const getDocumentAccessUrl = async (
    artisanId,
    documentType,
    certificateIndex
) => {
    const artisan = await Artisan.findById(artisanId).select(
        "+identityDocument.storageKey " +
        "+identityDocument.storagePath " +
        "+certificates.storageKey " +
        "+certificates.storagePath"
    );

    if (!artisan) {
        throw new AppError("Artisan application not found.", 404);
    }

    let document;

    if (documentType === "identity") {
        document = artisan.identityDocument;
    } else if (documentType === "certificate") {
        const index = Number(certificateIndex);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= artisan.certificates.length
        ) {
            throw new AppError("Certificate not found.", 404);
        }

        document = artisan.certificates[index];
    } else {
        throw new AppError("Invalid document type.", 400);
    }

    if (!document?.storageKey) {
        throw new AppError("Document file not found.", 404);
    }

    const accessUrl = await getPrivateDocumentUrl(document.storagePath);

    return {
        accessUrl,
        expiresIn: 300,
        originalName: document.originalName,
        mimeType: document.mimeType,
    };
};


/**
 * Admin reviews an individual document.
 *
 * status: "verified" or "rejected"
 */
const reviewDocument = async (
    artisanId,
    documentType,
    certificateIndex,
    status,
    remarks,
    adminId
) => {
    if (!["verified", "rejected"].includes(status)) {
        throw new AppError(
            "Document status must be verified or rejected.",
            400
        );
    }

    const artisan = await Artisan.findById(artisanId).select(
        "+identityDocument.storageKey " +
        "+identityDocument.storagePath " +
        "+certificates.storageKey " +
        "+certificates.storagePath"
    );

    if (!artisan) {
        throw new AppError("Artisan application not found.", 404);
    }

    if (artisan.verificationStatus !== "pending") {
        throw new AppError(
            "Documents can only be reviewed while the application is pending.",
            400
        );
    }

    let document;

    if (documentType === "identity") {
        document = artisan.identityDocument;
    } else if (documentType === "certificate") {
        const index = Number(certificateIndex);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= artisan.certificates.length
        ) {
            throw new AppError("Certificate not found.", 404);
        }

        document = artisan.certificates[index];
    } else {
        throw new AppError("Invalid document type.", 400);
    }

    if (!document?.storageKey) {
        throw new AppError("Document file not found.", 404);
    }

    document.uploadStatus = status;
    document.remarks = remarks || null;
    document.reviewedBy = adminId;
    document.reviewedAt = new Date();

    await artisan.save();

    return artisan;
};


/**
 * Admin reviews the complete artisan application.
 *
 * Approval is allowed only when:
 * - Identity document is verified.
 * - Every submitted certificate is verified.
 */
const reviewApplication = async (
    artisanId,
    status,
    remarks,
    adminId
) => {
    const allowedStatuses = ["approved", "rejected", "resubmission_required"];

    if (!allowedStatuses.includes(status)) {
        throw new AppError("Invalid application review status.", 400);
    }

    const artisan = await Artisan.findById(artisanId);

    if (!artisan) {
        throw new AppError("Artisan application not found.", 404);
    }

    if (artisan.verificationStatus !== "pending") {
        throw new AppError(
            "Only pending applications can be reviewed.",
            400
        );
    }

    if (status === "approved") {
        if (artisan.identityDocument?.uploadStatus !== "verified") {
            throw new AppError(
                "The identity document must be verified before approving the application.",
                400
            );
        }

        const unverifiedCertificate = artisan.certificates.some(
            (certificate) => certificate.uploadStatus !== "verified"
        );

        if (unverifiedCertificate) {
            throw new AppError(
                "All submitted certificates must be verified before approving the application.",
                400
            );
        }
    }

    artisan.verificationStatus = status;
    artisan.latestAdminRemarks = remarks || null;
    artisan.reviewedBy = adminId;
    artisan.reviewedAt = new Date();

    if (status === "approved") {
        artisan.verifiedAt = new Date();
    } else {
        artisan.verifiedAt = null;
    }

    artisan.applicationHistory.push({
        status,
        remarks: remarks || null,
        changedAt: new Date(),
        changedBy: adminId,
    });

    await artisan.save();

    return artisan;
};


/**
 * Admin action wrappers.
 */
const approveApplication = async (artisanId, remarks, adminId) => {
    return reviewApplication(
        artisanId,
        "approved",
        remarks,
        adminId
    );
};

const rejectApplication = async (artisanId, remarks, adminId) => {
    return reviewApplication(
        artisanId,
        "rejected",
        remarks,
        adminId
    );
};

const requestResubmission = async (artisanId, remarks, adminId) => {
    return reviewApplication(
        artisanId,
        "resubmission_required",
        remarks,
        adminId
    );
};


module.exports = {
    submitApplication,
    getMyApplication,
    getAllApplications,
    getApplicationById,
    getDocumentAccessUrl,
    reviewDocument,
    reviewApplication,
    approveApplication,
    rejectApplication,
    requestResubmission,
};
