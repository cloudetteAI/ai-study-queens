/* Generative AI Leader Study Course — trusted local content.
   Rendered by app.js with createElement / textContent only. */
(function (root) {
  "use strict";

  var COURSE_DATA = {
    meta: {
      title: "Generative AI Leader Study Course",
      subtitle: "2-week study group guide",
      kickoff: "December 24, 2026",
      storageKey: "studyGroup.genaiLeader.v1",
      searchMaxLength: 80,
      courseId: "genai-leader"
    },

    exam: {
      facts: [
        { label: "Fee", value: "$99 (+ tax)" },
        { label: "Length", value: "90 minutes" },
        { label: "Questions", value: "50–60 multiple-choice" },
        { label: "Validity", value: "3 years" },
        { label: "Prerequisites", value: "None" },
        { label: "Delivery", value: "Online-proctored or test center" }
      ],
      namingCallout:
        "Google exams are being updated for Google Cloud Next '26 product names. Use current exam-guide names such as Gemini Enterprise, Agent Platform, Agent Search, and Agent Studio, and recheck the official exam guide before sitting."
    },

    skills: {
      name: "Google Skills",
      formerName: "formerly Cloud Skills Boost",
      pathUrl: "https://www.skills.google/paths/1951",
      note: "This is the week-by-week path for this study group. Lessons are free with a Google account; some labs may require credits."
    },

    overview: {
      certificationUrl: "https://cloud.google.com/learn/certification/generative-ai-leader",
      sampleQuestionsUrl: "https://forms.gle/soztS7Q74AXBncATA",
      pretestQuestionIds: ["q1", "q2", "q6", "q7", "q12", "q13", "q17", "q18"],
      studyHours: {
        totalLabel: "13h 50m",
        skillsLabel: "7h 45m",
        prepLabel: "6h 5m",
        note: "Google Skills course time plus practice, review, the Study Group Practice Pre-Test, and one live prep call over two weeks.",
        weeks: [
          { id: "week-1", label: "Week 1", skills: "3h 45m", prep: "1h 50m", total: "5h 35m" },
          { id: "week-2", label: "Week 2", skills: "4h", prep: "4h 15m", total: "8h 15m" }
        ],
        extras: [
          { label: "Study Group Practice Pre-Test", total: "20m" },
          { label: "Women & Wine Zoom #1", total: "1h" }
        ]
      },
      prepCall: {
        title: "Women & Wine",
        date: "",
        time: "",
        timezone: "",
        zoomUrl: ""
      }
    },

    weeks: [
      {
        id: "week-1",
        label: "Week 1",
        title: "Foundations & Landscape",
        weight: "~30%",
        skillsTime: "3h 45m",
        skillsLabel: "Google Skills Courses 1–3 · 3h 45m total",
        domainAlign: "Domain 1 · Fundamentals of Gen AI (~30%)",
        summary: "Take the 20-minute Study Group Practice Pre-Test, complete Google Skills Courses 1–3, then review Domain 1 and practice before Week 2.",
        discussionPrompt:
          "Which create, summarize, discover, or automate use case would help a team first, and what data quality or security check should happen before that pilot?",
        securityLens:
          "Treat security as a model-selection criterion alongside cost and performance. Handle training data and prompt data with the same care as production data.",
        practice: [
          { label: "Practice Week 1 Fundamentals quiz", view: "quiz", quizFilter: "d1" },
          { label: "Review Week 1 flashcards", view: "cards" }
        ],
        lessons: [
          {
            id: "course-1",
            kind: "course",
            courseId: "course-1",
            kicker: "Course 1",
            title: "Gen AI: Beyond the Chatbot",
            duration: "1h 30m",
            url: "https://www.skills.google/paths/1951/course_templates/1268",
            focus: "Focus on business use cases that create, summarize, discover, and automate, and on why gen AI is more than a chat window."
          },
          {
            id: "course-2",
            kind: "course",
            courseId: "course-2",
            kicker: "Course 2",
            title: "Gen AI: Unlock Foundational Concepts",
            duration: "1h",
            url: "https://www.skills.google/paths/1951/course_templates/1265",
            focus: "Focus on AI, ML, NLP, foundation models, LLMs, prompt engineering, and supervised / unsupervised / reinforcement learning."
          },
          {
            id: "course-3",
            kind: "course",
            courseId: "course-3",
            kicker: "Course 3",
            title: "Gen AI: Navigate the Landscape",
            duration: "1h 15m",
            url: "https://www.skills.google/paths/1951/course_templates/1261",
            focus: "Focus on the five landscape layers and Google foundation models: Gemini, Gemma, Imagen, and Veo."
          }
        ],
        tasks: [
          {
            id: "w1-pretest",
            kind: "pretest",
            title: "Study Group Practice Pre-Test",
            detail: "Written for our study group based on Google's official exam domains and scored locally in your browser—not an official Google exam. About 20 minutes."
          }
        ],
        days: [
          {
            id: "w1-start",
            when: "Start",
            title: "Study Group Practice Pre-Test + Google Skills setup",
            detail: "Sign in to Google Skills with a personal Google or Gmail account, enroll in the path or start Course 1, then take the 20-minute Study Group Practice Pre-Test."
          },
          {
            id: "w1-course-1",
            when: "Courses 1",
            title: "Finish Course 1 · Beyond the Chatbot",
            detail: "Complete Beyond the Chatbot and note create / summarize / discover / automate examples."
          },
          {
            id: "w1-course-2",
            when: "Course 2",
            title: "Course 2 · Unlock Foundational Concepts",
            detail: "Finish Course 2 and write plain-language definitions for foundation model, LLM, and prompt engineering."
          },
          {
            id: "w1-course-3",
            when: "Course 3",
            title: "Course 3 · Navigate the Landscape",
            detail: "Finish Navigate the Landscape and map infrastructure, models, platforms, agents, and applications."
          },
          {
            id: "w1-review",
            when: "Review",
            title: "Domain review and practice",
            detail: "Self-check Domain 1 objectives, try the fundamentals quiz, and drill Week 1 flashcards."
          },
          {
            id: "w1-catchup",
            when: "Catch-up",
            title: "Catch up and lock in terms",
            detail: "Finish any leftover Courses 1–3 lessons and review key terms before Week 2."
          }
        ]
      },
      {
        id: "week-2",
        label: "Week 2",
        title: "Offerings, Agents & Exam Prep",
        weight: "~70% combined",
        skillsTime: "~4h",
        skillsLabel: "Google Skills Courses 4–5 · about 4h total",
        domainAlign: "Domains 2–4 · Offerings, Output, and Strategy",
        summary: "Finish Google Skills Courses 4–5, drill weak areas with quizzes and flashcards, then join Women & Wine in two weeks before booking or sitting the exam.",
        discussionPrompt:
          "A team needs employee help in Workspace, customer search over its own catalog, and a later custom agent. Which Google offering fits each need, and where should a high-stakes workflow keep a human in the loop?",
        securityLens:
          "Review data governance, least-privilege tool scoping, SAIF, and responsible AI: privacy, fairness, accountability, and explainability.",
        practice: [
          { label: "Take the full practice quiz", view: "quiz", quizFilter: "all" },
          { label: "Review flashcards", view: "cards" }
        ],
        lessons: [
          {
            id: "course-4",
            kind: "course",
            courseId: "course-4",
            kicker: "Course 4",
            title: "Gen AI Apps: Transform Your Work",
            duration: "1h 45m",
            url: "https://www.skills.google/paths/1951/course_templates/1266",
            focus: "Focus on Gemini app, Gemini Advanced, Gems, Gemini Enterprise, Gemini Notebook, multimodal search, and Gemini for Workspace."
          },
          {
            id: "course-5",
            kind: "course",
            courseId: "course-5",
            kicker: "Course 5",
            title: "Gen AI Agents: Transform Your Organization",
            duration: "2h 15m",
            url: "https://www.skills.google/paths/1951/course_templates/1267",
            focus: "Focus on agents, Agent Platform, Agent Search, Agent Studio, customer experience offerings, and how agents use tools."
          }
        ],
        tasks: [
          {
            id: "w2-study-guide",
            title: "Official 11-page Study Guide review",
            detail: "Review the Output and Strategy chapters: prompting, grounding, sampling, SAIF, responsible AI, privacy, and HITL.",
            url: "https://services.google.com/fh/files/misc/generative_ai_leader_study_guide_english.pdf",
            linkLabel: "Open study guide"
          },
          {
            id: "w2-sample-questions",
            title: "Official Sample Questions",
            detail: "Work through Google's sample questions to learn the exam format. They are not a full practice exam.",
            url: "https://forms.gle/soztS7Q74AXBncATA",
            linkLabel: "Open sample questions"
          },
          {
            id: "w2-prep-call",
            kind: "prep-call",
            title: "Women & Wine Zoom #1",
            detail: "Join the live 1-hour Zoom prep call in early January, about two weeks after kickoff, to review together before booking or sitting the exam."
          },
          {
            id: "w2-exam-registration",
            title: "Exam Registration",
            detail: "Register or confirm your exam appointment in CertMetrics after Women & Wine and a recheck of the official exam guide.",
            url: "https://cp.certmetrics.com/google/en/login",
            linkLabel: "Open CertMetrics"
          }
        ],
        days: [
          {
            id: "w2-course-4",
            when: "Course 4",
            title: "Finish Course 4 · Transform Your Work",
            detail: "Complete Course 4 and note when Gemini, Gemini Enterprise, or Gemini for Workspace is the better fit."
          },
          {
            id: "w2-course-5",
            when: "Course 5",
            title: "Finish Course 5 · Transform Your Organization",
            detail: "Complete Course 5 and map Agent Platform, Agent Search, Agent Studio, and how agents use tools."
          },
          {
            id: "w2-practice",
            when: "Practice",
            title: "Quizzes and flashcards",
            detail: "Take the practice quiz, retry missed items, and drill flashcards for weak areas."
          },
          {
            id: "w2-guide",
            when: "Review",
            title: "Study guide and sample questions",
            detail: "Review the official study guide and work through Google's sample questions."
          },
          {
            id: "w2-wine",
            when: "End of Week 2",
            title: "Women & Wine Zoom #1, then book or sit",
            detail: "Join the live 1-hour Zoom prep call in early January, then book the exam or sit it if you are ready. Recheck the official exam guide first."
          },
          {
            id: "w2-final",
            when: "Final pass",
            title: "Final pass of weak areas",
            detail: "Do a final pass of product names, sampling settings, SAIF, and responsible AI."
          }
        ]
      }
    ],

    domains: [
      {
        id: "d1",
        short: "Fundamentals",
        title: "Domain 1: Fundamentals of Gen AI",
        weight: 30,
        weightLabel: "~30%",
        color: "teal",
        objectives: [
          {
            id: "1.1",
            title: "Core gen AI concepts & use cases",
            points: [
              "Define AI, machine learning, NLP, generative AI, foundation models, multimodal foundation models, diffusion models, LLMs, prompt engineering, and prompt tuning.",
              "Describe supervised, unsupervised, and reinforcement learning.",
              "Identify ML lifecycle stages: data ingestion, data preparation, model training, model deployment, and model management.",
              "Choose a foundation model using modality, context window, security, availability and reliability, cost, performance, fine-tuning, and customization.",
              "Match business use cases that create, summarize, discover, and automate: text, image, code, and video generation, data analysis, and personalized experiences."
            ]
          },
          {
            id: "1.2",
            title: "Data types & business implications",
            points: [
              "Explain data quality and accessibility: completeness, consistency, relevance, availability, cost, and format.",
              "Distinguish structured data (organized, often in tables) from unstructured data (documents, images, audio, video).",
              "Distinguish labeled data (tagged examples) from unlabeled data (raw information without tags)."
            ]
          },
          {
            id: "1.3",
            title: "Layers of the gen AI landscape",
            points: [
              "Infrastructure: compute, storage, GPUs, TPUs, and the software that runs models.",
              "Models: algorithms trained on large datasets that generate or predict.",
              "Platforms: APIs, data tools, and deployment that connect models to builders.",
              "Agents: software that pursues a goal using a model, tools, and a reasoning loop.",
              "Applications: the user-facing layer people actually use."
            ]
          },
          {
            id: "1.4",
            title: "Google's foundation models",
            points: [
              "Gemini: multimodal understanding, conversation, content creation, and question answering.",
              "Gemma: lightweight, customizable models suited to local or specialized deployments.",
              "Imagen: text-to-image diffusion model for high-quality images from descriptions.",
              "Veo: video generation from text descriptions or still images."
            ]
          }
        ]
      },
      {
        id: "d2",
        short: "Offerings",
        title: "Domain 2: Google Cloud's Gen AI Offerings",
        weight: 35,
        weightLabel: "~35%",
        color: "blue",
        objectives: [
          {
            id: "2.1",
            title: "Google Cloud strengths",
            points: [
              "AI-first approach and ongoing innovation across Google products.",
              "Enterprise-ready platform: responsible, secure, private, reliable, and scalable.",
              "Open approach that gives organizations model and partner choice.",
              "AI-optimized infrastructure: AI Hypercomputer, Google TPUs, GPUs, and global data centers.",
              "Data control, governance, and democratized development through low-code / no-code tools, pre-trained models, and APIs."
            ]
          },
          {
            id: "2.2",
            title: "Prebuilt offerings",
            points: [
              "Gemini app and Gemini Advanced, including Gems as personalized assistants.",
              "Gemini Enterprise: Gemini Notebook API, multimodal search, and custom agent capabilities.",
              "Gemini for Google Workspace inside Gmail, Docs, Meet, and related apps."
            ]
          },
          {
            id: "2.3",
            title: "Customer experience",
            points: [
              "Agent Search for Google-quality search and answers over an organization's own sites and data.",
              "Customer Engagement Suite: Conversational Agents, Agent Assist, Conversational Insights, and Contact Center as a Service (CCaaS)."
            ]
          },
          {
            id: "2.4",
            title: "Developer build tools",
            points: [
              "Agent Platform with Model Garden, Agent Search, and Agent Platform AutoML.",
              "RAG options: prebuilt RAG with Agent Search, plus RAG APIs.",
              "Custom agents built and governed on Agent Platform."
            ]
          },
          {
            id: "2.5",
            title: "Agent tooling",
            points: [
              "Agents use extensions, functions, data stores, and plugins to act on the world.",
              "Pre-built AI APIs and Google Cloud services (storage, databases, Cloud Run, Speech-to-Text, Translation, Document AI, Vision, and more) extend agent skills.",
              "Choose Agent Studio for enterprise, production-oriented prompt and agent work; choose Google AI Studio for fast, free Gemini API prototyping."
            ]
          }
        ]
      },
      {
        id: "d3",
        short: "Output",
        title: "Domain 3: Techniques to Improve Model Output",
        weight: 20,
        weightLabel: "~20%",
        color: "amber",
        objectives: [
          {
            id: "3.1",
            title: "Overcome limitations",
            points: [
              "Know common limits: data dependency, knowledge cutoff, bias, fairness, hallucinations, and edge cases.",
              "Address them with grounding, RAG, prompting, fine-tuning, and human-in-the-loop (HITL) review.",
              "Monitor continuously: versioning, drift monitoring, patches and updates, KPIs, and Agent Platform Feature Store."
            ]
          },
          {
            id: "3.2",
            title: "Prompt engineering",
            points: [
              "Zero-shot, one-shot, and few-shot prompting.",
              "Role prompting and prompt chaining.",
              "Advanced techniques: chain-of-thought and ReAct (reason and act)."
            ]
          },
          {
            id: "3.3",
            title: "Grounding & sampling settings",
            points: [
              "Ground with first-party enterprise data, third-party data, or world data.",
              "Use RAG, prebuilt RAG with Agent Search, RAG APIs, and Google Search grounding.",
              "Control behavior with token count, temperature, top-p, safety settings, and output length."
            ]
          }
        ]
      },
      {
        id: "d4",
        short: "Strategy",
        title: "Domain 4: Business Strategies",
        weight: 15,
        weightLabel: "~15%",
        color: "rose",
        objectives: [
          {
            id: "4.1",
            title: "Transformational gen AI solutions",
            points: [
              "Recognize solution types: text, image, and code generation, and personalized user needs.",
              "Weigh business requirements and technical constraints such as scale, latency, privacy, and skills.",
              "Choose, integrate, and measure the impact of a gen AI solution in the organization."
            ]
          },
          {
            id: "4.2",
            title: "Secure AI",
            points: [
              "Secure the full ML lifecycle, from data through deployment and monitoring.",
              "Use Google's Secure AI Framework (SAIF) to manage AI/ML risk.",
              "Apply secure-by-design infrastructure, IAM, Security Command Center, and workload monitoring."
            ]
          },
          {
            id: "4.3",
            title: "Responsible AI",
            points: [
              "Practice transparency and protect privacy, including anonymization and pseudonymization.",
              "Manage data quality, bias, and fairness.",
              "Keep humans accountable and make system behavior explainable."
            ]
          }
        ]
      }
    ],

    courses: [
      {
        id: "course-1",
        number: 1,
        title: "Gen AI: Beyond the Chatbot",
        duration: "1h 30m",
        url: "https://www.skills.google/paths/1951/course_templates/1268"
      },
      {
        id: "course-2",
        number: 2,
        title: "Gen AI: Unlock Foundational Concepts",
        duration: "1h",
        url: "https://www.skills.google/paths/1951/course_templates/1265"
      },
      {
        id: "course-3",
        number: 3,
        title: "Gen AI: Navigate the Landscape",
        duration: "1h 15m",
        url: "https://www.skills.google/paths/1951/course_templates/1261"
      },
      {
        id: "course-4",
        number: 4,
        title: "Gen AI Apps: Transform Your Work",
        duration: "1h 45m",
        url: "https://www.skills.google/paths/1951/course_templates/1266"
      },
      {
        id: "course-5",
        number: 5,
        title: "Gen AI Agents: Transform Your Organization",
        duration: "2h 15m",
        url: "https://www.skills.google/paths/1951/course_templates/1267"
      }
    ],

    coursesNote:
      "Total: 7h 45m. Google Skills (formerly Cloud Skills Boost): lessons are free with a Google account; some labs may require credits. Checking a course here also updates the weekly syllabus.",

    quiz: [
      {
        id: "q1",
        domain: "d1",
        prompt: "A leadership team wants one model family that can draft text, interpret charts, and discuss uploaded images. Which concept best describes that capability?",
        choices: [
          "A unimodal diffusion model limited to image generation",
          "A multimodal foundation model that can work across more than one data type",
          "A rules engine that only retrieves stored answers",
          "An unlabeled clustering job with no generative output"
        ],
        answer: 1,
        explanation: "Multimodal foundation models accept and produce more than one kind of data, such as text and images. That is the capability the team is describing."
      },
      {
        id: "q2",
        domain: "d1",
        prompt: "Which machine learning approach trains on labeled examples so the model can predict a known type of output?",
        choices: [
          "Unsupervised learning",
          "Reinforcement learning",
          "Supervised learning",
          "Random prompt sampling"
        ],
        answer: 2,
        explanation: "Supervised learning uses labeled data. Unsupervised learning finds patterns in unlabeled data. Reinforcement learning improves through rewards and penalties."
      },
      {
        id: "q3",
        domain: "d1",
        prompt: "Call-center recordings and scanned PDF contracts are best classified as which data type?",
        choices: [
          "Structured data in relational tables",
          "Unstructured data without a predefined schema",
          "Labeled feature-store rows only",
          "Synthetic tokens used only for billing"
        ],
        answer: 1,
        explanation: "Audio and scanned documents lack a neat table structure, so they are unstructured. Spreadsheet columns of dates and amounts would be structured."
      },
      {
        id: "q4",
        domain: "d1",
        prompt: "In the gen AI landscape, which layer is the user-facing product that employees or customers actually open?",
        choices: [
          "Infrastructure",
          "Models",
          "Applications",
          "TPUs"
        ],
        answer: 2,
        explanation: "Applications are the user-facing layer. Infrastructure, models, platforms, and agents sit underneath that experience."
      },
      {
        id: "q5",
        domain: "d1",
        prompt: "A studio needs short marketing clips generated from a written scene description. Which Google foundation model is the closest fit?",
        choices: [
          "Gemma, because it is designed only for on-device text classification",
          "Imagen, because it generates still images from text",
          "Veo, because it generates video from text or still images",
          "A spreadsheet macro, because video is structured data"
        ],
        answer: 2,
        explanation: "Veo generates video. Imagen generates images. Gemma is a family of lighter, customizable models. Gemini is the general multimodal family."
      },
      {
        id: "q6",
        domain: "d2",
        prompt: "Why might a company choose Google Cloud for gen AI when it needs custom silicon and tightly integrated AI infrastructure?",
        choices: [
          "Google Cloud offers only CPU-only hosting with no accelerators",
          "Google Cloud provides AI-optimized infrastructure such as AI Hypercomputer, TPUs, and GPUs",
          "Google Cloud requires every customer to train a model from scratch",
          "Google Cloud blocks first-party models in favor of a single closed partner"
        ],
        answer: 1,
        explanation: "Domain 2 highlights Google Cloud's AI-optimized infrastructure, including AI Hypercomputer, custom TPUs, and GPUs, plus an enterprise-ready and open approach."
      },
      {
        id: "q7",
        domain: "d2",
        prompt: "Employees need help drafting email in Gmail and summarizing meeting notes in Meet, using tools they already open every day. Which offering fits best?",
        choices: [
          "Agent Search on a public customer website",
          "Gemini for Google Workspace",
          "A custom TPU training cluster",
          "Cloud Vision API as a standalone labeling job"
        ],
        answer: 1,
        explanation: "Gemini for Google Workspace brings gen AI into familiar Workspace apps. Agent Search is aimed at search over sites and data stores, often for customers or enterprise findability."
      },
      {
        id: "q8",
        domain: "d2",
        prompt: "A retailer wants Google-quality search and generated answers over its own product catalog and help-center articles. Which offering is the primary match?",
        choices: [
          "Imagen",
          "Agent Search",
          "Gemini Nano on a phone",
          "A one-shot prompt with no data store"
        ],
        answer: 1,
        explanation: "Agent Search provides search, recommendations, and generative answers over an organization's websites and data. Google Search grounding is different: it uses public web knowledge."
      },
      {
        id: "q9",
        domain: "d2",
        prompt: "Live contact-center agents need suggested replies and policy snippets while they talk to customers. Which Customer Engagement Suite capability is designed for that?",
        choices: [
          "Agent Assist",
          "Imagen",
          "Gemini Notebook API only",
          "Unsupervised clustering of unlabeled photos"
        ],
        answer: 0,
        explanation: "Agent Assist supports live human agents. Conversational Agents handle customer self-service. Conversational Insights analyzes conversations after the fact."
      },
      {
        id: "q10",
        domain: "d2",
        prompt: "Developers need a catalog of Google, partner, and open models they can evaluate before building. Where do they start on Agent Platform?",
        choices: [
          "Model Garden",
          "A paper exam guide",
          "Only the consumer Gemini mobile app",
          "Security Command Center findings export"
        ],
        answer: 0,
        explanation: "Model Garden is the Agent Platform catalog for discovering and trying models. AutoML helps train models with less ML expertise. Custom agents are a later build step."
      },
      {
        id: "q11",
        domain: "d2",
        prompt: "When should a team prefer Agent Studio over Google AI Studio?",
        choices: [
          "When they want a free, fast Gemini API prototype with minimal Google Cloud setup",
          "When they need an enterprise workspace on Agent Platform for production-oriented prompting, grounding, and governance",
          "When they only need to generate a still image with Imagen on a phone",
          "When they want to replace IAM with a public API key"
        ],
        answer: 1,
        explanation: "Google AI Studio is for quick, free prototyping. Agent Studio is the Agent Platform workspace used for enterprise development, grounding, and production pathways."
      },
      {
        id: "q12",
        domain: "d3",
        prompt: "A model invents a policy clause that does not exist in company documents. Which pair of practices most directly reduces that risk?",
        choices: [
          "Raising temperature and removing safety settings",
          "Grounding and retrieval-augmented generation (RAG) against trusted sources",
          "Deleting the knowledge cutoff date from the prompt",
          "Training only on unlabeled screenshots"
        ],
        answer: 1,
        explanation: "Hallucinations are fluent but unsupported outputs. Grounding and RAG connect answers to retrievable sources. HITL review adds another check for high-stakes use."
      },
      {
        id: "q13",
        domain: "d3",
        prompt: "You give a model three labeled examples of the desired support-ticket summary before asking it to summarize a new ticket. Which prompting technique is this?",
        choices: [
          "Zero-shot prompting",
          "Few-shot prompting",
          "Role prompting only",
          "ReAct tool use with no examples"
        ],
        answer: 1,
        explanation: "Few-shot prompting supplies multiple examples. One-shot uses one example. Zero-shot uses none. Role prompting assigns a persona."
      },
      {
        id: "q14",
        domain: "d3",
        prompt: "A planner wants the model to show intermediate reasoning steps before the final recommendation. Which technique matches that request?",
        choices: [
          "Chain-of-thought prompting",
          "Lowering output length to one word",
          "Removing the context window",
          "Switching from Gemini to a CSV export"
        ],
        answer: 0,
        explanation: "Chain-of-thought prompting asks the model to work through intermediate steps. ReAct interleaves reasoning with actions and tool use."
      },
      {
        id: "q15",
        domain: "d3",
        prompt: "For a regulated FAQ bot, the team wants more predictable wording and a hard cap on response size. Which settings should they review first?",
        choices: [
          "Temperature, top-p, and output length",
          "Only the color of the chat widget",
          "The exam registration fee",
          "Whether the data is stored in a slide deck"
        ],
        answer: 0,
        explanation: "Temperature and top-p control randomness. Output length caps how long the reply can be. Safety settings filter harmful content. Token count measures prompt and response size."
      },
      {
        id: "q16",
        domain: "d3",
        prompt: "An agent must look up inventory, then decide the next step, then call a shipping API. Which prompting pattern is built for that loop?",
        choices: [
          "Zero-shot slogan writing",
          "ReAct (reason and act)",
          "Image diffusion",
          "A static FAQ with no tools"
        ],
        answer: 1,
        explanation: "ReAct prompting lets a model reason, take an action such as a tool call, observe the result, and continue. That is the agent loop described here."
      },
      {
        id: "q17",
        domain: "d4",
        prompt: "Leadership wants a repeatable way to manage AI/ML security risk across the lifecycle, not a one-time checklist. Which Google framework should they adopt?",
        choices: [
          "Secure AI Framework (SAIF)",
          "A consumer photo filter",
          "An unlabeled image folder",
          "A higher temperature setting"
        ],
        answer: 0,
        explanation: "SAIF is Google's Secure AI Framework for managing AI/ML risks. Pair it with secure-by-design infrastructure, IAM, Security Command Center, and workload monitoring."
      },
      {
        id: "q18",
        domain: "d4",
        prompt: "A hospital assistant will process patient notes. Which responsible AI control should be in place before prompts or training data leave the clinical system?",
        choices: [
          "Publish raw notes to a public website for grounding",
          "Anonymize or pseudonymize personal data and limit access with least privilege",
          "Raise temperature so names are harder to read",
          "Skip human review because the model is multimodal"
        ],
        answer: 1,
        explanation: "Responsible AI includes privacy, anonymization, and pseudonymization. Accountability, fairness, and explainability still apply, and HITL is appropriate for high-stakes clinical use."
      }
    ],

    flashcards: [
      {
        id: "foundation-model",
        term: "Foundation model",
        definition: "A large model trained on broad data that can be adapted to many tasks, instead of being built for only one job."
      },
      {
        id: "llm",
        term: "LLM",
        definition: "A large language model: a foundation model specialized in understanding and generating human language."
      },
      {
        id: "multimodal",
        term: "Multimodal",
        definition: "Able to work with more than one kind of data, such as text, images, audio, or video, in the same system."
      },
      {
        id: "prompt-engineering",
        term: "Prompt engineering",
        definition: "The craft of writing instructions and examples so a generative model produces more useful, reliable output."
      },
      {
        id: "few-shot",
        term: "Zero-/one-/few-shot",
        definition: "Prompting with no examples, one example, or several examples of the task you want the model to perform."
      },
      {
        id: "cot",
        term: "Chain-of-thought",
        definition: "A prompting style that asks the model to show intermediate reasoning steps before the final answer."
      },
      {
        id: "react",
        term: "ReAct",
        definition: "Reason and act: the model thinks, takes a tool action, reads the result, and continues until the goal is met."
      },
      {
        id: "hallucination",
        term: "Hallucination",
        definition: "When a model produces fluent output that is inaccurate or not supported by real information."
      },
      {
        id: "grounding",
        term: "Grounding",
        definition: "Connecting a model's answer to verifiable sources, such as company documents, partner data, or the public web."
      },
      {
        id: "rag",
        term: "RAG",
        definition: "Retrieval-augmented generation: retrieve relevant information, add it to the prompt, then generate an answer from that context."
      },
      {
        id: "sampling",
        term: "Temperature and top-p",
        definition: "Sampling settings that control randomness. Higher temperature or top-p usually means more varied wording; lower values are more predictable."
      },
      {
        id: "fine-tuning",
        term: "Fine-tuning",
        definition: "Additional training that adapts a pre-trained model to a specific task, domain, or style."
      },
      {
        id: "hitl",
        term: "HITL",
        definition: "Human in the loop: people review, correct, or approve model output, especially for sensitive or high-stakes work."
      },
      {
        id: "context-window",
        term: "Context window",
        definition: "How much text or other input the model can consider at once. Larger windows help with long documents and cost more to run."
      },
      {
        id: "agent",
        term: "Agent",
        definition: "Software that pursues a goal by observing, reasoning, and using tools such as APIs, functions, and data stores."
      },
      {
        id: "google-models",
        term: "Gemini / Gemma / Imagen / Veo",
        definition: "Gemini is Google's multimodal family. Gemma is lighter and customizable. Imagen generates images. Veo generates video."
      },
      {
        id: "saif",
        term: "SAIF",
        definition: "Google's Secure AI Framework: guidance for managing security risks across the AI and ML lifecycle."
      },
      {
        id: "responsible-ai",
        term: "Responsible AI",
        definition: "Building and using AI so it is transparent, private, fair, accountable, and explainable, and so it does not cause harm."
      }
    ],

    resources: [
      {
        id: "cert",
        title: "Generative AI Leader Certification",
        detail: "Official exam overview, format, and preparation steps.",
        url: "https://cloud.google.com/learn/certification/generative-ai-leader"
      },
      {
        id: "exam-guide",
        title: "Exam Guide (PDF)",
        detail: "Official objectives for all four domains. Recheck this before sitting.",
        url: "https://services.google.com/fh/files/misc/generative_ai_leader_exam_guide_english.pdf"
      },
      {
        id: "study-guide",
        title: "Official Study Guide (PDF, 11 pages)",
        detail: "Short official workbook covering fundamentals, offerings, output, and strategy.",
        url: "https://services.google.com/fh/files/misc/generative_ai_leader_study_guide_english.pdf"
      },
      {
        id: "skills-path",
        title: "Google Skills Learning Path",
        detail: "The five-course path. Partially free; sign in with a Google account.",
        url: "https://www.skills.google/paths/1951"
      },
      {
        id: "samples",
        title: "Official Sample Questions",
        detail: "Format practice from Google. These do not predict a full exam score.",
        url: "https://forms.gle/soztS7Q74AXBncATA"
      },
      {
        id: "register",
        title: "Register for the Exam (CertMetrics)",
        detail: "Schedule the standard or renewal exam.",
        url: "https://cp.certmetrics.com/google/en/login"
      },
      {
        id: "online-req",
        title: "Online Testing Requirements",
        detail: "What you need to sit the online-proctored exam.",
        url: "https://support.google.com/cloud-certification/answer/9907853"
      },
      {
        id: "pearson",
        title: "Pearson VUE Test Centers",
        detail: "Find an onsite test center and search for Google Cloud.",
        url: "https://www.pearsonvue.com/us/en/test-takers/test-centers.html"
      }
    ]
  };

  var FOUR_WEEK_WEEKS = [
    {
      id: "week-1",
      label: "Week 1",
      title: "Pre-Test & First Two Courses",
      weight: "~30%",
      skillsTime: "~2h 15m",
      skillsLabel: "Google Skills Courses 1 & 2 · about 2h 15m",
      domainAlign: "Domain 1 · Fundamentals of Gen AI (~30%)",
      summary: "Take the 20-minute Study Group Practice Pre-Test, then complete Google Skills Courses 1 and 2 at a gentler pace.",
      discussionPrompt:
        "Which create, summarize, discover, or automate use case would help a team first, and what data quality or security check should happen before that pilot?",
      securityLens:
        "Treat security as a model-selection criterion alongside cost and performance. Handle training data and prompt data with the same care as production data.",
      practice: [
        { label: "Practice Fundamentals quiz", view: "quiz", quizFilter: "d1" },
        { label: "Review flashcards", view: "cards" }
      ],
      lessons: [
        COURSE_DATA.weeks[0].lessons[0],
        COURSE_DATA.weeks[0].lessons[1]
      ],
      tasks: [
        {
          id: "w1-pretest",
          kind: "pretest",
          title: "Study Group Practice Pre-Test",
          detail: "Written for our study group based on Google's official exam domains and scored locally in your browser—not an official Google exam. About 20 minutes."
        }
      ],
      days: [
        {
          id: "p4-w1-start",
          when: "Start",
          title: "Study Group Practice Pre-Test + Google Skills setup",
          detail: "Sign in to Google Skills with a personal Google or Gmail account, enroll in the path or start Course 1, then take the 20-minute Study Group Practice Pre-Test."
        },
        {
          id: "p4-w1-course-1",
          when: "Course 1",
          title: "Finish Course 1 · Beyond the Chatbot",
          detail: "Complete Beyond the Chatbot and note create / summarize / discover / automate examples."
        },
        {
          id: "p4-w1-course-2",
          when: "Course 2",
          title: "Finish Course 2 · Unlock Foundational Concepts",
          detail: "Finish Course 2 and write plain-language definitions for foundation model, LLM, and prompt engineering."
        }
      ]
    },
    {
      id: "week-2",
      label: "Week 2",
      title: "Landscape, Domain Review & Flashcards",
      weight: "~30%",
      skillsTime: "~1h 30m",
      skillsLabel: "Google Skills Course 3 · about 1h 30m",
      domainAlign: "Domain 1 · Fundamentals of Gen AI (~30%)",
      summary: "Finish Google Skills Course 3, then review the domain and drill flashcards.",
      discussionPrompt:
        "How would you explain infrastructure, models, platforms, agents, and applications to a teammate who is new to Google Cloud?",
      securityLens:
        "When you compare Gemini, Gemma, Imagen, and Veo, include data handling and access control in the choice, not only output quality.",
      practice: [
        { label: "Review Domain 1", view: "domains" },
        { label: "Review flashcards", view: "cards" }
      ],
      lessons: [
        COURSE_DATA.weeks[0].lessons[2]
      ],
      days: [
        {
          id: "p4-w2-course-3",
          when: "Course 3",
          title: "Finish Course 3 · Navigate the Landscape",
          detail: "Complete Navigate the Landscape and map infrastructure, models, platforms, agents, and applications."
        },
        {
          id: "p4-w2-review",
          when: "Review",
          title: "Domain review and flashcards",
          detail: "Self-check Domain 1 objectives and drill the key terms from Courses 1–3."
        }
      ]
    },
    {
      id: "week-3",
      label: "Week 3",
      title: "Offerings & Practice Quizzes",
      weight: "~35%",
      skillsTime: "~2h",
      skillsLabel: "Google Skills Course 4 · about 2h",
      domainAlign: "Domain 2 · Google Cloud's Gen AI Offerings (~35%)",
      summary: "Complete Google Skills Course 4 and use practice quizzes to check product-fit answers.",
      discussionPrompt:
        "A team needs employee help in Workspace, customer search over its own catalog, and a later custom agent. Which Google offering fits each need?",
      securityLens:
        "Review data governance and first-party versus third-party grounding when you compare Gemini, Gemini Enterprise, and Gemini for Workspace.",
      practice: [
        { label: "Practice Offerings quiz", view: "quiz", quizFilter: "d2" },
        { label: "Take the full practice quiz", view: "quiz", quizFilter: "all" }
      ],
      lessons: [
        COURSE_DATA.weeks[1].lessons[0]
      ],
      days: [
        {
          id: "p4-w3-course-4",
          when: "Course 4",
          title: "Finish Course 4 · Transform Your Work",
          detail: "Complete Course 4 and note when Gemini, Gemini Enterprise, or Gemini for Workspace is the better fit."
        },
        {
          id: "p4-w3-quiz",
          when: "Practice",
          title: "Practice quizzes",
          detail: "Take the offerings quiz, then the full practice quiz, and note any weak areas."
        }
      ]
    },
    {
      id: "week-4",
      label: "Week 4",
      title: "Agents, Weak-Area Drills & Women & Wine",
      weight: "~35% combined",
      skillsTime: "~2h",
      skillsLabel: "Google Skills Course 5 · about 2h",
      domainAlign: "Domains 3–4 · Output and Strategy",
      summary: "Finish Google Skills Course 5, drill weak areas, and join Women & Wine Zoom #2 at the end of January.",
      discussionPrompt:
        "Where should a high-stakes workflow keep a human in the loop, and how would SAIF, privacy, and explainability change the launch checklist?",
      securityLens:
        "Study SAIF, least-privilege tool scoping, and responsible AI: privacy, fairness, accountability, and explainability.",
      practice: [
        { label: "Retry weak quiz areas", view: "quiz", quizFilter: "all" },
        { label: "Review flashcards", view: "cards" }
      ],
      lessons: [
        COURSE_DATA.weeks[1].lessons[1]
      ],
      tasks: [
        {
          id: "w4-study-guide",
          title: "Official 11-page Study Guide review",
          detail: "Review the Output and Strategy chapters: prompting, grounding, sampling, SAIF, responsible AI, privacy, and HITL.",
          url: "https://services.google.com/fh/files/misc/generative_ai_leader_study_guide_english.pdf",
          linkLabel: "Open study guide"
        },
        {
          id: "w4-prep-call",
          kind: "prep-call",
          title: "Women & Wine Zoom #2",
          detail: "Join the live 1-hour Zoom prep call at the end of January to review together before booking or sitting the exam."
        },
        {
          id: "w4-exam-registration",
          title: "Exam Registration",
          detail: "Register or confirm your exam appointment in CertMetrics after Women & Wine and a recheck of the official exam guide.",
          url: "https://cp.certmetrics.com/google/en/login",
          linkLabel: "Open CertMetrics"
        }
      ],
      days: [
        {
          id: "p4-w4-course-5",
          when: "Course 5",
          title: "Finish Course 5 · Transform Your Organization",
          detail: "Complete Course 5 and map Agent Platform, Agent Search, Agent Studio, and how agents use tools."
        },
        {
          id: "p4-w4-drills",
          when: "Drills",
          title: "Weak-area drills",
          detail: "Retry missed quiz items, unmarked flashcards, and any Domain 1–4 objectives that still feel thin."
        },
        {
          id: "p4-w4-wine",
          when: "End of January",
          title: "Women & Wine Zoom #2, then book or sit",
          detail: "Join the live 1-hour Zoom prep call at the end of January, then book the exam or sit it if you are ready."
        }
      ]
    }
  ];

  COURSE_DATA.paces = {
    "2-week": {
      id: "2-week",
      label: "2-Week Pace",
      hoursLabel: "~4 hrs/week",
      subtitle: "2-week study group guide",
      heroLead: "We are currently studying for Google Cloud Generative AI Leader together. Choose a 2-week or 4-week pace, start with the Study Group Practice Pre-Test, and join the Women & Wine Zoom that matches your plan.",
      planCopy: "This 2-week pace covers the Google Skills path quickly, then meets for Women & Wine Zoom #1 in early January. If you want a slower rhythm, switch to the 4-week pace — both Zoom options stay listed so nobody feels behind.",
      weeks: COURSE_DATA.weeks,
      studyHours: COURSE_DATA.overview.studyHours,
      prepCall: {
        title: "Women & Wine Zoom #1",
        kicker: "Early January · in two weeks",
        summary: "One live 1-hour Zoom prep call in early January for the 2-week pace, to review together before booking or sitting the exam.",
        date: "",
        time: "",
        timezone: "",
        zoomUrl: ""
      },
      calendar: {
        weeks: [
          { start: "20261224", end: "20261231", title: "Week 1 · Pre-Test + Google Skills Courses 1–3" },
          { start: "20261231", end: "20270107", title: "Week 2 · Google Skills Courses 4–5 + practice" }
        ],
        zoom: { start: "20270107", end: "20270108", title: "Women & Wine Zoom #1" }
      }
    },
    "4-week": {
      id: "4-week",
      label: "4-Week Pace",
      hoursLabel: "~2 hrs/week",
      subtitle: "4-week study group guide",
      heroLead: "We are currently studying for Google Cloud Generative AI Leader together. Choose a 2-week or 4-week pace, start with the Study Group Practice Pre-Test, and join the Women & Wine Zoom that matches your plan.",
      planCopy: "This 4-week pace spreads the Google Skills path to about 2 hours a week, then meets for Women & Wine Zoom #2 at the end of January. If you want a faster rhythm, switch to the 2-week pace — both Zoom options stay listed so nobody feels behind.",
      weeks: FOUR_WEEK_WEEKS,
      studyHours: {
        totalLabel: "about 8–10h",
        skillsLabel: "7h 45m",
        prepLabel: "practice + 1h Zoom",
        note: "About 2 hours a week: Google Skills course time plus the Study Group Practice Pre-Test, practice, and one live prep call.",
        weeks: [
          { id: "week-1", label: "Week 1", skills: "~2h 15m", prep: "20m pre-test", total: "~2h 35m" },
          { id: "week-2", label: "Week 2", skills: "~1h 30m", prep: "review + flashcards", total: "~2h" },
          { id: "week-3", label: "Week 3", skills: "~2h", prep: "practice quizzes", total: "~2h 30m" },
          { id: "week-4", label: "Week 4", skills: "~2h", prep: "drills + 1h Zoom", total: "~3h" }
        ],
        extras: [
          { label: "Study Group Practice Pre-Test", total: "20m" },
          { label: "Women & Wine Zoom #2", total: "1h" }
        ]
      },
      prepCall: {
        title: "Women & Wine Zoom #2",
        kicker: "End of January",
        summary: "One live 1-hour Zoom prep call at the end of January for the 4-week pace, to review together before booking or sitting the exam.",
        date: "",
        time: "",
        timezone: "",
        zoomUrl: ""
      },
      calendar: {
        weeks: [
          { start: "20261224", end: "20261231", title: "Week 1 · Pre-Test + Google Skills Courses 1 & 2" },
          { start: "20261231", end: "20270107", title: "Week 2 · Google Skills Course 3 + domain review" },
          { start: "20270107", end: "20270114", title: "Week 3 · Google Skills Course 4 + practice quizzes" },
          { start: "20270114", end: "20270121", title: "Week 4 · Google Skills Course 5 + weak-area drills" }
        ],
        zoom: { start: "20270128", end: "20270129", title: "Women & Wine Zoom #2" }
      }
    }
  };

  root.COURSE_DATA = COURSE_DATA;
  root.StudyCatalog = root.StudyCatalog || { courses: [] };
  root.StudyCatalog.courses.push({
    id: "genai-leader",
    number: 1,
    title: "Google Cloud Generative AI Leader",
    shortTitle: "Gen AI Leader",
    kicker: "Currently studying",
    summary: "Google Skills syllabus, exam domains, practice quiz, and flashcards for the course this group is studying now.",
    data: COURSE_DATA
  });
})(window);
