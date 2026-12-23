/* ==========================================================================
   data.js — every piece of content on the site, in one place.
   Nothing here is rendered by hand: index.html is generated from this file by
   `node tools/gen.mjs`. Edit here, then regenerate.
   ========================================================================== */

export const site = {
  name: "Abdulmunem Medhat",
  role: "AI & Machine Learning · Python · NLP",
  title: "Abdulmunem Medhat — AI & Machine Learning engineer",
  description:
    "Abdulmunem Medhat: final-year Computer Science (AI) student in Assiut, Egypt. Arabic NLP, retrieval, computer vision and FastAPI deployment, end to end.",
  lede:
    "Final-year Computer Science (AI) student in Assiut who builds Arabic-language machine learning systems end to end: the data, the model, the endpoint it runs on, and an evaluation that says what the numbers actually mean.",
  availability: "Open to ML internships, junior roles and freelance work",
  location: "Assiut, Egypt",
  email: "abdelmonem9000@gmail.com",
  phone: "+20 114 527 8802",
  phoneHref: "+201145278802",
  github: "https://github.com/abdulmunemmedhat-eng",
  githubLabel: "github.com/abdulmunemmedhat-eng",
  linkedin: "https://linkedin.com/in/abdulmunem-medhat",
  linkedinLabel: "linkedin.com/in/abdulmunem-medhat",
  cv: "Abdulmunem-Medhat-CV.pdf",
  cvName: "Abdulmunem-Medhat-CV.pdf",
};

/* ---- The five stages. One scroll = one request through the stack. ---- */
export const stages = [
  {
    id: "input",
    num: "01",
    name: "Input",
    hint: "the raw signal",
    headline: "Everything starts as raw Arabic.",
    lede:
      "A typed complaint, a voice note, a photo of a cracked phone, a scanned invoice, a million rows of measurements. Before anything else, the job is to know what the signal actually is.",
  },
  {
    id: "preprocess",
    num: "02",
    name: "Preprocessing",
    hint: "clean the signal",
    headline: "The ceiling is set before the model sees anything.",
    lede:
      "Diacritics, alef and ya variants, PDF text layers that break Arabic, duplicate complaints about one broken pipe. Most of the outcome is decided in this stage, and it is the least glamorous part of the work.",
  },
  {
    id: "model",
    num: "03",
    name: "Model",
    hint: "inference",
    headline: "One request in, one decision out.",
    lede:
      "Small models that run on a CPU, transformers where they earn their size, retrieval where an answer has to point at its source. The shape of the response is a design decision, not an afterthought.",
  },
  {
    id: "evaluation",
    num: "04",
    name: "Evaluation",
    hint: "the numbers",
    headline: "Numbers, including the ones that don't flatter.",
    lede:
      "Every system here reports what it measured, on what split, with the caveats attached. A weaker number with an honest audit beats a strong one that a reviewer can take apart.",
  },
  {
    id: "deploy",
    num: "05",
    name: "Deploy",
    hint: "the response",
    headline: "Shipped, linked, running.",
    lede:
      "Twelve projects, each with the number that matters and a link to the code or the live demo. This is the response the pipeline returns.",
  },
];

/* ---- 01 Input: the modalities he actually handles ---- */
export const modalities = [
  {
    label: "Typed complaints",
    note: "Egyptian Arabic, Modern Standard Arabic or English, routed to the department that owns the problem.",
  },
  {
    label: "Voice notes",
    note: "Whisper transcription, so a complaint can be spoken in dialect instead of typed.",
  },
  {
    label: "Scanned invoices",
    note: "Arabic scans turned into structured JSON and CSV with Tesseract and field parsing.",
  },
  {
    label: "Car photographs",
    note: "Plate detection followed by CRNN/CTC recognition, on a CPU with no cloud behind it.",
  },
  {
    label: "Parcel photos",
    note: "A vision model plus OCR reads the damage in the ticket instead of ignoring the attachment.",
  },
  {
    label: "Tables of measurements",
    note: "Cleaning and exploratory analysis over a dataset of more than a million records.",
  },
];

