// One line per day, same for everyone, rolls over at local midnight.
export const QUOTES = [
  "You don't have to feel ready to begin writing.",
  'Notice what you notice. That is already a kind of answer.',
  'A small honest sentence is worth more than a perfect page.',
  'Feelings are information, not instructions.',
  'You can be a work in progress and a whole person at once.',
  'Write it down, and it stops circling.',
  'The pattern you can name is a pattern you can change.',
  'Rest is part of the work, not a reward for it.',
  'Today only needs to be understood, not fixed.',
  'Curiosity about yourself is a quiet form of kindness.',
  'Small habits are how a character gets built.',
  'You can disagree with a thought without being at war with yourself.',
  'What you repeat becomes who you are. Choose gently.',
  'Some days the best you can do is describe the weather inside.',
  'Slow answers are still answers.',
  'Being kind to yourself is a skill, and skills improve with practice.',
  'Look at what you did, not only at what you meant to do.',
  'A bad day is a day, not a verdict.',
  'Your reactions make sense once you know where they come from.',
  'Change rarely announces itself. It shows up on ordinary Tuesdays.',
  'Say the true thing quietly, even if only to the page.',
  'You can be tired and still be growing.',
  'Attention is the first step of every habit.',
  'Not every thought deserves a reply.',
  'What drains you and what fills you are both worth writing down.',
  'Start with what is true today.',
  'Understanding yourself is not a destination. It is a habit of looking.',
  'The goal is not a calmer mind overnight, but a clearer one over time.',
  'Let one good question be enough for today.',
  'You have been more patient with others than with yourself. Try turning it around.',
  'Come back tomorrow. The page will still be here.',
]

export function quoteOfTheDay(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
  return QUOTES[day % QUOTES.length]
}
