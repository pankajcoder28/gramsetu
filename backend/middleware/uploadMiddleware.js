
const multer = require("multer");

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const DOCUMENT_TYPES = [
    ...IMAGE_TYPES,
    "application/pdf",
];

const hasValidSignature = (file) => {
    const buffer = file.buffer;

    if (!buffer || buffer.length < 12) {
        return false;
    }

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

    if (
        file.mimetype === "application/pdf" &&
        buffer.subarray(0, 5).toString() === "%PDF-"
    ) return true;

    return false;
};

const createUpload = ({ allowedTypes, maxFiles }) => {
    const upload = multer({
        storage: multer.memoryStorage(),

        limits: {
            fileSize: MAX_FILE_SIZE,
            files: maxFiles,
        },

        fileFilter: (req, file, cb) => {
            if (!allowedTypes.includes(file.mimetype)) {
                return cb(
                    new Error("Unsupported file type")
                );
            }

            cb(null, true);
        },
    });

    return (req, res, next) => {
        upload.array("images", maxFiles)(
            req,
            res,
            (error) => {
                if (error) return next(error);

                for (const file of req.files || []) {
                    if (!hasValidSignature(file)) {
                        return next(
                            new Error(
                                `Invalid file content: ${file.originalname}`
                            )
                        );
                    }
                }

                next();
            }
        );
    };
};

const uploadProductImages = createUpload({
    allowedTypes: IMAGE_TYPES,
    maxFiles: 5,
});

const uploadDocuments = createUpload({
    allowedTypes: DOCUMENT_TYPES,
    maxFiles: 6,
});

module.exports = {
    uploadProductImages,
    uploadDocuments,
};
