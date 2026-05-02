export async function POST(request) {
  try {
    const { transactions, budget } = await request.json()

    const summary = transactions
      .slice(0, 20)
      .map(
        (t) =>
          `${t.date} | ${t.category} | ${t.desc} | ${t.amount > 0 ? '+' : ''}${t.amount}`
      )
      .join('\n')

    const prompt = `You are a friendly personal finance AI. Analyze these transactions and give 3 sharp, actionable insights in bullet points. Be specific with numbers. Keep it under 150 words. Budget limit: $${budget}.

Transactions:
${summary}`

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 300,
        messages: [
          {
            role: 'system',
            content: 'You are a helpful personal finance advisor. Be concise and specific.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    })

    const data = await response.json()
    const text = data.choices?.[0]?.message?.content || 'Unable to generate insights.'

    return Response.json({ insight: text })
  } catch (error) {
    return Response.json({ error: 'Failed to fetch AI insights.' }, { status: 500 })
  }
}
