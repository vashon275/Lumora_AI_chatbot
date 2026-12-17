import type { KnowledgeCategory } from '../types/chat';

export interface KnowledgeEntry {
  id: string;
  category: KnowledgeCategory;
  title: string;
  sampleQuestions: string[];
  phrases: string[];
  keywords: string[];
  /** Minimum matched keywords needed if no exact question or phrase matched */
  minKeywordMatches?: number;
  answer: string;
}

export const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  // =========================================================================
  // 1. GREETINGS & CONVERSATIONAL BASICS
  // =========================================================================
  {
    id: 'greeting-hello',
    category: 'Greetings',
    title: 'General Greeting',
    sampleQuestions: ['Hello', 'Hi', 'Hey', 'Hi Lumora', 'Hello there'],
    phrases: ['hello', 'hi', 'hey', 'hey there', 'hi there', 'hello there', 'greetings', 'yo'],
    keywords: ['hello', 'hi', 'hey', 'greetings'],
    answer:
      "Hello! I'm **Lumora AI**, your intelligent chatbot. I can answer questions on Artificial Intelligence, programming, technology, and general knowledge—or chat with you using Gemini AI. What would you like to explore today?",
  },
  {
    id: 'greeting-morning',
    category: 'Greetings',
    title: 'Morning Greeting',
    sampleQuestions: ['Good morning', 'Morning Lumora'],
    phrases: ['good morning', 'morning'],
    keywords: ['morning'],
    answer:
      'Good morning! Wishing you a productive and curious day ahead. Ask me anything about AI, coding, technology, or general knowledge to get started.',
  },
  {
    id: 'greeting-afternoon',
    category: 'Greetings',
    title: 'Afternoon Greeting',
    sampleQuestions: ['Good afternoon'],
    phrases: ['good afternoon', 'afternoon'],
    keywords: ['afternoon'],
    answer:
      'Good afternoon! How can I assist you today? Feel free to ask a question or pick one of the suggested topics.',
  },
  {
    id: 'greeting-evening',
    category: 'Greetings',
    title: 'Evening Greeting',
    sampleQuestions: ['Good evening'],
    phrases: ['good evening', 'evening'],
    keywords: ['evening'],
    answer:
      'Good evening! Whether you are studying programming, researching AI, or exploring tech concepts, I am ready to help.',
  },
  {
    id: 'greeting-how-are-you',
    category: 'Greetings',
    title: 'Wellbeing Check',
    sampleQuestions: ['How are you?', 'How are you doing?'],
    phrases: ['how are you', 'how are you doing', 'how is it going', 'whats up'],
    keywords: [],
    answer:
      "I'm functioning smoothly and ready to help! How are you doing today, and what topic can I help you learn about?",
  },
  {
    id: 'meta-identity',
    category: 'Greetings',
    title: 'About Lumora AI',
    sampleQuestions: ['Who are you?', 'What is Lumora AI?', 'What can you do?'],
    phrases: ['who are you', 'what are you', 'what is lumora', 'what can you do', 'your name'],
    keywords: ['lumora', 'identity', 'capabilities'],
    answer:
      "I'm **Lumora AI**, an educational AI chatbot built with React, TypeScript, Tailwind CSS, basic NLP text matching, and optional Google Gemini API integration.\n\n- **Predefined Knowledge Base:** Fast answers on AI, programming, technology, and general knowledge.\n- **Basic NLP Pipeline:** Lowercase normalization, punctuation cleaning, tokenization, and keyword matching.\n- **Gemini AI Fallback:** Handles open-ended questions when no predefined match exists.",
  },
  {
    id: 'greeting-thanks',
    category: 'Greetings',
    title: 'Gratitude',
    sampleQuestions: ['Thank you', 'Thanks', 'Thanks a lot'],
    phrases: ['thank you', 'thanks', 'thanks a lot', 'appreciate it'],
    keywords: ['thanks', 'thank', 'appreciate'],
    answer:
      "You're very welcome! Let me know if you have another question about AI, programming, or anything else.",
  },
  {
    id: 'greeting-bye',
    category: 'Greetings',
    title: 'Farewell',
    sampleQuestions: ['Bye', 'Goodbye', 'See you later'],
    phrases: ['bye', 'goodbye', 'see you', 'see you later', 'good night'],
    keywords: ['bye', 'goodbye'],
    answer:
      'Goodbye! Feel free to return whenever you want to test more questions or explore new topics.',
  },

  // =========================================================================
  // 2. ARTIFICIAL INTELLIGENCE
  // =========================================================================
  {
    id: 'ai-definition',
    category: 'Artificial Intelligence',
    title: 'What is Artificial Intelligence?',
    sampleQuestions: ['What is Artificial Intelligence?', 'Explain AI', 'Define AI'],
    phrases: ['artificial intelligence', 'what is ai', 'explain ai', 'define ai'],
    keywords: ['ai', 'artificial', 'intelligence'],
    minKeywordMatches: 2,
    answer:
      '**Artificial Intelligence (AI)** is the branch of computer science focused on building systems capable of performing tasks that typically require human intelligence—such as understanding language, recognizing patterns, reasoning, and making decisions.\n\nCommon AI subfields include Machine Learning, Natural Language Processing (NLP), Computer Vision, and Robotics.',
  },
  {
    id: 'ai-machine-learning',
    category: 'Artificial Intelligence',
    title: 'Machine Learning',
    sampleQuestions: ['What is Machine Learning?', 'How does ML work?'],
    phrases: ['machine learning', 'what is ml', 'supervised learning', 'unsupervised learning'],
    keywords: ['machine', 'learning', 'ml', 'training', 'model', 'dataset'],
    minKeywordMatches: 2,
    answer:
      '**Machine Learning (ML)** is a subset of AI where computers learn patterns directly from data instead of following explicitly programmed rules.\n\n- **Supervised Learning:** Learns from labeled examples (e.g., spam detection).\n- **Unsupervised Learning:** Finds hidden clusters or patterns in unlabeled data.\n- **Reinforcement Learning:** Learns by trial and error using rewards and penalties.',
  },
  {
    id: 'ai-deep-learning',
    category: 'Artificial Intelligence',
    title: 'Deep Learning & Neural Networks',
    sampleQuestions: ['What is Deep Learning?', 'What are Neural Networks?'],
    phrases: ['deep learning', 'neural network', 'neural networks'],
    keywords: ['deep', 'learning', 'neural', 'network', 'layers', 'perceptron'],
    minKeywordMatches: 2,
    answer:
      '**Deep Learning** is a specialized branch of Machine Learning that uses multi-layered **Artificial Neural Networks** inspired by the structure of the human brain. Each layer transforms raw inputs (like pixels or words) into higher-level representations, powering modern image recognition, speech synthesis, and large language models.',
  },
  {
    id: 'ai-nlp',
    category: 'Artificial Intelligence',
    title: 'Natural Language Processing (NLP)',
    sampleQuestions: ['What is NLP?', 'Explain Natural Language Processing'],
    phrases: ['natural language processing', 'what is nlp', 'text preprocessing', 'tokenization'],
    keywords: ['nlp', 'natural', 'language', 'processing', 'tokenization', 'stemming'],
    minKeywordMatches: 2,
    answer:
      '**Natural Language Processing (NLP)** enables computers to read, understand, and generate human language. Even this chatbot uses foundational NLP steps:\n\n1. **Lowercase conversion** so `"Hello"` and `"hello"` match consistently.\n2. **Punctuation removal** to clean noisy characters.\n3. **Tokenization & stop-word filtering** to extract meaningful keywords for matching.',
  },
  {
    id: 'ai-generative-llm',
    category: 'Artificial Intelligence',
    title: 'Generative AI & LLMs',
    sampleQuestions: ['What is Generative AI?', 'What is an LLM?'],
    phrases: ['generative ai', 'large language model', 'large language models', 'what is llm', 'gemini'],
    keywords: ['generative', 'llm', 'transformer', 'prompt'],
    minKeywordMatches: 2,
    answer:
      '**Generative AI** creates new content—such as text, code, images, or audio—based on patterns learned from large training datasets. **Large Language Models (LLMs)** like Google Gemini use the Transformer architecture to predict and generate coherent, context-aware responses.',
  },

  // =========================================================================
  // 3. PROGRAMMING
  // =========================================================================
  {
    id: 'prog-basics',
    category: 'Programming',
    title: 'What is Programming?',
    sampleQuestions: ['What is programming?', 'What is coding?'],
    phrases: ['what is programming', 'what is coding', 'computer programming'],
    keywords: ['programming', 'coding', 'programmer', 'code'],
    minKeywordMatches: 2,
    answer:
      '**Programming** is the process of writing structured instructions (code) that a computer can execute to solve problems or automate tasks. Languages like Python, JavaScript, TypeScript, Java, and C++ let developers express logic in human-readable syntax.',
  },
  {
    id: 'prog-python',
    category: 'Programming',
    title: 'Python Programming',
    sampleQuestions: ['What is Python?', 'Why is Python popular for AI?'],
    phrases: ['what is python', 'python programming', 'python language'],
    keywords: ['python'],
    answer:
      '**Python** is a high-level, beginner-friendly programming language prized for its clean, readable syntax. It is the leading language for Artificial Intelligence, data science, and backend automation thanks to ecosystems like NumPy, pandas, PyTorch, and scikit-learn.',
  },
  {
    id: 'prog-javascript-ts',
    category: 'Programming',
    title: 'JavaScript & TypeScript',
    sampleQuestions: ['What is JavaScript?', 'What is TypeScript?', 'Difference between JavaScript and TypeScript'],
    phrases: ['what is javascript', 'what is typescript', 'javascript and typescript'],
    keywords: ['javascript', 'typescript', 'js', 'ts'],
    answer:
      '**JavaScript** is the core programming language of the web, making pages interactive in the browser and powering servers via Node.js. **TypeScript** builds on JavaScript by adding static type checking, helping catch bugs early and keeping large applications maintainable.',
  },
  {
    id: 'prog-react-nextjs',
    category: 'Programming',
    title: 'React & Modern Web UI',
    sampleQuestions: ['What is React?', 'What is Next.js?'],
    phrases: ['what is react', 'what is nextjs', 'what is next js', 'react framework'],
    keywords: ['react', 'nextjs', 'jsx', 'components'],
    answer:
      '**React** is a component-based JavaScript library for building interactive user interfaces with declarative state. Frameworks like **Next.js** and **Vite** pair with React to provide fast bundling, routing, and server-side API endpoints.',
  },
  {
    id: 'prog-html-css',
    category: 'Programming',
    title: 'HTML, CSS & Tailwind',
    sampleQuestions: ['What is HTML and CSS?', 'What is Tailwind CSS?'],
    phrases: ['html and css', 'what is html', 'what is css', 'tailwind css'],
    keywords: ['html', 'css', 'tailwind', 'stylesheet'],
    answer:
      '**HTML** defines the semantic structure of a web page (headings, buttons, inputs), while **CSS** controls its visual presentation (colors, spacing, layout, animations). **Tailwind CSS** provides utility classes so developers can craft responsive designs rapidly.',
  },
  {
    id: 'prog-algorithms',
    category: 'Programming',
    title: 'Algorithms & Data Structures',
    sampleQuestions: ['What is an algorithm?', 'Explain data structures'],
    phrases: ['what is an algorithm', 'data structure', 'data structures', 'time complexity'],
    keywords: ['algorithm', 'algorithms', 'complexity', 'sorting', 'array', 'tree'],
    answer:
      'An **algorithm** is a finite, step-by-step procedure for solving a problem, while **data structures** (arrays, hash maps, trees, graphs) organize data efficiently in memory. Choosing the right pairing directly improves speed and scalability.',
  },
  {
    id: 'prog-git',
    category: 'Programming',
    title: 'Git & Version Control',
    sampleQuestions: ['What is Git?', 'Explain version control'],
    phrases: ['what is git', 'version control', 'github'],
    keywords: ['git', 'github', 'commit', 'branch', 'repository'],
    answer:
      '**Git** is a distributed version control system that tracks changes to source code over time. It lets developers create branches for new features, revert mistakes safely, and collaborate through platforms like GitHub.',
  },
  {
    id: 'prog-api',
    category: 'Programming',
    title: 'APIs & REST',
    sampleQuestions: ['What is an API?', 'How does a REST API work?'],
    phrases: ['what is an api', 'what is api', 'rest api', 'http request'],
    keywords: ['api', 'rest', 'endpoint', 'json', 'http'],
    minKeywordMatches: 1,
    answer:
      'An **API (Application Programming Interface)** is a contract that allows two software systems to communicate. In web apps, a **REST API** exchanges JSON data over HTTP methods like `GET`, `POST`, `PUT`, and `DELETE` while keeping sensitive keys secure on the server.',
  },

  // =========================================================================
  // 4. TECHNOLOGY
  // =========================================================================
  {
    id: 'tech-cloud',
    category: 'Technology',
    title: 'Cloud Computing',
    sampleQuestions: ['What is Cloud Computing?', 'Explain the cloud'],
    phrases: ['cloud computing', 'what is the cloud', 'aws', 'google cloud'],
    keywords: ['cloud', 'computing', 'serverless', 'iaas', 'paas', 'saas'],
    minKeywordMatches: 1,
    answer:
      '**Cloud Computing** delivers computing resources—servers, storage, databases, networking, and AI models—over the internet on demand. Instead of maintaining physical hardware, teams scale infrastructure elastically and pay for what they use.',
  },
  {
    id: 'tech-cybersecurity',
    category: 'Technology',
    title: 'Cybersecurity',
    sampleQuestions: ['What is Cybersecurity?', 'How does encryption protect data?'],
    phrases: ['cybersecurity', 'cyber security', 'information security', 'what is encryption'],
    keywords: ['cybersecurity', 'security', 'encryption', 'phishing', 'firewall', 'authentication'],
    minKeywordMatches: 1,
    answer:
      '**Cybersecurity** is the practice of protecting systems, networks, and data from unauthorized access or attacks. Core defenses include **encryption** (scrambling data so only authorized keys can read it), **multi-factor authentication**, and keeping API secrets on the server.',
  },
  {
    id: 'tech-internet',
    category: 'Technology',
    title: 'How the Internet Works',
    sampleQuestions: ['How does the Internet work?', 'What is DNS?'],
    phrases: ['how does the internet work', 'what is the internet', 'what is dns', 'ip address'],
    keywords: ['internet', 'dns', 'tcp', 'packet', 'router', 'protocol'],
    minKeywordMatches: 1,
    answer:
      'The **Internet** is a global network of interconnected computers communicating via standardized protocols like **TCP/IP**. When you visit a URL, **DNS** translates the domain name into an IP address, and data travels across routers in small packets using HTTPS.',
  },
  {
    id: 'tech-database',
    category: 'Technology',
    title: 'Databases (SQL vs NoSQL)',
    sampleQuestions: ['What is a database?', 'SQL vs NoSQL'],
    phrases: ['what is a database', 'sql vs nosql', 'relational database'],
    keywords: ['database', 'databases', 'sql', 'nosql', 'postgres', 'firestore'],
    answer:
      'A **database** stores and retrieves structured data reliably. **SQL databases** (like PostgreSQL) organize data into tables with strict schemas and relationships, while **NoSQL databases** (like Firestore or MongoDB) store flexible documents for rapid iteration.',
  },
  {
    id: 'tech-quantum',
    category: 'Technology',
    title: 'Quantum Computing',
    sampleQuestions: ['What is Quantum Computing?'],
    phrases: ['quantum computing', 'quantum computer', 'qubit'],
    keywords: ['quantum', 'qubit', 'qubits', 'superposition'],
    answer:
      '**Quantum Computing** harnesses quantum mechanics—such as superposition and entanglement—using **qubits** that can represent 0, 1, or combinations of both simultaneously. This enables breakthroughs in cryptography, materials science, and optimization.',
  },

  // =========================================================================
  // 5. GENERAL KNOWLEDGE
  // =========================================================================
  {
    id: 'gk-solar-system',
    category: 'General Knowledge',
    title: 'The Solar System',
    sampleQuestions: ['How many planets are in the solar system?', 'Tell me about the solar system'],
    phrases: ['solar system', 'planets in the solar system', 'largest planet'],
    keywords: ['planet', 'planets', 'solar', 'mercury', 'jupiter', 'mars', 'sun'],
    minKeywordMatches: 2,
    answer:
      'Our **Solar System** has **8 official planets** orbiting the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune. Jupiter is the largest planet, while Mercury is the closest to the Sun.',
  },
  {
    id: 'gk-speed-of-light',
    category: 'General Knowledge',
    title: 'Speed of Light',
    sampleQuestions: ['What is the speed of light?'],
    phrases: ['speed of light', 'how fast is light'],
    keywords: ['speed', 'light', 'vacuum'],
    minKeywordMatches: 2,
    answer:
      'The **speed of light** in a vacuum is approximately **299,792 kilometers per second** (about 186,282 miles per second). Sunlight takes roughly **8 minutes and 20 seconds** to reach Earth.',
  },
  {
    id: 'gk-photosynthesis',
    category: 'General Knowledge',
    title: 'Photosynthesis',
    sampleQuestions: ['What is photosynthesis?'],
    phrases: ['what is photosynthesis', 'how do plants make food'],
    keywords: ['photosynthesis', 'chlorophyll'],
    answer:
      '**Photosynthesis** is the process by which green plants, algae, and certain bacteria convert sunlight, water, and carbon dioxide into glucose (energy) and oxygen using **chlorophyll**.',
  },
  {
    id: 'gk-water-cycle',
    category: 'General Knowledge',
    title: 'The Water Cycle',
    sampleQuestions: ['Explain the water cycle', 'What is the water cycle?'],
    phrases: ['water cycle', 'evaporation and condensation'],
    keywords: ['evaporation', 'condensation', 'precipitation', 'water'],
    minKeywordMatches: 2,
    answer:
      'The **Water Cycle** describes the continuous movement of water on Earth through **evaporation** (turning into vapor), **condensation** (forming clouds), **precipitation** (rain or snow), and **collection** back into rivers and oceans.',
  },
  {
    id: 'gk-pi',
    category: 'General Knowledge',
    title: 'Value of Pi',
    sampleQuestions: ['What is the value of Pi?'],
    phrases: ['value of pi', 'what is pi', 'pi number'],
    keywords: ['pi', 'circumference', 'diameter'],
    minKeywordMatches: 2,
    answer:
      '**Pi (π)** is a mathematical constant representing the ratio of a circle’s circumference to its diameter, approximately equal to **3.14159**. It is an irrational number, meaning its decimal digits continue infinitely without repeating.',
  },
  {
    id: 'gk-continents',
    category: 'General Knowledge',
    title: 'Continents of the World',
    sampleQuestions: ['How many continents are there?', 'Name the 7 continents'],
    phrases: ['how many continents', 'seven continents', 'name the continents'],
    keywords: ['continent', 'continents'],
    answer:
      'There are **7 continents** on Earth: **Asia, Africa, North America, South America, Antarctica, Europe, and Australia (Oceania)**. Asia is the largest by both land area and population.',
  },
];

export interface SuggestedPrompt {
  label: string;
  question: string;
  category: KnowledgeCategory;
}

export const SUGGESTED_QUESTIONS: SuggestedPrompt[] = [
  {
    label: 'Hello, Lumora!',
    question: 'Hello! Who are you and what can you do?',
    category: 'Greetings',
  },
  {
    label: 'What is Artificial Intelligence?',
    question: 'What is Artificial Intelligence?',
    category: 'Artificial Intelligence',
  },
  {
    label: 'How does NLP work?',
    question: 'What is NLP and how does text preprocessing work?',
    category: 'Artificial Intelligence',
  },
  {
    label: 'Why Python for AI?',
    question: 'What is Python and why is it popular for AI?',
    category: 'Programming',
  },
  {
    label: 'Explain Cloud Computing',
    question: 'What is Cloud Computing?',
    category: 'Technology',
  },
  {
    label: 'How many planets exist?',
    question: 'How many planets are in the solar system?',
    category: 'General Knowledge',
  },
];
