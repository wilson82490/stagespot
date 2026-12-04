import OpenAI from 'openai';
import Space from '../models/Space.js';
import { httpError } from '../utils/httpError.js';

const CATEGORY_WORDS = {
  SALA_PROVA: 'rehearsal room studio band practice drums amps backline',
  SPAZIO_ESPOSITIVO: 'gallery exhibition space art show opening white walls',
  TEATRO: 'theater theatre stage play performance seats lights audience',
};

function catalogEntry(space) {
  return {
    id: String(space._id),
    title: space.title,
    category: space.category,
    pricePerHour: space.pricePerHour,
    address: space.address,
    equipment: space.equipment,
    description: space.description.slice(0, 320),
  };
}

function keywordMatches(prompt, spaces) {
  const normalized = prompt.toLowerCase();
  const words = normalized.split(/[^a-z0-9]+/).filter((word) => word.length > 2);

  const scored = spaces.map((space) => {
    const blob = [
      space.title,
      space.description,
      space.address,
      ...(space.equipment || []),
      space.category,
      CATEGORY_WORDS[space.category] || '',
    ]
      .join(' ')
      .toLowerCase();

    const hits = words.filter((word) => blob.includes(word));
    return { space, hits, score: hits.length };
  });

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => ({
      space: item.space,
      reason: item.hits.length
        ? `Matched words from your request: ${[...new Set(item.hits)].slice(0, 4).join(', ')}.`
        : 'Closest space in the catalog for that request.',
    }));
}

async function openAiMatches(prompt, spaces) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const catalog = spaces.map(catalogEntry);

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: [
          'You match a creative event to venues from a fixed catalog.',
          'Return JSON only: {"matches":[{"id":"<catalog id>","reason":"one English sentence"}]}',
          'Use only ids from the catalog. Return at most 3 matches, best first.',
          'If nothing is a reasonable fit, return {"matches":[]}.',
          'Do not invent venues, prices, or equipment.',
        ].join(' '),
      },
      {
        role: 'user',
        content: `Request:\n${prompt}\n\nCatalog:\n${JSON.stringify(catalog)}`,
      },
    ],
  });

  const content = completion.choices[0]?.message?.content || '{}';
  let parsed;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw httpError(502, 'The assistant returned a response that was not JSON.');
  }

  const byId = new Map(spaces.map((space) => [String(space._id), space]));
  const matches = [];

  for (const item of parsed.matches || []) {
    const space = byId.get(String(item.id));
    if (!space || matches.some((match) => String(match.space._id) === String(space._id))) {
      continue;
    }
    matches.push({
      space,
      reason: String(item.reason || 'Recommended for this request.').slice(0, 280),
    });
    if (matches.length === 3) break;
  }

  return matches;
}

export const matchSpaces = async (req, res, next) => {
  try {
    const prompt = String(req.body.prompt || req.body.text || '').trim();

    if (prompt.length < 8) {
      throw httpError(400, 'Describe the event in at least a few words.');
    }

    if (prompt.length > 500) {
      throw httpError(400, 'Please keep the request under 500 characters.');
    }

    const spaces = await Space.find().populate('host', 'name').limit(40);

    if (!spaces.length) {
      res.json({
        mode: 'empty',
        note: 'No spaces have been published yet.',
        matches: [],
      });
      return;
    }

    if (!process.env.OPENAI_API_KEY) {
      res.json({
        mode: 'keywords',
        note: 'OPENAI_API_KEY is not set, so this search used keyword matching instead of gpt-4o-mini.',
        matches: keywordMatches(prompt, spaces),
      });
      return;
    }

    const matches = await openAiMatches(prompt, spaces);
    res.json({
      mode: 'openai',
      note: '',
      matches,
    });
  } catch (error) {
    if (error.status === 401 || error.code === 'invalid_api_key') {
      next(httpError(502, 'OpenAI rejected the API key.'));
      return;
    }
    next(error);
  }
};
