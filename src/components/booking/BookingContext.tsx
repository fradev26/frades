import { createContext, useContext, useState, ReactNode } from "react";

export type BookingMode = "route" | "hourly";

export interface Stop {
  id: string;
  address: string;
}

export interface BookingState {
  // Mode
  mode: BookingMode;
  currentStep: 1 | 2 | 3;
  
  // Step 1: Route & Time
  pickupAddress: string;
  destinationAddress: string;
  stops: Stop[];
  date: Date | undefined;
  time: string;
  hourlyDuration: number; // hours for hourly mode
  passengers: number;
  
  // Step 2: Vehicle
  selectedVehicleId: string | null;
  calculatedPrice: number | null;
  
  // Step 3: Payment
  customerEmail: string;
  customerPhone: string;
  paymentMethod: "visa" | "mastercard" | "amex" | null;
}

interface BookingContextType extends BookingState {
  setMode: (mode: BookingMode) => void;
  setCurrentStep: (step: 1 | 2 | 3) => void;
  setPickupAddress: (address: string) => void;
  setDestinationAddress: (address: string) => void;
  addStop: () => void;
  updateStop: (id: string, address: string) => void;
  removeStop: (id: string) => void;
  setDate: (date: Date | undefined) => void;
  setTime: (time: string) => void;
  setHourlyDuration: (hours: number) => void;
  setPassengers: (count: number) => void;
  setSelectedVehicleId: (id: string | null) => void;
  setCalculatedPrice: (price: number | null) => void;
  setCustomerEmail: (email: string) => void;
  setCustomerPhone: (phone: string) => void;
  setPaymentMethod: (method: "visa" | "mastercard" | "amex" | null) => void;
  nextStep: () => void;
  previousStep: () => void;
  resetBooking: () => void;
  canProceedToStep2: () => boolean;
  canProceedToStep3: () => boolean;
}

const initialState: BookingState = {
  mode: "route",
  currentStep: 1,
  pickupAddress: "",
  destinationAddress: "",
  stops: [],
  date: undefined,
  time: "",
  hourlyDuration: 2,
  passengers: 1,
  selectedVehicleId: null,
  calculatedPrice: null,
  customerEmail: "",
  customerPhone: "",
  paymentMethod: null,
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

  const setDestinationAddress = (address: string) => {
    setState(prev => ({ ...prev, destinationAddress: address }));
  };

  const addStop = () => {
    if (state.stops.length >= 5) return;
    const newStop: Stop = {
      id: crypto.randomUUID(),
      address: "",
    };
    setState(prev => ({ ...prev, stops: [...prev.stops, newStop] }));
  };

  const updateStop = (id: string, address: string) => {
    setState(prev => ({
      ...prev,
      stops: prev.stops.map(stop => 
        stop.id === id ? { ...stop, address } : stop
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

  const setPaymentMethod = (method: "visa" | "mastercard" | "amex" | null) => {
    setState(prev => ({ ...prev, paymentMethod: method }));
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
        setDestinationAddress,
        addStop,
        updateStop,
        removeStop,
        setDate,
        setTime,
        setHourlyDuration,
        setPassengers,
        setSelectedVehicleId,
        setCalculatedPrice,
        setCustomerEmail,
        setCustomerPhone,
        setPaymentMethod,
        nextStep,
        previousStep,
        resetBooking,
        canProceedToStep2,
        canProceedToStep3,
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
