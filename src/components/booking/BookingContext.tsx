import { createContext, useContext, useState, ReactNode, useCallback, useMemo } from "react";
import { ZoneCalculationResult } from "@/lib/zoneCalculations";

export type BookingMode = "route" | "hourly";
export type PaymentMethodType = "wallet" | "stripe" | "cash" | "invoice" | null;

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Stop {
  id: string;
  address: string;
  lat?: number;
  lng?: number;
}

export interface BookingState {
  // Mode
  mode: BookingMode;
  currentStep: 1 | 2 | 3;
  
  // Step 1: Route & Time
  pickupAddress: string;
  pickupCoords: Coordinates | null;
  destinationAddress: string;
  destinationCoords: Coordinates | null;
  stops: Stop[];
  date: Date | undefined;
  time: string;
  hourlyDuration: number;
  passengers: number;
  
  // Flight tracking (for airport transfers)
  flightNumber: string;
  flightInfo: FlightInfo | null;
  
  // Route calculation results
  routeDistance: number | null;
  routeDuration: number | null;
  isRouteEstimate: boolean;
  
  // Step 2: Vehicle
  selectedVehicleId: string | null;
  calculatedPrice: number | null;
  originalPrice: number | null;
  firstRideDiscount: number | null;
  isFirstRide: boolean;
  
  // Zone info (for zone-based pricing)
  zoneInfo: ZoneCalculationResult | null;
  
  // Step 3: Payment
  customerEmail: string;
  customerPhone: string;
  selectedPaymentMethod: PaymentMethodType;
  walletAmountToUse: number;
  savedCardId: string | null;
}

export interface FlightInfo {
  flight_number: string;
  flight_status: string;
  airline: string;
  arrival: {
    airport: string;
    iata: string;
    scheduled: string | null;
    estimated: string | null;
    delay_minutes: number | null;
  };
  is_delayed: boolean;
  delay_minutes: number;
}

interface BookingContextType extends BookingState {
  setMode: (mode: BookingMode) => void;
  setCurrentStep: (step: 1 | 2 | 3) => void;
  setPickupAddress: (address: string) => void;
  setPickupCoords: (coords: Coordinates | null) => void;
  setDestinationAddress: (address: string) => void;
  setDestinationCoords: (coords: Coordinates | null) => void;
  addStop: () => void;
  updateStop: (id: string, address: string, lat?: number, lng?: number) => void;
  removeStop: (id: string) => void;
  setDate: (date: Date | undefined) => void;
  setTime: (time: string) => void;
  setHourlyDuration: (hours: number) => void;
  setPassengers: (count: number) => void;
  setRouteCalculation: (distance: number, duration: number, isEstimate: boolean) => void;
  setFlightNumber: (flightNumber: string) => void;
  setFlightInfo: (info: FlightInfo | null) => void;
  setSelectedVehicleId: (id: string | null) => void;
  setCalculatedPrice: (price: number | null) => void;
  setFirstRideDiscount: (originalPrice: number | null, discount: number | null, isFirstRide: boolean) => void;
  setZoneInfo: (info: ZoneCalculationResult | null) => void;
  setCustomerEmail: (email: string) => void;
  setCustomerPhone: (phone: string) => void;
  setSelectedPaymentMethod: (method: PaymentMethodType) => void;
  setWalletAmountToUse: (amount: number) => void;
  setSavedCardId: (id: string | null) => void;
  nextStep: () => void;
  previousStep: () => void;
  resetBooking: () => void;
  canProceedToStep2: () => boolean;
  canProceedToStep3: () => boolean;
  getArrivalDateTime: () => Date | null;
  getPickupDateTime: () => Date | null;
  isAirportTransfer: () => boolean;
  requiresQuote: () => boolean;
}

