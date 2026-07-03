// ============================================================
// InterviewBanker — Self-Test Question Bank (English)
// ============================================================

export interface Question {
  id: string; text: string; category: string; difficulty: "Easy" | "Medium" | "Hard";
  options: string[]; correctIndex: number; explanation: string;
}

export interface TestResult {
  id: string; date: string; category: string; score: number;
  totalQuestions: number; correctAnswers: number; timeSpent: number; difficulty: string;
}

export const QUESTIONS: Question[] = [
  // Algorithms
  { id: "q1", text: "What is the time complexity of binary search?", category: "Algorithms", difficulty: "Easy", options: ["O(n)", "O(log n)", "O(n^2)", "O(1)"], correctIndex: 1, explanation: "Binary search divides the search space in half each iteration, resulting in O(log n) time complexity." },
  { id: "q2", text: "Which sorting algorithm is stable?", category: "Algorithms", difficulty: "Medium", options: ["Quick Sort", "Heap Sort", "Merge Sort", "Shell Sort"], correctIndex: 2, explanation: "Merge Sort preserves the relative order of equal elements — it is stable. Quick Sort and Heap Sort are not stable." },
  { id: "q3", text: "What are the two key elements of dynamic programming?", category: "Algorithms", difficulty: "Medium", options: ["Recursion and Iteration", "Optimal Substructure and Overlapping Subproblems", "Divide and Conquer", "Greedy and Enumeration"], correctIndex: 1, explanation: "Dynamic programming relies on optimal substructure (local optimal -> global optimal) and overlapping subproblems (avoid recomputation)." },
  // Data Structures
  { id: "q4", text: "What is the average lookup time complexity of a hash table?", category: "Data Structures", difficulty: "Easy", options: ["O(n)", "O(log n)", "O(n^2)", "O(1)"], correctIndex: 3, explanation: "Hash tables use a hash function for direct addressing, giving O(1) average lookup time." },
  { id: "q5", text: "What data structure combination is used for an LRU cache?", category: "Data Structures", difficulty: "Hard", options: ["Array + Queue", "Hash Table + Doubly Linked List", "Stack + Queue", "Binary Tree + Heap"], correctIndex: 1, explanation: "Hash table provides O(1) lookup, doubly linked list maintains access order with O(1) insert/delete." },
  { id: "q6", text: "What is the advantage of a Red-Black tree over a regular BST?", category: "Data Structures", difficulty: "Medium", options: ["Less memory usage", "Guaranteed O(log n) operations", "Easier to implement", "Supports duplicate keys"], correctIndex: 1, explanation: "Red-Black trees are self-balancing, guaranteeing O(log n) worst-case time for all operations." },
  // C/C++
  { id: "q7", text: "What is the main difference between malloc and calloc in C?", category: "C/C++", difficulty: "Easy", options: ["malloc is faster", "calloc initializes allocated memory to zero", "malloc allocates more memory", "No difference"], correctIndex: 1, explanation: "calloc initializes all allocated bytes to zero; malloc does not initialize the memory." },
  { id: "q8", text: "How do virtual functions work in C++?", category: "C/C++", difficulty: "Medium", options: ["Compile-time polymorphism", "Through a vtable for runtime polymorphism", "Via macros", "Through function overloading"], correctIndex: 1, explanation: "Each class with virtual functions has a vtable; the correct function is resolved at runtime via pointer lookup." },
  { id: "q9", text: "What is a dangling pointer?", category: "C/C++", difficulty: "Easy", options: ["Pointer to freed memory", "Pointer to NULL", "Uninitialized pointer", "Both A and C"], correctIndex: 3, explanation: "A dangling pointer points to memory that has been freed, or is uninitialized — both are dangerous." },
  // Operating Systems
  { id: "q10", text: "What is the main difference between a process and a thread?", category: "Operating Systems", difficulty: "Easy", options: ["No difference", "Threads share process memory; processes are independent", "Processes share memory; threads do not", "Threads are heavier than processes"], correctIndex: 1, explanation: "Threads share the process memory space; each process has its own independent memory." },
  { id: "q11", text: "What are the four necessary conditions for deadlock?", category: "Operating Systems", difficulty: "Medium", options: ["Mutual exclusion, Hold & wait, No preemption, Circular wait", "Mutual exclusion, Synchronization, Preemption, Waiting", "Sharing, Waiting, Preemption, Circular", "Mutual exclusion, Sharing, Synchronization, Async"], correctIndex: 0, explanation: "Deadlock requires: mutual exclusion, hold and wait, no preemption, and circular wait. Break any one to prevent deadlock." },
  { id: "q12", text: "What is the primary purpose of virtual memory?", category: "Operating Systems", difficulty: "Medium", options: ["Speed up CPU", "Allow programs larger than physical RAM", "Reduce disk usage", "Speed up networking"], correctIndex: 1, explanation: "Virtual memory gives each process its own address space, enabling programs larger than physical memory and providing memory protection." },
  // Networking
  { id: "q13", text: "What is the main difference between TCP and UDP?", category: "Networking", difficulty: "Easy", options: ["TCP is faster", "TCP is connection-oriented and reliable; UDP is connectionless", "UDP is more secure", "No difference"], correctIndex: 1, explanation: "TCP establishes connections (3-way handshake) and guarantees delivery. UDP is connectionless with lower latency but no delivery guarantees." },
  { id: "q14", text: "What does HTTP status code 404 mean?", category: "Networking", difficulty: "Easy", options: ["Server Error", "Success", "Not Found", "Unauthorized"], correctIndex: 2, explanation: "404 Not Found means the server cannot find the requested resource." },
  { id: "q15", text: "What does DNS do?", category: "Networking", difficulty: "Easy", options: ["Encrypts data", "Resolves domain names to IP addresses", "Manages network connections", "Stores web content"], correctIndex: 1, explanation: "DNS (Domain Name System) translates human-readable domain names to machine-routable IP addresses." },
  // Databases
  { id: "q16", text: "What is the primary purpose of a database index?", category: "Databases", difficulty: "Easy", options: ["Increase storage", "Speed up data queries", "Backup data", "Encrypt data"], correctIndex: 1, explanation: "Indexes are like a book's table of contents — they enable fast data lookup without scanning every record." },
  { id: "q17", text: "What does the 'I' in ACID stand for?", category: "Databases", difficulty: "Medium", options: ["Index", "Isolation", "Integrity", "Inheritance"], correctIndex: 1, explanation: "ACID = Atomicity + Consistency + Isolation + Durability." },
  { id: "q18", text: "What is the difference between JOIN and LEFT JOIN in SQL?", category: "Databases", difficulty: "Medium", options: ["No difference", "LEFT JOIN keeps all rows from the left table; JOIN only returns matches", "JOIN is faster", "LEFT JOIN only works with two tables"], correctIndex: 1, explanation: "LEFT JOIN returns all rows from the left table regardless of whether there's a match in the right table (fills with NULL)." },
  // System Design
  { id: "q19", text: "When designing a URL shortener (like bit.ly), what is the core component?", category: "System Design", difficulty: "Hard", options: ["Frontend UI", "ID Generator + Key-Value Store", "Logging System", "Monitoring Dashboard"], correctIndex: 1, explanation: "The core is mapping long URLs to short codes — needs efficient ID generation (no collisions) and fast key-value lookups." },
  { id: "q20", text: "What is cache penetration and how do you prevent it?", category: "System Design", difficulty: "Hard", options: ["Cache expiry", "Querying non-existent data bypasses cache to hit DB directly", "Running out of cache memory", "Cache inconsistency"], correctIndex: 1, explanation: "Cache penetration = querying data that doesn't exist, forcing every request to hit the DB. Solutions: Bloom filter or cache null values." },
  // Software Engineering
  { id: "q21", text: "What does DRY stand for?", category: "Software Engineering", difficulty: "Easy", options: ["Don't Repeat Yourself", "Data Retrieval Yield", "Dynamic Rendering Yield", "Design Reactive Yield"], correctIndex: 0, explanation: "DRY (Don't Repeat Yourself) is a fundamental principle requiring code reuse and avoiding redundancy." },
  { id: "q22", text: "What does the Single Responsibility Principle (SRP) state?", category: "Software Engineering", difficulty: "Medium", options: ["A class should have only one reason to change", "A method should have one parameter", "A module should export one function", "A variable should be assigned once"], correctIndex: 0, explanation: "SRP: A class or module should have one, and only one, reason to change." },
  { id: "q23", text: "What is the primary purpose of unit testing?", category: "Software Engineering", difficulty: "Easy", options: ["Replace integration tests", "Verify individual code units work correctly", "Replace code review", "Optimize performance"], correctIndex: 1, explanation: "Unit tests validate that individual functions/methods produce correct outputs for given inputs." },
  // Frontend
  { id: "q24", text: "What is the main purpose of React's Virtual DOM?", category: "Frontend", difficulty: "Medium", options: ["Replace the real DOM", "Minimize DOM operations via diffing for better performance", "Increase render speed", "Store component state"], correctIndex: 1, explanation: "Virtual DOM computes differences in memory and batches real DOM updates, avoiding expensive reflows." },
  { id: "q25", text: "What is a closure in JavaScript?", category: "Frontend", difficulty: "Medium", options: ["A data type", "A function that remembers its outer scope variables", "An end-of-block marker", "Async/await syntax sugar"], correctIndex: 1, explanation: "A closure is a function that retains access to its lexical scope even when executed outside that scope." },
];

export const CATEGORIES = ["All", "Algorithms", "Data Structures", "C/C++", "Operating Systems", "Networking", "Databases", "System Design", "Software Engineering", "Frontend"];
export const DIFFICULTIES = ["All", "Easy", "Medium", "Hard"] as const;
export const DIFFICULTY_LABELS: Record<string, string> = { Easy: "Easy", Medium: "Medium", Hard: "Hard" };
