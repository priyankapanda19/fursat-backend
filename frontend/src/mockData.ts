// Mock data only. Replace with API calls once the backend endpoints exist.
export type Profile = {
  id: string;
  name: string;
  age: number;
  distance: string; // already rounded, never coordinates
  bio: string;
  interests: string[];
  mood?: string;
  photoUrl?: string | null;
  initials: string;
};

export type MatchPreview = {
  id: string;
  name: string;
  initials: string;
  lastMessage: string;
  time: string;
};

export type ChatMessage = {
  id: string;
  fromMe: boolean;
  text: string;
  time: string;
};

export const profiles: Profile[] = [
  {
    id: 'p1',
    name: 'Ananya',
    age: 26,
    distance: 'Less than 1 km away',
    bio: 'Coffee lover, weekend hiker, always looking for a good book recommendation.',
    interests: ['Hiking', 'Books', 'Coffee'],
    mood: 'Chill',
    initials: 'AN',
  },
  {
    id: 'p2',
    name: 'Meera',
    age: 24,
    distance: '3 km away',
    bio: 'Architecture student. Sketchbook always in my bag.',
    interests: ['Design', 'Film', 'Cycling'],
    initials: 'ME',
  },
  {
    id: 'p3',
    name: 'Kavya',
    age: 28,
    distance: '5 km away',
    bio: 'Runs in the morning, cooks in the evening.',
    interests: ['Running', 'Cooking'],
    mood: 'Want to talk',
    initials: 'KA',
  },
];

export const matches: MatchPreview[] = [
  { id: 'm1', name: 'Ananya', initials: 'AN', lastMessage: 'Sounds good, Saturday?', time: '10:42' },
  { id: 'm2', name: 'Rohan', initials: 'RO', lastMessage: 'See you at 6?', time: 'Yesterday' },
];

export const chatByMatch: Record<string, ChatMessage[]> = {
  m1: [
    { id: 'c1', fromMe: false, text: 'Hi! Coffee this weekend?', time: '10:30' },
    { id: 'c2', fromMe: true, text: 'Sounds good, Saturday?', time: '10:42' },
  ],
  m2: [{ id: 'c3', fromMe: false, text: 'See you at 6?', time: 'Yesterday' }],
};

export const currentUser = {
  name: 'Priya',
  age: 27,
  email: 'priya@example.com',
  initials: 'PR',
  bio: 'Building something new. Tea over coffee.',
  interests: ['Travel', 'Music', 'Tea'],
};
