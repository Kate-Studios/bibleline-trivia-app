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

    const { userId: providedUserId, feature } = body

    if (!feature) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: feature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (providedUserId && providedUserId !== authData.user.id) {
      return new Response(
        JSON.stringify({ error: 'Authenticated user does not match requested user' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = authData.user.id

    // Get user's compound value to check if they qualify
    const { data: compoundValue } = await supabaseClient
      .from('compound_values')
      .select('value')
      .eq('user_id', userId)
      .single()

    const userValue = compoundValue ? compoundValue.value : 0

    // Define feature unlock requirements
    const featureRequirements: { [key: string]: number } = {
      'advanced_questions': 100,
      'custom_study_plans': 250,
      'detailed_analytics': 500,
      'expert_commentary': 750,
      'personalized_devotions': 1000,
      'offline_mode': 1500,
      'premium_themes': 50,
      'unlimited_hints': 300
    }

    const requiredValue = featureRequirements[feature] || 0

    if (userValue < requiredValue) {
      return new Response(
        JSON.stringify({ 
          error: 'Insufficient compound value',
          required: requiredValue,
          current: userValue
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if feature is already unlocked
    const { data: existingFeature } = await supabaseClient
      .from('premium_features')
      .select('*')
      .eq('user_id', userId)
      .eq('feature', feature)
      .single()

    if (existingFeature && existingFeature.unlocked) {
      return new Response(
        JSON.stringify({
          feature,
          unlocked: true,
          unlocked_at: existingFeature.unlocked_at,
          message: 'Feature already unlocked'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Unlock the feature
    const { data: unlockedFeature, error } = await supabaseClient
      .from('premium_features')
      .upsert([
        {
          user_id: userId,
          feature: feature,
          unlocked: true,
          unlocked_at: new Date().toISOString()
        }
      ], {
        onConflict: 'user_id,feature',
        ignoreDuplicates: false
      })
      .select()
      .single()

    if (error) {
      throw error
    }

    return new Response(
      JSON.stringify({
        feature,
        unlocked: true,
        unlocked_at: unlockedFeature.unlocked_at,
        message: 'Feature successfully unlocked!'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})