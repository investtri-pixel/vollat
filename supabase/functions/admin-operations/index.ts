import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: profile } = await supabaseClient
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "Admin") {
      return new Response(
        JSON.stringify({ error: "Forbidden - Admin access required" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    switch (action) {
      case "get_stats":
        return await getStats(adminClient);
      case "get_users":
        return await getUsers(adminClient);
      case "update_user":
        return await updateUser(adminClient, req, user.id);
      case "get_logs":
        return await getLogs(adminClient);
      case "create_news":
        return await createNews(adminClient, req, user.id);
      case "update_news":
        return await updateNews(adminClient, req, user.id);
      case "delete_news":
        return await deleteNews(adminClient, req, user.id);
      case "get_custom_news":
        return await getCustomNews(adminClient);
      case "reset_password":
        return await resetPassword(adminClient, req);
      case "create_admin_user":
        return await createAdminUser(req);
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
    }
  } catch (error) {
    console.error("Error in admin-operations:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

async function getStats(supabaseClient: any) {
  try {
    const { data: users, error: usersError } = await supabaseClient
      .from("user_profiles")
      .select("id, role, status, created_at");

    if (usersError) {
      console.error("Error fetching users:", usersError);
      throw usersError;
    }

    if (!users || users.length === 0) {
      console.log("No users found");
      return new Response(
        JSON.stringify({
          success: true,
          stats: {
            total_users: 0,
            active_users: 0,
            banned_users: 0,
            admins: 0,
            editors: 0,
            clients: 0,
            activities_24h: 0,
            new_users_this_month: 0,
          },
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: logs, error: logsError } = await supabaseClient
      .from("activity_logs")
      .select("id")
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (logsError) {
      console.error("Error fetching logs:", logsError);
    }

    const stats = {
      total_users: users.length,
      active_users: users.filter((u: any) => u.status === "active").length,
      banned_users: users.filter((u: any) => u.status === "banned").length,
      admins: users.filter((u: any) => u.role === "Admin").length,
      editors: users.filter((u: any) => u.role === "Editor").length,
      clients: users.filter((u: any) => u.role === "Cliente").length,
      activities_24h: logs ? logs.length : 0,
      new_users_this_month: users.filter(
        (u: any) =>
          new Date(u.created_at) >
          new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      ).length,
    };

    return new Response(JSON.stringify({ success: true, stats }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in getStats:", error);
    throw error;
  }
}

async function getUsers(supabaseClient: any) {
  const { data: users, error } = await supabaseClient
    .from("user_profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return new Response(JSON.stringify({ success: true, users }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function updateUser(supabaseClient: any, req: Request, currentUserId: string) {
  const { user_id, role, status } = await req.json();

  const updates: any = {};
  if (role) updates.role = role;
  if (status) updates.status = status;
  updates.updated_at = new Date().toISOString();

  const { data, error } = await supabaseClient
    .from("user_profiles")
    .update(updates)
    .eq("id", user_id)
    .select()
    .single();

  if (error) throw error;

  await supabaseClient.from("activity_logs").insert({
    user_id: currentUserId,
    action: "update_user",
    details: { target_user: user_id, updates },
  });

  return new Response(JSON.stringify({ success: true, user: data }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function getLogs(supabaseClient: any) {
  const { data: logs, error } = await supabaseClient
    .from("activity_logs")
    .select(`
      *,
      user_profiles!activity_logs_user_id_fkey (email)
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;

  return new Response(JSON.stringify({ success: true, logs }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function createNews(supabaseClient: any, req: Request, currentUserId: string) {
  const newsData = await req.json();

  const { data, error } = await supabaseClient
    .from("custom_news")
    .insert({
      ...newsData,
      created_by: currentUserId,
    })
    .select()
    .single();

  if (error) throw error;

  await supabaseClient.from("activity_logs").insert({
    user_id: currentUserId,
    action: "create_news",
    details: { news_id: data.id, title: data.title },
  });

  return new Response(JSON.stringify({ success: true, news: data }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function updateNews(supabaseClient: any, req: Request, currentUserId: string) {
  const { id, ...updates } = await req.json();

  const { data, error } = await supabaseClient
    .from("custom_news")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  await supabaseClient.from("activity_logs").insert({
    user_id: currentUserId,
    action: "update_news",
    details: { news_id: id, updates },
  });

  return new Response(JSON.stringify({ success: true, news: data }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function deleteNews(supabaseClient: any, req: Request, currentUserId: string) {
  const { id } = await req.json();

  const { error } = await supabaseClient
    .from("custom_news")
    .delete()
    .eq("id", id);

  if (error) throw error;

  await supabaseClient.from("activity_logs").insert({
    user_id: currentUserId,
    action: "delete_news",
    details: { news_id: id },
  });

  return new Response(JSON.stringify({ success: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function getCustomNews(supabaseClient: any) {
  const { data: news, error } = await supabaseClient
    .from("custom_news")
    .select(`
      *,
      user_profiles!custom_news_created_by_fkey (email)
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return new Response(JSON.stringify({ success: true, news }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function resetPassword(supabaseClient: any, req: Request) {
  const { token, new_password, user_id } = await req.json();

  if (!token || !new_password || !user_id) {
    return new Response(
      JSON.stringify({ error: "Token, nova senha e ID do usuário são obrigatórios" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  const adminClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  const { data: tokenData, error: tokenError } = await adminClient
    .from("password_reset_tokens")
    .select("*")
    .eq("token", token)
    .eq("user_id", user_id)
    .maybeSingle();

  if (tokenError || !tokenData) {
    return new Response(
      JSON.stringify({ error: "Token inválido" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  if (tokenData.used) {
    return new Response(
      JSON.stringify({ error: "Token já foi utilizado" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  if (new Date(tokenData.expires_at) < new Date()) {
    return new Response(
      JSON.stringify({ error: "Token expirado" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  const { error: updateError } = await adminClient.auth.admin.updateUserById(
    user_id,
    { password: new_password }
  );

  if (updateError) {
    console.error("Error updating password:", updateError);
    return new Response(
      JSON.stringify({ error: "Erro ao atualizar senha" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  await adminClient
    .from("password_reset_tokens")
    .update({ used: true })
    .eq("token", token);

  await adminClient.from("activity_logs").insert({
    user_id: user_id,
    action: "password_reset_completed",
    details: { token_id: tokenData.id },
  });

  return new Response(
    JSON.stringify({ success: true, message: "Senha redefinida com sucesso" }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}

async function createAdminUser(req: Request) {
  const { email, password, full_name } = await req.json();

  if (!email || !password) {
    return new Response(
      JSON.stringify({ error: "Email e senha são obrigatórios" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  const adminClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError) {
    console.error("Error creating user:", authError);
    return new Response(
      JSON.stringify({ error: authError.message }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  await adminClient.from("user_profiles").insert({
    id: authData.user.id,
    email,
    role: "Admin",
    status: "active",
  });

  await adminClient.from("profiles").insert({
    id: authData.user.id,
    email,
    full_name: full_name || "Administrador",
  });

  return new Response(
    JSON.stringify({ success: true, user: authData.user }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}
