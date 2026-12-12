
const multer = require("multer");

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const multerUpload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 6,
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error(
                "Only PDF, JPG, PNG and WEBP files are allowed"
            ));
        }

        cb(null, true);
    },
});

const hasValidSignature = (file) => {
    const buffer = file.buffer;

    if (!buffer || buffer.length < 12) return false;

    if (
        file.mimetype === "application/pdf" &&
        buffer.subarray(0, 5).toString() === "%PDF-"
    ) return true;

    if (
        file.mimetype === "image/jpeg" &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
    ) return true;

    if (
        file.mimetype === "image/png" &&
        buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        )
    ) return true;

    if (
        file.mimetype === "image/webp" &&
        buffer.subarray(0, 4).toString() === "RIFF" &&
        buffer.subarray(8, 12).toString() === "WEBP"
    ) return true;

    return false;
};

const uploadArtisanDocuments = (req, res, next) => {
    multerUpload.fields([
        { name: "identityDocument", maxCount: 1 },
        { name: "certificates", maxCount: 5 },
    ])(req, res, (error) => {
        if (error) return next(error);

        const files = [
            ...(req.files?.identityDocument || []),
            ...(req.files?.certificates || []),
        ];

        for (const file of files) {
            if (!hasValidSignature(file)) {
                return next(new Error(
                    `Invalid file content: ${file.originalname}`
                ));
            }
        }

        next();
    });
};

module.exports = {
    uploadArtisanDocuments,
};
