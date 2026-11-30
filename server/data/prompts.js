// Gentle writing prompts. They are invitations, never diagnoses, and are chosen from the user's submitted result.
const P = {
  EXT: {
    high: [
      'Who gave you energy lately, and what were you doing together?',
      'Is there a moment today when you wished for more quiet? What would it look like?',
      'Which plan or conversation are you looking forward to, and why that one?',
    ],
    low: [
      'What does a good evening alone look like for you right now?',
      'Is there one person you would like to hear from this week? Write what you would say.',
      'When did you last speak up and feel glad you did?',
    ],
  },
  AGR: {
    high: [
      'Where did you put someone else first today? What did you need in that moment?',
      'Is there something you have been agreeing to that you would rather say no to?',
      'Write about a kindness you gave and one you let yourself receive.',
    ],
    low: [
      'Where did you stand your ground today, and how did it feel afterwards?',
      'Is there someone whose point of view you could try on for a minute?',
      'What is a disagreement you have been carrying? What would a fair outcome be?',
    ],
  },
  CSN: {
    high: [
      'What did you finish today that you are quietly proud of?',
      'Where could "good enough" replace "perfect" this week?',
      'What would you do tomorrow if you had no list at all?',
    ],
    low: [
      'What is one small thing you could start in five minutes?',
      'Which routine, however tiny, helped you today?',
      'What keeps getting pushed back, and what is the smallest first step?',
    ],
  },
  OPN: {
    high: [
      'What idea has been on your mind, and where might it lead?',
      'What did you notice today that most people would walk past?',
      'Which familiar thing could you do differently tomorrow, just to see?',
    ],
    low: [
      'What routine or place makes you feel at home? Describe it.',
      'What is something new you could try in a very small way?',
      'Which tried-and-true habit has served you well lately?',
    ],
  },
  EST: {
    high: [
      'What is weighing on you most right now? Write it out as plainly as you can.',
      'What helped you feel steadier today, even a little?',
      'If a friend felt the way you do today, what would you tell them?',
    ],
    low: [
      'What kept you steady today, and can you lean on it again?',
      'Was there a moment that stirred something unexpected in you? Describe it.',
      'What helps you stay level when things get busy?',
    ],
  },
}

const GENERAL = [
  'What is one moment from today you would like to remember?',
  'What are you grateful for that you almost overlooked?',
  'What gave you energy today, and what drained it?',
  'What did you learn about yourself this week?',
  'Describe today in three words, then explain the middle one.',
  'What would make tomorrow feel a little lighter?',
]

// traits: [{ code, name, percentile }] from the user's latest submitted result, or null.
export function promptsFor(traits, day) {
  const pick = (list, i) => list[((i % list.length) + list.length) % list.length]
  if (!Array.isArray(traits) || traits.length === 0) {
    return { basis: null, prompts: [0, 1, 2].map((k) => pick(GENERAL, day + k)) }
  }
  const lead = traits.reduce((a, b) => (Math.abs(b.percentile - 50) > Math.abs(a.percentile - 50) ? b : a))
  const bucket = P[lead.code]?.[lead.percentile >= 50 ? 'high' : 'low']
  if (!bucket) return { basis: null, prompts: [0, 1, 2].map((k) => pick(GENERAL, day + k)) }
  return { basis: lead.name, prompts: [pick(bucket, day), pick(bucket, day + 1), pick(GENERAL, day)] }
}