/* ---- 02 Preprocessing: the live normalizer demo ---- */
export const normalizer = {
  sample: "الشَّكْوَى: فيه تَسْريب مياه في الشارع الرئيسى!!",
  caption:
    "A real complaint, put through the same steps the pipeline runs: strip the marks, fold the letter variants, drop the punctuation, tokenize. The transformation shown here is computed in the browser, not typed in.",
  steps: [
    {
      id: "raw",
      label: "Raw input",
      note: "What a citizen types, with diacritics, tatweel and punctuation intact.",
    },
    {
      id: "marks",
      label: "Strip marks",
      note: "Diacritics and tatweel carry no meaning for the classifier but multiply the vocabulary.",
    },
    {
      id: "fold",
      label: "Fold variants",
      note: "Alef, ya and ta-marbuta variants otherwise split one word into several rare ones.",
    },
    {
      id: "tokens",
      label: "Tokenize",
      note: "Seven tokens, each one an index the model can look up.",
    },
    {
      id: "vector",
      label: "Embed",
      note: "Each token becomes a vector; the pipeline pools them into one representation. The bars are illustrative, not a model output.",
    },
  ],
  after: [
    "Chunking for retrieval: passages sized so BM25 and the embedding model both get a fair look at them.",
    "OCR fallback: three PDF extractors were measured on the same Arabic document before switching to Tesseract where the text layer breaks.",
    "Deduplication: repeated reports of one problem are merged before they reach the classifier, so one case file gets the weight.",
  ],
};

/* ---- 03 Model: the response shape he ships ---- */
export const decision = {
  endpoint: "POST /classify",
  status: "200 OK",
  caption:
    "The response shape of the shipped complaint classifier: field names and types from the running service, six categories, one call.",
  lines: [
    ["category", "string · 6 categories"],
    ["priority", "string · routing level"],
    ["body", "string · responsible authority"],
    ["emergency", "boolean"],
    ["out_of_scope", "boolean"],
    ["duplicate_of", "case id · null"],
  ],
};

export const recipes = [
  {
    name: "Khidmaty",
    line: "Arabic complaint classification",
    detail:
      "A fine-tuned MARBERT first, then a calibrated TF-IDF + LinearSVC at 0.8 MB for serving. Six categories, priority routing and duplicate merging in one response.",
  },
  {
    name: "TriageOS",
    line: "Parcel complaint triage",
    detail:
      "Semantic classification over the text, a vision model plus OCR over the attached photo, and a bilingual policy base that drafts the agent's reply. Six categories, four priority levels.",
  },
  {
    name: "MLOps MENA RAG",
    line: "Retrieval with citations",
    detail:
      "BM25 and multilingual-e5-small, fused with reciprocal rank fusion. Every answer cites the section and page it was retrieved from.",
  },
  {
    name: "Plate reader",
    line: "Detection then recognition",
    detail:
      "Classical computer vision finds the plate, a CRNN with CTC reads the Arabic characters. CPU only, no cloud, no paid services.",
  },
  {
    name: "Invoice extractor",
    line: "OCR to structured fields",
    detail:
      "Tesseract reads the scan, then field parsing pulls vendor, date, totals and line items out as JSON and CSV.",
  },
];

export const stack = [
  {
    title: "Classical ML",
    items: ["scikit-learn", "XGBoost", "LightGBM", "CatBoost", "pandas", "NumPy"],
  },
  { title: "Deep learning", items: ["PyTorch", "TensorFlow / Keras"] },
  {
    title: "NLP & LLMs",
    items: [
      "Hugging Face Transformers",
      "spaCy",
      "NLTK",
      "MARBERT",
      "TF-IDF + LinearSVC",
      "OpenAI & Groq APIs",
      "Whisper",
    ],
  },
  { title: "Vision & data", items: ["OpenCV", "matplotlib", "seaborn", "Plotly"] },
  { title: "Serving", items: ["FastAPI", "Streamlit", "Gradio", "Azure"] },
  {
    title: "Systems",
    items: ["C++", "Sockets", "Multithreading", "Shared memory", "Bash", "Git"],
  },
];

