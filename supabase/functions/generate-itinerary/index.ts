// Legacy Supabase Edge Function: Generate Itinerary
// The web app uses the authenticated Vercel /api/generate endpoint.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') || 'https://vybrtravel.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { destination, startDate, endDate, travelers, budget, vibe, mustSee, avoid, dietary, mobility, notes } = await req.json();
    
    const openAIKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIKey) {
      throw new Error('OPENAI_API_KEY not configured');
    }

    const daysCount = Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const prompt = `Generate a detailed travel itinerary based on the following trip details:

DESTINATION: ${destination}
DATES: ${startDate} to ${endDate} (${daysCount} days)
TRAVELERS: ${travelers.join(', ')}
BUDGET: ${budget.amount} ${budget.currency} ${budget.perPerson ? 'per person' : 'total'}
VIBE: ${vibe.join(', ')}
${mustSee?.length ? `MUST SEE: ${mustSee.join(', ')}` : ''}
${avoid?.length ? `AVOID: ${avoid.join(', ')}` : ''}
${dietary?.length ? `DIETARY RESTRICTIONS: ${dietary.join(', ')}` : ''}
${mobility ? `MOBILITY NOTES: ${mobility}` : ''}
${notes ? `ADDITIONAL NOTES: ${notes}` : ''}

Create a day-by-day itinerary with activities for each time slot:
- Morning (9am-12pm)
- Afternoon (12pm-5pm) 
- Evening (5pm-9pm)
- Night (9pm+)

For each activity, provide:
1. Title
2. Description (2-3 sentences)
3. Location/venue name
4. Duration in minutes
5. Estimated cost in ${budget.currency}
6. Category (sightseeing, dining, adventure, relaxation, cultural, shopping, nightlife, transport)
7. Why this fits the trip vibe
8. 2-3 alternative options

Ensure activities are:
- Realistic for the destination
- Within budget constraints
- Suitable for the traveler's vibe preferences
- Include a mix of popular attractions and local gems
- Account for meal times with dining recommendations

Respond in JSON format matching this structure:
{
  "days": [
    {
      "date": "YYYY-MM-DD",
      "activities": [
        {
          "timeSlot": "morning|afternoon|evening|night",
          "title": "Activity Name",
          "description": "Description",
          "location": "Venue/Location Name",
          "duration": 120,
          "estimatedCost": 50,
          "category": "sightseeing",
          "whyThisFits": "Explanation",
          "alternatives": ["Alt 1", "Alt 2"]
        }
      ]
    }
  ],
  "totalEstimatedCost": 1500,
  "currency": "USD"
}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: Deno.env.get('OPENAI_MODEL') || 'gpt-6.2-sol',
        messages: [
          {
            role: 'system',
            content: 'You are an expert travel planner who creates detailed, realistic itineraries. Always respond with valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${error}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const itinerary = JSON.parse(content);

    return new Response(JSON.stringify(itinerary), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
