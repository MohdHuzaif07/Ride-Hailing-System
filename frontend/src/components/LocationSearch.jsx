import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2, X, Building2, Utensils, Hospital, ShoppingBag } from 'lucide-react';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';

// Category icon hints based on type/category from Nominatim
function getResultIcon(result) {
  const type = (result.type || '').toLowerCase();
  const cls = (result.class || '').toLowerCase();
  if (cls === 'amenity' && ['restaurant','cafe','fast_food','food_court','bar'].includes(type)) return '🍽️';
  if (cls === 'amenity' && ['hospital','clinic','pharmacy','doctors'].includes(type)) return '🏥';
  if (cls === 'shop' || ['mall','supermarket','marketplace'].includes(type)) return '🛒';
  if (cls === 'amenity' && ['school','college','university'].includes(type)) return '🎓';
  if (cls === 'tourism' || ['hotel','motel','hostel','guest_house'].includes(type)) return '🏨';
  if (cls === 'amenity' && ['bank','atm'].includes(type)) return '🏦';
  if (cls === 'amenity' && ['fuel','parking'].includes(type)) return '⛽';
  if (cls === 'railway' || cls === 'highway' || type === 'bus_stop') return '🚉';
  if (cls === 'aeroway') return '✈️';
  if (cls === 'place') return '📍';
  return '📌';
}

// Reverse geocode lat/lng → best short address
export async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `${NOMINATIM_URL}/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1&zoom=17`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();

    // Build a nice short address: NAME, Road, Area, City
    const a = data.address || {};
    const parts = [
      data.name,
      a.road || a.pedestrian || a.footway,
      a.suburb || a.neighbourhood || a.quarter,
      a.city || a.town || a.village || a.county,
      a.state,
    ].filter(Boolean);

    return parts.length ? parts.join(', ') : data.display_name;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

/**
 * LocationSearch — powered by Nominatim + OpenStreetMap
 *
 * Props:
 *   label, placeholder, value, onChange, onClear, icon, iconColor, disabled, id
 *   mapCenter: { lat, lng }  ← used to bias search results to nearby area
 */
export default function LocationSearch({
  label,
  placeholder = 'Search location...',
  value,
  onChange,
  onClear,
  icon,
  iconColor = 'text-blue-400',
  disabled = false,
  id = 'location-search',
  mapCenter = null, // bias search results toward this area
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced search
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        // Build viewbox from mapCenter for bias (±0.15° ≈ ~15 km box)
        let viewboxParam = '';
        if (mapCenter?.lat && mapCenter?.lng) {
          const d = 0.15;
          const minLon = mapCenter.lng - d;
          const maxLon = mapCenter.lng + d;
          const minLat = mapCenter.lat - d;
          const maxLat = mapCenter.lat + d;
          viewboxParam = `&viewbox=${minLon},${maxLat},${maxLon},${minLat}&bounded=0`;
        }

        const url =
          `${NOMINATIM_URL}/search` +
          `?q=${encodeURIComponent(query)}` +
          `&format=json` +
          `&limit=8` +
          `&addressdetails=1` +
          `&extratags=1` +
          `&namedetails=1` +
          viewboxParam;

        const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
        const data = await res.json();
        setResults(data);
        setShowResults(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(debounceRef.current);
  }, [query, mapCenter]);

  const handleSelect = (result) => {
    // Build a clean short label for the selected location
    const a = result.address || {};
    const nameParts = [
      result.namedetails?.name,
      a.road || a.pedestrian,
      a.suburb || a.neighbourhood,
      a.city || a.town || a.village,
    ].filter(Boolean);
    const shortAddress = nameParts.length ? nameParts.join(', ') : result.display_name;

    onChange({
      address: shortAddress,
      fullAddress: result.display_name,
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
    });
    setQuery('');
    setResults([]);
    setShowResults(false);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowResults(false);
    onClear?.();
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={id} className="block text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}

      {/* Confirmed location display */}
      {value?.address && !disabled ? (
        <div className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl px-3.5 py-3">
          <div className={`mt-0.5 flex-shrink-0 ${iconColor}`}>
            {icon || <MapPin className="w-4 h-4" />}
          </div>
          <p className="text-slate-200 text-sm flex-1 leading-snug">{value.address}</p>
          <button
            type="button"
            onClick={handleClear}
            className="flex-shrink-0 text-slate-500 hover:text-red-400 transition-colors mt-0.5"
            aria-label="Clear location"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          <div className="relative">
            <div className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${iconColor}`}>
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : (icon || <Search className="w-4 h-4" />)}
            </div>
            <input
              id={id}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              disabled={disabled}
              autoComplete="off"
              className={`input-field pl-10 pr-10 ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
              onFocus={() => results.length > 0 && setShowResults(true)}
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); setResults([]); setShowResults(false); }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick hint chips */}
          {!query && !disabled && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {['Hospital', 'Restaurant', 'Mall', 'Airport', 'Station'].map((hint) => (
                <button
                  key={hint}
                  type="button"
                  onClick={() => setQuery(hint + ' ')}
                  className="px-2.5 py-1 rounded-full bg-white/5 border border-white/8 text-slate-400 text-xs hover:bg-white/10 hover:text-slate-200 transition-all"
                >
                  {hint}
                </button>
              ))}
            </div>
          )}

          {/* Dropdown results */}
          {showResults && results.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-[2000] mt-1.5 glass-card border border-white/10 rounded-xl overflow-hidden shadow-2xl max-h-72 overflow-y-auto">
              {results.map((r, i) => {
                const icon = getResultIcon(r);
                const name = r.namedetails?.name || r.display_name.split(',')[0];
                const a = r.address || {};
                const sub = [a.road || a.pedestrian, a.suburb || a.neighbourhood, a.city || a.town || a.village]
                  .filter(Boolean).join(', ');

                return (
                  <button
                    key={r.place_id || i}
                    type="button"
                    onClick={() => handleSelect(r)}
                    className="w-full flex items-start gap-3 px-4 py-3 hover:bg-white/8 transition-colors text-left border-b border-white/5 last:border-0"
                  >
                    <span className="text-lg flex-shrink-0 leading-none mt-0.5">{icon}</span>
                    <div className="min-w-0">
                      <p className="text-slate-200 text-sm font-medium truncate">{name}</p>
                      {sub && <p className="text-slate-500 text-xs truncate mt-0.5">{sub}</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* No results */}
          {showResults && results.length === 0 && !searching && query.trim().length >= 2 && (
            <div className="absolute top-full left-0 right-0 z-[2000] mt-1.5 glass-card border border-white/10 rounded-xl px-4 py-3 shadow-2xl">
              <p className="text-slate-500 text-sm">No results found. Try adding your city name.</p>
              <p className="text-slate-600 text-xs mt-1">e.g. "Apollo Hospital Bangalore"</p>
            </div>
          )}
        </>
      )}

      {/* Tap map hint */}
      {!value?.address && !disabled && (
        <p className="text-slate-600 text-xs mt-1.5 ml-0.5">or tap on the map to pin a location</p>
      )}
    </div>
  );
}
