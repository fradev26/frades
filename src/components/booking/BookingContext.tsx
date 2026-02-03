import { createContext, useContext, useState, ReactNode } from "react";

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
  
  // Route calculation results
  routeDistance: number | null;
  routeDuration: number | null;
  isRouteEstimate: boolean;
  
  // Step 2: Vehicle
  selectedVehicleId: string | null;
  calculatedPrice: number | null;
  
  // Step 3: Payment
  customerEmail: string;
  customerPhone: string;
  selectedPaymentMethod: PaymentMethodType;
  walletAmountToUse: number;
  savedCardId: string | null;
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
  setSelectedVehicleId: (id: string | null) => void;
  setCalculatedPrice: (price: number | null) => void;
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
  getPickupDateTime: () => Date | null;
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
  routeDistance: null,
  routeDuration: null,
  isRouteEstimate: false,
  selectedVehicleId: null,
  calculatedPrice: null,
  customerEmail: "",
  customerPhone: "",
  selectedPaymentMethod: null,
  walletAmountToUse: 0,
  savedCardId: null,
};

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<BookingState>(initialState);

  const setMode = (mode: BookingMode) => {
    setState(prev => ({ ...prev, mode }));
  };

  const setCurrentStep = (step: 1 | 2 | 3) => {
    setState(prev => ({ ...prev, currentStep: step }));
  };

  const setPickupAddress = (address: string) => {
    setState(prev => ({ ...prev, pickupAddress: address }));
  };

  const setPickupCoords = (coords: Coordinates | null) => {
    setState(prev => ({ ...prev, pickupCoords: coords }));
  };

  const setDestinationAddress = (address: string) => {
    setState(prev => ({ ...prev, destinationAddress: address }));
  };

  const setDestinationCoords = (coords: Coordinates | null) => {
    setState(prev => ({ ...prev, destinationCoords: coords }));
  };

  const addStop = () => {
    if (state.stops.length >= 5) return;
    const newStop: Stop = {
      id: crypto.randomUUID(),
      address: "",
    };
    setState(prev => ({ ...prev, stops: [...prev.stops, newStop] }));
  };

  const updateStop = (id: string, address: string, lat?: number, lng?: number) => {
    setState(prev => ({
      ...prev,
      stops: prev.stops.map(stop => 
        stop.id === id ? { ...stop, address, lat, lng } : stop
      ),
    }));
  };

  const removeStop = (id: string) => {
    setState(prev => ({
      ...prev,
      stops: prev.stops.filter(stop => stop.id !== id),
    }));
  };

  const setDate = (date: Date | undefined) => {
    setState(prev => ({ ...prev, date }));
  };

  const setTime = (time: string) => {
    setState(prev => ({ ...prev, time }));
  };

  const setHourlyDuration = (hours: number) => {
    setState(prev => ({ ...prev, hourlyDuration: hours }));
  };

  const setPassengers = (count: number) => {
    setState(prev => ({ ...prev, passengers: count }));
  };

  const setRouteCalculation = (distance: number, duration: number, isEstimate: boolean) => {
    setState(prev => ({ 
      ...prev, 
      routeDistance: distance, 
      routeDuration: duration,
      isRouteEstimate: isEstimate,
    }));
  };

  const setSelectedVehicleId = (id: string | null) => {
    setState(prev => ({ ...prev, selectedVehicleId: id }));
  };

  const setCalculatedPrice = (price: number | null) => {
    setState(prev => ({ ...prev, calculatedPrice: price }));
  };

  const setCustomerEmail = (email: string) => {
    setState(prev => ({ ...prev, customerEmail: email }));
  };

  const setCustomerPhone = (phone: string) => {
    setState(prev => ({ ...prev, customerPhone: phone }));
  };

  const setSelectedPaymentMethod = (method: PaymentMethodType) => {
    setState(prev => ({ ...prev, selectedPaymentMethod: method }));
  };

  const setWalletAmountToUse = (amount: number) => {
    setState(prev => ({ ...prev, walletAmountToUse: amount }));
  };

  const setSavedCardId = (id: string | null) => {
    setState(prev => ({ ...prev, savedCardId: id }));
  };

  const getPickupDateTime = (): Date | null => {
    if (!state.date || !state.time) return null;
    const [hours, minutes] = state.time.split(':').map(Number);
    const dateTime = new Date(state.date);
    dateTime.setHours(hours, minutes, 0, 0);
    return dateTime;
  };

  const canProceedToStep2 = () => {
    if (state.mode === "route") {
      return !!(state.pickupAddress && state.destinationAddress && state.date && state.time);
    }
    return !!(state.pickupAddress && state.date && state.time && state.hourlyDuration >= 2);
  };

  const canProceedToStep3 = () => {
    return !!state.selectedVehicleId;
  };

  const nextStep = () => {
    if (state.currentStep === 1 && canProceedToStep2()) {
      setState(prev => ({ ...prev, currentStep: 2 }));
    } else if (state.currentStep === 2 && canProceedToStep3()) {
      setState(prev => ({ ...prev, currentStep: 3 }));
    }
  };

  const previousStep = () => {
    if (state.currentStep > 1) {
      setState(prev => ({ ...prev, currentStep: (prev.currentStep - 1) as 1 | 2 | 3 }));
    }
  };

  const resetBooking = () => {
    setState(initialState);
  };

  return (
    <BookingContext.Provider
      value={{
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
        setSelectedVehicleId,
        setCalculatedPrice,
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
        getPickupDateTime,
      }}
    >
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
