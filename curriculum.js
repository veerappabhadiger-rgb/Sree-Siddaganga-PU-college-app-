export const YEARS = [
  { key: '1', label: '1st PUC' },
  { key: '2', label: '2nd PUC' },
]

export const STREAMS = [
  { key: 'Science', combos: ['PCMB', 'PCMC'] },
  { key: 'Commerce', combos: ['Commerce'] },
  { key: 'Arts', combos: ['Arts'] },
]

export const MATERIAL_TYPES = ['Notes', 'Question Paper', 'Model Paper', 'Assignment', 'Video', 'Other']

const SUBJECTS = {
  PCMB: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Kannada', 'English'],
  PCMC: ['Physics', 'Chemistry', 'Mathematics', 'Computer Science', 'Kannada', 'English'],
  Commerce: ['Accountancy', 'Business Studies', 'Economics', 'Statistics', 'Kannada', 'English'],
  Arts: ['History', 'Political Science', 'Sociology', 'Economics', 'Kannada', 'English'],
}

export function comboFor(stream, combo) {
  if (stream === 'Science') return combo === 'PCMC' ? 'PCMC' : 'PCMB'
  return stream
}

export function subjectsFor(stream, combo) {
  return SUBJECTS[comboFor(stream, combo)] || []
}

export const CLASS_GROUPS = [
  { key: 'pcmb', name: 'Science PCMB', desc: 'PCMB students — Physics, Chemistry, Maths, Biology', color: '#4f46e5' },
  { key: 'pcmc', name: 'Science PCMC', desc: 'PCMC students — Physics, Chemistry, Maths, CS', color: '#7c3aed' },
  { key: 'commerce', name: 'Commerce', desc: 'Accountancy, Business Studies, Economics', color: '#0ea5e9' },
  { key: 'arts', name: 'Arts', desc: 'History, Political Science, Sociology', color: '#9333ea' },
]

export const groupKeyFor = (profile) =>
  profile?.stream === 'Science' ? (profile?.combo === 'PCMC' ? 'pcmc' : 'pcmb')
    : profile?.stream === 'Commerce' ? 'commerce'
      : profile?.stream === 'Arts' ? 'arts' : null

const PERIODS = ['9:00 – 9:50', '9:50 – 10:40', '11:00 – 11:50', '11:50 – 12:40', '1:30 – 2:20', '2:20 – 3:10']

export function timetableFor(stream, combo) {
  const sub = subjectsFor(stream, combo)
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return days.map((day, di) => ({
    day,
    periods: PERIODS.map((time, pi) => {
      if (pi === 5 && day === 'Sat') return { time, subject: 'Games / Library' }
      if (pi === 2 && (di === 2 || di === 4)) return { time, subject: 'Practical' }
      return { time, subject: sub[(di + pi) % sub.length] }
    }),
  }))
}

