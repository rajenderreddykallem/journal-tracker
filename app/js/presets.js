/*
 * Built-in activity sets. Each set is a list of categories; each category has
 * activities with a daily target in minutes. Add your own set here (or create
 * one in the app under Customize → Activity sets) and open a pull request.
 *
 * Rules: ids must be unique across the whole set and should never change once
 * people have logged data against them (minutes are stored by activity id).
 * Colours: blue, green, coral, purple, teal, gold.
 */
window.JT_PRESETS = [
  {
    id: 'balanced-growth',
    name: 'Career growth & family balance',
    description: 'Deep work for career growth, daily self care, and mindful family time.',
    cats: [
      { id: 'work', name: 'Work', color: 'blue', items: [
        { id: 'coding', name: 'Coding practice', t: 60 },
        { id: 'courses', name: 'Courses', t: 60 },
        { id: 'sysdesign', name: 'System design', t: 60 },
        { id: 'interview', name: 'Interview prep', t: 60 },
        { id: 'reading', name: 'Book reading', t: 60 }
      ] },
      { id: 'self', name: 'Self Care', color: 'green', items: [
        { id: 'workout', name: 'Workout', t: 30 },
        { id: 'meditation', name: 'Meditation', t: 30 },
        { id: 'articulation', name: 'Articulation training', t: 30 }
      ] },
      { id: 'family', name: 'Family', color: 'coral', items: [
        { id: 'polite', name: 'Polite speaking with family', t: 15 },
        { id: 'anger', name: 'Anger management', t: 15 },
        { id: 'calm', name: 'Staying calm', t: 15 },
        { id: 'teaching', name: 'Teaching kids', t: 15 },
        { id: 'fun', name: 'Fun activities', t: 15 }
      ] }
    ]
  },
  {
    id: 'student',
    name: 'Student & exam prep',
    description: 'Focused study blocks, a healthy body, and a life outside the books.',
    cats: [
      { id: 'st-study', name: 'Study', color: 'purple', items: [
        { id: 'st-lectures', name: 'Lectures & classes', t: 60 },
        { id: 'st-practice', name: 'Practice problems', t: 60 },
        { id: 'st-revision', name: 'Revision', t: 45 },
        { id: 'st-reading', name: 'Extra reading', t: 30 }
      ] },
      { id: 'st-health', name: 'Health', color: 'green', items: [
        { id: 'st-exercise', name: 'Exercise or sport', t: 30 },
        { id: 'st-walk', name: 'Walk outdoors', t: 20 },
        { id: 'st-sleep', name: 'Wind-down before sleep', t: 15 }
      ] },
      { id: 'st-life', name: 'Life', color: 'coral', items: [
        { id: 'st-home', name: 'Help at home', t: 20 },
        { id: 'st-friends', name: 'Call family or friends', t: 15 },
        { id: 'st-hobby', name: 'Hobby time', t: 30 }
      ] }
    ]
  },
  {
    id: 'wellness',
    name: 'Wellness & mindfulness',
    description: 'Gentle movement, a calm mind and meaningful connection.',
    cats: [
      { id: 'wl-body', name: 'Body', color: 'teal', items: [
        { id: 'wl-yoga', name: 'Yoga', t: 30 },
        { id: 'wl-walk', name: 'Mindful walk', t: 30 },
        { id: 'wl-stretch', name: 'Stretching', t: 10 }
      ] },
      { id: 'wl-mind', name: 'Mind', color: 'purple', items: [
        { id: 'wl-meditate', name: 'Meditation', t: 20 },
        { id: 'wl-breath', name: 'Breathwork', t: 10 },
        { id: 'wl-journal', name: 'Free writing', t: 15 },
        { id: 'wl-screen', name: 'Screen-free time', t: 60 }
      ] },
      { id: 'wl-connect', name: 'Connection', color: 'gold', items: [
        { id: 'wl-quality', name: 'Quality time with loved ones', t: 30 },
        { id: 'wl-kindness', name: 'An act of kindness', t: 10 },
        { id: 'wl-nature', name: 'Time in nature', t: 20 }
      ] }
    ]
  },
  {
    id: 'creator',
    name: 'Creator & freelancer',
    description: 'Client work and skills, steady energy, and a full personal life.',
    cats: [
      { id: 'cr-work', name: 'Deep Work', color: 'blue', items: [
        { id: 'cr-client', name: 'Client or project work', t: 120 },
        { id: 'cr-skill', name: 'Skill building', t: 60 },
        { id: 'cr-content', name: 'Content creation', t: 60 },
        { id: 'cr-outreach', name: 'Outreach & networking', t: 30 }
      ] },
      { id: 'cr-energy', name: 'Energy', color: 'green', items: [
        { id: 'cr-workout', name: 'Workout', t: 30 },
        { id: 'cr-walk', name: 'Walk & fresh air', t: 20 },
        { id: 'cr-breaks', name: 'Proper breaks', t: 15 }
      ] },
      { id: 'cr-personal', name: 'Personal', color: 'coral', items: [
        { id: 'cr-family', name: 'Family time', t: 30 },
        { id: 'cr-reading', name: 'Reading', t: 30 },
        { id: 'cr-plan', name: 'Plan tomorrow', t: 10 }
      ] }
    ]
  }
];

/* Fallback affirmations, used when no AI provider is configured. */
window.JT_AFFIRMATIONS = [
  'I show up for the work that builds my future, one focused hour at a time.',
  'I am calm, patient and present with the people I love.',
  'Every small step I take today compounds into the person I am becoming.',
  'I speak with kindness, and my words make my home lighter.',
  'My body is strong, my mind is clear, and my energy is steady.',
  'I welcome hard problems; they are how I grow.',
  'I choose progress over perfection and consistency over intensity.',
  'I learn something valuable every single day.',
  'When I feel anger rise, I pause, breathe and choose my response.',
  'I am prepared, capable and ready for the opportunities coming my way.',
  'My experience is an asset, and I keep adding to it with curiosity.',
  'I give the people I love my full attention.',
  'I finish what I start and I am proud of my discipline.',
  'Calm is my strength; I lead myself first.',
  'I trust the process and I honour the effort I put in today.',
  'I am grateful for today and I make it count.',
  'I communicate clearly and confidently.',
  'I rest without guilt and return with focus.',
  'I teach with patience and I keep learning from others.',
  'Today I do the next right thing, and that is enough.',
  'I protect my focus; my attention is my most valuable resource.',
  'I treat setbacks as information, not as verdicts.',
  'I am becoming more disciplined, more patient and more kind every day.',
  'I celebrate small wins; they add up to big change.'
];
