import { useEffect, useRef, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  return null;
}

function MapRecenter({ latitude, longitude, recenterToken }) {
  const map = useMap();
  const previousToken = useRef(recenterToken);

  useEffect(() => {
    if (
      recenterToken !== previousToken.current &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      map.flyTo([latitude, longitude], Math.max(map.getZoom(), 14));
    }

    previousToken.current = recenterToken;
  }, [latitude, longitude, map, recenterToken]);

  return null;
}

function OpenStreetMapPicker({ latitude, longitude, onSelect }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [recenterToken, setRecenterToken] = useState(0);
  const lastSearchAt = useRef(0);
  const activeRequest = useRef(null);

  useEffect(
    () => () => {
      activeRequest.current?.abort();
      activeRequest.current = null;
    },
    [],
  );

  const searchPlaces = async () => {
    const searchTerm = query.trim();
    if (!searchTerm) {
      setSearchError("Enter a place name or address to search.");
      setResults([]);
      return;
    }

    if (Date.now() - lastSearchAt.current < 1000) {
      setSearchError("Please wait a moment before searching again.");
      return;
    }

    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    lastSearchAt.current = Date.now();
    setIsSearching(true);
    setSearchError("");
    setResults([]);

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
        setSearchError("No matching places found. Try a nearby town or address.");
      } else {
        setResults(places);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;

      setSearchError(
        error instanceof Error
          ? error.message
          : "Unable to search places. You can select a location on the map.",
      );
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setIsSearching(false);
      }
    }
  };

  const selectPlace = (place) => {
    const selectedLatitude = Number(place.lat);
    const selectedLongitude = Number(place.lon);

    if (
      !Number.isFinite(selectedLatitude) ||
      !Number.isFinite(selectedLongitude) ||
      selectedLatitude < -90 ||
      selectedLatitude > 90 ||
      selectedLongitude < -180 ||
      selectedLongitude > 180
    ) {
      setSearchError("The selected place has invalid coordinates.");
      return;
    }

    onSelect({
      latitude: selectedLatitude,
      longitude: selectedLongitude,
    });
    setQuery(place.display_name);
    setResults([]);
    setSearchError("");
    setRecenterToken((token) => token + 1);
  };

  const hasSelection =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;
  const selectedPosition = hasSelection ? [latitude, longitude] : null;
  const initialPosition = selectedPosition || [20.2961, 85.8245];

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="place-search"
          className="mb-2 block text-sm font-medium"
        >
          Search for a place
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="place-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                searchPlaces();
              }
            }}
            placeholder="Search a village, town, or address"
            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#347548] focus:ring-2 focus:ring-[#347548]/10"
          />
          <button
            type="button"
            onClick={searchPlaces}
            disabled={isSearching}
            className="rounded-xl bg-[#1d563b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#16452f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSearching ? "Searching..." : "Search"}
          </button>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Search text is sent to OpenStreetMap Nominatim to find matching places.
        </p>
        {searchError && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {searchError}
          </p>
        )}
        {results.length > 0 && (
          <ul
            aria-label="Place search results"
            className="mt-2 max-h-52 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 bg-white"
          >
            {results.map((place) => (
              <li key={place.place_id}>
                <button
                  type="button"
                  onClick={() => selectPlace(place)}
                  className="w-full px-4 py-3 text-left text-sm text-gray-700 transition hover:bg-[#edf3e9] hover:text-[#1d563b]"
                >
                  {place.display_name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-xs text-gray-500">
        Or click directly on the map to place the marker.
      </p>
      <div className="overflow-hidden rounded-xl border border-gray-200">
        <MapContainer
          center={initialPosition}
          zoom={selectedPosition ? 14 : 7}
          scrollWheelZoom
          className="h-72 w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <MapClickHandler onSelect={onSelect} />
          <MapRecenter
            latitude={latitude}
            longitude={longitude}
            recenterToken={recenterToken}
          />
          {selectedPosition && (
            <CircleMarker
              center={selectedPosition}
              radius={8}
              pathOptions={{
                color: "#ffffff",
                weight: 3,
                fillColor: "#1d563b",
                fillOpacity: 1,
              }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
}

export default OpenStreetMapPicker;
