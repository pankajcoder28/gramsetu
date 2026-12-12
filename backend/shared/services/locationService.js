
const AppError = require("../utils/AppError");

class LocationService {

    // Validate longitude and latitude
    validateCoordinates(longitude, latitude) {
        return (
            typeof longitude === "number" &&
            typeof latitude === "number" &&
            Number.isFinite(longitude) &&
            Number.isFinite(latitude) &&
            longitude >= -180 &&
            longitude <= 180 &&
            latitude >= -90 &&
            latitude <= 90
        );
    }

    // Validate a location object
    validateLocation(location) {
        if (!location) {
            return false;
        }

        return this.validateCoordinates(
            location.longitude,
            location.latitude
        );
    }

    // Convert coordinates into GeoJSON
    toGeoJSON(longitude, latitude) {
        if (!this.validateCoordinates(longitude, latitude)) {
            throw new AppError(
                "Invalid longitude or latitude.",
                400
            );
        }

        return {
            type: "Point",
            coordinates: [
                longitude,
                latitude
            ]
        };
    }

    // Convert GeoJSON into readable coordinates
    fromGeoJSON(location) {
        if (
            !location ||
            location.type !== "Point" ||
            !Array.isArray(location.coordinates) ||
            location.coordinates.length !== 2
        ) {
            throw new AppError(
                "Invalid GeoJSON location.",
                400
            );
        }

        const [longitude, latitude] = location.coordinates;

        if (!this.validateCoordinates(longitude, latitude)) {
            throw new AppError(
                "Invalid GeoJSON coordinates.",
                400
            );
        }

        return {
            longitude,
            latitude
        };
    }

    // Calculate distance using the Haversine formula
    calculateDistanceKm(
        latitude1,
        longitude1,
        latitude2,
        longitude2
    ) {
        if (
            !this.validateCoordinates(longitude1, latitude1) ||
            !this.validateCoordinates(longitude2, latitude2)
        ) {
            throw new AppError(
                "Invalid coordinates supplied for distance calculation.",
                400
            );
        }

        const EARTH_RADIUS_KM = 6371;

        const toRadians = (degrees) =>
            degrees * (Math.PI / 180);

        const latDifference = toRadians(
            latitude2 - latitude1
        );

        const lonDifference = toRadians(
            longitude2 - longitude1
        );

        const a =
            Math.sin(latDifference / 2) ** 2 +
            Math.cos(toRadians(latitude1)) *
            Math.cos(toRadians(latitude2)) *
            Math.sin(lonDifference / 2) ** 2;

        const c = 2 * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        );

        return EARTH_RADIUS_KM * c;
    }

    // Find nearby documents using MongoDB geospatial queries
    async findNearby(
        Model,
        longitude,
        latitude,
        radiusKm = 50,
        options = {}
    ) {
        if (!Model || typeof Model.find !== "function") {
            throw new AppError(
                "A valid Mongoose model is required.",
                400
            );
        }

        if (!this.validateCoordinates(longitude, latitude)) {
            throw new AppError(
                "Invalid search coordinates.",
                400
            );
        }

        if (
            typeof radiusKm !== "number" ||
            !Number.isFinite(radiusKm) ||
            radiusKm <= 0
        ) {
            throw new AppError(
                "Search radius must be a positive number.",
                400
            );
        }

        const maxResults = options.limit || 20;

        if (
            !Number.isInteger(maxResults) ||
            maxResults < 1 ||
            maxResults > 100
        ) {
            throw new AppError(
                "Result limit must be between 1 and 100.",
                400
            );
        }

        const locationField = options.locationField || "location";

        const filter = {
            [locationField]: {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [
                            longitude,
                            latitude
                        ]
                    },
                    $maxDistance: radiusKm * 1000
                }
            }
        };

        // Optional additional filters
        if (options.filter && typeof options.filter === "object") {
            Object.assign(filter, options.filter);
        }

        return Model.find(filter).limit(maxResults);
    }

    // Find nearby SHGs
    async findNearbySHGs(
        SHG,
        longitude,
        latitude,
        radiusKm = 50,
        options = {}
    ) {
        return this.findNearby(
            SHG,
            longitude,
            latitude,
            radiusKm,
            {
                ...options,
                filter: {
                    isActive: true,
                    ...(options.filter || {})
                }
            }
        );
    }

    // Find nearby warehouses
    async findNearbyWarehouses(
        Warehouse,
        longitude,
        latitude,
        radiusKm = 50,
        options = {}
    ) {
        return this.findNearby(
            Warehouse,
            longitude,
            latitude,
            radiusKm,
            {
                ...options,
                filter: {
                    isActive: true,
                    ...(options.filter || {})
                }
            }
        );
    }
}

module.exports = new LocationService();
