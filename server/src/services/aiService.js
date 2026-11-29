const SUPPORTED_PROVIDERS = ['anthropic', 'openai', 'gemini'];

function resolveProviderConfig() {
  const provider = (process.env.AI_PROVIDER || 'anthropic').toLowerCase().trim();
  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw Object.assign(
      new Error(`Unsupported AI_PROVIDER "${provider}". Supported providers: ${SUPPORTED_PROVIDERS.join(', ')}.`),
      { status: 500 }
    );
  }
  const keyMap = {
    anthropic: process.env.ANTHROPIC_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    gemini: process.env.GEMINI_API_KEY
  };
  const defaultModelMap = {
    anthropic: 'claude-3-5-haiku-latest',
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.0-flash'
  };
  return {
    provider,
    apiKey: (keyMap[provider] || '').trim(),
    model: (process.env.AI_MODEL || defaultModelMap[provider]).trim()
  };
}

function buildPrompt(kind, profile, targetRole) {
  const safeProfile = {
    education: profile.education || '',
    skills: Array.isArray(profile.skills) ? profile.skills : [],
    experience: profile.experience || ''
  };
  if (kind === 'resume') {
    return `Create professional resume content for this candidate. Return valid JSON only with keys "summary" (string, 2-3 sentences) and "bullets" (array of 4-6 concise action-oriented strings). Do not invent facts or employers not present in the profile. Profile: ${JSON.stringify(safeProfile)}. Target role: ${targetRole}.`;
  }
  return `Create 6 practical mock interview questions for the target role. Return valid JSON only as an array of 6 objects with keys "question" (string) and "whatToCover" (string). Tailor questions to the candidate's listed skills and experience. Candidate profile: ${JSON.stringify(safeProfile)}. Target role: ${targetRole}.`;
}

function parseAiJson(rawText, kind) {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw Object.assign(new Error('AI returned an unreadable response. Try again.'), { status: 502 });
  }

  if (kind === 'resume') {
    if (!parsed || typeof parsed.summary !== 'string' || !Array.isArray(parsed.bullets)) {
      throw Object.assign(new Error('AI returned an unexpected resume format. Try again.'), { status: 502 });
    }
    return {
      summary: parsed.summary.trim(),
      bullets: parsed.bullets.map(b => String(b).trim()).filter(Boolean)
    };
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw Object.assign(new Error('AI returned an unexpected interview format. Try again.'), { status: 502 });
  }
  return parsed.map(item => ({
    question: String(item?.question || item || '').trim(),
    whatToCover: String(item?.whatToCover || '').trim()
  })).filter(item => item.question);
}

async function callAnthropic({ apiKey, model, prompt }) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(data.error?.message || 'Anthropic request failed'), { status: 502 });
  }
  return (data.content || []).filter(x => x.type === 'text').map(x => x.text).join('').trim();
}

async function callOpenAI({ apiKey, model, prompt }) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(data.error?.message || 'OpenAI request failed'), { status: 502 });
  }
  return (data.choices?.[0]?.message?.content || '').trim();
}

async function callGemini({ apiKey, model, prompt }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(data.error?.message || 'Gemini request failed'), { status: 502 });
  }
  return (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
}

export async function generateWithAI({ kind, profile, targetRole }) {
  const { provider, apiKey, model } = resolveProviderConfig();
  if (!apiKey) {
    return {
      content: demoGeneration(kind, profile, targetRole),
      provider: 'demo',
      isDemo: true
    };
  }

  const prompt = buildPrompt(kind, profile, targetRole);
  let rawText;
  if (provider === 'anthropic') rawText = await callAnthropic({ apiKey, model, prompt });
  else if (provider === 'openai') rawText = await callOpenAI({ apiKey, model, prompt });
  else rawText = await callGemini({ apiKey, model, prompt });

  return {
    content: parseAiJson(rawText, kind),
    provider,
    isDemo: false
  };
}

export function demoGeneration(kind, profile, targetRole) {
  const skills = Array.isArray(profile.skills) ? profile.skills.filter(Boolean) : [];
  const primarySkills = skills.slice(0, 3).join(', ') || 'core software engineering skills';
  const secondarySkills = skills.slice(3, 6).join(', ');
  const educationText = (profile.education || '').trim();
  const experienceText = (profile.experience || '').trim();
  const firstSentenceExp = experienceText
    ? experienceText.split(/(?<=[.!?])\s+/)[0].slice(0, 200)
    : '';

  if (kind === 'resume') {
    const summaryParts = [
      `${educationText || 'Motivated candidate'} with hands-on capability in ${primarySkills}`,
      secondarySkills ? `alongside ${secondarySkills}` : null
    ].filter(Boolean).join(', ');

    const bullets = [
      `Applied ${primarySkills} to build and refine solutions aligned with ${targetRole} workflows.`,
      firstSentenceExp
        ? `Leveraged practical experience (${firstSentenceExp.replace(/\.$/, '')}) to deliver reliable project outcomes.`
        : `Developed end-to-end projects demonstrating problem-solving and clean implementation practices.`,
      skills.length > 1
        ? `Combined ${skills[0]} and ${skills[1]} to translate requirements into maintainable features.`
        : `Translated functional requirements into structured, testable deliverables.`,
      'Documented technical decisions, collaborated through iterative feedback, and validated edge cases.'
    ];

    return {
      summary: `${summaryParts}, targeting a ${targetRole} role.`,
      bullets
    };
  }

  const topSkill = skills[0] || 'your primary technology stack';
  const secondSkill = skills[1] || 'system design and debugging';

  return [
    {
      question: `Tell me about your background and why you are targeting a ${targetRole} role.`,
      whatToCover: `Connect ${educationText || 'your education'}, your hands-on experience, and how your skills (${primarySkills}) match ${targetRole} responsibilities.`
    },
    {
      question: `How have you used ${topSkill} in a real project, and what trade-offs did you consider?`,
      whatToCover: `Walk through architecture choices, bottlenecks you encountered with ${topSkill}, and how you measured the result.`
    },
    {
      question: `Describe a challenging bug or technical hurdle involving ${secondSkill} and how you resolved it.`,
      whatToCover: 'Explain how you reproduced the issue, isolated root causes via logs/tests, and verified the fix.'
    },
    {
      question: firstSentenceExp
        ? `Looking at your experience ("${firstSentenceExp.slice(0, 90)}"), what would you improve if you rebuilt it today?`
        : `Describe a project you built end-to-end and what you would improve in a v2.`,
      whatToCover: 'Highlight scalability, error handling, security, testing, or maintainability improvements.'
    },
    {
      question: `How do you validate input, handle errors, and ensure reliability in ${targetRole} work?`,
      whatToCover: 'Cover validation boundaries, authentication/authorization checks, automated tests, and monitoring.'
    },
    {
      question: `What would you prioritize in your first 30 to 60 days as a ${targetRole}?`,
      whatToCover: 'Discuss learning the codebase, understanding team conventions, shipping small wins, and seeking code review feedback.'
    }
  ];
}
