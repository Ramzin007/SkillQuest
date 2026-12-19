import type {
  AchievementRarity,
  AssessmentType,
  Difficulty,
  ProjectTier,
  QuestActionType,
  QuestCadence,
  QuestionType,
  ResourceType,
} from "@prisma/client";

export interface SeedTopic {
  slug: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  xpReward?: number;
  isPractical?: boolean;
  requiresAssessment?: boolean;
  prereqs?: string[];
}

export interface SeedModule {
  title: string;
  description: string;
  topics: SeedTopic[];
}

export interface SeedRoadmap {
  slug: string;
  code: string;
  title: string;
  category: string;
  description: string;
  accentColor: string;
  icon: string;
  difficulty: Difficulty;
  order: number;
  estimatedHours: number;
  modules: SeedModule[];
}

export const ROADMAPS_SEED: SeedRoadmap[] = [
  {
    slug: "python-programming",
    code: "A",
    title: "Python Programming",
    category: "FOUNDATIONS",
    description:
      "Master Python from core syntax and data structures to OOP, APIs, testing, and production-ready scripts.",
    accentColor: "#c6f36b",
    icon: "⌘",
    difficulty: "BEGINNER",
    order: 1,
    estimatedHours: 45,
    modules: [
      {
        title: "Core Syntax & Control Flow",
        description: "Build fluency in Python fundamentals, types, branching, and reusable functions.",
        topics: [
          { slug: "py-fundamentals", title: "Python fundamentals", description: "Interpreter, REPL, scripts, indentation, I/O, and Pythonic conventions.", difficulty: "BEGINNER", estimatedMinutes: 45, requiresAssessment: true },
          { slug: "py-variables-types", title: "Variables and data types", description: "Dynamic typing, ints, floats, booleans, None, type conversion, and memory references.", difficulty: "BEGINNER", estimatedMinutes: 40, prereqs: ["py-fundamentals"] },
          { slug: "py-conditions-loops", title: "Conditions and loops", description: "if/elif/else, match statements, for/while loops, break, continue, and range.", difficulty: "BEGINNER", estimatedMinutes: 50, prereqs: ["py-variables-types"] },
          { slug: "py-functions", title: "Functions", description: "Parameters, *args/**kwargs, return values, scope, lambdas, and docstrings.", difficulty: "BEGINNER", estimatedMinutes: 55, prereqs: ["py-conditions-loops"] },
        ],
      },
      {
        title: "Data Structures & Strings",
        description: "Choose the right built-in container and master text processing.",
        topics: [
          { slug: "py-collections", title: "Lists, tuples, dictionaries and sets", description: "Indexing, slicing, mutability, comprehensions, and time complexity trade-offs.", difficulty: "BEGINNER", estimatedMinutes: 65, prereqs: ["py-functions"] },
          { slug: "py-strings", title: "String manipulation", description: "f-strings, formatting, regex basics, splitting, joining, and Unicode.", difficulty: "BEGINNER", estimatedMinutes: 45, prereqs: ["py-collections"] },
        ],
      },
      {
        title: "Object-Oriented & Robust Code",
        description: "Model real-world systems with classes, safe errors, and file persistence.",
        topics: [
          { slug: "py-oop", title: "OOP", description: "Classes, __init__, encapsulation, inheritance, polymorphism, dataclasses, and dunder methods.", difficulty: "INTERMEDIATE", estimatedMinutes: 75, prereqs: ["py-collections", "py-strings"] },
          { slug: "py-exceptions", title: "Exception handling", description: "try/except/else/finally, custom exceptions, context managers, and debugging tracebacks.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["py-oop"] },
          { slug: "py-files", title: "File handling", description: "Reading/writing text, CSV, and JSON files safely with pathlib and with-blocks.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["py-exceptions"] },
        ],
      },
      {
        title: "Tooling, APIs & Testing",
        description: "Ship maintainable packages, consume HTTP APIs, and verify code automatically.",
        topics: [
          { slug: "py-modules", title: "Modules and packages", description: "Imports, __name__ == '__main__', package structure, and standard library highlights.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["py-files"] },
          { slug: "py-venv", title: "Virtual environments", description: "venv, pip, uv, requirements.txt, pyproject.toml, and reproducible dependencies.", difficulty: "INTERMEDIATE", estimatedMinutes: 35, prereqs: ["py-modules"] },
          { slug: "py-apis", title: "APIs", description: "HTTP methods, REST, requests/httpx, JSON parsing, auth headers, and rate limits.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, isPractical: true, xpReward: 40, prereqs: ["py-modules", "py-venv"] },
          { slug: "py-testing", title: "Testing", description: "Unit tests with pytest, fixtures, parametrize, mocking HTTP calls, and coverage.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, isPractical: true, xpReward: 40, prereqs: ["py-apis"] },
          { slug: "py-mini-project", title: "Mini-project", description: "Build a tested CLI tool consuming a live REST API with persistent JSON storage.", difficulty: "INTERMEDIATE", estimatedMinutes: 180, isPractical: true, xpReward: 200, prereqs: ["py-testing"] },
        ],
      },
    ],
  },
  {
    slug: "mathematics-for-ai",
    code: "B",
    title: "Mathematics for AI",
    category: "CORE SKILLS",
    description:
      "Build geometric intuition for linear algebra, probability, statistics, calculus, and optimization.",
    accentColor: "#91a5ff",
    icon: "∑",
    difficulty: "BEGINNER",
    order: 2,
    estimatedHours: 40,
    modules: [
      {
        title: "Linear Algebra Foundations",
        description: "Represent datasets, weights, and transformations as vectors and matrices.",
        topics: [
          { slug: "math-algebra", title: "Basic algebra", description: "Functions, polynomials, exponents, logarithms, and solving linear equations.", difficulty: "BEGINNER", estimatedMinutes: 50 },
          { slug: "math-linear-algebra", title: "Linear algebra", description: "Linear combinations, span, basis, rank, and geometric interpretation.", difficulty: "BEGINNER", estimatedMinutes: 65, requiresAssessment: true, prereqs: ["math-algebra"] },
          { slug: "math-vectors-matrices", title: "Vectors and matrices", description: "Dot products, norms, projections, matrix shapes, and broadcasting intuition.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["math-linear-algebra"] },
          { slug: "math-matrix-ops", title: "Matrix operations", description: "Multiplication, transpose, inverse, determinant, and eigenvalues/eigenvectors.", difficulty: "INTERMEDIATE", estimatedMinutes: 70, prereqs: ["math-vectors-matrices"] },
        ],
      },
      {
        title: "Probability & Statistics",
        description: "Quantify uncertainty, reason about distributions, and interpret experiments.",
        topics: [
          { slug: "math-probability", title: "Probability", description: "Sample spaces, axioms, independence, random variables, and expectation.", difficulty: "BEGINNER", estimatedMinutes: 55, prereqs: ["math-algebra"] },
          { slug: "math-conditional-prob", title: "Conditional probability", description: "Joint/marginal probability, chain rule, and Bayes' theorem intuition.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["math-probability"] },
          { slug: "math-statistics", title: "Statistics", description: "Mean, median, variance, covariance, correlation, and hypothesis testing.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["math-probability"] },
          { slug: "math-distributions", title: "Distributions", description: "Bernoulli, Binomial, Poisson, Uniform, Gaussian, and Central Limit Theorem.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["math-statistics", "math-conditional-prob"] },
        ],
      },
      {
        title: "Calculus & Optimization",
        description: "Understand how models learn by minimizing loss landscapes.",
        topics: [
          { slug: "math-derivatives", title: "Derivatives", description: "Rates of change, chain rule, partial derivatives, gradients, and Jacobians.", difficulty: "INTERMEDIATE", estimatedMinutes: 70, prereqs: ["math-algebra", "math-matrix-ops"] },
          { slug: "math-gradient-descent", title: "Gradient descent", description: "Learning rate, batch vs stochastic GD, local minima, and saddle points.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, isPractical: true, xpReward: 40, prereqs: ["math-derivatives"] },
          { slug: "math-optimization", title: "Optimization", description: "Convexity, Lagrange multipliers, momentum, Adam, and regularization math.", difficulty: "ADVANCED", estimatedMinutes: 70, prereqs: ["math-gradient-descent"] },
        ],
      },
    ],
  },
  {
    slug: "machine-learning",
    code: "C",
    title: "Machine Learning",
    category: "AI ENGINEERING",
    description:
      "Learn classical supervised and unsupervised algorithms, feature engineering, evaluation, and tuning.",
    accentColor: "#f4aa72",
    icon: "◈",
    difficulty: "INTERMEDIATE",
    order: 3,
    estimatedHours: 55,
    modules: [
      {
        title: "ML Foundations",
        description: "Core learning paradigms and framing real problems as ML tasks.",
        topics: [
          { slug: "ml-intro", title: "Introduction to ML", description: "Workflow, train/val/test splits, data leakage, and NumPy/Pandas essentials.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, requiresAssessment: true, prereqs: ["py-collections", "math-linear-algebra", "math-probability"] },
          { slug: "ml-supervised", title: "Supervised learning", description: "Regression vs classification, labels, loss functions, and baseline models.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, prereqs: ["ml-intro"] },
          { slug: "ml-unsupervised", title: "Unsupervised learning", description: "Clustering, dimensionality reduction, anomaly detection, and EDA.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, prereqs: ["ml-intro"] },
        ],
      },
      {
        title: "Core Algorithms",
        description: "Master classic models used in tabular data and technical interviews.",
        topics: [
          { slug: "ml-linear-regression", title: "Linear regression", description: "OLS, MSE, R², assumptions, and Ridge/Lasso regularization.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, isPractical: true, xpReward: 40, prereqs: ["ml-supervised", "math-gradient-descent"] },
          { slug: "ml-logistic-regression", title: "Logistic regression", description: "Sigmoid, log-loss, decision boundaries, and class probabilities.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, isPractical: true, xpReward: 40, prereqs: ["ml-linear-regression"] },
          { slug: "ml-decision-trees", title: "Decision trees", description: "Gini impurity, entropy, information gain, and pruning.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["ml-logistic-regression"] },
          { slug: "ml-random-forests", title: "Random forests", description: "Bagging, variance reduction, feature importance, and out-of-bag error.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["ml-decision-trees"] },
          { slug: "ml-svm", title: "Support vector machines", description: "Maximum margin hyperplanes, support vectors, and kernel trick.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["ml-logistic-regression"] },
          { slug: "ml-kmeans", title: "K-means clustering", description: "Centroid updates, elbow method, silhouette score, and initialization.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, prereqs: ["ml-unsupervised"] },
        ],
      },
      {
        title: "Engineering & Evaluation",
        description: "Build reliable, generalizable pipelines ready for production.",
        topics: [
          { slug: "ml-feature-engineering", title: "Feature engineering", description: "Scaling, encoding, imputation, feature crosses, and sklearn Pipelines.", difficulty: "INTERMEDIATE", estimatedMinutes: 70, isPractical: true, xpReward: 40, prereqs: ["ml-random-forests"] },
          { slug: "ml-evaluation", title: "Model evaluation", description: "Precision, recall, F1, ROC-AUC, PR curves, confusion matrices, and CV.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["ml-feature-engineering"] },
          { slug: "ml-overfitting", title: "Overfitting and underfitting", description: "Bias-variance trade-off, learning curves, early stopping, and regularization.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["ml-evaluation"] },
          { slug: "ml-optimization", title: "Model optimization", description: "Grid/random/Bayesian hyperparameter search, ensembles, and calibration.", difficulty: "ADVANCED", estimatedMinutes: 65, prereqs: ["ml-overfitting"] },
          { slug: "ml-capstone", title: "End-to-end ML project", description: "Ship a reproducible tabular ML pipeline with evaluation report and saved artifacts.", difficulty: "ADVANCED", estimatedMinutes: 240, isPractical: true, xpReward: 200, prereqs: ["ml-optimization"] },
        ],
      },
    ],
  },
  {
    slug: "deep-learning",
    code: "D",
    title: "Deep Learning",
    category: "AI ENGINEERING",
    description:
      "Dive into neural networks, backpropagation, PyTorch, CNNs, sequence models, and NLP foundations.",
    accentColor: "#b49aff",
    icon: "⬢",
    difficulty: "INTERMEDIATE",
    order: 4,
    estimatedHours: 55,
    modules: [
      {
        title: "Neural Network Mechanics",
        description: "Understand every matrix multiply and gradient inside a modern network.",
        topics: [
          { slug: "dl-nn-fundamentals", title: "Neural network fundamentals", description: "Layers, weights, biases, universal approximation, and tensor shapes.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, requiresAssessment: true, prereqs: ["ml-overfitting", "math-gradient-descent"] },
          { slug: "dl-perceptrons", title: "Perceptrons", description: "Single neuron model, linear separability, and multi-layer perceptrons.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["dl-nn-fundamentals"] },
          { slug: "dl-activations", title: "Activation functions", description: "ReLU, GELU, Sigmoid, Tanh, Softmax, and vanishing gradients.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["dl-perceptrons"] },
          { slug: "dl-forward-prop", title: "Forward propagation", description: "Vectorized forward pass across dense layers and numerical stability.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, prereqs: ["dl-activations"] },
          { slug: "dl-backprop", title: "Backpropagation", description: "Computational graphs, chain rule, autograd, and gradient checking.", difficulty: "ADVANCED", estimatedMinutes: 75, prereqs: ["dl-forward-prop", "math-derivatives"] },
          { slug: "dl-loss-functions", title: "Loss functions", description: "MSE, BCE, cross-entropy, KL divergence, and label smoothing.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["dl-backprop"] },
          { slug: "dl-optimization", title: "Optimization", description: "SGD, AdamW, weight decay, learning rate schedules, and normalization.", difficulty: "ADVANCED", estimatedMinutes: 65, prereqs: ["dl-loss-functions", "math-optimization"] },
        ],
      },
      {
        title: "Frameworks & Architectures",
        description: "Train real GPU-accelerated models in PyTorch across vision and text.",
        topics: [
          { slug: "dl-pytorch", title: "PyTorch", description: "Tensors, autograd, nn.Module, Dataset/DataLoader, training loops, and checkpoints.", difficulty: "INTERMEDIATE", estimatedMinutes: 90, isPractical: true, xpReward: 40, prereqs: ["dl-optimization", "py-oop"] },
          { slug: "dl-cnn", title: "CNN", description: "Convolutions, stride, padding, pooling, ResNet, and transfer learning.", difficulty: "INTERMEDIATE", estimatedMinutes: 80, prereqs: ["dl-pytorch"] },
          { slug: "dl-rnn", title: "RNN fundamentals", description: "Hidden states, BPTT, LSTM/GRU gates, and why attention replaced recurrence.", difficulty: "ADVANCED", estimatedMinutes: 65, prereqs: ["dl-pytorch"] },
          { slug: "dl-nlp", title: "NLP foundations", description: "Bag-of-words, TF-IDF, word embeddings, subwords, and sequence modeling.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["dl-rnn"] },
          { slug: "dl-project", title: "Deep learning project", description: "Fine-tune a vision or text model in PyTorch with reproducible metrics and error analysis.", difficulty: "ADVANCED", estimatedMinutes: 240, isPractical: true, xpReward: 200, prereqs: ["dl-cnn", "dl-nlp"] },
        ],
      },
    ],
  },
  {
    slug: "generative-ai",
    code: "E",
    title: "Generative AI",
    category: "FRONTIER AI",
    description:
      "Master transformers, embeddings, vector databases, RAG architectures, evaluation, and fine-tuning.",
    accentColor: "#6bf3d6",
    icon: "✦",
    difficulty: "ADVANCED",
    order: 5,
    estimatedHours: 50,
    modules: [
      {
        title: "LLM Foundations",
        description: "How large language models tokenize text, attend to context, and generate output.",
        topics: [
          { slug: "genai-intro-llms", title: "Introduction to LLMs", description: "Pretraining, scaling laws, sampling parameters, and model families.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, requiresAssessment: true, prereqs: ["dl-pytorch", "dl-nlp"] },
          { slug: "genai-tokenization", title: "Tokenization", description: "BPE, WordPiece, SentencePiece, token budgets, and multilingual impacts.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["genai-intro-llms"] },
          { slug: "genai-transformers", title: "Transformer architecture", description: "Positional encoding, residual streams, layer norm, and decoder-only blocks.", difficulty: "ADVANCED", estimatedMinutes: 80, prereqs: ["genai-tokenization"] },
          { slug: "genai-attention", title: "Attention mechanisms", description: "Scaled dot-product, multi-head self-attention, causal masking, and KV cache.", difficulty: "ADVANCED", estimatedMinutes: 75, prereqs: ["genai-transformers"] },
          { slug: "genai-prompting", title: "Prompt engineering", description: "System instructions, few-shot, CoT, structured JSON outputs, and prompt defense.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, isPractical: true, xpReward: 40, prereqs: ["genai-intro-llms"] },
        ],
      },
      {
        title: "Retrieval & Adaptation",
        description: "Ground LLMs in private knowledge and adapt them to specialized tasks.",
        topics: [
          { slug: "genai-embeddings", title: "Embeddings", description: "Dense representations, cosine similarity, chunking strategies, and rerankers.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["genai-prompting"] },
          { slug: "genai-vector-dbs", title: "Vector databases", description: "HNSW/IVF indexing, metadata filtering, pgvector, Qdrant, and Chroma.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["genai-embeddings"] },
          { slug: "genai-semantic-search", title: "Semantic search", description: "Hybrid BM25 + dense search, reciprocal rank fusion, and query rewriting.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["genai-vector-dbs"] },
          { slug: "genai-rag", title: "Retrieval-Augmented Generation", description: "Ingestion pipelines, citation grounding, context packing, and streaming.", difficulty: "ADVANCED", estimatedMinutes: 85, isPractical: true, xpReward: 40, prereqs: ["genai-semantic-search", "py-apis"] },
          { slug: "genai-rag-eval", title: "RAG evaluation", description: "Faithfulness, context recall/precision, groundedness, and golden datasets.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["genai-rag"] },
          { slug: "genai-finetuning", title: "Fine-tuning fundamentals", description: "SFT, LoRA, QLoRA, DPO, data curation, and when to fine-tune vs RAG.", difficulty: "ADVANCED", estimatedMinutes: 80, prereqs: ["genai-attention", "genai-rag-eval"] },
          { slug: "genai-llm-app", title: "LLM application development", description: "Guardrails, latency/cost budgets, caching, fallbacks, and tracing.", difficulty: "ADVANCED", estimatedMinutes: 90, isPractical: true, xpReward: 100, prereqs: ["genai-rag-eval"] },
        ],
      },
    ],
  },
  {
    slug: "ai-agents",
    code: "F",
    title: "AI Agents",
    category: "FRONTIER AI",
    description:
      "Design reliable agentic systems with tool calling, memory, planning, LangGraph, and safety controls.",
    accentColor: "#ff84b7",
    icon: "⬡",
    difficulty: "ADVANCED",
    order: 6,
    estimatedHours: 45,
    modules: [
      {
        title: "Agent Core Capabilities",
        description: "Turn LLMs from passive responders into tool-using systems.",
        topics: [
          { slug: "agents-intro", title: "Introduction to agents", description: "ReAct loops, workflows vs autonomous agents, and deterministic guardrails.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, requiresAssessment: true, prereqs: ["py-apis", "genai-intro-llms", "genai-prompting"] },
          { slug: "agents-tool-calling", title: "Tool calling", description: "JSON schemas, strict validation, retries, and sandboxing side effects.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, isPractical: true, xpReward: 40, prereqs: ["agents-intro"] },
          { slug: "agents-function-calling", title: "Function calling", description: "Typed tool registries, parallel calls, error recovery, and structured outputs.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["agents-tool-calling"] },
          { slug: "agents-workflows", title: "Agent workflows", description: "Prompt chaining, routing, parallelization, and orchestrator-worker patterns.", difficulty: "ADVANCED", estimatedMinutes: 65, prereqs: ["agents-function-calling"] },
        ],
      },
      {
        title: "Orchestration & Reliability",
        description: "Build durable multi-step agents with memory, checkpoints, and evaluations.",
        topics: [
          { slug: "agents-memory", title: "Memory", description: "Short-term state, episodic/semantic memory, summarization, and retrieval.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["agents-workflows", "genai-embeddings"] },
          { slug: "agents-planning", title: "Planning", description: "Task decomposition, reflection, plan-and-execute, and stopping criteria.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["agents-memory"] },
          { slug: "agents-langgraph", title: "LangGraph", description: "State graphs, nodes, conditional edges, persistence, and streaming events.", difficulty: "ADVANCED", estimatedMinutes: 85, isPractical: true, xpReward: 40, prereqs: ["agents-planning"] },
          { slug: "agents-multistep", title: "Multi-step execution", description: "Timeouts, budget caps, idempotent tools, and state checkpoint recovery.", difficulty: "ADVANCED", estimatedMinutes: 65, prereqs: ["agents-langgraph"] },
          { slug: "agents-hitl", title: "Human-in-the-loop", description: "Approval interrupts, risky action gating, and editable intermediate state.", difficulty: "ADVANCED", estimatedMinutes: 50, prereqs: ["agents-multistep"] },
          { slug: "agents-eval", title: "Agent evaluation", description: "Trajectory evals, tool-call accuracy, task completion rate, and tracing.", difficulty: "ADVANCED", estimatedMinutes: 65, prereqs: ["agents-hitl"] },
          { slug: "agents-safety", title: "Agent safety", description: "Prompt injection defenses, least privilege, secret isolation, and rate limits.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["agents-eval"] },
          { slug: "agents-project", title: "Autonomous agent project", description: "Deploy a multi-step tool-calling agent with HITL approval and eval suite.", difficulty: "ADVANCED", estimatedMinutes: 260, isPractical: true, xpReward: 200, prereqs: ["agents-safety"] },
        ],
      },
    ],
  },
  {
    slug: "production-ai-engineering",
    code: "G",
    title: "Production AI Engineering",
    category: "SYSTEMS",
    description:
      "Deploy, secure, monitor, and optimize real AI APIs and inference services in the cloud.",
    accentColor: "#63d2ff",
    icon: "⚙",
    difficulty: "ADVANCED",
    order: 7,
    estimatedHours: 50,
    modules: [
      {
        title: "Backend Services",
        description: "Expose models and AI pipelines through clean, authenticated APIs.",
        topics: [
          { slug: "prod-fastapi", title: "FastAPI", description: "Async endpoints, Pydantic schemas, dependency injection, and OpenAPI docs.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["py-apis", "py-oop", "py-venv"] },
          { slug: "prod-rest-apis", title: "REST APIs", description: "Resource design, pagination, error contracts, idempotency, and versioning.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, prereqs: ["prod-fastapi"] },
          { slug: "prod-db-integration", title: "Database integration", description: "PostgreSQL, connection pooling, migrations, SQLAlchemy/Prisma, and pgvector.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["prod-rest-apis"] },
          { slug: "prod-auth", title: "Authentication", description: "JWT, sessions, OAuth2, RBAC, password hashing, and API key rotation.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["prod-db-integration"] },
        ],
      },
      {
        title: "Delivery & Cloud",
        description: "Package services reproducibly and ship them with automated pipelines.",
        topics: [
          { slug: "prod-docker", title: "Docker", description: "Multi-stage Dockerfiles, image slimming, compose, and container security.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["prod-auth"] },
          { slug: "prod-cicd", title: "CI/CD", description: "Automated lint, test, build, vulnerability scan, and deploy workflows.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["prod-docker"] },
          { slug: "prod-cloud-fundamentals", title: "Cloud fundamentals", description: "VPCs, IAM, compute vs serverless, managed DBs, and CDN basics.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["prod-cicd"] },
          { slug: "prod-aws", title: "AWS", description: "ECS/Lambda, S3, RDS, CloudWatch, Secrets Manager, and IAM least privilege.", difficulty: "ADVANCED", estimatedMinutes: 75, prereqs: ["prod-cloud-fundamentals"] },
          { slug: "prod-deployment", title: "Deployment", description: "Zero-downtime rollouts, blue/green deploys, TLS, and environment parity.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["prod-aws"] },
        ],
      },
      {
        title: "Observability, Security & Cost",
        description: "Keep production AI reliable, fast, safe, and economically viable.",
        topics: [
          { slug: "prod-logging", title: "Logging", description: "Structured JSON logs, correlation IDs, PII redaction, and request tracing.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["prod-deployment"] },
          { slug: "prod-monitoring", title: "Monitoring", description: "Latency/error SLIs, token usage dashboards, drift alerts, and on-call runbooks.", difficulty: "ADVANCED", estimatedMinutes: 55, prereqs: ["prod-logging"] },
          { slug: "prod-testing", title: "Testing", description: "Integration, contract, load, and regression evaluation tests in CI.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["prod-monitoring"] },
          { slug: "prod-security", title: "Security", description: "OWASP API Top 10, prompt injection, rate limiting, and secrets management.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["prod-testing"] },
          { slug: "prod-performance", title: "Performance optimization", description: "Caching, batching, streaming, quantization, and async concurrency.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["prod-security"] },
          { slug: "prod-cost", title: "Cost optimization", description: "Model routing, prompt caching, autoscaling, and compute right-sizing.", difficulty: "ADVANCED", estimatedMinutes: 50, prereqs: ["prod-performance"] },
        ],
      },
    ],
  },
  {
    slug: "flutter-development",
    code: "H",
    title: "Flutter Development",
    category: "MOBILE",
    description:
      "Build polished cross-platform mobile applications with Dart, Flutter widgets, state management, and APIs.",
    accentColor: "#54c5f8",
    icon: "❖",
    difficulty: "BEGINNER",
    order: 8,
    estimatedHours: 50,
    modules: [
      {
        title: "Dart Foundations",
        description: "Learn the typed, async-first language powering Flutter.",
        topics: [
          { slug: "fl-dart-fundamentals", title: "Dart fundamentals", description: "SDK setup, main(), CLI execution, formatting, and analysis rules.", difficulty: "BEGINNER", estimatedMinutes: 40 },
          { slug: "fl-dart-types", title: "Variables and data types", description: "final vs const, var, dynamic, records, lists, maps, and sets.", difficulty: "BEGINNER", estimatedMinutes: 40, prereqs: ["fl-dart-fundamentals"] },
          { slug: "fl-dart-functions", title: "Functions", description: "Named/positional params, arrow syntax, closures, and higher-order functions.", difficulty: "BEGINNER", estimatedMinutes: 40, prereqs: ["fl-dart-types"] },
          { slug: "fl-dart-oop", title: "OOP", description: "Classes, constructors, mixins, abstract classes, extensions, and enums.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["fl-dart-functions"] },
          { slug: "fl-null-safety", title: "Null safety", description: "Nullable types, ?, ??, !, late, and exhaustive pattern matching.", difficulty: "INTERMEDIATE", estimatedMinutes: 40, prereqs: ["fl-dart-oop"] },
          { slug: "fl-async", title: "Asynchronous programming", description: "Futures, async/await, Streams, isolates, and error handling.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["fl-null-safety"] },
        ],
      },
      {
        title: "UI & Architecture",
        description: "Craft responsive interfaces, multi-screen flows, and scalable state.",
        topics: [
          { slug: "fl-fundamentals", title: "Flutter fundamentals", description: "Widget tree, element tree, hot reload, Material 3 theming, and DevTools.", difficulty: "BEGINNER", estimatedMinutes: 50, requiresAssessment: true, prereqs: ["fl-async"] },
          { slug: "fl-widgets", title: "Widgets", description: "Stateless vs Stateful widgets, keys, lifecycle, and composable UI.", difficulty: "BEGINNER", estimatedMinutes: 55, prereqs: ["fl-fundamentals"] },
          { slug: "fl-layouts", title: "Layouts", description: "Row, Column, Stack, Expanded, Flex, MediaQuery, and LayoutBuilder.", difficulty: "BEGINNER", estimatedMinutes: 60, prereqs: ["fl-widgets"] },
          { slug: "fl-navigation", title: "Navigation", description: "GoRouter, deep links, route guards, bottom tabs, and passing typed args.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["fl-layouts"] },
          { slug: "fl-forms", title: "Forms", description: "Form keys, validation, TextEditingController, focus nodes, and accessibility.", difficulty: "INTERMEDIATE", estimatedMinutes: 45, prereqs: ["fl-navigation"] },
          { slug: "fl-state", title: "State management", description: "ChangeNotifier, Riverpod/Provider, immutable state, and async states.", difficulty: "INTERMEDIATE", estimatedMinutes: 75, prereqs: ["fl-forms"] },
        ],
      },
      {
        title: "Data, Testing & Shipping",
        description: "Connect live backends, persist offline state, and verify with tests.",
        topics: [
          { slug: "fl-api", title: "API integration", description: "http/dio clients, JSON serialization, retries, and auth interceptors.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, isPractical: true, xpReward: 40, prereqs: ["fl-state"] },
          { slug: "fl-persistence", title: "Local persistence", description: "SharedPreferences, SQLite/Drift, Hive, and secure token storage.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["fl-api"] },
          { slug: "fl-testing", title: "Testing", description: "Unit tests, widget tests, golden tests, and integration test flows.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["fl-persistence"] },
          { slug: "fl-project", title: "Mobile app project", description: "Ship a complete multi-screen Flutter app with API sync and offline cache.", difficulty: "ADVANCED", estimatedMinutes: 240, isPractical: true, xpReward: 200, prereqs: ["fl-testing"] },
        ],
      },
    ],
  },
  {
    slug: "data-structures-algorithms",
    code: "I",
    title: "Data Structures & Algorithms",
    category: "INTERVIEWS",
    description:
      "Prepare for technical coding interviews using C++ with pattern-based mastery from arrays to DP.",
    accentColor: "#f7c957",
    icon: "λ",
    difficulty: "INTERMEDIATE",
    order: 9,
    estimatedHours: 80,
    modules: [
      {
        title: "Complexity & Linear Patterns",
        description: "Analyze runtime rigorously and solve core array/string problems in C++.",
        topics: [
          { slug: "dsa-complexity", title: "Time and space complexity", description: "Big-O, amortized cost, STL container complexities, and trade-offs.", difficulty: "BEGINNER", estimatedMinutes: 45, requiresAssessment: true },
          { slug: "dsa-arrays", title: "Arrays", description: "std::vector, prefix sums, Kadane's algorithm, and in-place manipulation.", difficulty: "BEGINNER", estimatedMinutes: 70, isPractical: true, xpReward: 40, prereqs: ["dsa-complexity"] },
          { slug: "dsa-strings", title: "Strings", description: "Character frequency, anagrams, palindromes, and C++ std::string performance.", difficulty: "BEGINNER", estimatedMinutes: 60, prereqs: ["dsa-arrays"] },
          { slug: "dsa-hashing", title: "Hashing", description: "unordered_map/set, collision trade-offs, grouping, and lookup patterns.", difficulty: "BEGINNER", estimatedMinutes: 60, prereqs: ["dsa-strings"] },
          { slug: "dsa-two-pointers", title: "Two pointers", description: "Opposite-end and slow/fast pointers on sorted arrays and partitions.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["dsa-hashing"] },
          { slug: "dsa-sliding-window", title: "Sliding window", description: "Fixed and dynamic windows for subarrays, substrings, and frequency constraints.", difficulty: "INTERMEDIATE", estimatedMinutes: 70, prereqs: ["dsa-two-pointers"] },
          { slug: "dsa-linked-lists", title: "Linked lists", description: "Reversal, cycle detection (Floyd), merge lists, and LRU cache design.", difficulty: "INTERMEDIATE", estimatedMinutes: 70, prereqs: ["dsa-two-pointers"] },
          { slug: "dsa-stacks", title: "Stacks", description: "Monotonic stacks, bracket matching, expression evaluation, and min-stack.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["dsa-linked-lists"] },
          { slug: "dsa-queues", title: "Queues", description: "Deque, circular buffers, BFS queues, and monotonic sliding maximum.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["dsa-stacks"] },
          { slug: "dsa-binary-search", title: "Binary search", description: "Classic search, lower/upper bounds, rotated arrays, and search on answer.", difficulty: "INTERMEDIATE", estimatedMinutes: 70, isPractical: true, xpReward: 40, prereqs: ["dsa-arrays", "dsa-two-pointers"] },
        ],
      },
      {
        title: "Trees, Graphs & Advanced Paradigms",
        description: "Conquer recursive, hierarchical, network, and optimization interview questions.",
        topics: [
          { slug: "dsa-recursion", title: "Recursion", description: "Call stacks, recurrence relations, base cases, and divide-and-conquer.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["dsa-binary-search"] },
          { slug: "dsa-trees", title: "Trees", description: "DFS/BFS traversals, height, diameter, LCA, and serialization.", difficulty: "INTERMEDIATE", estimatedMinutes: 75, prereqs: ["dsa-recursion", "dsa-queues"] },
          { slug: "dsa-bst", title: "Binary search trees", description: "Validation, kth smallest, insert/delete, and balanced tree invariants.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["dsa-trees"] },
          { slug: "dsa-heaps", title: "Heaps", description: "priority_queue, top-K elements, merge K sorted lists, and median stream.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["dsa-trees"] },
          { slug: "dsa-graphs", title: "Graphs", description: "Adjacency lists, BFS/DFS, topological sort, union-find, and Dijkstra.", difficulty: "ADVANCED", estimatedMinutes: 90, isPractical: true, xpReward: 40, prereqs: ["dsa-trees", "dsa-heaps"] },
          { slug: "dsa-greedy", title: "Greedy algorithms", description: "Intervals, scheduling, exchange arguments, and local-to-global optimality.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["dsa-heaps"] },
          { slug: "dsa-backtracking", title: "Backtracking", description: "Subsets, permutations, combinations, pruning, and constraint satisfaction.", difficulty: "ADVANCED", estimatedMinutes: 75, prereqs: ["dsa-recursion"] },
          { slug: "dsa-dp", title: "Dynamic programming", description: "Memoization, tabulation, 1D/2D DP, knapsack, LIS, LCS, and state compression.", difficulty: "ADVANCED", estimatedMinutes: 110, isPractical: true, xpReward: 40, prereqs: ["dsa-backtracking", "dsa-graphs"] },
        ],
      },
    ],
  },
  {
    slug: "computer-science-fundamentals",
    code: "J",
    title: "Computer Science Fundamentals",
    category: "CORE SKILLS",
    description:
      "Solidify OOP, DBMS, SQL, OS, networking, and system design fundamentals expected in top interviews.",
    accentColor: "#9ee37d",
    icon: "▣",
    difficulty: "INTERMEDIATE",
    order: 10,
    estimatedHours: 45,
    modules: [
      {
        title: "OOP & Databases",
        description: "Design clean abstractions and master relational database internals.",
        topics: [
          { slug: "cs-oop", title: "Object-oriented programming", description: "SOLID principles, composition vs inheritance, UML, and design patterns.", difficulty: "BEGINNER", estimatedMinutes: 55 },
          { slug: "cs-dbms", title: "DBMS", description: "ER modeling, normalization (1NF–BCNF), relational algebra, and storage.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["cs-oop"] },
          { slug: "cs-sql", title: "SQL", description: "Joins, CTEs, window functions, aggregations, subqueries, and query plans.", difficulty: "INTERMEDIATE", estimatedMinutes: 70, isPractical: true, xpReward: 40, prereqs: ["cs-dbms"] },
          { slug: "cs-transactions", title: "Transactions", description: "ACID properties, isolation levels, locking, MVCC, and deadlocks.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["cs-sql"] },
          { slug: "cs-indexing", title: "Indexing", description: "B-Trees, hash/GIN indexes, composite keys, and EXPLAIN ANALYZE.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["cs-transactions"] },
        ],
      },
      {
        title: "Operating Systems & Networking",
        description: "Understand how software runs on hardware and communicates across the internet.",
        topics: [
          { slug: "cs-os", title: "Operating systems", description: "Kernel vs user mode, syscalls, scheduling, and file systems.", difficulty: "INTERMEDIATE", estimatedMinutes: 55 },
          { slug: "cs-processes-threads", title: "Processes and threads", description: "Concurrency, mutexes, semaphores, race conditions, and async I/O.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["cs-os"] },
          { slug: "cs-memory", title: "Memory management", description: "Stack vs heap, virtual memory, paging, cache locality, and GC.", difficulty: "INTERMEDIATE", estimatedMinutes: 55, prereqs: ["cs-processes-threads"] },
          { slug: "cs-networks", title: "Computer networks", description: "OSI/TCP-IP layers, packets, routing, NAT, and latency vs bandwidth.", difficulty: "BEGINNER", estimatedMinutes: 50 },
          { slug: "cs-http", title: "HTTP and HTTPS", description: "Methods, status codes, headers, TLS handshake, HTTP/2, and CORS.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, prereqs: ["cs-networks"] },
          { slug: "cs-tcp-udp", title: "TCP and UDP", description: "3-way handshake, reliability, congestion control, and real-time trade-offs.", difficulty: "INTERMEDIATE", estimatedMinutes: 50, prereqs: ["cs-http"] },
          { slug: "cs-dns", title: "DNS", description: "Recursive resolution, record types, TTL caching, and load balancing.", difficulty: "BEGINNER", estimatedMinutes: 35, prereqs: ["cs-tcp-udp"] },
          { slug: "cs-system-design", title: "System design fundamentals", description: "Load balancers, caching, queues, sharding, replication, and CAP theorem.", difficulty: "ADVANCED", estimatedMinutes: 90, prereqs: ["cs-indexing", "cs-memory", "cs-dns"] },
        ],
      },
    ],
  },
  {
    slug: "cloud-and-devops",
    code: "K",
    title: "Cloud and DevOps",
    category: "SYSTEMS",
    description:
      "Master Linux, shell scripting, Git workflows, Docker, CI/CD pipelines, AWS basics, and observability.",
    accentColor: "#ff9f72",
    icon: "☁",
    difficulty: "INTERMEDIATE",
    order: 11,
    estimatedHours: 38,
    modules: [
      {
        title: "Developer Foundations",
        description: "Navigate Linux shells and collaborate cleanly through Git and GitHub.",
        topics: [
          { slug: "cd-linux", title: "Linux", description: "Filesystem, permissions, systemd, SSH, networking tools, and process inspection.", difficulty: "BEGINNER", estimatedMinutes: 60 },
          { slug: "cd-shell", title: "Shell scripting", description: "Pipes, redirection, grep/awk/sed, variables, loops, and cron automation.", difficulty: "BEGINNER", estimatedMinutes: 50, prereqs: ["cd-linux"] },
          { slug: "cd-git", title: "Git", description: "Branching, rebasing, cherry-pick, bisect, stash, and conflict resolution.", difficulty: "BEGINNER", estimatedMinutes: 55 },
          { slug: "cd-github", title: "GitHub", description: "PR reviews, branch protection, Actions overview, releases, and security alerts.", difficulty: "BEGINNER", estimatedMinutes: 45, prereqs: ["cd-git"] },
        ],
      },
      {
        title: "Containers, Automation & AWS",
        description: "Containerize workloads, automate delivery, and manage cloud infrastructure.",
        topics: [
          { slug: "cd-docker", title: "Docker", description: "Images, layers, volumes, networks, Compose, and best practices.", difficulty: "INTERMEDIATE", estimatedMinutes: 65, prereqs: ["cd-shell", "cd-github"] },
          { slug: "cd-cicd", title: "CI/CD", description: "GitHub Actions pipelines, caching, matrix builds, secrets, and rollbacks.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, prereqs: ["cd-docker"] },
          { slug: "cd-aws", title: "AWS fundamentals", description: "IAM, EC2, S3, RDS, CloudFront, Route 53, and billing alerts.", difficulty: "INTERMEDIATE", estimatedMinutes: 75, prereqs: ["cd-cicd"] },
          { slug: "cd-deployment", title: "Cloud deployment", description: "Managed containers, serverless hosting, reverse proxies, and TLS.", difficulty: "INTERMEDIATE", estimatedMinutes: 60, isPractical: true, xpReward: 40, prereqs: ["cd-aws"] },
          { slug: "cd-monitoring", title: "Monitoring", description: "Metrics, logs, traces, health checks, Prometheus/Grafana, and alerting.", difficulty: "ADVANCED", estimatedMinutes: 55, prereqs: ["cd-deployment"] },
          { slug: "cd-iac", title: "Infrastructure fundamentals", description: "Terraform/IaC concepts, immutable infra, drift detection, and staging parity.", difficulty: "ADVANCED", estimatedMinutes: 60, prereqs: ["cd-monitoring"] },
        ],
      },
    ],
  },
];

export interface SeedResource {
  topicSlug: string;
  name: string;
  description: string;
  url: string;
  category: string;
  difficulty: Difficulty;
  durationMinutes: number;
  resourceType: ResourceType;
}

export const RESOURCES_SEED: SeedResource[] = [
  // Python
  { topicSlug: "py-fundamentals", name: "CS50's Introduction to Programming with Python", description: "Harvard's hands-on Python course covering fundamentals, tests, OOP, and file I/O.", url: "https://cs50.harvard.edu/python/", category: "Python", difficulty: "BEGINNER", durationMinutes: 600, resourceType: "COURSE" },
  { topicSlug: "py-fundamentals", name: "Official Python Tutorial", description: "Authoritative official documentation introducing Python syntax, types, and standard library.", url: "https://docs.python.org/3/tutorial/", category: "Python", difficulty: "BEGINNER", durationMinutes: 240, resourceType: "DOCUMENTATION" },
  { topicSlug: "py-collections", name: "Kaggle Learn — Python", description: "Fast interactive micro-course focused on Python essentials for data science.", url: "https://www.kaggle.com/learn/python", category: "Python", difficulty: "BEGINNER", durationMinutes: 300, resourceType: "INTERACTIVE" },
  { topicSlug: "py-oop", name: "Python Classes Documentation", description: "Deep reference on Python's object model, scopes, inheritance, and descriptors.", url: "https://docs.python.org/3/tutorial/classes.html", category: "Python", difficulty: "INTERMEDIATE", durationMinutes: 90, resourceType: "DOCUMENTATION" },
  { topicSlug: "py-testing", name: "pytest Documentation", description: "Official guide for writing concise, scalable Python test suites with fixtures.", url: "https://docs.pytest.org/en/stable/", category: "Python", difficulty: "INTERMEDIATE", durationMinutes: 120, resourceType: "DOCUMENTATION" },

  // Mathematics
  { topicSlug: "math-algebra", name: "Khan Academy — Algebra", description: "Structured interactive lessons and practice sets covering algebra foundations.", url: "https://www.khanacademy.org/math/algebra", category: "Mathematics", difficulty: "BEGINNER", durationMinutes: 360, resourceType: "COURSE" },
  { topicSlug: "math-linear-algebra", name: "3Blue1Brown — Essence of Linear Algebra", description: "Visual geometric intuition for vectors, transformations, determinants, and eigenvalues.", url: "https://www.3blue1brown.com/topics/linear-algebra", category: "Mathematics", difficulty: "BEGINNER", durationMinutes: 180, resourceType: "VIDEO" },
  { topicSlug: "math-probability", name: "Khan Academy — Statistics & Probability", description: "Clear probability axioms, conditional probability, Bayes' rule, and distributions.", url: "https://www.khanacademy.org/math/statistics-probability", category: "Mathematics", difficulty: "INTERMEDIATE", durationMinutes: 420, resourceType: "COURSE" },
  { topicSlug: "math-derivatives", name: "3Blue1Brown — Essence of Calculus", description: "Intuitive visual walkthrough of derivatives, chain rule, and integrals.", url: "https://www.3blue1brown.com/topics/calculus", category: "Mathematics", difficulty: "INTERMEDIATE", durationMinutes: 180, resourceType: "VIDEO" },

  // Machine Learning
  { topicSlug: "ml-intro", name: "Coursera — Machine Learning Specialization", description: "Andrew Ng's foundational specialization covering supervised, unsupervised, and best practices.", url: "https://www.coursera.org/specializations/machine-learning-introduction", category: "Machine Learning", difficulty: "INTERMEDIATE", durationMinutes: 1200, resourceType: "COURSE" },
  { topicSlug: "ml-supervised", name: "Google Machine Learning Crash Course", description: "Practical interactive ML course with visualizations, labs, and production tips.", url: "https://developers.google.com/machine-learning/crash-course", category: "Machine Learning", difficulty: "INTERMEDIATE", durationMinutes: 900, resourceType: "INTERACTIVE" },
  { topicSlug: "ml-feature-engineering", name: "Kaggle Learn — Intro to Machine Learning", description: "Hands-on notebooks building decision trees, validation loops, and random forests.", url: "https://www.kaggle.com/learn/intro-to-machine-learning", category: "Machine Learning", difficulty: "BEGINNER", durationMinutes: 180, resourceType: "INTERACTIVE" },
  { topicSlug: "ml-evaluation", name: "Scikit-learn User Guide", description: "Official documentation for estimators, pipelines, cross-validation, and metrics.", url: "https://scikit-learn.org/stable/user_guide.html", category: "Machine Learning", difficulty: "INTERMEDIATE", durationMinutes: 240, resourceType: "DOCUMENTATION" },

  // Deep Learning
  { topicSlug: "dl-nn-fundamentals", name: "fast.ai — Practical Deep Learning for Coders", description: "Top-down project-first deep learning course using PyTorch and modern best practices.", url: "https://course.fast.ai/", category: "Deep Learning", difficulty: "INTERMEDIATE", durationMinutes: 960, resourceType: "COURSE" },
  { topicSlug: "dl-pytorch", name: "PyTorch Official Tutorials", description: "Hands-on official tutorials covering tensors, autograd, CNNs, NLP, and deployment.", url: "https://pytorch.org/tutorials/", category: "Deep Learning", difficulty: "INTERMEDIATE", durationMinutes: 360, resourceType: "DOCUMENTATION" },
  { topicSlug: "dl-backprop", name: "3Blue1Brown — Neural Networks", description: "Visual explanation of perceptrons, gradient descent, and backpropagation.", url: "https://www.3blue1brown.com/topics/neural-networks", category: "Deep Learning", difficulty: "INTERMEDIATE", durationMinutes: 90, resourceType: "VIDEO" },

  // Generative AI & Agents
  { topicSlug: "genai-intro-llms", name: "Hugging Face LLM Course", description: "Free practical course on transformers, tokenizers, fine-tuning, and deploying LLMs.", url: "https://huggingface.co/learn/llm-course", category: "Generative AI", difficulty: "INTERMEDIATE", durationMinutes: 720, resourceType: "COURSE" },
  { topicSlug: "genai-prompting", name: "DeepLearning.AI Short Courses", description: "Concise industry-grade courses on prompting, RAG, evals, and agentic workflows.", url: "https://www.deeplearning.ai/short-courses/", category: "Generative AI", difficulty: "INTERMEDIATE", durationMinutes: 240, resourceType: "COURSE" },
  { topicSlug: "genai-rag", name: "Hugging Face Transformers Documentation", description: "Official API reference and guides for pretrained language models and pipelines.", url: "https://huggingface.co/docs/transformers", category: "Generative AI", difficulty: "ADVANCED", durationMinutes: 180, resourceType: "DOCUMENTATION" },
  { topicSlug: "agents-langgraph", name: "LangGraph Documentation", description: "Official guide for stateful multi-step agent graphs, memory, and human-in-the-loop.", url: "https://langchain-ai.github.io/langgraph/", category: "AI Agents", difficulty: "ADVANCED", durationMinutes: 180, resourceType: "DOCUMENTATION" },

  // Flutter
  { topicSlug: "fl-dart-fundamentals", name: "Dart Language Documentation", description: "Official Dart tour covering types, null safety, OOP, and asynchronous programming.", url: "https://dart.dev/docs", category: "Flutter", difficulty: "BEGINNER", durationMinutes: 240, resourceType: "DOCUMENTATION" },
  { topicSlug: "fl-fundamentals", name: "Flutter Official Documentation", description: "Complete guide to widgets, layouts, navigation, state, and deployment.", url: "https://docs.flutter.dev/", category: "Flutter", difficulty: "BEGINNER", durationMinutes: 300, resourceType: "DOCUMENTATION" },
  { topicSlug: "fl-layouts", name: "Flutter Codelabs", description: "Guided step-by-step interactive labs building real cross-platform Flutter apps.", url: "https://docs.flutter.dev/codelabs", category: "Flutter", difficulty: "BEGINNER", durationMinutes: 240, resourceType: "INTERACTIVE" },

  // DSA
  { topicSlug: "dsa-arrays", name: "NeetCode Roadmap", description: "Structured 150-problem pattern roadmap with clear video walkthroughs.", url: "https://neetcode.io/roadmap", category: "DSA", difficulty: "INTERMEDIATE", durationMinutes: 1200, resourceType: "PRACTICE" },
  { topicSlug: "dsa-sliding-window", name: "LeetCode Problemset", description: "Industry-standard coding interview problem platform with C++ judge.", url: "https://leetcode.com/problemset/", category: "DSA", difficulty: "INTERMEDIATE", durationMinutes: 900, resourceType: "PRACTICE" },
  { topicSlug: "dsa-dp", name: "GeeksforGeeks — Data Structures & Algorithms", description: "Clear C++ reference implementations and intuition for trees, graphs, and DP.", url: "https://www.geeksforgeeks.org/dsa-tutorial-learn-data-structures-and-algorithms/", category: "DSA", difficulty: "INTERMEDIATE", durationMinutes: 480, resourceType: "ARTICLE" },

  // Cloud & Production
  { topicSlug: "prod-fastapi", name: "FastAPI Official Documentation", description: "Interactive tutorial for modern async Python APIs with automatic OpenAPI docs.", url: "https://fastapi.tiangolo.com/tutorial/", category: "Production AI", difficulty: "INTERMEDIATE", durationMinutes: 180, resourceType: "DOCUMENTATION" },
  { topicSlug: "cd-docker", name: "Docker Official Documentation", description: "Official guides for images, Dockerfiles, Compose, networking, and security.", url: "https://docs.docker.com/get-started/", category: "Cloud & DevOps", difficulty: "INTERMEDIATE", durationMinutes: 180, resourceType: "DOCUMENTATION" },
  { topicSlug: "cd-github", name: "GitHub Skills", description: "Interactive repository-based courses for Git, pull requests, and GitHub Actions.", url: "https://skills.github.com/", category: "Cloud & DevOps", difficulty: "BEGINNER", durationMinutes: 150, resourceType: "INTERACTIVE" },
  { topicSlug: "cd-aws", name: "AWS Skill Builder", description: "Official AWS learning plans for cloud practitioner, IAM, compute, and AI services.", url: "https://skillbuilder.aws/", category: "Cloud & DevOps", difficulty: "INTERMEDIATE", durationMinutes: 480, resourceType: "COURSE" },
];

export interface SeedQuestion {
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string | string[] | boolean;
  explanation: string;
  points?: number;
  externalUrl?: string;
}

export interface SeedAssessment {
  slug: string;
  topicSlug?: string;
  title: string;
  description: string;
  type: AssessmentType;
  difficulty: Difficulty;
  timeLimitMinutes: number;
  passPercent: number;
  xpReward: number;
  questions: SeedQuestion[];
}

export const ASSESSMENTS_SEED: SeedAssessment[] = [
  {
    slug: "python-fundamentals-assessment",
    topicSlug: "py-fundamentals",
    title: "Python Fundamentals Assessment",
    description: "20-question timed checkpoint validating core Python syntax, mutability, collections, functions, and OOP basics.",
    type: "MCQ",
    difficulty: "BEGINNER",
    timeLimitMinutes: 25,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "What is the output of `print(type([]))` in Python 3?", options: ["<class 'tuple'>", "<class 'list'>", "<class 'dict'>", "<class 'set'>"], correctAnswer: "<class 'list'>", explanation: "Square brackets `[]` create a Python `list` object." },
      { type: "MCQ", prompt: "Which of the following data types is immutable in Python?", options: ["list", "dict", "set", "tuple"], correctAnswer: "tuple", explanation: "Tuples cannot be modified in place after creation, unlike lists, dicts, and sets." },
      { type: "TRUE_FALSE", prompt: "In Python, `is` checks value equality while `==` checks object identity.", correctAnswer: false, explanation: "It's the opposite: `==` checks value equality, and `is` checks whether two references point to the exact same object in memory." },
      { type: "MCQ", prompt: "What does `len({1, 2, 2, 3, 3, 3})` return?", options: ["6", "3", "4", "TypeError"], correctAnswer: "3", explanation: "A `set` stores only unique elements, so duplicates are discarded leaving `{1, 2, 3}`." },
      { type: "MCQ", prompt: "Which keyword is used to handle exceptions without crashing the program?", options: ["catch", "except", "rescue", "handle"], correctAnswer: "except", explanation: "Python uses `try ... except` blocks for structured exception handling." },
      { type: "MCQ", prompt: "What is the output of `bool([])` and `bool([0])` respectively?", options: ["False, False", "False, True", "True, False", "True, True"], correctAnswer: "False, True", explanation: "Empty containers are falsy, while any non-empty container (even containing `0`) is truthy." },
      { type: "MULTI_SELECT", prompt: "Which of the following can be used as dictionary keys in Python?", options: ["tuple of ints", "list of ints", "string", "dict"], correctAnswer: ["tuple of ints", "string"], explanation: "Dictionary keys must be hashable (immutable). Lists and dicts are mutable and unhashable." },
      { type: "MCQ", prompt: "What does `range(2, 10, 3)` generate?", options: ["[2, 5, 8]", "[2, 5, 8, 10]", "[2, 3, 4, 5]", "[3, 6, 9]"], correctAnswer: "[2, 5, 8]", explanation: "Start at 2, step by 3, stop strictly before 10: 2, 5, 8." },
      { type: "MCQ", prompt: "What is the time complexity of checking `key in my_dict` on average?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], correctAnswer: "O(1)", explanation: "Python dictionaries are implemented as hash tables, giving O(1) average-case membership tests." },
      { type: "TRUE_FALSE", prompt: "A Python function without an explicit `return` statement returns `None`.", correctAnswer: true, explanation: "Every function implicitly returns `None` if execution reaches the end without returning a value." },
      { type: "MCQ", prompt: "Which syntax safely opens a file so it is automatically closed even if an error occurs?", options: ["open('a.txt').auto()", "with open('a.txt') as f:", "try open('a.txt') as f:", "using open('a.txt') as f:"], correctAnswer: "with open('a.txt') as f:", explanation: "The `with` statement uses the file's context manager to guarantee `close()` runs on exit." },
      { type: "MCQ", prompt: "What does `[x*x for x in range(4) if x % 2 == 0]` evaluate to?", options: ["[0, 4]", "[0, 1, 4, 9]", "[4]", "[0, 2]"], correctAnswer: "[0, 4]", explanation: "Even numbers in `range(4)` are 0 and 2; squaring them yields `[0, 4]`." },
      { type: "MCQ", prompt: "Why is `def f(items=[]):` considered a classic Python pitfall?", options: ["Syntax error", "The default list is shared across calls", "Lists cannot be passed to functions", "It creates a tuple instead"], correctAnswer: "The default list is shared across calls", explanation: "Default arguments are evaluated once at function definition time, so mutating a default list persists across calls. Use `None` instead." },
      { type: "MCQ", prompt: "What does `my_list[::-1]` do?", options: ["Deletes the last item", "Returns a reversed copy of the list", "Sorts in descending order", "Raises IndexError"], correctAnswer: "Returns a reversed copy of the list", explanation: "Slicing with step `-1` iterates from end to start, returning a reversed shallow copy." },
      { type: "MCQ", prompt: "Which dunder method initializes a newly created class instance?", options: ["__start__", "__construct__", "__init__", "__create__"], correctAnswer: "__init__", explanation: "`__init__(self, ...)` runs right after `__new__` to initialize instance attributes." },
      { type: "TRUE_FALSE", prompt: "In Python, `a = b = []` creates two independent empty lists.", correctAnswer: false, explanation: "Chained assignment binds both `a` and `b` to the exact same list object." },
      { type: "MCQ", prompt: "What does `dict.get('missing', 0)` return when `'missing'` is not in the dict?", options: ["Raises KeyError", "None", "0", "False"], correctAnswer: "0", explanation: "`.get(key, default)` returns `default` when the key is absent instead of raising `KeyError`." },
      { type: "MCQ", prompt: "What does `if __name__ == '__main__':` guard against?", options: ["Syntax errors", "Running script entry code when imported as a module", "Memory leaks", "Circular classes"], correctAnswer: "Running script entry code when imported as a module", explanation: "When a file is imported, `__name__` is the module name, not `'__main__'`." },
      { type: "MULTI_SELECT", prompt: "Which tools/modules are commonly used for Python virtual environments and dependency isolation?", options: ["venv", "uv", "conda", "json"], correctAnswer: ["venv", "uv", "conda"], explanation: "`venv`, `uv`, and `conda` isolate Python environments; `json` is for data serialization." },
      { type: "MCQ", prompt: "Which HTTP library method sends a JSON body in `requests`?", options: ["requests.post(url, json=payload)", "requests.post(url, html=payload)", "requests.get(url, body=payload)", "requests.send(url, payload)"], correctAnswer: "requests.post(url, json=payload)", explanation: "`requests.post(url, json=payload)` serializes the dict and sets `Content-Type: application/json`." },
    ],
  },
  {
    slug: "math-for-ai-checkpoint",
    topicSlug: "math-linear-algebra",
    title: "Mathematics for AI Checkpoint",
    description: "Verify intuition for dot products, eigenvalues, Bayes' theorem, distributions, and gradients.",
    type: "MCQ",
    difficulty: "INTERMEDIATE",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "What is the dot product of vectors `[2, 3]` and `[4, -1]`?", options: ["5", "11", "-5", "2"], correctAnswer: "5", explanation: "2*4 + 3*(-1) = 8 - 3 = 5." },
      { type: "TRUE_FALSE", prompt: "If two non-zero vectors have a dot product of 0, they are orthogonal.", correctAnswer: true, explanation: "Since a·b = |a||b|cos(θ), a dot product of 0 means cos(θ) = 0, so θ = 90°." },
      { type: "MCQ", prompt: "Matrix A has shape (3, 4) and B has shape (4, 2). What is the shape of A × B?", options: ["(3, 2)", "(4, 4)", "(2, 3)", "Invalid multiplication"], correctAnswer: "(3, 2)", explanation: "Inner dimensions (4 and 4) match; outer dimensions give `(3, 2)`." },
      { type: "MCQ", prompt: "In Bayes' theorem, P(A|B) is called the:", options: ["Prior", "Likelihood", "Posterior", "Evidence"], correctAnswer: "Posterior", explanation: "P(A|B) is the updated (posterior) probability of A after observing B." },
      { type: "MCQ", prompt: "Gradient descent updates weights by moving in which direction?", options: ["Direction of the gradient", "Opposite to the gradient", "Perpendicular to the gradient", "Random direction"], correctAnswer: "Opposite to the gradient", explanation: "The gradient points toward steepest ascent; subtracting it moves downhill to minimize loss." },
      { type: "MCQ", prompt: "What happens if the learning rate in gradient descent is far too large?", options: ["Converges instantly", "Loss may oscillate or diverge", "Model stops updating", "Gradients become integers"], correctAnswer: "Loss may oscillate or diverge", explanation: "Overshooting the minimum repeatedly increases the loss and prevents convergence." },
      { type: "TRUE_FALSE", prompt: "Variance is the square root of standard deviation.", correctAnswer: false, explanation: "Standard deviation is the square root of variance." },
      { type: "MCQ", prompt: "Which theorem explains why averages of independent samples approach a normal distribution?", options: ["Bayes' Theorem", "Central Limit Theorem", "No Free Lunch Theorem", "Spectral Theorem"], correctAnswer: "Central Limit Theorem", explanation: "The Central Limit Theorem states that the sampling distribution of the mean approaches Gaussian as sample size grows." },
    ],
  },
  {
    slug: "ml-foundations-assessment",
    topicSlug: "ml-intro",
    title: "Machine Learning Foundations Quiz",
    description: "Test your grasp of leakage, metrics, regularization, trees, and bias-variance trade-offs.",
    type: "MCQ",
    difficulty: "INTERMEDIATE",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "Why should a scaler be fit ONLY on the training set before transforming validation/test data?", options: ["Speed", "To prevent data leakage from test statistics", "Test sets cannot be scaled", "Better file compression"], correctAnswer: "To prevent data leakage from test statistics", explanation: "Fitting on test data leaks distribution information and yields overly optimistic evaluation scores." },
      { type: "MCQ", prompt: "When a dataset has 99% negative and 1% positive cases, which metric is least informative?", options: ["Precision", "Recall", "Accuracy", "PR-AUC"], correctAnswer: "Accuracy", explanation: "Predicting always negative gives 99% accuracy while missing every positive case." },
      { type: "MCQ", prompt: "High training accuracy (99%) with poor validation accuracy (62%) indicates:", options: ["Underfitting", "Overfitting", "Perfect generalization", "Data normalization bug"], correctAnswer: "Overfitting", explanation: "The model memorized noise in the training data and failed to generalize." },
      { type: "MCQ", prompt: "Which regularization tends to produce sparse weights (exact zeros)?", options: ["L2 (Ridge)", "L1 (Lasso)", "Dropout", "BatchNorm"], correctAnswer: "L1 (Lasso)", explanation: "The L1 penalty diamond geometry pushes weak feature coefficients exactly to zero." },
      { type: "TRUE_FALSE", prompt: "Random Forests reduce variance primarily by averaging many deep trees trained on bootstrapped samples and random feature subsets.", correctAnswer: true, explanation: "Bagging plus feature subsampling decorrelates trees, dramatically lowering ensemble variance." },
      { type: "MCQ", prompt: "Which algorithm is unsupervised?", options: ["Logistic regression", "Random forest", "K-means clustering", "SVM"], correctAnswer: "K-means clustering", explanation: "K-means discovers clusters using only input features without ground-truth labels." },
      { type: "MCQ", prompt: "In spam filtering, flagging an important work email as spam is a:", options: ["True positive", "False positive", "True negative", "False negative"], correctAnswer: "False positive", explanation: "The model predicted positive (spam) when the ground truth was negative (legitimate)." },
      { type: "MCQ", prompt: "Which method helps prevent overfitting across a small tabular dataset?", options: ["Remove cross-validation", "Use k-fold cross-validation and regularization", "Evaluate on training set only", "Add unlimited polynomial degrees"], correctAnswer: "Use k-fold cross-validation and regularization", explanation: "K-fold CV measures generalization more reliably while regularization constrains model complexity." },
    ],
  },
  {
    slug: "genai-rag-assessment",
    topicSlug: "genai-intro-llms",
    title: "Generative AI & RAG Mastery",
    description: "Assess transformers, attention, embeddings, hybrid search, RAG evaluation, and LoRA fundamentals.",
    type: "MCQ",
    difficulty: "ADVANCED",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "What does the KV cache optimize during autoregressive LLM decoding?", options: ["Tokenization accuracy", "Avoids recomputing attention keys/values for past tokens", "Reduces embedding dimension", "Replaces softmax"], correctAnswer: "Avoids recomputing attention keys/values for past tokens", explanation: "Caching previous K/V tensors turns repeated token attention from quadratic recompute into linear lookup per step." },
      { type: "MCQ", prompt: "Why is hybrid search (BM25 + dense embeddings) often stronger than pure vector search?", options: ["It uses no database", "It combines exact keyword matching with semantic similarity", "It skips chunking", "It removes the need for prompts"], correctAnswer: "It combines exact keyword matching with semantic similarity", explanation: "BM25 excels at rare IDs, symbols, and acronyms, while dense vectors capture conceptual similarity." },
      { type: "TRUE_FALSE", prompt: "Lower temperature makes LLM token sampling more deterministic.", correctAnswer: true, explanation: "Scaling logits by a smaller temperature sharpens the distribution around the highest-probability tokens." },
      { type: "MCQ", prompt: "Which metric directly measures whether a RAG answer is supported by retrieved context?", options: ["Throughput", "Faithfulness / Groundedness", "BLEU-1", "Perplexity"], correctAnswer: "Faithfulness / Groundedness", explanation: "Faithfulness checks that claims in the generated response are actually entailed by the retrieved chunks." },
      { type: "MCQ", prompt: "What is the key idea behind LoRA fine-tuning?", options: ["Delete half the layers", "Freeze base weights and train low-rank adapter matrices", "Train only on CPU", "Replace embeddings with hashes"], correctAnswer: "Freeze base weights and train low-rank adapter matrices", explanation: "LoRA drastically reduces trainable parameters and memory by factoring weight updates into two small rank-r matrices." },
      { type: "MCQ", prompt: "When should you prefer RAG over fine-tuning?", options: ["When you need rapidly changing facts and source citations", "When changing syntax style only", "Never", "When you have no documents"], correctAnswer: "When you need rapidly changing facts and source citations", explanation: "RAG keeps knowledge fresh without retraining and grounds answers with verifiable citations." },
    ],
  },
  {
    slug: "dsa-cpp-patterns-challenge",
    topicSlug: "dsa-complexity",
    title: "DSA C++ Patterns & Coding Challenge",
    description: "Mix of complexity checks and curated LeetCode problems solved externally (submit your solution URL).",
    type: "CODING",
    difficulty: "INTERMEDIATE",
    timeLimitMinutes: 30,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "What is the time complexity of `std::sort` on a `std::vector<int>` of size n?", options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], correctAnswer: "O(n log n)", explanation: "Introsort guarantees O(n log n) worst-case time complexity." },
      { type: "MCQ", prompt: "Which pattern solves 'Longest Substring Without Repeating Characters' in O(n)?", options: ["Dynamic programming", "Sliding window + hash map/set", "Binary search", "Union-find"], correctAnswer: "Sliding window + hash map/set", explanation: "Expanding right and shrinking left while maintaining unique characters visits each index at most twice." },
      { type: "CODING_EXTERNAL", prompt: "Solve LeetCode #1 — Two Sum in C++ using `unordered_map` in O(n) time, and paste your submission/GitHub URL below.", externalUrl: "https://leetcode.com/problems/two-sum/", correctAnswer: "URL_REQUIRED", explanation: "Store each seen value → index in an `unordered_map`; check if `target - nums[i]` exists in O(1) average time.", points: 2 },
      { type: "CODING_EXTERNAL", prompt: "Solve LeetCode #121 — Best Time to Buy and Sell Stock in O(n) time and O(1) space, and paste your solution URL.", externalUrl: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/", correctAnswer: "URL_REQUIRED", explanation: "Track the running minimum price and update max profit greedily in a single pass.", points: 2 },
    ],
  },
  {
    slug: "flutter-dart-assessment",
    topicSlug: "fl-fundamentals",
    title: "Flutter & Dart Fundamentals Check",
    description: "Validate null safety, widget lifecycles, layouts, async Dart, and state management concepts.",
    type: "MCQ",
    difficulty: "BEGINNER",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "What is the difference between `final` and `const` in Dart?", options: ["No difference", "`final` is set once at runtime; `const` is a compile-time constant", "`const` can be reassigned", "`final` works only on ints"], correctAnswer: "`final` is set once at runtime; `const` is a compile-time constant", explanation: "`const` values are canonicalized at compile time; `final` variables are assigned once at runtime." },
      { type: "MCQ", prompt: "Which Flutter widget is appropriate when its UI changes in response to internal mutable state?", options: ["StatelessWidget", "StatefulWidget", "Icon", "SizedBox"], correctAnswer: "StatefulWidget", explanation: "`StatefulWidget` pairs with a `State` object whose `setState()` triggers UI rebuilds." },
      { type: "TRUE_FALSE", prompt: "In Dart with sound null safety, `String name;` can hold `null` by default.", correctAnswer: false, explanation: "Types are non-nullable by default; you must declare `String? name;` to allow `null`." },
      { type: "MCQ", prompt: "Which widget lets a child occupy remaining available space inside a Row or Column?", options: ["Padding", "Expanded", "Center", "Opacity"], correctAnswer: "Expanded", explanation: "`Expanded` wraps a child with `FlexFit.tight` to claim remaining main-axis space." },
      { type: "MCQ", prompt: "Which construct consumes a continuous sequence of asynchronous events in Dart?", options: ["Future", "Stream", "Iterable", "Record"], correctAnswer: "Stream", explanation: "`Future` resolves to a single value, whereas `Stream` delivers multiple events over time." },
      { type: "MCQ", prompt: "Which widget renders an efficient scrollable list of thousands of items lazily?", options: ["Column", "ListView.builder", "Stack", "SingleChildScrollView"], correctAnswer: "ListView.builder", explanation: "`ListView.builder` builds only the items visible on screen." },
    ],
  },
  {
    slug: "deep-learning-pytorch-assessment",
    topicSlug: "dl-nn-fundamentals",
    title: "Deep Learning & PyTorch Assessment",
    description: "Test backpropagation, activation functions, normalization, CNNs, RNNs, and PyTorch training loop discipline.",
    type: "MCQ",
    difficulty: "INTERMEDIATE",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "Why must you call `optimizer.zero_grad()` before `loss.backward()` in a standard PyTorch training loop?", options: ["To reset model weights", "Because PyTorch accumulates gradients by default", "To switch to eval mode", "To free GPU memory immediately"], correctAnswer: "Because PyTorch accumulates gradients by default", explanation: "Calling `.backward()` adds new gradients to `.grad` tensors; zeroing prevents stale gradients from mixing across batches." },
      { type: "TRUE_FALSE", prompt: "During evaluation in PyTorch, calling `model.eval()` automatically disables gradient tracking.", correctAnswer: false, explanation: "`model.eval()` adjusts Dropout and BatchNorm behavior; you still need `with torch.no_grad():` (or `torch.inference_mode()`) to disable autograd." },
      { type: "MCQ", prompt: "Which issue do residual (skip) connections in ResNet directly help mitigate?", options: ["Tokenization errors", "Vanishing gradients in very deep networks", "Dataset imbalance", "Slow disk I/O"], correctAnswer: "Vanishing gradients in very deep networks", explanation: "Identity skip connections give gradients an unimpeded additive path backward through many layers." },
      { type: "MCQ", prompt: "Which loss function pairs naturally with raw unnormalized logits for multi-class classification in PyTorch?", options: ["nn.MSELoss()", "nn.CrossEntropyLoss()", "nn.L1Loss()", "nn.CosineEmbeddingLoss()"], correctAnswer: "nn.CrossEntropyLoss()", explanation: "`nn.CrossEntropyLoss` internally fuses `LogSoftmax` and `NLLLoss` for numerical stability on raw logits." },
      { type: "MCQ", prompt: "What does the vanishing gradient problem most commonly affect?", options: ["Linear regression", "Deep networks with saturating activations like sigmoid/tanh", "Hash tables", "K-means clustering"], correctAnswer: "Deep networks with saturating activations like sigmoid/tanh", explanation: "Derivatives of sigmoid/tanh are small in saturated tails, shrinking gradients exponentially across early layers." },
      { type: "MULTI_SELECT", prompt: "Which techniques directly help regularize deep neural networks against overfitting?", options: ["Dropout", "Weight decay (AdamW)", "Data augmentation", "Removing the validation set"], correctAnswer: ["Dropout", "Weight decay (AdamW)", "Data augmentation"], explanation: "Dropout, weight decay, and augmentation improve generalization; removing validation only hides overfitting." },
      { type: "MCQ", prompt: "Why is AdamW preferred over vanilla Adam for transformers and modern deep nets?", options: ["It needs no learning rate", "It decouples weight decay from adaptive gradient scaling", "It skips backprop", "It only uses float16"], correctAnswer: "It decouples weight decay from adaptive gradient scaling", explanation: "Decoupled weight decay applies shrinkage consistently rather than interacting with per-parameter variance estimates." },
      { type: "MCQ", prompt: "What does the `BatchNorm` layer behave differently between training and inference?", options: ["It uses batch statistics during training and running averages at inference", "It drops neurons at inference", "It reverses channel order", "It only runs on CPU at inference"], correctAnswer: "It uses batch statistics during training and running averages at inference", explanation: "Using saved running mean/variance at inference makes predictions deterministic even for batch size 1." },
    ],
  },
  {
    slug: "ai-agents-langgraph-assessment",
    topicSlug: "agents-intro",
    title: "AI Agents & LangGraph Assessment",
    description: "Validate ReAct loops, typed tool calling, memory, stateful graphs, human-in-the-loop safety, and trajectory evals.",
    type: "MCQ",
    difficulty: "ADVANCED",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "What is the main advantage of a deterministic workflow over a fully autonomous agent when the steps are well-known?", options: ["Higher latency", "Better reliability, predictability, and lower cost", "More hallucinations", "No need for validation"], correctAnswer: "Better reliability, predictability, and lower cost", explanation: "Explicit control flow avoids unnecessary loops, wasted tokens, and erratic branching when the task structure is known." },
      { type: "TRUE_FALSE", prompt: "An LLM executes tool/function calls directly inside the model weights without application code.", correctAnswer: false, explanation: "The model only emits structured arguments; your host application validates and executes the actual tool safely." },
      { type: "MCQ", prompt: "Why should high-impact agent actions (deleting data, sending emails, payments) use human-in-the-loop (HITL) interrupts?", options: ["To slow down UI demos", "To prevent irreversible mistakes and prompt-injection abuse", "Because LLMs cannot output JSON", "To replace authentication"], correctAnswer: "To prevent irreversible mistakes and prompt-injection abuse", explanation: "Approval gates ensure a human verifies risky side effects before execution." },
      { type: "MCQ", prompt: "In LangGraph, what do conditional edges enable?", options: ["Static CSS styling", "Dynamic routing to the next node based on graph state", "Deleting database tables", "Skipping schema checks"], correctAnswer: "Dynamic routing to the next node based on graph state", explanation: "Conditional edges inspect state (e.g., whether a tool call was requested or retries exhausted) to pick the next node." },
      { type: "MULTI_SELECT", prompt: "Which defenses mitigate indirect prompt injection in tool-using agents?", options: ["Least-privilege tool permissions", "Validating all tool inputs against strict schemas", "Treating retrieved/tool output as untrusted data", "Giving the agent unrestricted shell access"], correctAnswer: ["Least-privilege tool permissions", "Validating all tool inputs against strict schemas", "Treating retrieved/tool output as untrusted data"], explanation: "Constraining tool scope, validating args, and isolating untrusted content limit blast radius." },
      { type: "MCQ", prompt: "What does a 'trajectory evaluation' measure for an AI agent?", options: ["CSS load time", "Not just final output, but the sequence and accuracy of tool calls and steps", "Model parameter count", "DNS TTL"], correctAnswer: "Not just final output, but the sequence and accuracy of tool calls and steps", explanation: "Trajectory evals verify the agent chose sensible tools, respected constraints, and didn't reach the right answer by luck." },
      { type: "MCQ", prompt: "Why is setting a max-iteration / step budget critical for autonomous loops?", options: ["To prevent runaway infinite loops and unbounded API spend", "To increase token cost", "To improve regex matching", "To disable memory"], correctAnswer: "To prevent runaway infinite loops and unbounded API spend", explanation: "Bounded budgets force graceful fallback when an agent gets stuck retrying." },
      { type: "TRUE_FALSE", prompt: "Checkpointing agent state allows resuming execution cleanly after a HITL pause or transient failure.", correctAnswer: true, explanation: "Persisted checkpoints store node state so interrupted runs resume without redoing completed steps." },
    ],
  },
  {
    slug: "production-ai-devops-assessment",
    topicSlug: "prod-fastapi",
    title: "Production AI & Cloud Engineering",
    description: "Check FastAPI contracts, Docker layering, CI/CD, auth security, latency/cost optimization, and observability.",
    type: "MCQ",
    difficulty: "INTERMEDIATE",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "What is the main benefit of multi-stage Docker builds for Python/AI services?", options: ["Larger image size", "Smaller, more secure production images without build toolchains", "Faster SQL joins", "Automatic Kubernetes"], correctAnswer: "Smaller, more secure production images without build toolchains", explanation: "Build dependencies stay in the builder stage while the final runtime stage ships only required artifacts." },
      { type: "MCQ", prompt: "Why should database connection pools (or pooled endpoints like PgBouncer) be used in serverless/API backends?", options: ["To expose secrets publicly", "To prevent exhausting Postgres max_connections under burst traffic", "To disable indexes", "To bypass TLS"], correctAnswer: "To prevent exhausting Postgres max_connections under burst traffic", explanation: "Pooling multiplexes many short-lived app requests across a bounded set of backend Postgres connections." },
      { type: "TRUE_FALSE", prompt: "Storing API keys directly in frontend JavaScript bundles is safe if the repo is private.", correctAnswer: false, explanation: "Anyone loading the client app in a browser can inspect network requests and JS bundles and extract the key." },
      { type: "MCQ", prompt: "What makes a FastAPI endpoint idempotent?", options: ["Returning random UUIDs every call", "Repeating the exact same request produces the same state without duplicate side effects", "Disabling validation", "Always returning HTTP 500"], correctAnswer: "Repeating the exact same request produces the same state without duplicate side effects", explanation: "Idempotency keys and upsert semantics ensure retries don't double-charge or double-award XP." },
      { type: "MCQ", prompt: "Which observability pillar lets you inspect latency breakdown across an LLM call, vector lookup, and DB write?", options: ["Distributed tracing", "Unit mocking", "CSS linting", "Git bisect"], correctAnswer: "Distributed tracing", explanation: "Spans in distributed traces visualize exactly where request time is spent across services." },
      { type: "MCQ", prompt: "Which strategy most effectively cuts LLM inference spend without sacrificing quality on hard prompts?", options: ["Always use the largest frontier model", "Model routing (small model for easy tasks, frontier model for complex ones) + prompt caching", "Turn off timeouts", "Disable logging"], correctAnswer: "Model routing (small model for easy tasks, frontier model for complex ones) + prompt caching", explanation: "Routing routine traffic to fast/cheap models and caching shared prefixes dramatically reduces per-request cost." },
      { type: "MULTI_SELECT", prompt: "Which practices belong in a secure production CI/CD pipeline?", options: ["Automated tests & type checks", "Dependency/secret scanning", "Least-privilege deployment tokens", "Committing `.env` with live keys"], correctAnswer: ["Automated tests & type checks", "Dependency/secret scanning", "Least-privilege deployment tokens"], explanation: "Automated verification, secret scanning, and scoped credentials prevent regressions and leaks." },
      { type: "MCQ", prompt: "Which metric best captures tail latency experienced by the slowest 5% of users?", options: ["Mean latency", "p95 latency", "Min latency", "Total request count"], correctAnswer: "p95 latency", explanation: "Averages hide slow outliers; p95/p99 percentiles reveal real user-facing tail latency." },
    ],
  },
  {
    slug: "cs-fundamentals-system-design-assessment",
    topicSlug: "cs-sql",
    title: "CS Fundamentals & System Design Quiz",
    description: "Interview-focused check on SQL, ACID transactions, B-Tree indexes, OS concurrency, HTTP/TCP/DNS, and scaling.",
    type: "MCQ",
    difficulty: "INTERMEDIATE",
    timeLimitMinutes: 15,
    passPercent: 70,
    xpReward: 75,
    questions: [
      { type: "MCQ", prompt: "Which property of ACID guarantees a transaction executes all of its operations or none at all?", options: ["Consistency", "Atomicity", "Isolation", "Durability"], correctAnswer: "Atomicity", explanation: "Atomicity prevents partial writes if a failure occurs mid-transaction." },
      { type: "MCQ", prompt: "Why can adding a B-Tree index to a frequently written column sometimes hurt performance?", options: ["Reads become O(n²)", "Every INSERT/UPDATE/DELETE must also maintain the index", "It deletes rows", "It disables SQL joins"], correctAnswer: "Every INSERT/UPDATE/DELETE must also maintain the index", explanation: "Indexes speed up lookups/range scans but add write amplification and extra storage overhead." },
      { type: "MCQ", prompt: "What is the key difference between a process and a thread?", options: ["Threads have separate virtual address spaces", "Threads within the same process share memory space, while processes are isolated", "Processes cannot run concurrently", "Threads cannot execute code"], correctAnswer: "Threads within the same process share memory space, while processes are isolated", explanation: "Shared memory makes thread communication fast but introduces race conditions requiring synchronization." },
      { type: "MCQ", prompt: "Which protocol is connection-oriented and guarantees ordered, reliable byte-stream delivery?", options: ["UDP", "TCP", "ICMP", "ARP"], correctAnswer: "TCP", explanation: "TCP uses handshakes, sequence numbers, ACKs, and retransmissions for reliable ordered delivery." },
      { type: "TRUE_FALSE", prompt: "DNS primarily maps IP addresses to HTML templates.", correctAnswer: false, explanation: "DNS translates human-readable domain names into IP addresses (and service records)." },
      { type: "MCQ", prompt: "Which HTTP status code properly indicates the client lacks valid authentication credentials?", options: ["200 OK", "301 Moved Permanently", "401 Unauthorized", "404 Not Found"], correctAnswer: "401 Unauthorized", explanation: "`401` signals missing/invalid authentication; `403 Forbidden` signals authenticated but lacking permission." },
      { type: "MCQ", prompt: "Why is a cache (like Redis) placed in front of a primary relational database for read-heavy endpoints?", options: ["To replace durable backups", "To absorb repeated hot reads in memory and reduce DB load & latency", "To slow down writes", "To avoid indexes"], correctAnswer: "To absorb repeated hot reads in memory and reduce DB load & latency", explanation: "In-memory key-value lookups run in sub-millisecond time and shield the DB from traffic spikes." },
      { type: "MCQ", prompt: "In a distributed system experiencing a network partition (P), CAP theorem says you must trade off between:", options: ["CPU and RAM", "Consistency and Availability", "SQL and JSON", "TLS and DNS"], correctAnswer: "Consistency and Availability", explanation: "Under a partition, nodes must either reject requests to stay consistent (CP) or serve potentially stale data to stay available (AP)." },
    ],
  },
];

export interface SeedProjectTemplate {
  slug: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  tier: ProjectTier;
  technologies: string[];
  xpReward: number;
  prerequisiteTopicSlugs: string[];
  milestones: { title: string; description: string; isMandatory?: boolean }[];
  checklist: string[];
}

export const PROJECT_TEMPLATES_SEED: SeedProjectTemplate[] = [
  {
    slug: "flutter-mobile-app",
    title: "Flutter Mobile Application",
    description: "Build and ship a polished cross-platform productivity/habit tracker with clean navigation, reactive state management, and offline-first local persistence.",
    difficulty: "INTERMEDIATE",
    tier: "MINI",
    technologies: ["Dart", "Flutter", "GoRouter", "Riverpod", "SQLite"],
    xpReward: 200,
    prerequisiteTopicSlugs: ["fl-dart-fundamentals", "fl-fundamentals", "fl-navigation", "fl-state", "fl-persistence"],
    milestones: [
      { title: "Architecture & Wireframes", description: "Define screens, routing graph, theme tokens, and data models." },
      { title: "Core UI & Navigation", description: "Implement responsive Material 3 screens with GoRouter navigation." },
      { title: "State Management & Forms", description: "Wire Riverpod providers with validated input forms and error states." },
      { title: "Offline Local Persistence", description: "Persist records locally across app restarts with clean repository layer." },
      { title: "Widget Tests & Release Build", description: "Add core widget tests, README screenshots, and release APK/web build." },
    ],
    checklist: [
      "Clean GitHub repo with architecture README",
      "Handles empty, loading, and error states gracefully",
      "Works offline with persistent local storage",
      "Zero analyzer warnings and passing widget tests",
    ],
  },
  {
    slug: "phishguard-ai",
    title: "PhishGuard AI",
    description: "End-to-end phishing URL & email detection system combining feature engineering, classical ML baselines, probability calibration, and a live evaluation report.",
    difficulty: "INTERMEDIATE",
    tier: "MAJOR",
    technologies: ["Python", "Scikit-learn", "Pandas", "FastAPI", "Docker"],
    xpReward: 500,
    prerequisiteTopicSlugs: ["py-fundamentals", "ml-intro", "ml-evaluation"],
    milestones: [
      { title: "Dataset Curation & EDA", description: "Collect labeled phishing/benign URLs, audit duplicates, and split by domain to prevent leakage." },
      { title: "Feature Engineering Pipeline", description: "Extract lexical, structural, and TF-IDF features inside a reproducible sklearn Pipeline." },
      { title: "Model Training & Comparison", description: "Compare Logistic Regression, Random Forest, and gradient boosting with stratified CV." },
      { title: "Evaluation & Error Analysis", description: "Report PR-AUC, F1, false-positive rate, confusion matrix, and threshold tuning." },
      { title: "Inference API & Demo UI", description: "Serve predictions via FastAPI with input validation and deploy a live demo." },
    ],
    checklist: [
      "No train/test leakage (verified domain split)",
      "Reproducible training script & saved model artifact",
      "Precision/Recall/F1 and PR-AUC documented",
      "Live API endpoint with validated inputs and tests",
    ],
  },
  {
    slug: "ai-research-assistant",
    title: "AI Research Assistant",
    description: "Production-style RAG web application that ingests PDFs/papers, runs hybrid semantic search, streams cited answers, and tracks faithfulness evaluations.",
    difficulty: "ADVANCED",
    tier: "MAJOR",
    technologies: ["Python", "FastAPI", "PostgreSQL", "pgvector", "LLMs", "RAG"],
    xpReward: 500,
    prerequisiteTopicSlugs: ["py-apis", "prod-fastapi", "genai-intro-llms", "genai-rag"],
    milestones: [
      { title: "Document Ingestion & Chunking", description: "Parse PDFs/markdown with overlap chunking, metadata extraction, and deduplication." },
      { title: "Vector Store & Hybrid Search", description: "Store embeddings in pgvector and combine dense similarity with keyword ranking." },
      { title: "Cited Streaming RAG API", description: "Stream grounded responses with clickable inline source citations and refusals." },
      { title: "Automated Evaluation Suite", description: "Create a 25-question golden dataset measuring context recall and faithfulness." },
      { title: "Deployment & Observability", description: "Deploy API + UI with latency logging, token cost tracking, and rate limiting." },
    ],
    checklist: [
      "Inline citations map accurately to retrieved passages",
      "Gracefully says 'insufficient context' on unanswerable queries",
      "Automated evaluation scores committed to repo",
      "Secured secrets & rate-limited public endpoint",
    ],
  },
  {
    slug: "autonomous-ai-agent",
    title: "AI Agent",
    description: "Multi-step autonomous software/research agent using typed tool calling, persistent memory, LangGraph orchestration, human-in-the-loop approvals, and safety evals.",
    difficulty: "ADVANCED",
    tier: "MAJOR",
    technologies: ["Python", "LangGraph", "Tool Calling", "PostgreSQL", "Pytest"],
    xpReward: 500,
    prerequisiteTopicSlugs: ["py-apis", "agents-intro", "agents-tool-calling", "agents-workflows"],
    milestones: [
      { title: "Typed Tool Registry", description: "Build Zod/Pydantic-validated tools with timeouts, retries, and clean error messages." },
      { title: "Stateful Graph Orchestration", description: "Implement plan → act → observe → reflect loop with bounded step budget." },
      { title: "Persistent Memory & HITL", description: "Persist checkpoints and pause before high-impact actions for human approval." },
      { title: "Safety & Prompt Injection Tests", description: "Verify least-privilege tool scoping and resistance to untrusted tool output." },
      { title: "Trajectory Eval & Live Demo", description: "Score task completion & tool accuracy across benchmark tasks and deploy." },
    ],
    checklist: [
      "Bounded max iterations & token budget guardrails",
      "Human approval gate on destructive/external actions",
      "Structured trace logs for every tool call",
      "Reproducible evaluation harness committed to repo",
    ],
  },
];

export interface SeedQuest {
  slug: string;
  title: string;
  description: string;
  cadence: QuestCadence;
  category: string;
  actionType: QuestActionType;
  targetCount: number;
  xpReward: number;
  topicSlug?: string;
  roadmapSlug?: string;
}

export const QUESTS_SEED: SeedQuest[] = [
  // Daily
  { slug: "daily-study-30", title: "Study Python for 30 minutes", description: "Log a focused 30-minute study session in your Python roadmap.", cadence: "DAILY", category: "Python", actionType: "STUDY_MINUTES", targetCount: 30, xpReward: 30, roadmapSlug: "python-programming" },
  { slug: "daily-dsa-2", title: "Solve two DSA problems", description: "Practice two C++ algorithm problems on LeetCode or NeetCode.", cadence: "DAILY", category: "DSA", actionType: "SOLVE_DSA", targetCount: 2, xpReward: 40, roadmapSlug: "data-structures-algorithms" },
  { slug: "daily-flutter-lesson", title: "Complete one Flutter lesson", description: "Make forward progress on an unlocked Dart or Flutter topic.", cadence: "DAILY", category: "Flutter", actionType: "COMPLETE_TOPIC", targetCount: 1, xpReward: 30, roadmapSlug: "flutter-development" },
  { slug: "daily-review-notes", title: "Review previous notes", description: "Complete a spaced-repetition review or revisit a bookmarked topic.", cadence: "DAILY", category: "Revision", actionType: "REVIEW_NOTES", targetCount: 1, xpReward: 25 },
  // Weekly
  { slug: "weekly-complete-module", title: "Complete one learning module", description: "Finish 3 topics across any unlocked roadmap this week.", cadence: "WEEKLY", category: "Progress", actionType: "COMPLETE_TOPIC", targetCount: 3, xpReward: 100 },
  { slug: "weekly-practical-exercise", title: "Build one practical exercise", description: "Complete at least one hands-on practical topic or resource lab.", cadence: "WEEKLY", category: "Practice", actionType: "COMPLETE_RESOURCE", targetCount: 2, xpReward: 100 },
  { slug: "weekly-dsa-10", title: "Solve ten DSA problems", description: "Push interview readiness forward by logging 10 problem solves this week.", cadence: "WEEKLY", category: "DSA", actionType: "SOLVE_DSA", targetCount: 10, xpReward: 120, roadmapSlug: "data-structures-algorithms" },
  { slug: "weekly-pass-assessment", title: "Complete one assessment", description: "Attempt and pass a timed assessment with at least 70% score.", cadence: "WEEKLY", category: "Assessment", actionType: "PASS_ASSESSMENT", targetCount: 1, xpReward: 100 },
  // Long-term
  { slug: "lt-python-roadmap", title: "Complete Python roadmap", description: "Finish all 14 topics in Roadmap A: Python Programming.", cadence: "LONG_TERM", category: "Campaign", actionType: "COMPLETE_TOPIC", targetCount: 14, xpReward: 300, roadmapSlug: "python-programming" },
  { slug: "lt-first-ml-project", title: "Complete first ML project", description: "Complete all mandatory milestones and finalize PhishGuard AI.", cadence: "LONG_TERM", category: "Projects", actionType: "COMPLETE_PROJECT", targetCount: 1, xpReward: 350 },
  { slug: "lt-deploy-ai-app", title: "Deploy first AI application", description: "Complete 25 topics across AI Engineering & Production tracks.", cadence: "LONG_TERM", category: "Career", actionType: "COMPLETE_TOPIC", targetCount: 25, xpReward: 400 },
  { slug: "lt-flutter-mini-project", title: "Complete Flutter mini-project", description: "Finish the Flutter Mobile Application project with offline persistence.", cadence: "LONG_TERM", category: "Projects", actionType: "COMPLETE_PROJECT", targetCount: 1, xpReward: 250 },
];

export interface SeedAchievement {
  slug: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  rarity: AchievementRarity;
  xpReward: number;
  criteriaType: string;
  criteriaValue: number;
}

export const ACHIEVEMENTS_SEED: SeedAchievement[] = [
  { slug: "first-steps", title: "First Steps", description: "Complete your very first learning topic.", icon: "Footprints", category: "PROGRESSION", rarity: "COMMON", xpReward: 50, criteriaType: "TOPICS_COMPLETED", criteriaValue: 1 },
  { slug: "momentum-builder", title: "Momentum Builder", description: "Complete 10 learning topics across any roadmaps.", icon: "Zap", category: "PROGRESSION", rarity: "RARE", xpReward: 100, criteriaType: "TOPICS_COMPLETED", criteriaValue: 10 },
  { slug: "knowledge-seeker", title: "Knowledge Seeker", description: "Complete 25 learning topics on your career path.", icon: "BookOpen", category: "PROGRESSION", rarity: "EPIC", xpReward: 200, criteriaType: "TOPICS_COMPLETED", criteriaValue: 25 },
  { slug: "streak-starter", title: "Spark Ignited", description: "Maintain a 3-day learning streak.", icon: "Flame", category: "CONSISTENCY", rarity: "COMMON", xpReward: 50, criteriaType: "STREAK_DAYS", criteriaValue: 3 },
  { slug: "streak-week", title: "Unbroken Week", description: "Maintain a 7-day learning streak.", icon: "Flame", category: "CONSISTENCY", rarity: "RARE", xpReward: 120, criteriaType: "STREAK_DAYS", criteriaValue: 7 },
  { slug: "streak-month", title: "Iron Discipline", description: "Maintain a 30-day learning streak.", icon: "Shield", category: "CONSISTENCY", rarity: "LEGENDARY", xpReward: 400, criteriaType: "STREAK_DAYS", criteriaValue: 30 },
  { slug: "first-pass", title: "Trial Passed", description: "Pass your first timed assessment.", icon: "Award", category: "ASSESSMENTS", rarity: "COMMON", xpReward: 60, criteriaType: "ASSESSMENTS_PASSED", criteriaValue: 1 },
  { slug: "exam-ace", title: "Exam Ace", description: "Pass 5 assessments with 70% or higher.", icon: "GraduationCap", category: "ASSESSMENTS", rarity: "EPIC", xpReward: 200, criteriaType: "ASSESSMENTS_PASSED", criteriaValue: 5 },
  { slug: "resource-curator", title: "Curated Library", description: "Complete 5 external learning resources.", icon: "Library", category: "LEARNING", rarity: "COMMON", xpReward: 40, criteriaType: "RESOURCES_COMPLETED", criteriaValue: 5 },
  { slug: "first-ship", title: "Shipped It", description: "Complete your first portfolio project.", icon: "Rocket", category: "PROJECTS", rarity: "RARE", xpReward: 150, criteriaType: "PROJECTS_COMPLETED", criteriaValue: 1 },
  { slug: "ai-builder", title: "AI Builder", description: "Complete 3 portfolio projects.", icon: "Cpu", category: "PROJECTS", rarity: "LEGENDARY", xpReward: 400, criteriaType: "PROJECTS_COMPLETED", criteriaValue: 3 },
  { slug: "xp-1000", title: "Rising Adventurer", description: "Accumulate 1,000 total XP.", icon: "Sparkles", category: "PROGRESSION", rarity: "RARE", xpReward: 75, criteriaType: "TOTAL_XP", criteriaValue: 1000 },
  { slug: "xp-5000", title: "Elite Engineer", description: "Accumulate 5,000 total XP.", icon: "Crown", category: "PROGRESSION", rarity: "EPIC", xpReward: 250, criteriaType: "TOTAL_XP", criteriaValue: 5000 },
  { slug: "deep-focus", title: "Deep Focus", description: "Log 5 hours (300 minutes) of actual study time.", icon: "Clock", category: "CONSISTENCY", rarity: "RARE", xpReward: 100, criteriaType: "STUDY_MINUTES", criteriaValue: 300 },
];
