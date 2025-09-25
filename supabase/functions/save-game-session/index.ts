import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')

    // Get the user from the token
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token)
    if (authError || !user) {
      throw new Error('Unauthorized')
    }

    const { 
      score, 
      questions_answered, 
      correct_answers, 
      difficulty, 
      category 
    } = await req.json()

    // Save game session
    const { data: session, error: sessionError } = await supabaseClient
      .from('game_sessions')
      .insert({
        user_id: user.id,
        score,
        questions_answered,
        correct_answers,
        difficulty,
        category,
      })
      .select()
      .single()

    if (sessionError) throw sessionError

    // Calculate XP gained (base score + bonuses)
    let xpGained = score
    if (correct_answers === questions_answered && questions_answered >= 5) {
      xpGained += 50 // Perfect score bonus
    }
    if (difficulty === 'hard') {
      xpGained = Math.floor(xpGained * 1.5) // Hard mode bonus
    }

    // Update user stats
    const { error: updateError } = await supabaseClient.rpc('update_user_game_stats', {
      p_user_id: user.id,
      p_xp_gained: xpGained,
    })

    if (updateError) throw updateError

    // Check for new badges
    const { data: newBadges } = await supabaseClient.rpc('check_and_award_badges', {
      p_user_id: user.id,
    })

    return new Response(
      JSON.stringify({ 
        session,
        xpGained,
        newBadges: newBadges || [],
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})