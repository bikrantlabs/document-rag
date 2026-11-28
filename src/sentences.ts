export type Sentence = { id: number; text: string };

export type SentenceWithEmbeddings = Sentence & { embeddings: number[] };

export const sentences = [
  {
    id: 1,
    text: "How to deploy applications using Docker",
  },
  {
    id: 2,
    text: "Introduction to PostgreSQL database management",
  },
  {
    id: 3,
    text: "Building REST APIs using Node.js and Express",
  },
  {
    id: 4,
    text: "Understanding how machine learning algorithms work",
  },
  {
    id: 5,
    text: "How to configure Nginx as a reverse proxy",
  },
  {
    id: 6,
    text: "Learning the fundamentals of cloud computing",
  },
  {
    id: 7,
    text: "How to implement authentication using JWT",
  },
  {
    id: 8,
    text: "Understanding database indexing and query optimization",
  },
  {
    id: 9,
    text: "How to build responsive websites using React",
  },
  {
    id: 10,
    text: "Introduction to neural networks and deep learning",
  },
  {
    id: 11,
    text: "How to manage application state in React",
  },
  {
    id: 12,
    text: "Understanding container orchestration with Kubernetes",
  },
  {
    id: 13,
    text: "How to secure a web application against common attacks",
  },
  {
    id: 14,
    text: "Introduction to computer networking and TCP/IP",
  },
  {
    id: 15,
    text: "How to implement caching using Redis",
  },
  {
    id: 16,
    text: "Understanding object-oriented programming principles",
  },
  {
    id: 17,
    text: "How to automate software testing with Playwright",
  },
  {
    id: 18,
    text: "Introduction to distributed systems and microservices",
  },
  {
    id: 19,
    text: "How to optimize website performance and loading speed",
  },
  {
    id: 20,
    text: "Understanding Git branches, commits, and merge conflicts",
  },
];
