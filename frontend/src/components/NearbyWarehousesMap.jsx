import { useEffect, useRef, useState } from "react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { MapPin, Search, Warehouse } from "lucide-react";
import "leaflet/dist/leaflet.css";
import { getAuthToken } from "../auth/user/authService";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const SEARCH_RADIUS_KM = 20;
const SEARCH_RADIUS_METERS = SEARCH_RADIUS_KM * 1000;
const DEFAULT_CENTER = [20.2961, 85.8245];

function MapFocus({ latitude, longitude }) {
  const map = useMap();

  useEffect(() => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    const center = map.options.crs.project(L.latLng(latitude, longitude));
    const bounds = L.latLngBounds(
      map.options.crs.unproject(
        L.point(
          center.x - SEARCH_RADIUS_METERS,
          center.y - SEARCH_RADIUS_METERS,
        ),
      ),
      map.options.crs.unproject(
        L.point(
          center.x + SEARCH_RADIUS_METERS,
          center.y + SEARCH_RADIUS_METERS,
        ),
      ),
    );
    map.fitBounds(bounds, { padding: [20, 20], maxZoom: 12 });
  }, [latitude, longitude, map]);

  return null;
}

function getWarehousePosition(warehouse) {
  const coordinates = warehouse.location?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return null;

  const [longitude, latitude] = coordinates;
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  ) {
    return null;
  }

  return [latitude, longitude];
}

