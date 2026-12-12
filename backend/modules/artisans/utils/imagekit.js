const crypto = require("crypto");

let imagekitClient;
let imagekitModule;

const getImageKitClient = async () => {
    if (imagekitClient) return imagekitClient;

    if (!process.env.IMAGEKIT_PRIVATE_KEY) {
        throw new Error("IMAGEKIT_PRIVATE_KEY is not configured.");
    }

    if (!process.env.IMAGEKIT_URL_ENDPOINT) {
        throw new Error("IMAGEKIT_URL_ENDPOINT is not configured.");
    }

    imagekitModule = await import("@imagekit/nodejs");

    const ImageKit = imagekitModule.default;

    imagekitClient = new ImageKit({
        privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    });

    return imagekitClient;
};

const uploadPrivateDocument = async (file, folder) => {
    if (!file?.buffer) {
        throw new Error("Invalid document supplied for upload.");
    }

    const client = await getImageKitClient();

    const extension = file.originalname.split(".").pop().toLowerCase();
    const fileName = `${crypto.randomUUID()}.${extension}`;

    const uploadedFile = await client.files.upload({
        file: await imagekitModule.toFile(file.buffer, fileName),
        fileName,
        folder,
        isPrivateFile: true,
        useUniqueFileName: true,
    });

    return {
        fileId: uploadedFile.fileId,
        filePath: uploadedFile.filePath,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
    };
};

const getPrivateDocumentUrl = async (filePath) => {
    if (!filePath) {
        throw new Error("Document path is required.");
    }

    const client = await getImageKitClient();

    return client.helper.buildSrc({
        urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
        src: filePath,
        signed: true,
        expiresIn: 300,
    });
};

const deletePrivateDocument = async (fileId) => {
    if (!fileId) return;

    const client = await getImageKitClient();

    await client.files.delete(fileId);
};

module.exports = {
    uploadPrivateDocument,
    getPrivateDocumentUrl,
    deletePrivateDocument,
};