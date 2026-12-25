export interface LearningPathStep {
  step: number;
  title: string;
  description: string;
  postSlug: string;
  level: "Beginner" | "Beginner to Intermediate" | "Intermediate" | "Advanced";
}

export interface ArticleGroup {
  name: string;
  description: string;
  postSlugs: string[];
}

export interface TopicHub {
  slug: string;
  name: string;
  title: string;
  description: string;
  intro: string;
  /** Optional visual roadmap that covers this hub's subject. */
  roadmapHref?: string;
  learningPath: LearningPathStep[];
  groups: ArticleGroup[];
  relatedTopicSlugs: string[];
}

export const TOPIC_HUBS: Record<string, TopicHub> = {
  cpp: {
    slug: "cpp",
    roadmapHref: "/cpp-roadmap/",
    name: "C++",
    title: "C++ Programming & Systems Engineering",
    description:
      "A complete curriculum from modern C++ language fundamentals to memory management, pointers, references, STL internals, and high-performance engineering.",
    intro:
      "C++ gives software engineers direct control over memory, hardware resources, and computational performance. This topic hub provides a comprehensive roadmap starting from foundational variables, streams, and control flow, through pointers and const correctness, up to dynamic heap mechanics and STL container internals.",
    learningPath: [
      {
        step: 1,
        title: "C++ Variables and Data Types",
        description:
          "Memory representation, primitive types, modifiers, sizeof inspections, and static_cast.",
        postSlug: "cpp-variables-and-data-types",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Input and Output in C++",
        description:
          "Standard streams (cin, cout, cerr), newline performance, multi-word getline, and iomanip formatting.",
        postSlug: "cpp-input-and-output",
        level: "Beginner",
      },
      {
        step: 3,
        title: "C++ Operators & Precedence",
        description:
          "Arithmetic, logical, bitwise masking, prefix vs postfix increment, and short-circuit evaluation.",
        postSlug: "cpp-operators",
        level: "Beginner",
      },
      {
        step: 4,
        title: "Conditional Statements & Branching",
        description:
          "Decision-making with if-else, modern C++17 init-statements, switch cases, and fallthrough rules.",
        postSlug: "cpp-conditional-statements",
        level: "Beginner",
      },
      {
        step: 5,
        title: "Loops & Iteration in C++",
        description:
          "for, while, do-while, modern range-based loops, break, continue, and matrix nesting.",
        postSlug: "cpp-loops",
        level: "Beginner",
      },
      {
        step: 6,
        title: "Functions, Scope, and Prototypes",
        description:
          "Modular architecture, function signatures, prototypes, default arguments, overloading, and pass-by-value.",
        postSlug: "cpp-functions",
        level: "Beginner",
      },
      {
        step: 7,
        title: "Namespaces & Scope Resolution",
        description:
          "Preventing name collisions, the scope resolution operator (::), using declarations vs directives, and anonymous namespaces.",
        postSlug: "cpp-namespaces",
        level: "Beginner",
      },
      {
        step: 8,
        title: "Arrays & Memory Layout",
        description:
          "Contiguous memory layouts, zero-based indexing offsets, array decay, and modern std::array.",
        postSlug: "cpp-arrays",
        level: "Beginner",
      },
      {
        step: 9,
        title: "Strings: std::string vs C-Strings",
        description:
          "Dynamic string management, character indexing, concatenation, substring slicing, and find.",
        postSlug: "cpp-strings",
        level: "Beginner",
      },
      {
        step: 10,
        title: "Pointers & Memory Addresses",
        description:
          "Address-of operator, dereferencing, nullptr, pointer arithmetic, and heap basics with new and delete.",
        postSlug: "cpp-pointers",
        level: "Intermediate",
      },
      {
        step: 11,
        title: "References & Aliases",
        description:
          "Direct aliases, immutable bindings, const references, temporary binding, and reference vs pointer comparisons.",
        postSlug: "cpp-references",
        level: "Intermediate",
      },
      {
        step: 12,
        title: "Pass by Value vs Pass by Reference",
        description:
          "Call stack mechanics, CPU hardware registers, const T& read-only performance, and parameter decision trees.",
        postSlug: "cpp-pass-by-value-vs-pass-by-reference",
        level: "Intermediate",
      },
      {
        step: 13,
        title: "const Correctness & constexpr",
        description:
          "Immutability contracts, decoding pointer constness variations, const member functions, and compile-time constexpr.",
        postSlug: "cpp-const",
        level: "Intermediate",
      },
      {
        step: 14,
        title: "Dynamic Memory Allocation & Heap Mechanics",
        description:
          "Deep dive into heap lifecycle, raw new/delete allocation patterns, memory leaks, and segmentation faults.",
        postSlug: "dynamic-memory-allocation",
        level: "Intermediate",
      },
      {
        step: 15,
        title: "Mastering std::list & STL Linked Containers",
        description:
          "Doubly-linked node architecture, iterator invalidation rules, and cache-locality trade-offs.",
        postSlug: "list-in-cpp",
        level: "Advanced",
      },
      {
        step: 16,
        title: "Algorithmic Optimization & Raw Arithmetic",
        description:
          "Eliminating memory allocation overhead and replacing string conversions with arithmetic digit operations.",
        postSlug: "efficient-palindrome-code",
        level: "Advanced",
      },
    ],
    groups: [
      {
        name: "Language Basics & Control Flow",
        description:
          "Core syntax, data types, stream I/O, operators, conditionals, and iteration.",
        postSlugs: [
          "cpp-variables-and-data-types",
          "cpp-input-and-output",
          "cpp-operators",
          "cpp-conditional-statements",
          "cpp-loops",
        ],
      },
      {
        name: "Modular Code & Data Sequences",
        description:
          "Function prototypes, namespaces, stack frames, fixed-size arrays, and dynamic strings.",
        postSlugs: [
          "cpp-functions",
          "cpp-namespaces",
          "cpp-arrays",
          "cpp-strings",
        ],
      },
      {
        name: "Pointers, References & Const Correctness",
        description:
          "Memory addresses, dereferencing, aliases, zero-copy parameter passing, and immutability.",
        postSlugs: [
          "cpp-pointers",
          "cpp-references",
          "cpp-pass-by-value-vs-pass-by-reference",
          "cpp-const",
        ],
      },
      {
        name: "Systems Architecture, Dynamic Memory & STL",
        description:
          "Heap allocation, doubly-linked node containers, and low-overhead algorithmic performance.",
        postSlugs: [
          "dynamic-memory-allocation",
          "list-in-cpp",
          "efficient-palindrome-code",
        ],
      },
    ],
    relatedTopicSlugs: ["cpp-oop", "stack", "dsa", "mathematics"],
  },

  stack: {
    slug: "stack",
    name: "C++ Stack",
    title: "C++ Stack Tutorial Series: From Basics to Problems",
    description:
      "A 5-part C++ stack series: LIFO basics and std::stack, stacks built on a vector, an array and a linked list, then five classic stack problems.",
    intro:
      "The Stack is one of the most foundational linear data structures in computer science. Governed by the Last-In, First-Out (LIFO) principle, stacks power function call execution, recursion, expression evaluation, undo history, and linear-time monotonic stack algorithms. Follow this progressive 5-part curriculum from core concepts to three from-scratch C++ implementations and classic competitive programming problems.",
    learningPath: [
      {
        step: 1,
        title: "Understanding Stack in C++",
        description:
          "What a Stack is, how LIFO works, core operations (push, pop, top, empty, size), C++ STL std::stack, real-world applications, and complexity.",
        postSlug: "understanding-stack-in-cpp",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Stack Using Vector in C++",
        description:
          "How std::vector works as a dynamic array and how to build a complete Stack class using push_back(), pop_back(), and back().",
        postSlug: "stack-using-vector-in-cpp",
        level: "Beginner",
      },
      {
        step: 3,
        title: "Stack Using Array in C++",
        description:
          "Building a fixed-size Stack from scratch without STL, understanding top = -1, handling Stack Overflow and Underflow, and dry runs.",
        postSlug: "stack-using-array-in-cpp",
        level: "Intermediate",
      },
      {
        step: 4,
        title: "Stack Using Linked List in C++",
        description:
          "Dynamic node allocation on the heap using new and delete, head-as-top pointer mechanics, destructor cleanup, and Array vs Linked List trade-offs.",
        postSlug: "stack-using-linked-list-in-cpp",
        level: "Intermediate",
      },
      {
        step: 5,
        title: "Top 5 Famous Stack Problems in Competitive Programming",
        description:
          "Solve Valid Parentheses, Min Stack, Next Greater Element, Daily Temperatures, and Largest Rectangle in Histogram with monotonic stack patterns.",
        postSlug: "top-5-stack-problems-in-cpp",
        level: "Advanced",
      },
    ],
    groups: [
      {
        name: "1. Core Concepts & C++ STL",
        description:
          "LIFO fundamentals, abstract data type rules, std::stack usage, and real-world system applications.",
        postSlugs: ["understanding-stack-in-cpp"],
      },
      {
        name: "2. Custom Stack Implementations in C++",
        description:
          "Step-by-step class implementations using dynamic vectors, fixed-size arrays, and pointer-based singly linked lists.",
        postSlugs: [
          "stack-using-vector-in-cpp",
          "stack-using-array-in-cpp",
          "stack-using-linked-list-in-cpp",
        ],
      },
      {
        name: "3. Competitive Programming & Monotonic Stacks",
        description:
          "Classic interview and contest problems mastering bracket matching, O(1) prefix minimums, and monotonic stacks.",
        postSlugs: ["top-5-stack-problems-in-cpp"],
      },
    ],
    relatedTopicSlugs: ["cpp", "cpp-oop", "dsa"],
  },

  queue: {
    slug: "queue",
    name: "C++ Queue",
    title: "Queue in C++: Complete Beginner-to-Advanced Guide",
    description:
      "Master the Queue data structure in C++ from FIFO fundamentals and STL std::queue to custom Array, Vector, and Linked List implementations, famous competitive programming Queue problems, and Queue vs Stack comparisons.",
    intro:
      "The Queue is a fundamental linear data structure in computer science governed by the First-In, First-Out (FIFO) principle, where the earliest element inserted is the very first one processed. Queues play a critical role in task scheduling, Breadth-First Search (BFS), CPU scheduling, asynchronous request handling, buffer management, and both large-scale real-world systems and competitive programming. Follow this progressive 6-part learning path from core FIFO concepts and C++ STL std::queue to from-scratch Array, Vector, and Linked List implementations, famous competitive programming problems, and a practical Queue vs Stack comparison.",
    learningPath: [
      {
        step: 1,
        title: "Understanding Queue in C++",
        description:
          "What a Queue is, the FIFO (First-In, First-Out) principle, real-world examples, core operations (enqueue, dequeue, front, rear, empty, size), std::queue in C++ STL, basic code examples, and time complexity.",
        postSlug: "understanding-queue-in-cpp",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Queue Implementation Using Array",
        description:
          "Implementing a Queue from scratch using a fixed-size array, front and rear pointers/indexes, enqueue and dequeue operations, Queue Overflow and Underflow, dry-run examples, linear Queue limitations, and Circular Queue improvements.",
        postSlug: "queue-using-array-in-cpp",
        level: "Beginner to Intermediate",
      },
      {
        step: 3,
        title: "Queue Implementation Using Vector",
        description:
          "Using std::vector to build a custom Queue class with push_back(), erase(), and front(), why vector.erase(vector.begin()) is O(n), and faster alternative implementation strategies.",
        postSlug: "queue-using-vector-in-cpp",
        level: "Intermediate",
      },
      {
        step: 4,
        title: "Queue Implementation Using Linked List",
        description:
          "Node structure, front and rear pointers, dynamic memory allocation using new and delete, empty Queue handling, destructor memory management, visual pointer diagrams, and Array vs Linked List comparison.",
        postSlug: "queue-using-linked-list-in-cpp",
        level: "Intermediate",
      },
      {
        step: 5,
        title: "Most Famous Queue Problems in Competitive Programming",
        description:
          "Solve Implement Queue Using Stacks, Number of Recent Calls, Binary Tree Level Order Traversal, Rotten Oranges (BFS), and Sliding Window Maximum (Deque) with step-by-step dry runs and C++ solutions.",
        postSlug: "top-5-queue-problems-in-cpp",
        level: "Advanced",
      },
      {
        step: 6,
        title: "Queue vs Stack in C++",
        description:
          "Compare Stack (LIFO) and Queue (FIFO) in C++: insertion and deletion differences, accessible elements, std::stack vs std::queue in STL, visual diagrams, comparison table, and when to use each.",
        postSlug: "queue-vs-stack-in-cpp",
        level: "Beginner to Intermediate",
      },
    ],
    groups: [
      {
        name: "1. Core Concepts & C++ STL",
        description:
          "Introduction to Queue, FIFO fundamentals, core operations, and std::queue.",
        postSlugs: ["understanding-queue-in-cpp"],
      },
      {
        name: "2. Custom Queue Implementations in C++",
        description:
          "Array-based, vector-based, and linked-list-based Queue implementations.",
        postSlugs: [
          "queue-using-array-in-cpp",
          "queue-using-vector-in-cpp",
          "queue-using-linked-list-in-cpp",
        ],
      },
      {
        name: "3. Competitive Programming & Queue Algorithms",
        description:
          "Famous Queue problems, BFS applications, Deque techniques, and Queue vs Stack comparisons.",
        postSlugs: ["top-5-queue-problems-in-cpp", "queue-vs-stack-in-cpp"],
      },
    ],
    relatedTopicSlugs: ["cpp", "cpp-oop", "dsa", "stack"],
  },

  "cpp-oop": {
    slug: "cpp-oop",
    roadmapHref: "/cpp-roadmap/#stage-oop",
    name: "C++ OOP",
    title: "C++ Object-Oriented Programming",
    description:
      "A complete curriculum on C++ Object-Oriented Programming: classes, constructors, encapsulation, inheritance, polymorphism, abstraction, copy semantics, and the Rule of Three, Five, and Zero.",
    intro:
      "Object-Oriented Programming in C++ combines zero-cost abstractions with precise hardware-level control over memory, object lifetimes, and runtime dispatch. This curriculum provides a rigorous, step-by-step learning path—starting with foundational class blueprints and memory encapsulation, progressing through inheritance and dynamic polymorphism, and culminating in resource management, copy semantics, and the Rule of Three, Five, and Zero.",
    learningPath: [
      {
        step: 1,
        title: "Classes and Objects in C++",
        description:
          "User-defined blueprints, object state and behavior, access specifiers, and the this pointer.",
        postSlug: "cpp-classes-and-objects",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Constructors and Destructors in C++",
        description:
          "Default and parameterized constructors, member initializer lists, object lifecycle, and RAII foundations.",
        postSlug: "cpp-constructors-and-destructors",
        level: "Beginner",
      },
      {
        step: 3,
        title: "Encapsulation in C++",
        description:
          "Data hiding, getters and setters, maintaining invariants, and protecting internal state.",
        postSlug: "cpp-encapsulation",
        level: "Beginner",
      },
      {
        step: 4,
        title: "Inheritance in C++",
        description:
          "Base and derived classes, access levels, constructor call order, and modeling is-a relationships.",
        postSlug: "cpp-inheritance",
        level: "Intermediate",
      },
      {
        step: 5,
        title: "Polymorphism in C++",
        description:
          "Compile-time vs runtime polymorphism, virtual functions, dynamic dispatch, override, and virtual destructors.",
        postSlug: "cpp-polymorphism",
        level: "Intermediate",
      },
      {
        step: 6,
        title: "Abstraction in C++",
        description:
          "Abstract classes, pure virtual functions, building pure interfaces, and decoupling systems.",
        postSlug: "cpp-abstraction",
        level: "Intermediate",
      },
      {
        step: 7,
        title: "Function Overloading vs Function Overriding",
        description:
          "Compile-time signatures, runtime dynamic dispatch, comparison metrics, and derived-class name hiding.",
        postSlug: "cpp-function-overloading-vs-overriding",
        level: "Intermediate",
      },
      {
        step: 8,
        title: "Composition vs Inheritance",
        description:
          "Has-a vs is-a design trade-offs, coupling dynamics, fragile base classes, and reusability.",
        postSlug: "cpp-composition-vs-inheritance",
        level: "Intermediate",
      },
      {
        step: 9,
        title: "Copy Constructor in C++",
        description:
          "Object duplication mechanics, pass-by-value triggers, const reference parameters, and copy assignment contrast.",
        postSlug: "cpp-copy-constructor",
        level: "Advanced",
      },
      {
        step: 10,
        title: "Shallow Copy vs Deep Copy in C++",
        description:
          "Pointer aliasing traps, double-free crashes, memory ownership, and allocating dedicated heap resources.",
        postSlug: "cpp-shallow-copy-vs-deep-copy",
        level: "Advanced",
      },
      {
        step: 11,
        title: "Rule of Three, Five and Zero in C++",
        description:
          "Historical resource management progression, move semantics (rvalues), and modern RAII Rule-of-Zero design.",
        postSlug: "cpp-rule-of-three-five-zero",
        level: "Advanced",
      },
    ],
    groups: [
      {
        name: "1. Foundations",
        description:
          "Core mental models, class blueprints, object lifecycle, and robust data protection.",
        postSlugs: [
          "cpp-classes-and-objects",
          "cpp-constructors-and-destructors",
          "cpp-encapsulation",
        ],
      },
      {
        name: "2. Reusing and Extending Classes",
        description:
          "Class hierarchies, access mechanics, base initialization, and architectural composition trade-offs.",
        postSlugs: ["cpp-inheritance", "cpp-composition-vs-inheritance"],
      },
      {
        name: "3. Polymorphism and Abstraction",
        description:
          "Static vs dynamic dispatch, virtual tables, pure interfaces, and overloading vs overriding.",
        postSlugs: [
          "cpp-polymorphism",
          "cpp-abstraction",
          "cpp-function-overloading-vs-overriding",
        ],
      },
      {
        name: "4. Object Copying and Resource Management",
        description:
          "Copy construction, memory ownership, shallow vs deep copies, and the modern Rule of Three, Five, and Zero.",
        postSlugs: [
          "cpp-copy-constructor",
          "cpp-shallow-copy-vs-deep-copy",
          "cpp-rule-of-three-five-zero",
        ],
      },
    ],
    relatedTopicSlugs: ["cpp", "dsa"],
  },

  python: {
    slug: "python",
    name: "Python",
    title: "Python Architecture & Core Mechanics",
    description:
      "Deep dives into CPython execution mechanics, internal memory models, control flow, and core data structures.",
    intro:
      "Python pairs expressive syntax with powerful runtime mechanics. This hub breaks down how CPython executes code under the hood, how objects live in memory, and how to write Pythonic, performant software with built-in data structures.",
    learningPath: [
      {
        step: 1,
        title: "Python Fundamentals & CPython Architecture",
        description:
          "Explore bytecode compilation, PVM execution, dynamic typing, variable references, and memory mechanics.",
        postSlug: "part_01_python_fundamentals",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Control Flow & Core Data Structures",
        description:
          "Dive into branching conditionals, loop controls, lists, tuples, sets, dictionaries, and Big-O efficiency.",
        postSlug: "part_02_control_flow_and_core_data_structures",
        level: "Intermediate",
      },
    ],
    groups: [
      {
        name: "Language Fundamentals & Architecture",
        description:
          "CPython execution, memory references, and core typing rules.",
        postSlugs: ["part_01_python_fundamentals"],
      },
      {
        name: "Control Flow & Built-in Collections",
        description:
          "Branching logic, loop mechanics, dynamic sequences, hash maps, and comprehensions.",
        postSlugs: ["part_02_control_flow_and_core_data_structures"],
      },
    ],
    relatedTopicSlugs: ["dsa"],
  },

  java: {
    slug: "java",
    name: "Java",
    title: "Java & Object-Oriented Software Design",
    description:
      "A complete guide to Object-Oriented Programming (OOP) in Java, from conceptual foundations to robust encapsulation.",
    intro:
      "Object-Oriented Programming is the backbone of modern enterprise software and system design. This series guides you through Java's OOP model step by step—from the overarching philosophy of objects to class blueprints and strict encapsulation.",
    learningPath: [
      {
        step: 1,
        title: "OOP in Java: The Complete Conceptual Story",
        description:
          "Understand why procedural code breaks down at scale and how OOP models the real world.",
        postSlug: "oop",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Classes and Objects: Building Your First Class",
        description:
          "Translate concepts into Java code: instantiating objects, understanding constructors, and state.",
        postSlug: "class-object",
        level: "Beginner",
      },
      {
        step: 3,
        title: "Encapsulation: Protecting Internal State",
        description:
          "Enforce class invariants with private fields, validation getters/setters, and immutable design patterns.",
        postSlug: "elcapsulation",
        level: "Intermediate",
      },
    ],
    groups: [
      {
        name: "OOP Mental Model",
        description:
          "Core paradigm shifts and conceptual foundations for students.",
        postSlugs: ["oop"],
      },
      {
        name: "Class Blueprints & Instantiation",
        description:
          "Writing classes, initializing objects, and managing instance state.",
        postSlugs: ["class-object"],
      },
      {
        name: "Encapsulation & Data Protection",
        description:
          "Access modifiers, defensive copying, and data integrity safeguards.",
        postSlugs: ["elcapsulation"],
      },
    ],
    relatedTopicSlugs: ["dsa"],
  },

  dsa: {
    slug: "dsa",
    name: "Algorithms & DSA",
    title: "Data Structures & Algorithmic Engineering",
    description:
      "Essential data structures, memory layouts, algorithmic problem solving, and computational complexity.",
    intro:
      "Data structures and algorithms form the core problem-solving toolset for software developers. Here you will find rigorous examinations of linear data structures, pointer-based collections, digit-level algorithmic optimizations, and radix conversions.",
    learningPath: [
      {
        step: 1,
        title: "Dynamic Memory & Pointer Allocation",
        description:
          "The prerequisite memory model behind dynamically sized data structures and heap allocations.",
        postSlug: "dynamic-memory-allocation",
        level: "Beginner",
      },
      {
        step: 2,
        title: "The Queue Data Structure in C",
        description:
          "FIFO principles, array-based circular buffers, dynamic queues, and production C implementations.",
        postSlug: "queue",
        level: "Beginner",
      },
      {
        step: 3,
        title: "Linked Lists: std::list in Modern C++",
        description:
          "Non-contiguous node chains, O(1) insertions/deletions, iterator validity, and pointer linkage.",
        postSlug: "list-in-cpp",
        level: "Intermediate",
      },
      {
        step: 4,
        title: "Algorithmic Number Manipulation & Optimization",
        description:
          "High-performance numerical algorithms, reducing time complexity and eliminating allocation bottlenecks.",
        postSlug: "efficient-palindrome-code",
        level: "Intermediate",
      },
      {
        step: 5,
        title: "Radix Number Systems & Binary Conversions",
        description:
          "Positional notation, bit-level foundations, and algorithmic conversions between bases.",
        postSlug: "binary-number-conversions",
        level: "Beginner",
      },
    ],
    groups: [
      {
        name: "Linear Data Structures",
        description:
          "Stacks, queues, lists, and node-based sequential representations.",
        postSlugs: [
          "understanding-stack-in-cpp",
          "stack-using-vector-in-cpp",
          "stack-using-array-in-cpp",
          "stack-using-linked-list-in-cpp",
          "understanding-queue-in-cpp",
          "queue-using-array-in-cpp",
          "queue-using-vector-in-cpp",
          "queue-using-linked-list-in-cpp",
          "queue-vs-stack-in-cpp",
          "queue",
          "list-in-cpp",
        ],
      },
      {
        name: "Memory & Pointers",
        description: "Dynamic heap management and pointer architectures.",
        postSlugs: ["dynamic-memory-allocation"],
      },
      {
        name: "Algorithmic Problem Solving",
        description:
          "Techniques for runtime reduction, monotonic stacks, BFS queues, digit manipulation, and radix arithmetic.",
        postSlugs: [
          "top-5-stack-problems-in-cpp",
          "top-5-queue-problems-in-cpp",
          "efficient-palindrome-code",
          "binary-number-conversions",
        ],
      },
    ],
    relatedTopicSlugs: ["trees-graphs", "stack", "queue", "cpp", "mathematics"],
  },

  "trees-graphs": {
    slug: "trees-graphs",
    name: "Trees & Graphs",
    title: "Trees, BSTs, Heaps & Graph Traversal in C++",
    description:
      "Binary trees, binary search trees, binary heaps, DFS and BFS in C++: concepts, interactive visualizers, interview questions and university exam preparation.",
    intro:
      "Trees and graphs are where data structures stop being linear. This series starts with tree vocabulary and the four traversals, adds the binary search tree's ordering rule, drills the interview and university exam questions built on both, moves to depth-first and breadth-first search on general graphs, covers heaps and the binary heap, the complete-tree structure behind priority queues and heap sort, and ends with graph interview and exam questions, from connected components to Dijkstra's algorithm and minimum spanning trees. Every article uses the same example structures, tested C++ code and step-by-step diagrams.",
    learningPath: [
      {
        step: 1,
        title: "Trees, Binary Trees & Traversals",
        description:
          "Terminology, full vs complete vs perfect trees, building a tree, and inorder, preorder, postorder and level order.",
        postSlug: "tree-binary-tree-traversals",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Binary Search Tree (BST)",
        description:
          "The BST property, search, insertion, the three deletion cases, successor, validation and balance.",
        postSlug: "binary-search-tree-bst",
        level: "Beginner",
      },
      {
        step: 3,
        title: "Tree Interview Questions",
        description:
          "Height, diameter, LCA, symmetric and balanced checks, building from traversals, serialization.",
        postSlug: "tree-interview-questions",
        level: "Intermediate",
      },
      {
        step: 4,
        title: "BST Interview Questions",
        description:
          "Kth smallest, LCA in a BST, floor and ceil, recover a BST, BST to linked list, largest BST subtree.",
        postSlug: "bst-interview-questions",
        level: "Intermediate",
      },
      {
        step: 5,
        title: "Tree Questions for University Exams",
        description:
          "Written, lab and viva practice for CSE students in Bangladesh: traversals, reconstruction, iterative algorithms.",
        postSlug: "tree-questions-university-exams-bangladesh",
        level: "Beginner to Intermediate",
      },
      {
        step: 6,
        title: "BST Questions for University Exams",
        description:
          "BST construction from a sequence, deletion traces, pseudocode, worst case and viva answers.",
        postSlug: "bst-questions-university-exams-bangladesh",
        level: "Beginner to Intermediate",
      },
      {
        step: 7,
        title: "What Are DFS and BFS?",
        description:
          "A visual beginner's guide to graphs, stacks, queues and the two basic graph traversals.",
        postSlug: "what-is-dfs-and-bfs",
        level: "Beginner",
      },
      {
        step: 8,
        title: "DFS vs BFS",
        description:
          "Side-by-side comparison with shortest paths, cycle detection, connected components and interview questions.",
        postSlug: "dfs-vs-bfs",
        level: "Intermediate",
      },
      {
        step: 9,
        title: "Heap Data Structure",
        description:
          "Min heap vs max heap, heap vs BST, types of heaps, priority_queue in C++, and applications like Dijkstra and top-K.",
        postSlug: "heap-data-structure",
        level: "Beginner",
      },
      {
        step: 10,
        title: "Binary Heap in C++",
        description:
          "Array representation, heapify up and down, O(n) build heap, a full implementation and heap sort, with interactive visualizers.",
        postSlug: "binary-heap",
        level: "Beginner to Intermediate",
      },
      {
        step: 11,
        title: "Maximum Depth (Height) of a Binary Tree",
        description:
          "Depth vs height, the 1 + max(left, right) recursion traced call by call, iterative DFS and BFS, with interactive visualizers.",
        postSlug: "maximum-depth-of-binary-tree",
        level: "Beginner",
      },
      {
        step: 12,
        title: "Graph Interview Questions",
        description:
          "26 problems in C++: BFS, DFS, cycles, topological sort, Dijkstra, Bellman-Ford, MST, DSU, bridges and SCCs, with interactive visualizers.",
        postSlug: "graph-interview-questions",
        level: "Intermediate",
      },
      {
        step: 13,
        title: "Graph Questions for University Exams",
        description:
          "Written answers, dry runs, 12 C++ lab programs and 30 viva questions on graph theory, traversal, Dijkstra and spanning trees.",
        postSlug: "graph-questions-university-exams",
        level: "Beginner to Intermediate",
      },
    ],
    groups: [
      {
        name: "1. Trees & Binary Search Trees",
        description: "Core concepts and C++ implementations.",
        postSlugs: [
          "tree-binary-tree-traversals",
          "binary-search-tree-bst",
          "maximum-depth-of-binary-tree",
        ],
      },
      {
        name: "2. Interview Preparation",
        description:
          "The most common coding interview questions with tested C++.",
        postSlugs: [
          "tree-interview-questions",
          "bst-interview-questions",
          "graph-interview-questions",
        ],
      },
      {
        name: "3. University Exam Preparation (Bangladesh)",
        description: "Written, lab and viva questions with model answers.",
        postSlugs: [
          "tree-questions-university-exams-bangladesh",
          "bst-questions-university-exams-bangladesh",
          "graph-questions-university-exams",
        ],
      },
      {
        name: "4. Graph Traversal: DFS & BFS",
        description: "From first principles to a complete comparison.",
        postSlugs: ["what-is-dfs-and-bfs", "dfs-vs-bfs"],
      },
      {
        name: "5. Heaps & Priority Queues",
        description:
          "Binary heaps, heapify, heap sort and priority_queue in C++.",
        postSlugs: ["heap-data-structure", "binary-heap"],
      },
    ],
    relatedTopicSlugs: ["dsa", "stack", "queue", "cpp"],
  },

  mathematics: {
    slug: "mathematics",
    name: "Mathematics",
    title: "Mathematics for Computer Science",
    description:
      "Comprehensive mathematical formulas, numeral systems, discrete structures, and problem-solving references.",
    intro:
      "Mathematics is the foundation upon which computing stands. This pillar brings together comprehensive formula cheat sheets, radix numeral systems, and discrete mathematics designed for quick reference and deep study.",
    learningPath: [
      {
        step: 1,
        title: "Positional Numeral Systems & Radix Conversions",
        description:
          "Step-by-step algorithms for converting between binary, octal, decimal, and hexadecimal bases.",
        postSlug: "binary-number-conversions",
        level: "Beginner",
      },
      {
        step: 2,
        title: "Comprehensive Mathematics Formula Cheat Sheet",
        description:
          "Master reference covering algebra, calculus, geometry, trigonometry, matrices, probability, and discrete math.",
        postSlug: "mathematics-formula-cheat-sheet",
        level: "Intermediate",
      },
    ],
    groups: [
      {
        name: "Comprehensive Formula Cheat Sheet",
        description:
          "Complete reference for algebra, calculus, matrices, probability, and discrete mathematics.",
        postSlugs: ["mathematics-formula-cheat-sheet"],
      },
      {
        name: "Number Systems & Radix Arithmetic",
        description: "Positional notation and base conversion algorithms.",
        postSlugs: ["binary-number-conversions"],
      },
    ],
    relatedTopicSlugs: ["dsa", "cpp"],
  },
};
