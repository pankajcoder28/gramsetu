
const { getImageKit, getStorageConfig } = require("../../config/storage");

const uploadFile = async (file, folder) => {
    if (!file || !file.buffer) {
        throw new Error("A valid file is required");
    }

    if (!folder) {
        throw new Error("Storage folder is required");
    }

    const imageKit = getImageKit();
    const { urlEndpoint } = getStorageConfig();

    const result = await imageKit.files.upload({
        file: file.buffer.toString("base64"),
        fileName: `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
        folder,
        useUniqueFileName: true,
    });

    return {
        fileId: result.fileId,
        url: result.url,
        name: result.name,
        filePath: result.filePath,
        mimeType: file.mimetype,
        size: file.size,
        originalName: file.originalname,
    };
};

const deleteFile = async (fileId) => {
    if (!fileId) {
        throw new Error("ImageKit file ID is required");
    }

    const imageKit = getImageKit();

    return imageKit.files.delete(fileId);
};

module.exports = {
    uploadFile,
    deleteFile,
};
