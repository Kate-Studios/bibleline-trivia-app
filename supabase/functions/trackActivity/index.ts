import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { userId, action, contentId } = await req.json()

    if (!userId || !action || !contentId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: userId, action, contentId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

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