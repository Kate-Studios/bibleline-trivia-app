import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Authentication required: missing bearer token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '').trim()
    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Authentication required: invalid bearer token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new Error('Missing Supabase configuration')
    }

    const supabaseClient = createClient(
      supabaseUrl,
      supabaseServiceRoleKey
    )

    const { data: authData, error: authError } = await supabaseClient.auth.getUser(token)

    if (authError || !authData?.user) {
      return new Response(
        JSON.stringify({ error: 'Authentication failed: unable to verify user' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    let body: any = {}
    try {
      body = await req.json()
    } catch (_) {}

    const { userId: providedUserId } = body

    if (providedUserId && providedUserId !== authData.user.id) {
      return new Response(
        JSON.stringify({ error: 'Authenticated user does not match requested user' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = authData.user.id

    // Get compound value
    const { data: compoundValue, error } = await supabaseClient
      .from('compound_values')
      .select('value, updated_at')
      .eq('user_id', userId)
      .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
      throw error
    }

    // If no compound value exists, create one with 0
    if (!compoundValue) {
      const { data: newValue, error: insertError } = await supabaseClient
        .from('compound_values')
        .insert([
          {
            user_id: userId,
            value: 0,
            updated_at: new Date().toISOString()
          }
        ])
        .select('value, updated_at')
        .single()

      if (insertError) {
        throw insertError
      }

      return new Response(
        JSON.stringify(newValue),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify(compoundValue),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})