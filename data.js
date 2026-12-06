// Flashcard deck: static General Knowledge + Vocabulary facts.
// Each card: id, category, front (prompt), back (answer), explanation (optional extra context).

const DECK = [
  // ---- General Knowledge: Indian Polity ----
  { id: "gk1", category: "Polity", front: "How many fundamental rights are guaranteed by the Indian Constitution?", back: "6", explanation: "Right to Equality, Freedom, against Exploitation, to Freedom of Religion, Cultural & Educational Rights, and Constitutional Remedies." },
  { id: "gk2", category: "Polity", front: "Which Article of the Indian Constitution abolished untouchability?", back: "Article 17" },
  { id: "gk3", category: "Polity", front: "Who is known as the 'Father of the Indian Constitution'?", back: "Dr. B. R. Ambedkar" },
  { id: "gk4", category: "Polity", front: "How many schedules does the Indian Constitution originally have (current count)?", back: "12" },
  { id: "gk5", category: "Polity", front: "Which Amendment added the Right to Education as a Fundamental Right?", back: "86th Amendment (Article 21A)" },
  { id: "gk5a", category: "Polity", front: "Which Article provides the Right to Constitutional Remedies?", back: "Article 32" },
  { id: "gk5b", category: "Polity", front: "On what date was the Constitution of India adopted by the Constituent Assembly?", back: "26 November 1949", explanation: "Celebrated every year as Constitution Day (Samvidhan Divas)." },
  { id: "gk5c", category: "Polity", front: "On what date did the Constitution of India come into force?", back: "26 January 1950", explanation: "Celebrated every year as Republic Day." },
  { id: "gk5d", category: "Polity", front: "Which Amendment is known as the 'Mini Constitution' and added the words 'Socialist', 'Secular' and 'Integrity' to the Preamble?", back: "42nd Amendment, 1976" },
  { id: "gk5e", category: "Polity", front: "What is the minimum age to become the President of India?", back: "35 years" },

  // ---- General Knowledge: Geography ----
  { id: "gk6", category: "Geography", front: "Which is the longest river in India?", back: "Ganga" },
  { id: "gk7", category: "Geography", front: "Which is the largest desert in the world?", back: "Sahara Desert" },
  { id: "gk8", category: "Geography", front: "Mount Everest is located on the border of which two countries?", back: "Nepal and China (Tibet)" },
  { id: "gk9", category: "Geography", front: "Which Indian state has the longest coastline?", back: "Gujarat" },
  { id: "gk10", category: "Geography", front: "Which is the smallest continent by land area?", back: "Australia" },
  { id: "gk10a", category: "Geography", front: "Which is the highest mountain peak in the world?", back: "Mount Everest" },
  { id: "gk10b", category: "Geography", front: "Which is the largest ocean on Earth?", back: "Pacific Ocean" },
  { id: "gk10c", category: "Geography", front: "Which is the largest country in the world by area?", back: "Russia" },
  { id: "gk10d", category: "Geography", front: "Which town marks the southernmost tip of mainland India?", back: "Kanyakumari" },
  { id: "gk10e", category: "Geography", front: "Which Indian state is known as the 'Land of Five Rivers'?", back: "Punjab" },

  // ---- General Knowledge: History ----
  { id: "gk11", category: "History", front: "In which year did India gain independence?", back: "1947" },
  { id: "gk12", category: "History", front: "Who founded the Mughal Empire in India?", back: "Babur" },
  { id: "gk13", category: "History", front: "The Quit India Movement was launched in which year?", back: "1942" },
  { id: "gk14", category: "History", front: "Who was the first Governor-General of independent India?", back: "Lord Mountbatten" },
  { id: "gk15", category: "History", front: "Which battle established British control over Bengal (1757)?", back: "Battle of Plassey" },
  { id: "gk15a", category: "History", front: "In which year was the Indian National Congress founded?", back: "1885" },
  { id: "gk15b", category: "History", front: "Who was the first Prime Minister of independent India?", back: "Jawaharlal Nehru" },
  { id: "gk15c", category: "History", front: "In which year did the Jallianwala Bagh massacre take place?", back: "1919" },
  { id: "gk15d", category: "History", front: "In which year was the Non-Cooperation Movement launched by Gandhi?", back: "1920" },
  { id: "gk15e", category: "History", front: "Who is widely credited as a founder of the Indian National Congress?", back: "Allan Octavian Hume" },

  // ---- General Knowledge: Science ----
  { id: "gk16", category: "Science", front: "What is the chemical symbol for Gold?", back: "Au" },
  { id: "gk17", category: "Science", front: "Which organ in the human body produces insulin?", back: "Pancreas" },
  { id: "gk18", category: "Science", front: "What is the SI unit of electric current?", back: "Ampere" },
  { id: "gk19", category: "Science", front: "Which planet is known as the 'Red Planet'?", back: "Mars" },
  { id: "gk20", category: "Science", front: "What gas do plants absorb from the atmosphere for photosynthesis?", back: "Carbon dioxide (CO2)" },
  { id: "gk20a", category: "Science", front: "What is often called the 'powerhouse of the cell'?", back: "Mitochondria" },
  { id: "gk20b", category: "Science", front: "What is the chemical symbol for Sodium?", back: "Na" },
  { id: "gk20c", category: "Science", front: "Which vitamin does human skin produce on exposure to sunlight?", back: "Vitamin D" },
  { id: "gk20d", category: "Science", front: "What is the approximate speed of light in a vacuum?", back: "About 3 × 10^8 m/s (300,000 km/s)" },
  { id: "gk20e", category: "Science", front: "Which blood group is known as the universal donor?", back: "O negative" },

  // ---- General Knowledge: Static/Miscellaneous ----
  { id: "gk21", category: "Static GK", front: "Which is the national bird of India?", back: "Indian Peacock" },
  { id: "gk22", category: "Static GK", front: "Who composed India's national anthem?", back: "Rabindranath Tagore" },
  { id: "gk23", category: "Static GK", front: "Which city is known as the 'Silicon Valley of India'?", back: "Bengaluru" },
  { id: "gk24", category: "Static GK", front: "Which sport is associated with the term 'Duck' (score of zero)?", back: "Cricket" },
  { id: "gk25", category: "Static GK", front: "What does 'GDP' stand for?", back: "Gross Domestic Product" },
  { id: "gk25a", category: "Static GK", front: "Which is the national animal of India?", back: "Tiger" },
  { id: "gk25b", category: "Static GK", front: "Which is the national flower of India?", back: "Lotus" },
  { id: "gk25c", category: "Static GK", front: "What is the currency of Japan?", back: "Yen" },
  { id: "gk25d", category: "Static GK", front: "Who is popularly known as the 'Missile Man of India'?", back: "Dr. A. P. J. Abdul Kalam" },
  { id: "gk25e", category: "Static GK", front: "Which Indian city is known as the 'Pink City'?", back: "Jaipur" },

  // ---- Vocabulary ----
  { id: "voc1", category: "Vocabulary", front: "Meaning of 'Ephemeral'", back: "Lasting for a very short time", explanation: "Usage: Fame in that industry is often ephemeral." },
  { id: "voc2", category: "Vocabulary", front: "Meaning of 'Ubiquitous'", back: "Present or found everywhere", explanation: "Usage: Smartphones have become ubiquitous." },
  { id: "voc3", category: "Vocabulary", front: "Meaning of 'Candid'", back: "Truthful and straightforward; frank", explanation: "Usage: She gave a candid opinion about the proposal." },
  { id: "voc4", category: "Vocabulary", front: "Meaning of 'Meticulous'", back: "Showing great attention to detail; very careful", explanation: "Usage: He is meticulous about his work." },
  { id: "voc5", category: "Vocabulary", front: "Meaning of 'Pragmatic'", back: "Dealing with things sensibly and realistically", explanation: "Usage: We need a pragmatic solution, not an idealistic one." },
  { id: "voc6", category: "Vocabulary", front: "Antonym of 'Benevolent'", back: "Malevolent (unkind, having ill will)" },
  { id: "voc7", category: "Vocabulary", front: "Synonym of 'Austere'", back: "Severe / stern / strict in manner" },
  { id: "voc8", category: "Vocabulary", front: "Meaning of 'Procrastinate'", back: "To delay or postpone action" },
  { id: "voc9", category: "Vocabulary", front: "Meaning of 'Resilient'", back: "Able to recover quickly from difficulties; tough" },
  { id: "voc10", category: "Vocabulary", front: "Meaning of 'Verbose'", back: "Using more words than needed; wordy" },
  { id: "voc11", category: "Vocabulary", front: "Meaning of 'Diligent'", back: "Showing care and effort in one's work or duties" },
  { id: "voc12", category: "Vocabulary", front: "Meaning of 'Aesthetic'", back: "Concerned with beauty or the appreciation of beauty" },
  { id: "voc13", category: "Vocabulary", front: "Synonym of 'Eloquent'", back: "Fluent and persuasive in speaking or writing" },
  { id: "voc14", category: "Vocabulary", front: "Antonym of 'Verbose'", back: "Succinct / concise" },
  { id: "voc15", category: "Vocabulary", front: "Meaning of 'Gregarious'", back: "Fond of company; sociable" },
  { id: "voc16", category: "Vocabulary", front: "Meaning of 'Lucid'", back: "Clear and easy to understand" },
  { id: "voc17", category: "Vocabulary", front: "Meaning of 'Obsolete'", back: "No longer produced or used; out of date" },
  { id: "voc18", category: "Vocabulary", front: "Meaning of 'Tenacious'", back: "Holding firmly; persistent in maintaining something" },
  { id: "voc19", category: "Vocabulary", front: "Meaning of 'Volatile'", back: "Liable to change rapidly and unpredictably" },
  { id: "voc20", category: "Vocabulary", front: "Meaning of 'Zealous'", back: "Showing great energy and enthusiasm for a cause" },
];

const CATEGORIES = [...new Set(DECK.map(c => c.category))];
