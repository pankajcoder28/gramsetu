
const AppError = require("../utils/AppError");

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

const USER_AGENT =
    process.env.NOMINATIM_USER_AGENT ||
    "Gramsetu/1.0 (contact: admin@gramsetu.in)";

/**
 * Convert an address into geographic coordinates.
 *
 * Uses OpenStreetMap Nominatim.
 *
 * Returns:
 * {
 *   latitude,
 *   longitude,
 *   displayName
 * }
 */
class GeocodingService {

    // Convert address object into a searchable string
    formatAddress(address) {
        if (typeof address === "string") {
            return address.trim();
        }

        if (!address || typeof address !== "object") {
            throw new AppError("A valid address is required.", 400);
        }

        return [
            address.village,
            address.gramPanchayat,
            address.block,
            address.district,
            address.state,
            address.pincode,
            address.country || "India"
        ]
            .filter(Boolean)
            .join(", ");
    }

    // Geocode address using Nominatim
    async geocodeAddress(address) {
        const formattedAddress = this.formatAddress(address);

        if (!formattedAddress) {
            throw new AppError("Address cannot be empty.", 400);
        }

        const url = new URL(NOMINATIM_URL);

        url.searchParams.set("q", formattedAddress);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("limit", "1");
        url.searchParams.set("countrycodes", "in");

        try {
            if (typeof fetch !== "function") {
                throw new Error(
                    "Node.js fetch is unavailable. Use Node.js 18 or newer."
                );
            }

            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "User-Agent": USER_AGENT,
                    "Accept": "application/json"
                },
                signal: AbortSignal.timeout(10000)
            });

            if (!response.ok) {
                throw new Error(
                    `Geocoding provider returned HTTP ${response.status}.`
                );
            }

            const results = await response.json();

            if (!Array.isArray(results) || results.length === 0) {
                throw new AppError(
                    "Could not find geographic coordinates for this address.",
                    404
                );
            }

            const result = results[0];

            const latitude = Number(result.lat);
            const longitude = Number(result.lon);

            if (
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180
            ) {
                throw new Error(
                    "Geocoding provider returned invalid coordinates."
                );
            }

            return {
                latitude,
                longitude,
                displayName: result.display_name
            };

        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }

            throw new AppError(
                `Geocoding failed: ${error.message}`,
                502
            );
        }
    }

    // Return GeoJSON-compatible location
    async geocodeToGeoJSON(address) {
        const result = await this.geocodeAddress(address);

        return {
            type: "Point",
            coordinates: [
                result.longitude,
                result.latitude
            ]
        };
    }
}

module.exports = new GeocodingService();