/* ---- 04 Evaluation ---- */
export const metrics = [
  { value: "~70%", label: "plate recognition on cropped plates" },
  { value: "~42%", label: "plate recognition on full car photos" },
  { value: "26", label: "questions in the RAG evaluation set" },
  { value: "0.8 MB", label: "served classifier, after MARBERT" },
  { value: "6", label: "complaint categories routed" },
  { value: "3", label: "PDF extractors measured before OCR" },
  { value: "5,500+", label: "SMS messages in the spam set" },
  { value: "1M+", label: "records cleaned in the fatigue analysis" },
  { value: "5,000+", label: "images through the classification pipeline" },
];

export const audit = {
  title: "The number that would have looked better",
  body:
    "The plate reader reports about 70% on cropped plates and about 42% on full photographs, because the dataset had overlap between training and test images. The overlap is documented in the repository, with how it affects each figure, instead of quoting the higher score as if it were clean.",
};

export const programs = [
  {
    title: "Digital Egypt Pioneers Initiative (DEPI)",
    subtitle: "AI & Machine Learning track · Round 5",
    meta: "2026 to present",
    bullets: [
      "Selected for Round 5 of the DEPI scholarship, AI and Machine Learning track.",
      "Training across six areas: Python, machine learning, deep learning, NLP, computer vision and the mathematics for ML, with hands-on labs on a provisioned Microsoft Azure account.",
      "Co-built, in a two-person team, a hotel management system in Python OOP: code review, UML class diagram, README and a final presentation.",
    ],
  },
  {
    title: "Global Consumer Intelligence (GCI)",
    subtitle: "Matsuo Lab, University of Tokyo",
    meta: "14 weeks",
    bullets: [
      "Took part in the 14-week Global Consumer Intelligence machine learning training run by Matsuo Lab at the University of Tokyo.",
    ],
  },
];

export const education = [
  {
    title: "B.Sc. Computer Science (Artificial Intelligence)",
    org: "Egyptian E-Learning University (EELU) · Faculty of Computers and Information",
    note: "GPA 3.0 / 4.0",
    date: "2023 – 2027 (expected)",
  },
];

export const certifications = [
  { title: "ChatGPT Advanced Data Analysis", issuer: "Vanderbilt University (Coursera)", date: "Nov 2026" },
  { title: "AI for Data Analysis", issuer: "Google (Coursera)", date: "Nov 2026" },
  { title: "Python for Data Science, AI & Development", issuer: "IBM (Coursera)", date: "Oct 2026" },
  { title: "Python Libraries for Data Science", issuer: "Simplilearn SkillUp", date: "Oct 2026" },
  { title: "Mathematics for Machine Learning", issuer: "Simplilearn SkillUp", date: "Sep 2026" },
  { title: "Python Programming Basics", issuer: "Mahara-Tech (MCIT) — Artificial Intelligence Academy", date: "Sep 2026" },
  { title: "Information Technology Specialist (ITS): Artificial Intelligence", issuer: "Certiport / Pearson", date: "Aug 2026" },
  { title: "AI Fundamentals: Foundations for Understanding AI", issuer: "IBM SkillsBuild", date: "" },
];

export const activities = [
  { title: "GDG DevFest Assiut 2026", subtitle: "Attendee · Assiut University", date: "Dec 2026" },
  { title: "MLOps MENA hands-on workshop", subtitle: "Participant · Badr University in Assiut", date: "Dec 2026" },
];

