import Stripe from "npm:stripe@14";
import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"));
const PRICE_ID = "price_1T7fvCBW9f0Dx7ScoI4OYQcO";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    const body = await req.json();
    const { success_url, cancel_url } = body;

    const sessionParams = {
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: [{ price: PRICE_ID, quantity: 1 }],
      success_url: success_url || `${req.headers.get("origin")}/Pricing?success=true`,
      cancel_url: cancel_url || `${req.headers.get("origin")}/Pricing`,
      metadata: {
        base44_app_id: Deno.env.get("BASE44_APP_ID"),
        user_email: user?.email || ""
      }
    };

    if (user?.email) {
      sessionParams.customer_email = user.email;
    }

    const session = await stripe.checkout.sessions.create(sessionParams);
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("Checkout error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});