// Simple in-house question bank for the practice quiz.
export const QUIZ_BANK = {
  Physics: [
    { q: 'The SI unit of electric current is', o: ['Volt', 'Ampere', 'Ohm', 'Watt'], a: 1 },
    { q: 'A body in uniform circular motion has constant', o: ['Velocity', 'Speed', 'Acceleration', 'Momentum'], a: 1 },
    { q: 'The dimensional formula of force is', o: ['MLT⁻¹', 'MLT⁻²', 'ML²T⁻²', 'M⁰LT⁻¹'], a: 1 },
    { q: 'Work done by a force perpendicular to displacement is', o: ['Maximum', 'Zero', 'Negative', 'Infinite'], a: 1 },
    { q: 'Which law explains action and reaction?', o: ['First law', 'Second law', 'Third law', 'Gravitation'], a: 2 },
  ],
  Chemistry: [
    { q: 'The atomic number of carbon is', o: ['4', '6', '8', '12'], a: 1 },
    { q: 'pH of a neutral solution at 25°C is', o: ['0', '7', '14', '1'], a: 1 },
    { q: 'Which gas is produced when zinc reacts with dilute HCl?', o: ['Oxygen', 'Hydrogen', 'Chlorine', 'Nitrogen'], a: 1 },
    { q: 'The number of orbitals in the p subshell is', o: ['1', '2', '3', '5'], a: 2 },
    { q: 'IUPAC name of CH₃COOH is', o: ['Methanol', 'Ethanoic acid', 'Ethanal', 'Ethane'], a: 1 },
  ],
  Mathematics: [
    { q: 'The value of sin 30° is', o: ['1', '1/2', '√3/2', '0'], a: 1 },
    { q: 'If A has 3 elements, number of subsets of A is', o: ['3', '6', '8', '9'], a: 2 },
    { q: 'The derivative of x² with respect to x is', o: ['x', '2x', 'x²', '2'], a: 1 },
    { q: 'The slope of the line y = 3x + 2 is', o: ['2', '3', '−3', '1/3'], a: 1 },
    { q: '∫ x dx equals', o: ['x² + c', 'x²/2 + c', '2x + c', '1 + c'], a: 1 },
  ],
  Biology: [
    { q: 'The powerhouse of the cell is', o: ['Ribosome', 'Mitochondria', 'Nucleus', 'Golgi body'], a: 1 },
    { q: 'Photosynthesis mainly occurs in', o: ['Roots', 'Chloroplast', 'Mitochondria', 'Stem'], a: 1 },
    { q: 'Human blood group with no antigens is', o: ['A', 'B', 'AB', 'O'], a: 3 },
    { q: 'The basic unit of the kidney is', o: ['Neuron', 'Nephron', 'Alveolus', 'Villi'], a: 1 },
    { q: 'Mendel worked on which plant?', o: ['Rose', 'Pea', 'Maize', 'Rice'], a: 1 },
  ],
  'Computer Science': [
    { q: '1 byte equals how many bits?', o: ['4', '8', '16', '32'], a: 1 },
    { q: 'Which of these is a programming language?', o: ['HTML', 'Python', 'HTTP', 'SMTP'], a: 1 },
    { q: 'Binary of decimal 5 is', o: ['100', '101', '111', '110'], a: 1 },
    { q: 'CPU stands for', o: ['Central Process Unit', 'Central Processing Unit', 'Computer Personal Unit', 'Control Program Unit'], a: 1 },
  ],
  Accountancy: [
    { q: 'The accounting equation is', o: ['Assets = Liabilities − Capital', 'Assets = Liabilities + Capital', 'Capital = Assets + Liabilities', 'Liabilities = Assets + Capital'], a: 1 },
    { q: 'A debit note is issued by', o: ['Seller', 'Buyer', 'Bank', 'Auditor'], a: 1 },
    { q: 'Goodwill is a', o: ['Current asset', 'Intangible asset', 'Liability', 'Expense'], a: 1 },
    { q: 'Trial balance checks', o: ['Profit', 'Arithmetical accuracy', 'Cash balance', 'Stock value'], a: 1 },
  ],
  'Business Studies': [
    { q: 'The focus of management is', o: ['Machines', 'People', 'Money', 'Raw material'], a: 1 },
    { q: 'Which is a function of management?', o: ['Planning', 'Selling', 'Buying', 'Auditing'], a: 0 },
    { q: 'Partnership is governed by the', o: ['Companies Act', 'Indian Partnership Act 1932', 'Contract Act', 'Sale of Goods Act'], a: 1 },
  ],
  Economics: [
    { q: 'Law of demand states that price and demand are', o: ['Directly related', 'Inversely related', 'Unrelated', 'Equal'], a: 1 },
    { q: 'GDP stands for', o: ['Gross Domestic Product', 'General Domestic Price', 'Gross Demand Price', 'Global Domestic Product'], a: 0 },
    { q: 'The central bank of India is', o: ['SBI', 'RBI', 'NABARD', 'SEBI'], a: 1 },
    { q: 'Opportunity cost is the value of the', o: ['Next best alternative', 'Total cost', 'Fixed cost', 'Sunk cost'], a: 0 },
  ],
  Statistics: [
    { q: 'The most frequently occurring value is the', o: ['Mean', 'Median', 'Mode', 'Range'], a: 2 },
    { q: 'Median of 2, 4, 6, 8, 10 is', o: ['4', '5', '6', '8'], a: 2 },
    { q: 'Range equals', o: ['Max − Min', 'Max + Min', 'Mean × 2', 'Median / 2'], a: 0 },
  ],
  History: [
    { q: 'The Indian National Congress was founded in', o: ['1857', '1885', '1905', '1919'], a: 1 },
    { q: 'The Quit India Movement began in', o: ['1930', '1935', '1942', '1947'], a: 2 },
    { q: 'Who was known as the Iron Man of India?', o: ['Nehru', 'Patel', 'Bose', 'Tilak'], a: 1 },
  ],
  'Political Science': [
    { q: 'The Constitution of India came into force on', o: ['15 Aug 1947', '26 Jan 1950', '26 Nov 1949', '2 Oct 1950'], a: 1 },
    { q: 'Fundamental Rights are in Part', o: ['II', 'III', 'IV', 'V'], a: 1 },
    { q: 'The head of the Indian State is the', o: ['Prime Minister', 'President', 'Chief Justice', 'Speaker'], a: 1 },
  ],
  Kannada: [
    { q: 'ಕನ್ನಡ ಸಾಹಿತ್ಯದ ಆದಿಕವಿ ಯಾರು?', o: ['ಪಂಪ', 'ಪೊನ್ನ', 'ರನ್ನ', 'ಜನ್ನ'], a: 0 },
    { q: '“ಗೋವಿನ ಹಾಡು” ಕವನದ ಕರ್ತೃ', o: ['ಕುವೆಂಪು', 'ಬಿ.ಎಂ.ಶ್ರೀಕಂಠಯ್ಯ', 'ದ.ರಾ.ಬೇಂದ್ರೆ', 'ಗೋವಿಂದ ಪೈ'], a: 0 },
    { q: 'ಕರ್ನಾಟಕದ ರಾಜಧಾನಿ', o: ['ಮೈಸೂರು', 'ಬೆಂಗಳೂರು', 'ಹುಬ್ಬಳ್ಳಿ', 'ಮಂಗಳೂರು'], a: 1 },
  ],
  English: [
    { q: 'Choose the correct synonym of “brave”', o: ['Timid', 'Courageous', 'Weak', 'Slow'], a: 1 },
    { q: 'Pick the correct article: ___ honest man', o: ['a', 'an', 'the', 'no article'], a: 1 },
    { q: 'The past tense of “write” is', o: ['writed', 'wrote', 'written', 'writing'], a: 1 },
  ],
}

export const quizSubjectsFor = (stream, combo) =>
  subjectsFor(stream, combo).filter((s) => QUIZ_BANK[s])
