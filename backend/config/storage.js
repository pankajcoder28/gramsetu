
const ImageKit = require("@imagekit/nodejs");

const getStorageConfig = () => {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

    if (!privateKey || !urlEndpoint) {
        throw new Error(
            "IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT must be configured"
        );
    }

    return {
        privateKey,
        urlEndpoint,
    };
};

let imageKitInstance = null;

const getImageKit = () => {
    if (!imageKitInstance) {
        const { privateKey } = getStorageConfig();

        imageKitInstance = new ImageKit({
            privateKey,
        });
    }

    return imageKitInstance;
};

module.exports = {
    getStorageConfig,
    getImageKit,
};
