
const validateCoordinates = (longitude, latitude) => {
    if (
        typeof longitude !== "number" ||
        typeof latitude !== "number" ||
        !Number.isFinite(longitude) ||
        !Number.isFinite(latitude)
    ) {
        return false;
    }

    return (
        longitude >= -180 &&
        longitude <= 180 &&
        latitude >= -90 &&
        latitude <= 90
    );
};

const validateSHGLocation = (location) => {
    if (location === undefined || location === null) {
        return true;
    }

    if (
        typeof location !== "object" ||
        Array.isArray(location)
    ) {
        return false;
    }

    return validateCoordinates(
        location.longitude,
        location.latitude
    );
};

const convertToGeoJSON = (location) => {
    if (!validateSHGLocation(location)) {
        throw new Error("Invalid SHG longitude or latitude.");
    }

    if (!location) return undefined;

    return {
        type: "Point",
        coordinates: [
            location.longitude,
            location.latitude
        ]
    };
};

module.exports = {
    validateCoordinates,
    validateSHGLocation,
    convertToGeoJSON
};
