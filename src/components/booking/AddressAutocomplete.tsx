import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { MapPin, Navigation, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useMapKitToken } from "@/hooks/useMapKitToken";

interface AddressSuggestion {
  displayLines: string[];
  formattedAddress: string;
  coordinate: {
    latitude: number;
    longitude: number;
  };
  place_id: string;
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect?: (address: string, lat?: number, lng?: number) => void;
  placeholder?: string;
  variant?: "pickup" | "destination" | "stop";
  className?: string;
}

const AddressAutocomplete = ({
  value,
  onChange,
  onSelect,
  placeholder = "Enter address",
  variant = "destination",
  className,
}: AddressAutocompleteProps) => {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();
  const { data: mapkitToken } = useMapKitToken();
  const { i18n } = useTranslation();

  // Sync external value changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchAddresses = useCallback(async (query: string) => {
    if (query.length < 3 || !mapkitToken) {
      setSuggestions([]);
      setIsTyping(false);
      return;
    }

    setIsLoading(true);
    try {
      // Load Apple MapKit JS dynamically
      if (!(window as any).mapkit) {
        const script = document.createElement("script");
        script.src = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js";
        script.async = true;
        script.onload = () => {
          initMapAndSearch();
        };
        document.head.appendChild(script);
      } else {
        initMapAndSearch();
      }

      function initMapAndSearch() {
         const mapkit = (window as any).mapkit;
         const currentLanguage = i18n.language || "nl";
         
         // Initialize mapkit only once
         if (!(window as any).__mapkitInitialized) {
           mapkit.init({
             authorizationCallback: (done: (token: string) => void) => {
               done(mapkitToken!);
             },
             language: currentLanguage,
           });
           (window as any).__mapkitInitialized = true;
         }

         // Perform search
         try {
           const search = new mapkit.Search({
             language: currentLanguage,
           });
           search.autocomplete(query, (error: any, data: any) => {
            if (error) {
              console.error("MapKit search error:", error);
              setSuggestions([]);
              setIsLoading(false);
              setIsTyping(false);
              return;
            }
            
            const results = data?.results || [];
            const mapped = results.map((result: any) => ({
              displayLines: result.displayLines || [result.completionUrl || result.displayLines?.[0] || ""],
              formattedAddress: result.displayLines?.[0] || result.completionUrl || "",
              coordinate: result.coordinate || { latitude: 0, longitude: 0 },
              place_id: Math.random().toString(),
            }));

            setSuggestions(mapped);
            setShowSuggestions(mapped.length > 0);
            setIsLoading(false);
            setIsTyping(false);
          }, {
            limitToCountries: "BE,NL,DE,FR,LU,GB",
            language: currentLanguage,
          });
        } catch (error) {
          console.error("Address search error:", error);
          setSuggestions([]);
          setIsLoading(false);
          setIsTyping(false);
        }
      }
    } catch (error) {
      console.error("Address search error:", error);
      setSuggestions([]);
      setIsLoading(false);
      setIsTyping(false);
    }
  }, [mapkitToken]);


  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    onChange(newValue);
    setIsTyping(true);

    // Debounce the API call
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      searchAddresses(newValue);
    }, 400);
  }, [onChange, searchAddresses]);

  const handleSelectSuggestion = useCallback((suggestion: AddressSuggestion) => {
    const formattedAddress = suggestion.formattedAddress;
    setInputValue(formattedAddress);
    onChange(formattedAddress);
    onSelect?.(
      formattedAddress,
      suggestion.coordinate.latitude,
      suggestion.coordinate.longitude
    );
    setSuggestions([]);
    setShowSuggestions(false);
  }, [onChange, onSelect]);

  const formatAddress = (address: string | string[]): string => {
    // If it's an array (displayLines), join them
    if (Array.isArray(address)) {
      return address.filter(Boolean).join(", ");
    }
    // If it's a string, return as is
    return address;
  };

  const getIcon = () => {
    if (isLoading || isTyping) return <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />;
    if (variant === "pickup") return <MapPin className="w-4 h-4 text-success" />;
    if (variant === "destination") return <Navigation className="w-4 h-4 text-primary" />;
    return <MapPin className="w-4 h-4 text-muted-foreground" />;
  };

  // Memoize suggestions list to prevent unnecessary re-renders
  const suggestionsList = useMemo(() => {
    if (!showSuggestions || suggestions.length === 0) return null;
    
    return (
      <div className="absolute z-50 w-full mt-1 bg-background border border-border rounded-lg shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.place_id}
            type="button"
            className="w-full px-3 py-2.5 text-left text-sm hover:bg-secondary transition-colors flex items-start gap-2 border-b border-border last:border-0"
            onClick={() => handleSelectSuggestion(suggestion)}
          >
            <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
            <span className="text-foreground line-clamp-2">
              {formatAddress(suggestion.displayLines)}
            </span>
          </button>
        ))}
      </div>
    );
  }, [showSuggestions, suggestions, handleSelectSuggestion]);

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10">
          {getIcon()}
        </div>
        <Input
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          placeholder={placeholder}
          className="pl-10 transition-all duration-200"
        />
      </div>

      {/* Suggestions dropdown */}
      {suggestionsList}
    </div>
  );
};

export default AddressAutocomplete;
