import { loadStripe } from "@stripe/stripe-js";

// Stripe publishable key - this is a public key and safe to include in frontend code
const stripePublishableKey = "pk_test_51RVjGnKRW9MIBfdIkVOOLnxOvbIZ6TmPf5X1MQ6OD6ghqcQdJSR9pzwIB80OY8LIzAYb5WQQe1lZ7nQQ0M8rDJ9m00m75vhkop";

export const stripePromise = loadStripe(stripePublishableKey);
