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
    const { userId } = await req.json()

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: userId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get user's recent activities
    const { data: activities, error: activitiesError } = await supabaseClient
      .from('activities')
      .select('action, content_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (activitiesError) {
      throw activitiesError
    }

    // Get user's compound value
    const { data: compoundValue } = await supabaseClient
      .from('compound_values')
      .select('value')
      .eq('user_id', userId)
      .single()

    const userLevel = compoundValue ? Math.floor(compoundValue.value / 50) : 0

    // Generate recommendations based on activity patterns
    const recommendations = generateRecommendations(activities || [], userLevel)

    return new Response(
      JSON.stringify(recommendations),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function generateRecommendations(activities: any[], userLevel: number) {
  const recommendations = []

  // Analyze activity patterns
  const recentActions = activities.slice(0, 10).map(a => a.action)
  const questionCount = recentActions.filter(a => a === 'question_answered').length
  const correctCount = recentActions.filter(a => a === 'correct_answer').length
  const accuracy = questionCount > 0 ? correctCount / questionCount : 0

  // Bible verse recommendations based on user level and activity
  const verseRecommendations = [
    {
      type: 'verse' as const,
      content: 'For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, to give you hope and a future.',
      reference: 'Jeremiah 29:11',
      score: 0.9,
      reason: 'Perfect for encouragement during your trivia journey'
    },
    {
      type: 'verse' as const,
      content: 'Your word is a lamp for my feet, a light on my path.',
      reference: 'Psalm 119:105',
      score: 0.85,
      reason: 'Great for deepening your understanding of Scripture'
    },
    {
      type: 'verse' as const,
      content: 'Trust in the Lord with all your heart and lean not on your own understanding.',
      reference: 'Proverbs 3:5',
      score: 0.8,
      reason: 'Wisdom for applying what you learn'
    }
  ]

  // Add verse recommendations
  recommendations.push(...verseRecommendations.slice(0, 2))

  // Question recommendations based on performance
  if (accuracy < 0.5) {
    recommendations.push({
      type: 'question' as const,
      content: 'Try some beginner-level questions to build confidence',
      score: 0.7,
      reason: 'Building foundational knowledge'
    })
  } else if (accuracy > 0.8) {
    recommendations.push({
      type: 'question' as const,
      content: 'Challenge yourself with advanced Bible trivia',
      score: 0.8,
      reason: 'You\'re doing great! Time for harder questions'
    })
  }

  // Topic recommendations based on user level
  const topicRecommendations = [
    'Old Testament History',
    'New Testament Gospels',
    'Psalms and Wisdom Literature',
    'Prophetic Books',
    'Pauline Epistles'
  ]

  const recommendedTopic = topicRecommendations[userLevel % topicRecommendations.length]
  recommendations.push({
    type: 'topic' as const,
    content: `Explore questions about ${recommendedTopic}`,
    score: 0.75,
    reason: `Perfect for your current level (${userLevel})`
  })

  return recommendations.sort((a, b) => b.score - a.score)
}