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

    const { userId: providedUserId, action, contentId } = body

    if (providedUserId && providedUserId !== authData.user.id) {
      return new Response(
        JSON.stringify({ error: 'Authenticated user does not match requested user' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!action || !contentId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: action, contentId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = authData.user.id

    // Insert activity
    const { data: activity, error: activityError } = await supabaseClient
      .from('activities')
      .insert([
        {
          user_id: userId,
          action: action,
          content_id: contentId
        }
      ])
      .select()
      .single()

    if (activityError) {
      throw activityError
    }

    // Update compound value based on action
    let valueIncrement = 0
    switch (action) {
      case 'question_answered':
        valueIncrement = 1
        break
      case 'correct_answer':
        valueIncrement = 5
        break
      case 'game_completed':
        valueIncrement = 10
        break
      case 'daily_streak':
        valueIncrement = 15
        break
      case 'verse_studied':
        valueIncrement = 3
        break
      default:
        valueIncrement = 1
    }

    // Upsert compound value
    const { error: valueError } = await supabaseClient
      .from('compound_values')
      .upsert([
        {
          user_id: userId,
          value: valueIncrement,
          updated_at: new Date().toISOString()
        }
      ], {
        onConflict: 'user_id',
        ignoreDuplicates: false
      })

    if (valueError) {
      // If upsert fails, try to update existing record
      const { data: existingValue } = await supabaseClient
        .from('compound_values')
        .select('value')
        .eq('user_id', userId)
        .single()

      if (existingValue) {
        await supabaseClient
          .from('compound_values')
          .update({
            value: existingValue.value + valueIncrement,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
      }
    }

    return new Response(
      JSON.stringify(activity),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})