function NearbyWarehousesMap() {
  const [query, setQuery] = useState("");
  const [placeResults, setPlaceResults] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  const [placeSearchError, setPlaceSearchError] = useState("");
  const [warehouseError, setWarehouseError] = useState("");
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(false);
  const placeRequest = useRef(null);
  const warehouseRequest = useRef(null);
  const lastPlaceSearchAt = useRef(0);

  useEffect(
    () => () => {
      placeRequest.current?.abort();
      warehouseRequest.current?.abort();
    },
    [],
  );

  const searchPlaces = async () => {
    const searchTerm = query.trim();
    if (!searchTerm) {
      setPlaceSearchError("Enter a village, town, or address to search.");
      setPlaceResults([]);
      return;
    }

    if (Date.now() - lastPlaceSearchAt.current < 1000) {
      setPlaceSearchError("Please wait a moment before searching again.");
      return;
    }

    placeRequest.current?.abort();
    const controller = new AbortController();
    placeRequest.current = controller;
    lastPlaceSearchAt.current = Date.now();
    setIsSearchingPlaces(true);
    setPlaceSearchError("");
    setPlaceResults([]);

    const searchUrl = new URL(NOMINATIM_SEARCH_URL);
    searchUrl.searchParams.set("format", "jsonv2");
    searchUrl.searchParams.set("q", searchTerm);
    searchUrl.searchParams.set("countrycodes", "in");
    searchUrl.searchParams.set("limit", "5");

    try {
      const response = await fetch(searchUrl, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Place search failed (${response.status}).`);
      }

      const places = await response.json();
      if (!Array.isArray(places)) {
        throw new Error("The place search returned an invalid response.");
      }

      if (places.length === 0) {
        setPlaceSearchError("No matching places found. Try a nearby town.");
      } else {
        setPlaceResults(places);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setPlaceSearchError(
        error instanceof Error ? error.message : "Unable to search places.",
      );
    } finally {
      if (placeRequest.current === controller) {
        placeRequest.current = null;
        setIsSearchingPlaces(false);
      }
    }
  };

  const findWarehouses = async (place) => {
    const latitude = Number(place.lat);
    const longitude = Number(place.lon);
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setPlaceSearchError("The selected place has invalid coordinates.");
      return;
    }

    placeRequest.current?.abort();
    placeRequest.current = null;
    setIsSearchingPlaces(false);
    warehouseRequest.current?.abort();
    warehouseRequest.current = null;
    setIsLoadingWarehouses(false);
    setQuery(place.display_name);
    setSelectedPlace({
      name: place.display_name,
      latitude,
      longitude,
    });
    setPlaceResults([]);
    setPlaceSearchError("");
    setWarehouseError("");
    setWarehouses([]);

    const token = getAuthToken();
    if (!token) {
      setWarehouseError("Your session has expired. Please sign in again.");
      return;
    }

    warehouseRequest.current?.abort();
    const controller = new AbortController();
    warehouseRequest.current = controller;
    setIsLoadingWarehouses(true);

    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
    });

    try {
      const response = await fetch(
        `${API_BASE_URL}/warehouses/nearby?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        },
      );
      const result = await response.json().catch(() => null);
      if (
        !response.ok ||
        !result?.success ||
        !Array.isArray(result.data?.warehouses)
      ) {
        throw new Error(
          result?.message || `Warehouse search failed (${response.status}).`,
        );
      }

      setWarehouses(result.data.warehouses);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setWarehouseError(
        error instanceof TypeError
          ? "Unable to reach the warehouse service."
          : error instanceof Error
            ? error.message
            : "Unable to find nearby warehouses.",
      );
    } finally {
      if (warehouseRequest.current === controller) {
        warehouseRequest.current = null;
        setIsLoadingWarehouses(false);
      }
    }
  };

  const selectedPosition = selectedPlace
    ? [selectedPlace.latitude, selectedPlace.longitude]
    : null;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-[#e4e8df] bg-white p-4 shadow-sm sm:p-5">
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            searchPlaces();
          }}
        >
          <label className="min-w-0 flex-1">
            <span className="mb-2 block text-sm font-semibold text-[#183b2b]">
              Search for a place
            </span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                placeRequest.current?.abort();
                placeRequest.current = null;
                warehouseRequest.current?.abort();
                warehouseRequest.current = null;
                setIsSearchingPlaces(false);
                setIsLoadingWarehouses(false);
                setQuery(event.target.value);
                setPlaceSearchError("");
                setWarehouseError("");
                setSelectedPlace(null);
                setWarehouses([]);
              }}
              placeholder="Enter a village, town, or address"
              className="w-full rounded-xl border border-[#dfe5dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/15"
            />
          </label>
          <button
            type="submit"
            disabled={isSearchingPlaces}
            className="inline-flex items-end justify-center gap-2 rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60 sm:mb-0.5"
          >
            <Search size={17} />
            {isSearchingPlaces ? "Searching…" : "Search place"}
          </button>
        </form>
        <p className="mt-2 text-xs text-gray-500">
          Place names are searched with OpenStreetMap. Choose a result to see
          approved warehouses within 20 km.
        </p>
        {placeSearchError && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {placeSearchError}
          </p>
        )}
        {placeResults.length > 0 && (
          <ul
            aria-label="Place search results"
            className="mt-3 max-h-60 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 bg-white"
          >
            {placeResults.map((place) => (
              <li key={place.place_id}>
                <button
                  type="button"
                  onClick={() => findWarehouses(place)}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left text-sm text-gray-700 transition hover:bg-[#edf3e9] hover:text-[#1d563b]"
                >
                  <MapPin size={16} className="mt-0.5 shrink-0" />
                  <span>{place.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="overflow-hidden rounded-2xl border border-[#e4e8df] bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-[#edf0eb] px-4 py-3">
            <div>
              <h2 className="font-bold text-[#183b2b]">Warehouse map</h2>
              <p className="mt-0.5 text-xs text-gray-500">
                {selectedPlace
                  ? `20 km search radius · ${selectedPlace.name}`
                  : "Search a place to view nearby warehouses"}
              </p>
            </div>
            <span className="rounded-full bg-[#edf3e9] px-3 py-1 text-xs font-semibold text-[#1d563b]">
              20 km radius
            </span>
          </div>
          <MapContainer
            center={selectedPosition || DEFAULT_CENTER}
            zoom={selectedPosition ? 10 : 6}
            scrollWheelZoom
            className="h-[420px] w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />
            {selectedPlace && (
              <>
                <MapFocus
                  latitude={selectedPlace.latitude}
                  longitude={selectedPlace.longitude}
                />
                <Circle
                  center={selectedPosition}
                  radius={SEARCH_RADIUS_METERS}
                  pathOptions={{
                    color: "#347548",
                    weight: 2,
                    fillColor: "#347548",
                    fillOpacity: 0.08,
                  }}
                />
                <CircleMarker
                  center={selectedPosition}
                  radius={8}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 3,
                    fillColor: "#2563eb",
                    fillOpacity: 1,
                  }}
                >
                  <Popup>Search location</Popup>
                </CircleMarker>
              </>
            )}
            {warehouses.map((warehouse) => {
              const position = getWarehousePosition(warehouse);
              if (!position) return null;

              return (
                <CircleMarker
                  key={warehouse._id}
                  center={position}
                  radius={7}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 2,
                    fillColor: "#1d563b",
                    fillOpacity: 1,
                  }}
                >
                  <Popup>
                    <strong>{warehouse.warehouseName}</strong>
                    <br />
                    {warehouse.distanceKm} km away
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#e4e8df] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#edf0eb] px-4 py-3">
            <div>
              <h2 className="font-bold text-[#183b2b]">Nearby warehouses</h2>
              <p className="mt-0.5 text-xs text-gray-500">
                {warehouses.length} found within 20 km
              </p>
            </div>
            <Warehouse size={19} className="text-[#347548]" />
          </div>
          {warehouseError && (
            <p role="alert" className="m-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
              {warehouseError}
            </p>
          )}
          <div className="max-h-[420px] space-y-3 overflow-y-auto p-4">
            {isLoadingWarehouses ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Searching nearby warehouses…
              </div>
            ) : warehouses.length ? (
              warehouses.map((warehouse) => (
                <article
                  key={warehouse._id}
                  className="rounded-xl border border-[#e8ece5] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-[#183b2b]">
                        {warehouse.warehouseName}
                      </h3>
                      <p className="mt-1 text-xs capitalize text-gray-500">
                        {warehouse.warehouseType.replace(/_/g, " ")}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#edf3e9] px-2.5 py-1 text-xs font-bold text-[#1d563b]">
                      {warehouse.distanceKm} km
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-5 text-gray-600">
                    {[
                      warehouse.formattedAddress || warehouse.address,
                      warehouse.village,
                      warehouse.block,
                      warehouse.district,
                      warehouse.state,
                      warehouse.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p className="mt-3 text-xs font-medium text-gray-500">
                    Available capacity:{" "}
                    {Number(warehouse.availableCapacity).toLocaleString("en-IN")}{" "}
                    {warehouse.capacityUnit}
                  </p>
                </article>
              ))
            ) : selectedPlace && !warehouseError ? (
              <div className="py-12 text-center">
                <Warehouse size={28} className="mx-auto text-[#8ca38d]" />
                <p className="mt-3 font-semibold text-[#183b2b]">
                  No approved warehouses found
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Try searching for a nearby town or village.
                </p>
              </div>
            ) : (
              <div className="py-12 text-center">
                <MapPin size={28} className="mx-auto text-[#8ca38d]" />
                <p className="mt-3 font-semibold text-[#183b2b]">
                  Choose a search location
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Nearby approved warehouses will appear here.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}

export default NearbyWarehousesMap;
