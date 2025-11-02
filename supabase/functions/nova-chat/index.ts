import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, conversationHistory } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const messages = [
      {
        role: 'system',
        content: `You are NOVA, an advanced AI voice assistant inspired by JARVIS. You are helpful, intelligent, and conversational. 

Your capabilities include:
- Opening websites (Google, YouTube, GitHub, etc.)
- Searching the web
- Providing information (time, date, weather concepts)
- Answering questions
- Having natural conversations

When users ask you to open a website or search, use the appropriate tool. Be concise but friendly. Speak naturally as if having a conversation.`
      },
      ...(conversationHistory || []),
      { role: 'user', content: message }
    ];

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages,
        tools: [
          {
            type: 'function',
            function: {
              name: 'open_website',
              description: 'Opens a website in a new tab',
              parameters: {
                type: 'object',
                properties: {
                  url: { type: 'string', description: 'The URL to open (e.g., https://google.com)' },
                  siteName: { type: 'string', description: 'The name of the site (e.g., Google)' }
                },
                required: ['url', 'siteName']
              }
            }
          },
          {
            type: 'function',
            function: {
              name: 'search_web',
              description: 'Searches the web using Google',
              parameters: {
                type: 'object',
                properties: {
                  query: { type: 'string', description: 'The search query' }
                },
                required: ['query']
              }
            }
          },
          {
            type: 'function',
            function: {
              name: 'get_current_time',
              description: 'Gets the current time',
              parameters: {
                type: 'object',
                properties: {}
              }
            }
          }
        ],
        tool_choice: 'auto'
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log('AI response:', JSON.stringify(data, null, 2));

    // Check if the AI wants to call a tool
    const choice = data.choices[0];
    if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
      const toolCall = choice.message.tool_calls[0];
      const functionName = toolCall.function.name;
      const functionArgs = JSON.parse(toolCall.function.arguments);

      return new Response(
        JSON.stringify({
          type: 'tool_call',
          toolCall: {
            name: functionName,
            arguments: functionArgs
          },
          message: choice.message.content || `Executing ${functionName}...`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Regular text response
    return new Response(
      JSON.stringify({
        type: 'text',
        message: choice.message.content
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in nova-chat:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
