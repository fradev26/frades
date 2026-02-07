import { loadStripe } from "@stripe/stripe-js";

// Stripe publishable key - this is a public key and safe to include in frontend code
const stripePublishableKey = "pk_live_51SAU3FJTaFwog6N1m7cysc6IbeNskyWCYqzsRoa1YYFgj7cHB72AXMF62cX36cp86AREga1Hxl3FGQRDSVGUdPKW00MGNoKjBr";

export const stripePromise = loadStripe(stripePublishableKey);