/* ---- 05 Deploy: the ten systems in the grid ---- */
export const projects = [
  {
    figure: { key: "khidmaty", color: "#a78bfa", alt: "A complaint routed: three chips lighting up with its category, priority and responsible body." },
    slug: "khidmaty",
    title: "Khidmaty: Arabic Complaint Classification",
    category: "NLP",
    subtitle: "Graduation project · AI & NLP engineer",
    meta: "6 categories · priority routing · duplicate merge",
    featured: true,
    bullets: [
      "Started with a fine-tuned MARBERT and shipped it as a calibrated TF-IDF + LinearSVC service at 0.8 MB on FastAPI/Azure, routing Arabic citizen complaints to the responsible government body across six categories.",
      "One API call returns the full triage decision: category, priority, responsible body, emergency flag, out-of-scope flag and duplicate match.",
      "Priority classification flags urgent complaints on arrival; duplicate merging sends repeated reports of one issue to a single case file.",
      "Whisper transcription lets a complaint arrive as an Egyptian Arabic voice note instead of typed text.",
    ],
    tags: ["MARBERT", "FastAPI", "Azure", "Whisper", "Arabic NLP"],
    links: [
      { label: "Code", url: "https://github.com/abdulmunemmedhat-eng/Khidmaty-AI-Complaints-Engine" },
    ],
    trace: {
      input: "Arabic complaints, typed or recorded as Egyptian Arabic voice notes.",
      prep: "Whisper transcription, text normalization, and duplicate detection across the ticket log.",
      model: "Calibrated TF-IDF + LinearSVC at 0.8 MB, after a fine-tuned MARBERT.",
      eval: "Six categories, with priority and duplicate checks returned by a single call.",
      ship: "FastAPI service on Azure, answering with JSON.",
    },
  },
  {
    figure: { key: "triageos", color: "#fb923c", alt: "A parcel read by vision and OCR while its priority climbs to CRITICAL." },
    slug: "triageos",
    title: "TriageOS: Package Complaint Triage",
    category: "NLP",
    subtitle: "DEPI · AI & ML track project",
    meta: "6 categories · 4 priority levels · RTL interface",
    featured: true,
    bullets: [
      "Takes a complaint in Egyptian Arabic, Modern Standard Arabic or English, with an optional photo of the parcel, and returns the department, the priority, the decision rationale and a draft reply for the agent.",
      "Sorts complaints into six categories (billing and payments, account and general, order and shipping, technical support, product and sales, returns and refunds) and four priority levels from LOW to CRITICAL, each with its own resolution window.",
      "Reads the attached parcel photo with a vision model plus OCR, so a cracked screen or an invoice sent with the complaint is inspected instead of ignored.",
      "Drafts the reply from a bilingual policy base and flags repeated faults across the ticket log.",
      "Arabic RTL interface, with a batch test of complaint scenarios in Egyptian dialect and MSA.",
    ],
    tags: ["Arabic NLP", "MobileViT", "Tesseract OCR", "Policy RAG", "RTL UI"],
    links: [{ label: "Live demo", url: "https://depi-smart-support-ai.web.app/" }],
    trace: {
      input: "A complaint in three possible languages, plus an optional photo of the parcel.",
      prep: "Vision and OCR on the photo; dialect-aware text handling.",
      model: "Semantic classification, four-level priority, policy retrieval for the reply draft.",
      eval: "Batch test of complaint scenarios in Egyptian dialect and MSA.",
      ship: "Live Firebase web app with an Arabic RTL interface.",
    },
  },
  {
    figure: { key: "rag", color: "#38bdf8", alt: "A query pulling four chunks in, with the citation locking onto section 3, page 12." },
    slug: "mlops-rag",
    title: "MLOps MENA RAG Assistant",
    category: "RAG",
    subtitle: "Retrieval-augmented QA over an Arabic knowledge base",
    meta: "BM25 + multilingual-e5 · citations · 26-question eval",
    featured: true,
    bullets: [
      "Built a cleaning and chunking pipeline for a messy Arabic knowledge-base PDF, after measuring three PDF extractors and switching to Tesseract OCR where the text layer breaks the Arabic.",
      "Hybrid retrieval over BM25 and multilingual-e5-small with reciprocal rank fusion; every answer cites the section and page it came from.",
      "Evaluated the pipeline on 26 questions with a reproducible evaluation script.",
    ],
    tags: ["RAG", "BM25", "multilingual-e5", "OCR", "Python"],
    links: [
      {
        label: "Live demo",
        url: "https://abdulmunem-medhat-mlops-rag-h5inzipxgtj6meilnuvyz4.streamlit.app/",
      },
      { label: "Code", url: "https://github.com/abdulmunemmedhat-eng/Abdulmunem-Medhat-MLOps-RAG" },
    ],
    trace: {
      input: "A messy Arabic knowledge-base PDF.",
      prep: "Three extractors measured, Tesseract where the text layer breaks the Arabic, then chunking.",
      model: "BM25 and multilingual-e5-small fused with reciprocal rank fusion.",
      eval: "26 questions, scored for answer accuracy and citation correctness.",
      ship: "Streamlit app; every answer carries its section and page.",
    },
  },
  {
    figure: { key: "plate", color: "#34d399", alt: "A number plate detected and read character by character." },
    slug: "plate-reader",
    title: "Egyptian License Plate Reader",
    category: "CV",
    subtitle: "Detection + CRNN/CTC recognition on CPU",
    meta: "~70% cropped · ~42% full photo · CPU only",
    bullets: [
      "Two-stage pipeline: classical computer-vision plate detection, then a CRNN/CTC recogniser for Arabic plates, running on a laptop CPU with no cloud and no paid services.",
      "About 70% recognition accuracy on cropped plates and about 42% on full car photographs.",
      "Audited the dataset for overlap between training and test images, and documented how that overlap affects the numbers instead of quoting the inflated score.",
    ],
    tags: ["OpenCV", "CRNN", "CTC", "CPU inference"],
    links: [{ label: "Code", url: "https://github.com/abdulmunemmedhat-eng/egyptian-plate-reader" }],
    trace: {
      input: "Photographs of cars, and cropped plates.",
      prep: "Dataset audit for train/test overlap, then plate crops.",
      model: "Classical CV detection followed by a CRNN with CTC for the Arabic characters.",
      eval: "~70% on cropped plates, ~42% on full photographs, with the overlap documented.",
      ship: "Runs on a laptop CPU: no cloud, no paid services.",
    },
  },
  {
    figure: { key: "invoice", color: "#fbbf24", alt: "A receipt scanned line by line, each field landing in the JSON beside it." },
    slug: "invoice-extractor",
    title: "Arabic Invoice Extractor",
    category: "CV",
    subtitle: "OCR to structured JSON",
    meta: "Tesseract OCR · offline · JSON + CSV",
    bullets: [
      "Turns Arabic invoices into structured JSON and CSV: Tesseract OCR on the scan, then field parsing for vendor, date, totals and line items.",
      "Runs offline from one command, with a field-level accuracy benchmark kept in the repo.",
    ],
    tags: ["Tesseract", "Python", "JSON", "Arabic OCR"],
    links: [{ label: "Code", url: "https://github.com/abdulmunemmedhat-eng/arabic-invoice-extractor" }],
    trace: {
      input: "Scanned Arabic invoices.",
      prep: "Tesseract OCR on the scan.",
      model: "Field parsing for vendor, date, totals and line items.",
      eval: "A field-level accuracy benchmark kept in the repository.",
      ship: "One command, offline, writing JSON and CSV.",
    },
  },
  {
    figure: {
      key: "ocrheat",
      color: "#2dd4bf",
      alt: "An Arabic page with every word coloured by OCR confidence, green through amber to red, while the flag threshold sweeps across the page.",
    },
    slug: "arabic-ocr-heatmap",
    title: "Arabic OCR Confidence Heatmap",
    category: "CV",
    subtitle: "Where the OCR errors actually are, measured instead of assumed",
    meta: "6.4% of words flagged at threshold 80 \u00b7 54\u201389% of boxed errors caught \u00b7 WER 1.81% \u2192 0.63%",
    bullets: [
      "Flagging 6.4% of the words at confidence 80 catches 54% to 89% of the errors that have a box, on 8 held-out pages, as a 95% interval. A word Tesseract misses outright gets no box and no colour, so that ceiling is stated rather than hidden.",
      "Reviewing only the flagged words takes the word error rate from 1.81% to 0.63%; spending the same effort on random words leaves it at 1.69%. The after-review figures assume a perfect reviewer.",
      "Two of the study's own numbers were wrong and were caught: a capture simulation that darkened the right edge, where Arabic lines start, and a first bootstrap that resampled pages independently. Both are fixed, and the fix is in the result above.",
    ],
    tags: ["Tesseract", "Arabic OCR", "bootstrap", "calibration", "Python"],
    links: [
      { label: "Code", url: "https://github.com/abdulmunemmedhat-eng/arabic-ocr-heatmap" },
    ],
    trace: {
      input: "8 held-out Arabic pages, each clean and with simulated capture.",
      prep: "Tesseract with the Arabic model: a box and a confidence for every word.",
      model: "No new model. Raw Tesseract confidence, thresholded at 80.",
      eval: "6.4% flagged, 54\u201389% of boxed errors caught, WER 1.81% \u2192 0.63% against 1.69% at random.",
      ship: "A demo that colours the page, and the report with its intervals.",
    },
  },
  {
    figure: { key: "shm", color: "#94a3b8", alt: "Two processes exchanging packets through a ring of shared-memory slots." },
    slug: "shared-memory-chat",
    title: "Chat System over Shared Memory",
    category: "Systems",
    subtitle: "Operating systems course project",
    meta: "C++ · shared memory · IPC",
    bullets: [
      "A client and a server that exchange chat messages through shared memory instead of sockets.",
      "Built in C++ around inter-process communication primitives, with the two processes reading and writing the same memory segment.",
    ],
    tags: ["C++", "Shared memory", "IPC"],
    links: [],
    trace: {
      input: "Messages typed into a client process.",
      prep: "A shared memory segment both processes attach to.",
      model: "Inter-process communication without sockets.",
      eval: "Both processes read and write the same segment, in order.",
      ship: "A server and a client, run side by side.",
    },
  },
  {
    figure: { key: "spam", color: "#f472b6", alt: "Messages rising into a filter: spam bounces off, ham passes through." },
    slug: "sms-spam",
    title: "SMS Spam Classification",
    category: "NLP",
    subtitle: "Spam / ham classifier",
    meta: "5,500+ messages · TF-IDF",
    bullets: [
      "Built a spam/ham classifier on a Kaggle dataset of 5,500+ SMS messages using text preprocessing and TF-IDF features.",
      "Trained and compared three models: Naive Bayes, SVM and a deep learning model.",
    ],
    tags: ["scikit-learn", "TF-IDF", "Naive Bayes", "SVM"],
    links: [],
    trace: {
      input: "5,500+ SMS messages from Kaggle.",
      prep: "Text preprocessing and TF-IDF features.",
      model: "Naive Bayes, SVM and a deep learning model, compared.",
      eval: "The three models scored on the same split.",
      ship: "A notebook that reruns end to end.",
    },
  },
  {
    figure: { key: "eda", color: "#4ade80", alt: "A scatter of a million records arriving, with the fitted trend drawn over it." },
    slug: "fatigue-eda",
    title: "Physical Fatigue Data Analysis",
    category: "ML",
    subtitle: "Exploratory data analysis",
    meta: "1,000,000+ records",
    bullets: [
      "Cleaned and explored a dataset of 1,000,000+ records to identify fatigue patterns and the relationships behind them.",
    ],
    tags: ["pandas", "NumPy", "EDA", "Visualization"],
    links: [],
    trace: {
      input: "1,000,000+ recorded measurements.",
      prep: "Cleaning with pandas and NumPy.",
      model: "Exploratory analysis rather than a trained model.",
      eval: "Patterns and relationships surfaced in plots.",
      ship: "A notebook with the analysis and the charts.",
    },
  },
  {
    figure: { key: "imgcls", color: "#818cf8", alt: "A forward pass running through three layers, the class bars filling behind it." },
    slug: "image-classification",
    title: "Image Classification Pipeline",
    category: "CV",
    subtitle: "Deep learning fundamentals",
    meta: "5,000+ images",
    bullets: [
      "Processed 5,000+ images and built an image-classification pipeline with preprocessing and augmentation steps.",
    ],
    tags: ["Python", "Computer Vision", "Preprocessing"],
    links: [],
    trace: {
      input: "5,000+ labelled images.",
      prep: "Preprocessing and augmentation steps.",
      model: "An image classification network.",
      eval: "Measured on held-out data.",
      ship: "A training notebook.",
    },
  },
];

