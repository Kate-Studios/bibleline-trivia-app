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

    const { difficulty, category, limit = 10 } = await req.json()

    // Build query
    let query = supabaseClient
      .from('questions')
      .select('*')

    if (difficulty) {
      query = query.eq('difficulty', difficulty)
    }

    if (category) {
      query = query.eq('category', category)
    }

    // Get random questions
    const { data: questions, error } = await query
      .limit(limit * 3) // Get more than needed for randomization
    
    if (error) throw error

    // Shuffle and limit questions
    const shuffled = questions.sort(() => Math.random() - 0.5).slice(0, limit)

    return new Response(
      JSON.stringify({ questions: shuffled }),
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