const initialState: BookingState = {
  mode: "route",
  currentStep: 1,
  pickupAddress: "",
  pickupCoords: null,
  destinationAddress: "",
  destinationCoords: null,
  stops: [],
  date: undefined,
  time: "",
  hourlyDuration: 2,
  passengers: 1,
  flightNumber: "",
  flightInfo: null,
  routeDistance: null,
  routeDuration: null,
  isRouteEstimate: false,
  selectedVehicleId: null,
  calculatedPrice: null,
  originalPrice: null,
  firstRideDiscount: null,
  isFirstRide: false,
  zoneInfo: null,
  customerEmail: "",
  customerPhone: "",
  selectedPaymentMethod: null,
  walletAmountToUse: 0,
  savedCardId: null,
};

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<BookingState>(initialState);

  const setMode = useCallback((mode: BookingMode) => {
    setState(prev => ({ ...prev, mode }));
  }, []);

  const setCurrentStep = useCallback((step: 1 | 2 | 3) => {
    setState(prev => ({ ...prev, currentStep: step }));
  }, []);

  const setPickupAddress = useCallback((address: string) => {
    setState(prev => ({ ...prev, pickupAddress: address }));
  }, []);

  const setPickupCoords = useCallback((coords: Coordinates | null) => {
    setState(prev => ({ ...prev, pickupCoords: coords }));
  }, []);

  const setDestinationAddress = useCallback((address: string) => {
    setState(prev => ({ ...prev, destinationAddress: address }));
  }, []);

  const setDestinationCoords = useCallback((coords: Coordinates | null) => {
    setState(prev => ({ ...prev, destinationCoords: coords }));
  }, []);

  const addStop = useCallback(() => {
    setState(prev => {
      if (prev.stops.length >= 5) return prev;
      const newStop: Stop = {
        id: crypto.randomUUID(),
        address: "",
      };
      return { ...prev, stops: [...prev.stops, newStop] };
    });
  }, []);

  const updateStop = useCallback((id: string, address: string, lat?: number, lng?: number) => {
    setState(prev => ({
      ...prev,
      stops: prev.stops.map(stop => 
        stop.id === id ? { ...stop, address, lat, lng } : stop
      ),
    }));
  }, []);

  const removeStop = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      stops: prev.stops.filter(stop => stop.id !== id),
    }));
  }, []);

  const setDate = useCallback((date: Date | undefined) => {
    setState(prev => ({ ...prev, date }));
  }, []);

  const setTime = useCallback((time: string) => {
    setState(prev => ({ ...prev, time }));
  }, []);

  const setHourlyDuration = useCallback((hours: number) => {
    setState(prev => ({ ...prev, hourlyDuration: hours }));
  }, []);

  const setPassengers = useCallback((count: number) => {
    setState(prev => ({ ...prev, passengers: count }));
  }, []);

  const setRouteCalculation = useCallback((distance: number, duration: number, isEstimate: boolean) => {
    setState(prev => ({ 
      ...prev, 
      routeDistance: distance, 
      routeDuration: duration,
      isRouteEstimate: isEstimate,
    }));
  }, []);

  const setFlightNumber = useCallback((flightNumber: string) => {
    setState(prev => ({ ...prev, flightNumber }));
  }, []);

  const setFlightInfo = useCallback((flightInfo: FlightInfo | null) => {
    setState(prev => ({ ...prev, flightInfo }));
  }, []);

  const setSelectedVehicleId = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, selectedVehicleId: id }));
  }, []);

  const setCalculatedPrice = useCallback((price: number | null) => {
    setState(prev => ({ ...prev, calculatedPrice: price }));
  }, []);

  const setFirstRideDiscount = useCallback((originalPrice: number | null, discount: number | null, isFirstRide: boolean) => {
    setState(prev => ({ ...prev, originalPrice, firstRideDiscount: discount, isFirstRide }));
  }, []);

  const setZoneInfo = useCallback((zoneInfo: ZoneCalculationResult | null) => {
    setState(prev => ({ ...prev, zoneInfo }));
  }, []);

  const setCustomerEmail = useCallback((email: string) => {
    setState(prev => ({ ...prev, customerEmail: email }));
  }, []);

  const setCustomerPhone = useCallback((phone: string) => {
    setState(prev => ({ ...prev, customerPhone: phone }));
  }, []);

  const setSelectedPaymentMethod = useCallback((method: PaymentMethodType) => {
    setState(prev => ({ ...prev, selectedPaymentMethod: method }));
  }, []);

  const setWalletAmountToUse = useCallback((amount: number) => {
    setState(prev => ({ ...prev, walletAmountToUse: amount }));
  }, []);

  const setSavedCardId = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, savedCardId: id }));
  }, []);

  // Get the pickup time (what the user selected - when they want to be picked up)
  const getPickupDateTime = useCallback((): Date | null => {
    if (!state.date || !state.time) return null;
    const [hours, minutes] = state.time.split(':').map(Number);
    const dateTime = new Date(state.date);
    dateTime.setHours(hours, minutes, 0, 0);
    return dateTime;
  }, [state.date, state.time]);

  // Calculate estimated arrival time (pickup time + route duration)
  const getArrivalDateTime = useCallback((): Date | null => {
    const pickupTime = getPickupDateTime();
    if (!pickupTime) return null;
    
    // For route mode, add the route duration to get arrival time
    if (state.mode === "route" && state.routeDuration) {
      const arrivalTime = new Date(pickupTime);
      arrivalTime.setMinutes(arrivalTime.getMinutes() + state.routeDuration);
      return arrivalTime;
    }
    
    // For hourly mode, arrival = pickup + hourly duration
    if (state.mode === "hourly" && state.hourlyDuration) {
      const arrivalTime = new Date(pickupTime);
      arrivalTime.setHours(arrivalTime.getHours() + state.hourlyDuration);
      return arrivalTime;
    }
    
    return pickupTime;
  }, [getPickupDateTime, state.mode, state.routeDuration, state.hourlyDuration]);

  const canProceedToStep2 = useCallback(() => {
    const baseCheck = state.mode === "route"
      ? !!(state.pickupAddress && state.destinationAddress && state.date && state.time)
      : !!(state.pickupAddress && state.date && state.time && state.hourlyDuration >= 1);
    
    if (!baseCheck) return false;

    // Enforce minimum 90-minute lead time
    const pickupTime = getPickupDateTime();
    if (pickupTime) {
      const minTime = new Date();
      minTime.setMinutes(minTime.getMinutes() + 90);
      if (pickupTime < minTime) return false;
    }

    return true;
  }, [state.mode, state.pickupAddress, state.destinationAddress, state.date, state.time, state.hourlyDuration, getPickupDateTime]);

  const canProceedToStep3 = useCallback(() => {
    return !!state.selectedVehicleId;
  }, [state.selectedVehicleId]);

  // Check if this is an airport transfer
  const isAirportTransfer = useCallback(() => {
    const airportKeywords = ['airport', 'luchthaven', 'zaventem', 'brussels airport', 'schiphol', 'charleroi', 'eindhoven airport'];
    const pickup = state.pickupAddress.toLowerCase();
    const destination = state.destinationAddress.toLowerCase();
    return airportKeywords.some(keyword => pickup.includes(keyword) || destination.includes(keyword));
  }, [state.pickupAddress, state.destinationAddress]);

  // Check if zone requires quote (Zone 5)
  const requiresQuote = useCallback(() => {
    return state.zoneInfo?.requiresQuote || false;
  }, [state.zoneInfo]);

  const nextStep = useCallback(() => {
    setState(prev => {
      if (prev.currentStep === 1) {
        const canProceed = prev.mode === "route"
          ? !!(prev.pickupAddress && prev.destinationAddress && prev.date && prev.time)
          : !!(prev.pickupAddress && prev.date && prev.time && prev.hourlyDuration >= 1);
        if (canProceed) return { ...prev, currentStep: 2 };
      } else if (prev.currentStep === 2 && prev.selectedVehicleId) {
        // Fire GA4 begin_checkout event when entering payment step
        if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
          (window as any).gtag('event', 'begin_checkout', {
            currency: 'EUR',
            value: prev.calculatedPrice || 0,
            items: [{
              item_name: prev.mode === 'hourly' ? 'Hourly Booking' : 'Route Booking',
              price: prev.calculatedPrice || 0,
              quantity: 1,
            }],
          });
        }
        return { ...prev, currentStep: 3 };
      }
      return prev;
    });
  }, []);

  const previousStep = useCallback(() => {
    setState(prev => {
      if (prev.currentStep > 1) {
        return { ...prev, currentStep: (prev.currentStep - 1) as 1 | 2 | 3 };
      }
      return prev;
    });
  }, []);

  const resetBooking = useCallback(() => {
    setState(initialState);
  }, []);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    ...state,
    setMode,
    setCurrentStep,
    setPickupAddress,
    setPickupCoords,
    setDestinationAddress,
    setDestinationCoords,
    addStop,
    updateStop,
    removeStop,
    setDate,
    setTime,
    setHourlyDuration,
    setPassengers,
    setRouteCalculation,
    setFlightNumber,
    setFlightInfo,
    setSelectedVehicleId,
    setCalculatedPrice,
    setFirstRideDiscount,
    setZoneInfo,
    setCustomerEmail,
    setCustomerPhone,
    setSelectedPaymentMethod,
    setWalletAmountToUse,
    setSavedCardId,
    nextStep,
    previousStep,
    resetBooking,
    canProceedToStep2,
    canProceedToStep3,
    getArrivalDateTime,
    getPickupDateTime,
    isAirportTransfer,
    requiresQuote,
  }), [
    state,
    setMode,
    setCurrentStep,
    setPickupAddress,
    setPickupCoords,
    setDestinationAddress,
    setDestinationCoords,
    addStop,
    updateStop,
    removeStop,
    setDate,
    setTime,
    setHourlyDuration,
    setPassengers,
    setRouteCalculation,
    setFlightNumber,
    setFlightInfo,
    setSelectedVehicleId,
    setCalculatedPrice,
    setFirstRideDiscount,
    setZoneInfo,
    setCustomerEmail,
    setCustomerPhone,
    setSelectedPaymentMethod,
    setWalletAmountToUse,
    setSavedCardId,
    nextStep,
    previousStep,
    resetBooking,
    canProceedToStep2,
    canProceedToStep3,
    getArrivalDateTime,
    getPickupDateTime,
    isAirportTransfer,
    requiresQuote,
  ]);

  return (
    <BookingContext.Provider value={contextValue}>
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (context === undefined) {
    throw new Error("useBooking must be used within a BookingProvider");
  }
  return context;
};
