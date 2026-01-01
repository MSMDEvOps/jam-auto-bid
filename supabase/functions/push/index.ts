import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

console.log("Push Notification Function Started");

serve(async (req) => {
    const { record } = await req.json(); // Assuming Database Webhook Trigger
    // Payload structure depends on the trigger. If triggered by 'INSERT' on 'messages':

    if (!record || !record.recipient_id || !record.content) {
        return new Response("Invalid Payload", { status: 400 });
    }

    const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // 1. Get Recipient's Push Token
    const { data: user, error } = await supabase
        .from("profiles")
        .select("expo_push_token")
        .eq("id", record.recipient_id)
        .single();

    if (error || !user || !user.expo_push_token) {
        console.log("No token for user", record.recipient_id);
        return new Response("User has no token", { status: 200 });
    }

    // 2. Send Push Notification via Expo
    const message = {
        to: user.expo_push_token,
        sound: "default",
        title: "New Message",
        body: record.content,
        data: { conversationId: record.conversation_id },
    };

    const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Accept-encoding": "gzip, deflate",
            "Content-Type": "application/json",
        },
        body: JSON.stringify(message),
    });

    return new Response(JSON.stringify(await res.json()), {
        headers: { "Content-Type": "application/json" },
    });
});