/* ---- New work: the two projects added last, in their own block above the grid.
   They are deliberately not part of `projects`: the nine systems below are
   untouched until he decides what stays. ---- */
export const newWork = [
  {
    slug: "ecg-calibration",
    title: "ECG Calibration Across Hospitals",
    category: "Research",
    subtitle: "Does a 90% confident model stay 90% confident in another country?",
    meta: "PTB-XL × Chapman-Shaoxing · 66,951 records · macro AUC 0.861 → 0.806",
    bullets: [
      "One interpretable model, logistic regression over 288 hand-crafted ECG features, trained on PTB-XL in Germany and tested on Chapman-Shaoxing in China, in both directions, on the same five diagnostic superclasses.",
      "Discrimination partly survives the move, calibration does not: macro AUC falls 0.861 → 0.806 one way and 0.884 → 0.689 the other, while pooled ECE grows 0.014 → 0.114 and 0.008 → 0.166.",
      "Among the predictions stated at 0.85 to 0.95 confidence, the model is right 86.7% of the time in Germany and 44.2% of the time in China, at the same stated confidence of about 0.90.",
    ],
    tags: ["Calibration", "ECE", "PTB-XL", "PhysioNet", "scikit-learn"],
    links: [
      { label: "Code", url: "https://github.com/abdulmunemmedhat-eng/ecg-cross-hospital-calibration" },
    ],
    visual: {
      key: "ecg",
      color: "#fb7185",
      alt: "An X-ray of a chest: ribs, spine and neck in cyan, a heart glowing red inside it, beating in step with the ECG trace that runs underneath.",
    },
  },
  {
    slug: "arabic-cv-parser",
    title: "Arabic CV Parser",
    category: "NLP",
    subtitle: "Arabic-first résumé extraction, benchmarked honestly",
    meta: "OCR + rules → JSON · held-out micro F1 0.553 · 24 CVs",
    bullets: [
      "Turns an Arabic résumé, PDF or scan, into structured JSON: name, contact, education, experience with dates, skills, languages, certifications and projects, each field with a confidence score and the source line it came from.",
      "Reports the number this kind of tool usually leaves out, how often it is wrong without saying so: on the unseen held-out set micro F1 is 0.553 over 24 CVs, kept next to the 0.46 first-contact number.",
      "The failures are documented one by one: PDF text layers that reverse dates and phone numbers, Tesseract's Arabic model eating digits around a dash, mixed Arabic and Latin skill lines, and OCR-mangled section headers.",
    ],
    tags: ["Tesseract", "Arabic NLP", "rule-based extraction", "Python"],
    links: [
      { label: "Code", url: "https://github.com/abdulmunemmedhat-eng/arabic-cv-parser" },
    ],
    visual: {
      key: "ats",
      color: "#ff3b5c",
      alt: "A red laser sweeping down an Arabic CV, locking one extracted field on each line it crosses.",
    },
  },
];

export const categories = ["All", "NLP", "RAG", "CV", "ML", "Systems"];

export const traceLabels = {
  input: "Input",
  prep: "Preprocessing",
  model: "Model",
  eval: "Evaluation",
  ship: "Deploy",
};
