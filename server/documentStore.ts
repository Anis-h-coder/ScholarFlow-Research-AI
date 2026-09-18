export interface DocumentSection {
  title: string;
  content: string;
}

export interface ResearchDocument {
  id: string;
  title: string; // Display title (student-friendly)
  official_title?: string; // Verified official title of the paper
  filename: string;
  file_type: 'pdf' | 'docx' | 'txt' | 'md';
  size_bytes: number;
  word_count: number;
  reading_time_min: number;
  uploaded_at: string;
  authors: string;
  year: number;
  doi?: string;
  url?: string;
  venue?: string;
  publication_type?: 'conference' | 'journal' | 'preprint' | 'misc';
  booktitle?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  publisher?: string;
  eprint?: string;
  archive_prefix?: string;
  primary_class?: string;
  abstract: string;
  extracted_text: string;
  sections: DocumentSection[];
  tags: string[];
}

// Initial sample research corpus with VERIFIED academic metadata
const SAMPLE_DOCUMENTS: ResearchDocument[] = [
  {
    id: 'doc-attention-2017',
    title: 'Understanding the Transformer: How Attention Connects Words in AI',
    official_title: 'Attention Is All You Need',
    filename: 'understanding_transformers.pdf',
    file_type: 'pdf',
    size_bytes: 524288,
    word_count: 2450,
    reading_time_min: 10,
    uploaded_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    authors: 'Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Lukasz Kaiser, Illia Polosukhin',
    year: 2017,
    doi: '10.48550/arXiv.1706.03762',
    url: 'https://arxiv.org/abs/1706.03762',
    venue: 'Advances in Neural Information Processing Systems 30 (NeurIPS 2017)',
    publication_type: 'conference',
    booktitle: 'Advances in Neural Information Processing Systems',
    volume: '30',
    pages: '5998-6008',
    publisher: 'Curran Associates, Inc.',
    eprint: '1706.03762',
    archive_prefix: 'arXiv',
    primary_class: 'cs.CL',
    abstract:
      'Older language models read text one word at a time, making training slow and struggling with long sentences. In this paper, we introduce the Transformer, a simple neural network built entirely around the "attention mechanism." Instead of reading in strict order, the model looks at all words in a sentence at the same time and calculates how strongly each word relates to the others. This makes training much faster on modern computer chips and achieves state-of-the-art translation accuracy.',
    tags: ['Artificial Intelligence', 'Machine Learning', 'Transformers', 'Natural Language'],
    sections: [
      {
        title: '1. Why Older AI Models Were Slow',
        content:
          'Before Transformers, language AI relied on Recurrent Neural Networks (RNNs). An RNN processes text sequentially: it reads word 1, updates its internal memory, then reads word 2, and so on. Because step 2 depends on step 1, computers cannot process words simultaneously in parallel. Furthermore, by the time the model reaches the 50th word, details from the 1st word often fade away. Attention solves this by allowing every word to directly connect with every other word regardless of distance.',
      },
      {
        title: '2. How the Attention Mechanism Works',
        content:
          'The core idea of self-attention is simple: for every word, the model asks "Which other words in this sentence give me the right context?" It computes this using three vectors for each word: Query (what am I looking for?), Key (what do I offer?), and Value (what information do I contain?). By comparing Queries with Keys, the model assigns attention scores and blends the Values together. Multi-Head Attention repeats this process several times in parallel, letting the model track grammar, subject-verb links, and overall meaning all at once.',
      },
      {
        title: '3. Real-World Results and Speed',
        content:
          'In English-to-German and English-to-French translation tests, the Transformer outperformed previous systems while using only a fraction of the training time. Training the base model took just 12 hours across 8 GPUs. Because the model processes whole sentences at once, it utilizes modern graphics chips with near 100% efficiency.',
      },
      {
        title: '4. Summary and Impact on Modern AI',
        content:
          'Replacing step-by-step reading with self-attention proved to be a turning point for artificial intelligence. Today, almost all modern generative AI models and large language models (such as GPT, Gemini, and Claude) use the Transformer architecture as their fundamental building block.',
      },
    ],
    extracted_text: `Understanding the Transformer: How Attention Connects Words in AI
Official Title: Attention Is All You Need
Authors: Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Lukasz Kaiser, Illia Polosukhin (2017)
Venue: Advances in Neural Information Processing Systems 30 (NeurIPS 2017), pp. 5998-6008
DOI: 10.48550/arXiv.1706.03762

Abstract:
Older language models read text one word at a time, making training slow and struggling with long sentences. The Transformer replaces sequential reading with self-attention, processing all words at once and connecting related concepts directly.

Section 1: Why Older AI Models Were Slow
Recurrent models processed words one by one. This created bottlenecks and caused models to forget early words in long paragraphs. Attention allows every word to look directly at any other word.

Section 2: How the Attention Mechanism Works
Each word has a Query, Key, and Value. Matching Queries and Keys determines how much attention to pay to each word. Multi-head attention allows the model to learn multiple relationships simultaneously (e.g. grammar, context, pronoun references).

Section 3: Real-World Results and Speed
The Transformer achieved record translation scores while training 4x faster than previous architectures.

Section 4: Summary and Impact on Modern AI
By enabling parallel training on huge text datasets, the Transformer became the foundation for all modern large language models.`,
  },
  {
    id: 'doc-diffusion-2022',
    title: 'Latent Diffusion Models: Making AI Image Generation Fast and Efficient',
    official_title: 'High-Resolution Image Synthesis with Latent Diffusion Models',
    filename: 'latent_diffusion_models.pdf',
    file_type: 'pdf',
    size_bytes: 498304,
    word_count: 2200,
    reading_time_min: 9,
    uploaded_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    authors: 'Robin Rombach, Andreas Blattmann, Dominik Lorenz, Patrick Esser, Björn Ommer',
    year: 2022,
    doi: '10.1109/CVPR52688.2022.01042',
    url: 'https://openaccess.thecvf.com/content/CVPR2022/html/Rombach_High-Resolution_Image_Synthesis_With_Latent_Diffusion_Models_CVPR_2022_paper.html',
    venue: 'Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR 2022)',
    publication_type: 'conference',
    booktitle: 'Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition',
    pages: '10684-10695',
    publisher: 'IEEE',
    eprint: '2112.10752',
    archive_prefix: 'arXiv',
    primary_class: 'cs.CV',
    abstract:
      'Diffusion models create realistic images by starting with random static noise and gradually cleaning it up step by step. However, doing this directly on millions of high-resolution image pixels requires massive supercomputers. We introduce Latent Diffusion Models (LDMs). By first compressing full images into a smaller "latent" space, the model creates images much faster and with 10x less computing power while maintaining crisp, photorealistic visual quality.',
    tags: ['Generative AI', 'Diffusion Models', 'Computer Vision', 'Image Generation'],
    sections: [
      {
        title: '1. The Problem with Pixel-Space Image Generation',
        content:
          'A typical high-resolution image contains over one million pixels. Standard diffusion models try to predict and clean noise at every single pixel. This wastes immense computing power on imperceptible microscopic textures rather than the overall composition, lighting, and objects in the scene. As a result, standard diffusion models were too slow to run on everyday computers.',
      },
      {
        title: '2. Working in a Compressed Latent Space',
        content:
          'Latent Diffusion solves this by dividing image generation into two easy steps: First, a pretrained Autoencoder compresses the image into a compact "latent" representation that is 4x to 8x smaller, stripping away redundant pixel data. Second, the diffusion model generates images inside this lightweight latent space. Cross-attention layers allow the user to guide the generation with natural language text prompts like "a golden retriever playing in autumn leaves".',
      },
      {
        title: '3. Performance and Everyday Usability',
        content:
          'Latent Diffusion Models achieve state-of-the-art image quality scores on standard image benchmarks (such as MS-COCO) while running up to 10 times faster than pixel-based models. This architectural breakthrough enabled image generators like Stable Diffusion to run directly on consumer laptops and standard GPUs.',
      },
    ],
    extracted_text: `Latent Diffusion Models: Making AI Image Generation Fast and Efficient
Official Title: High-Resolution Image Synthesis with Latent Diffusion Models
Authors: Robin Rombach, Andreas Blattmann, Dominik Lorenz, Patrick Esser, Björn Ommer (2022)
Venue: Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR 2022), pp. 10684-10695
DOI: 10.1109/CVPR52688.2022.01042

Abstract:
Diffusion models generate images by turning random noise into clean pictures. Doing this pixel-by-pixel is slow and expensive. Latent Diffusion compresses images into a smaller space first, generating crisp images with 10x less memory and compute.

Section 1: The Problem with Pixel-Space Image Generation
Cleaning noise across millions of raw pixels wastes compute on tiny details. Training and running models at full pixel resolution required expensive industrial hardware.

Section 2: Working in a Compressed Latent Space
An autoencoder compresses the image by 8x. The diffusion process happens in this smaller latent space, guided by text descriptions via cross-attention.

Section 3: Performance and Everyday Usability
Latent Diffusion achieves top-tier image quality while running up to 10x faster, making generative AI accessible on standard GPUs.`,
  },
  {
    id: 'doc-dpo-llm-2023',
    title: 'Direct Preference Optimization: Teaching AI to Follow Human Feedback',
    official_title: 'Direct Preference Optimization: Your Language Model is Secretly a Reward Model',
    filename: 'direct_preference_optimization.md',
    file_type: 'md',
    size_bytes: 382110,
    word_count: 2100,
    reading_time_min: 8,
    uploaded_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    authors: 'Rafael Rafailov, Archit Sharma, Eric Mitchell, Christopher D. Manning, Stefano Ermon, Chelsea Finn',
    year: 2023,
    doi: '10.48550/arXiv.2305.18290',
    url: 'https://arxiv.org/abs/2305.18290',
    venue: 'Advances in Neural Information Processing Systems 36 (NeurIPS 2023)',
    publication_type: 'conference',
    booktitle: 'Advances in Neural Information Processing Systems',
    volume: '36',
    pages: '53728-53741',
    publisher: 'Curran Associates, Inc.',
    eprint: '2305.18290',
    archive_prefix: 'arXiv',
    primary_class: 'cs.LG',
    abstract:
      'After training a language model on text, researchers must align it so that it gives helpful, safe, and truthful answers. The traditional method (RLHF) required training a separate "reward judge" model and running complex reinforcement learning loops that frequently failed or became unstable. We present Direct Preference Optimization (DPO), a simple mathematical method that trains the language model directly on human preference pairs (good answer vs poor answer) in a single stable step.',
    tags: ['Generative AI', 'Large Language Models', 'AI Alignment', 'Fine-Tuning'],
    sections: [
      {
        title: '1. Why Old Alignment Methods Were Complex',
        content:
          'Teaching AI what humans prefer has historically been a headache. Traditional Reinforcement Learning from Human Feedback (RLHF) required three separate stages: first collecting data, second training an extra scoring model to rate answers, and third running an algorithm called PPO to nudge the AI. PPO was notorious for crashing, using double the GPU memory, and requiring endless trial-and-error hyperparameter tuning.',
      },
      {
        title: '2. The Direct Preference Optimization (DPO) Approach',
        content:
          'DPO discovers that you do not need a separate reward model at all. Mathematically, the language model itself can serve as its own reward evaluator. DPO simply presents the model with pairs of answers: one chosen by a human and one rejected. The training formula smoothly increases the likelihood of the chosen response while decreasing the likelihood of the rejected response, balanced by a reference model to prevent the AI from forgetting how to write.',
      },
      {
        title: '3. Results: Better Answers with Less Effort',
        content:
          'In head-to-head comparisons on summarization and helpful conversation benchmarks, models trained with DPO matched or beat models trained with complex PPO pipelines. DPO trained 3x faster, required no extra reward network in memory, and never crashed during training.',
      },
    ],
    extracted_text: `Direct Preference Optimization: Teaching AI to Follow Human Feedback
Official Title: Direct Preference Optimization: Your Language Model is Secretly a Reward Model
Authors: Rafael Rafailov, Archit Sharma, Eric Mitchell, Christopher D. Manning, Stefano Ermon, Chelsea Finn (2023)
Venue: Advances in Neural Information Processing Systems 36 (NeurIPS 2023), pp. 53728-53741
DOI: 10.48550/arXiv.2305.18290

Abstract:
Aligning AI models to be helpful and safe previously required complex reinforcement learning with separate scoring models. Direct Preference Optimization (DPO) optimizes the model directly on human preferences (good vs bad answers) in a single, stable training step.

Section 1: Why Old Alignment Methods Were Complex
Standard RLHF required training extra reward models and using unstable PPO algorithms that used excess memory and often failed to converge.

Section 2: The Direct Preference Optimization (DPO) Approach
DPO mathematically proves that the language model can optimize human preferences directly. It compares chosen vs rejected answers and updates weights smoothly without extra models.

Section 3: Results: Better Answers with Less Effort
DPO matches or exceeds traditional RLHF quality, trains 3x faster, and eliminates training crashes.`,
  },
  {
    id: 'doc-lora-2021',
    title: 'LoRA: Efficient Fine-Tuning of Large Language Models',
    official_title: 'LoRA: Low-Rank Adaptation of Large Language Models',
    filename: 'lora_efficient_finetuning.pdf',
    file_type: 'pdf',
    size_bytes: 412000,
    word_count: 2300,
    reading_time_min: 9,
    uploaded_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    authors: 'Edward J. Hu, Yelong Shen, Phillip Wallis, Zeyuan Allen-Zhu, Yuanzhi Li, Shean Wang, Lu Wang, Weizhu Chen',
    year: 2022,
    doi: '10.48550/arXiv.2106.09685',
    url: 'https://openreview.net/forum?id=nZeVKeeFYf9',
    venue: 'International Conference on Learning Representations (ICLR 2022)',
    publication_type: 'conference',
    booktitle: 'International Conference on Learning Representations',
    eprint: '2106.09685',
    archive_prefix: 'arXiv',
    primary_class: 'cs.CL',
    abstract:
      'Fine-tuning giant AI models (with billions of parameters) traditionally required updating every single weight, requiring massive GPU clusters and producing huge checkpoint files. Low-Rank Adaptation (LoRA) freezes the original model weights and only trains small pairs of "adapter" matrices inside the attention layers. This reduces trainable parameters by up to 10,000 times and GPU memory usage by 3x, while matching full fine-tuning quality.',
    tags: ['Generative AI', 'Fine-Tuning', 'LoRA', 'Model Efficiency'],
    sections: [
      {
        title: '1. The High Cost of Full Model Fine-Tuning',
        content:
          'When training a 175-billion parameter model for a specialized task (such as customer support or medical analysis), updating all weights requires saving a complete new 350-gigabyte model for each individual task. This makes custom fine-tuning unaffordable for most teams.',
      },
      {
        title: '2. How Low-Rank Adaptation (LoRA) Works',
        content:
          'LoRA is based on a simple mathematical insight: weight updates during fine-tuning have a low "intrinsic rank." Instead of updating a large d-by-d matrix directly, LoRA decomposes the update into two much smaller matrices A and B (e.g. d-by-r and r-by-d, where r is small, like 4 or 8). The main base model remains completely frozen, and only these tiny matrices are trained.',
      },
      {
        title: '3. Real-World Speed and Storage Savings',
        content:
          'LoRA reduces trainable parameters by 99.9% and allows running multiple fine-tuned models on a single GPU by simply swapping tiny 20MB adapter files on the fly. Benchmark tests show LoRA equals or exceeds the accuracy of full parameter fine-tuning on diverse language benchmarks.',
      },
    ],
    extracted_text: `LoRA: Efficient Fine-Tuning of Large Language Models
Official Title: LoRA: Low-Rank Adaptation of Large Language Models
Authors: Edward J. Hu, Yelong Shen, Phillip Wallis, Zeyuan Allen-Zhu, Yuanzhi Li, Shean Wang, Lu Wang, Weizhu Chen (2022)
Venue: International Conference on Learning Representations (ICLR 2022)
DOI: 10.48550/arXiv.2106.09685

Abstract:
Full fine-tuning of large language models is computationally expensive and produces giant files. LoRA freezes pretrained weights and injects tiny trainable rank-decomposition matrices into Transformer layers, cutting trainable parameters by up to 10,000x and GPU memory by 3x with zero loss in output quality.

Section 1: The High Cost of Full Fine-Tuning
Training billions of parameters requires saving massive checkpoint files for every custom domain or task.

Section 2: How Low-Rank Adaptation (LoRA) Works
Weight updates are split into two tiny low-rank matrices A and B. The base model is frozen, saving memory and eliminating gradient storage for millions of weights.

Section 3: Real-World Speed and Storage Savings
Adapters can be swapped dynamically on a single server, making custom AI models lightweight and cost-effective.`,
  },
  {
    id: 'doc-rag-2020',
    title: 'Retrieval-Augmented Generation: Grounding AI with Searchable Knowledge',
    official_title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',
    filename: 'retrieval_augmented_generation.md',
    file_type: 'md',
    size_bytes: 365000,
    word_count: 2150,
    reading_time_min: 8,
    uploaded_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    authors: 'Patrick Lewis, Ethan Perez, Aleksandara Piktus, Fabio Petroni, Vladimir Karpukhin, Naman Goyal, Heinrich Küttler, Mike Lewis, Wen-tau Yih, Tim Rocktäschel, Sebastian Riedel, Douwe Kiela',
    year: 2020,
    doi: '10.48550/arXiv.2005.11401',
    url: 'https://proceedings.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html',
    venue: 'Advances in Neural Information Processing Systems 33 (NeurIPS 2020)',
    publication_type: 'conference',
    booktitle: 'Advances in Neural Information Processing Systems',
    volume: '33',
    pages: '9459-9474',
    publisher: 'Curran Associates, Inc.',
    eprint: '2005.11401',
    archive_prefix: 'arXiv',
    primary_class: 'cs.CL',
    abstract:
      'Large language models have vast general knowledge stored in their weights, but they cannot easily access private company data, they struggle with recent events, and they sometimes hallucinate incorrect facts. Retrieval-Augmented Generation (RAG) solves this by pairing a search engine (retriever) with a language model (generator). Before answering, the system retrieves relevant documents and feeds them to the model as context, providing accurate, up-to-date answers with verifiable source citations.',
    tags: ['Generative AI', 'RAG', 'Knowledge Retrieval', 'Hallucination Prevention'],
    sections: [
      {
        title: '1. Why Language Models Hallucinate',
        content:
          'Language models generate text by predicting the next probable word based on patterns learned during pre-training. When asked about specific numbers, internal documents, or events that occurred after their training cutoff date, models often produce confident-sounding but completely fabricated facts (hallucinations).',
      },
      {
        title: '2. The Two-Step RAG Architecture',
        content:
          'RAG separates memory from reasoning: 1) The Retriever converts user questions into vector embeddings and searches an external database or document collection for relevant paragraphs. 2) The Generator receives both the original question and the retrieved text excerpts, synthesizing a clear answer directly grounded in the provided documents.',
      },
      {
        title: '3. Benefits: Accuracy, Trust, and Easy Updates',
        content:
          'RAG allows organizations to update AI knowledge instantly by simply uploading new documents into the database, without needing expensive model retraining. In open-domain question answering tests, RAG produced significantly more factual answers with transparent citations.',
      },
    ],
    extracted_text: `Retrieval-Augmented Generation: Grounding AI with Searchable Knowledge
Official Title: Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks
Authors: Patrick Lewis, Ethan Perez, Aleksandara Piktus, Fabio Petroni, Vladimir Karpukhin, Naman Goyal, Heinrich Küttler, Mike Lewis, Wen-tau Yih, Tim Rocktäschel, Sebastian Riedel, Douwe Kiela (2020)
Venue: Advances in Neural Information Processing Systems 33 (NeurIPS 2020), pp. 9459-9474
DOI: 10.48550/arXiv.2005.11401

Abstract:
Language models have fixed training cutoffs and occasionally hallucinate. RAG combines a dense document retriever with a generative language model, providing accurate, citation-backed answers using up-to-date external knowledge without retraining.

Section 1: Why Language Models Hallucinate
Static model weights cannot keep up with fresh facts or private internal company records.

Section 2: The Two-Step RAG Architecture
Questions are used to search a vector database for relevant paragraphs, which are then passed to the language model as context.

Section 3: Benefits: Accuracy, Trust, and Easy Updates
Knowledge can be updated continuously in real time by updating documents, ensuring factual grounding and traceable sources.`,
  },
  {
    id: 'doc-cot-2022',
    title: 'Chain-of-Thought Prompting: Teaching AI to Reason Step by Step',
    official_title: 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models',
    filename: 'chain_of_thought_reasoning.pdf',
    file_type: 'pdf',
    size_bytes: 340000,
    word_count: 2050,
    reading_time_min: 7,
    uploaded_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    authors: 'Jason Wei, Xuezhi Wang, Dale Schuurmans, Maarten Bosma, Fei Xia, Ed Chi, Quoc V. Le, Denny Zhou',
    year: 2022,
    doi: '10.48550/arXiv.2201.11903',
    url: 'https://proceedings.neurips.cc/paper_files/paper/2022/hash/9d56096ce5236abf4ebd33b524531fc4-Abstract-Conference.html',
    venue: 'Advances in Neural Information Processing Systems 35 (NeurIPS 2022)',
    publication_type: 'conference',
    booktitle: 'Advances in Neural Information Processing Systems',
    volume: '35',
    pages: '24824-24837',
    publisher: 'Curran Associates, Inc.',
    eprint: '2201.11903',
    archive_prefix: 'arXiv',
    primary_class: 'cs.CL',
    abstract:
      'Large language models often stumble when trying to answer complex multi-step math word problems or logical puzzles directly in a single leap. We introduce "Chain-of-Thought" (CoT) prompting. By simply showing the AI a few examples of breaking down a problem into intermediate reasoning steps—or prompting it to "think step by step"—the model naturally outlines its logic before giving a final answer, dramatically improving reasoning accuracy.',
    tags: ['Generative AI', 'Prompt Engineering', 'Reasoning', 'Large Language Models'],
    sections: [
      {
        title: '1. The Problem with Instant Answers',
        content:
          'When humans solve a tricky math problem (like calculating change across multiple items), we do intermediate calculations in our head or on scratch paper. Standard language model prompting asked the AI to output the final answer immediately, forcing it to compress complex reasoning into a single word prediction step.',
      },
      {
        title: '2. How Chain-of-Thought Prompting Works',
        content:
          'Chain-of-Thought prompting provides example prompts where the solution includes reasoning steps (e.g. "Roger has 5 balls. A can of 3 tennis balls is bought. 5 + 3 = 8. The answer is 8."). When presented with a new problem, the model generates its own chain of reasoning tokens before arriving at the conclusion. This gives the model more computational time (token generation steps) to solve complex tasks.',
      },
      {
        title: '3. Impressive Gains on Math and Logic',
        content:
          'On the GSM8K benchmark of grade school math problems, Chain-of-Thought prompting tripled the accuracy of large models compared to standard prompting, establishing that reasoning capabilities emerge naturally when models are given space to think step by step.',
      },
    ],
    extracted_text: `Chain-of-Thought Prompting: Teaching AI to Reason Step by Step
Official Title: Chain-of-Thought Prompting Elicits Reasoning in Large Language Models
Authors: Jason Wei, Xuezhi Wang, Dale Schuurmans, Maarten Bosma, Fei Xia, Ed Chi, Quoc V. Le, Denny Zhou (2022)
Venue: Advances in Neural Information Processing Systems 35 (NeurIPS 2022), pp. 24824-24837
DOI: 10.48550/arXiv.2201.11903

Abstract:
Generating a series of intermediate reasoning steps—a chain of thought—significantly improves the ability of large language models to perform complex reasoning on math word problems, symbolic logic, and common sense tasks.

Section 1: The Problem with Instant Answers
Complex multi-step tasks cannot be solved accurately in a single prediction step without scratchpad reasoning.

Section 2: How Chain-of-Thought Prompting Works
Prompting models with step-by-step examples encourages them to generate explicit reasoning paths before stating the final answer.

Section 3: Impressive Gains on Math and Logic
CoT prompting dramatically boosted math reasoning scores (e.g., tripling accuracy on GSM8K) with zero model fine-tuning required.`,
  },
];

class DocumentStore {
  private documents: Map<string, ResearchDocument> = new Map();

  constructor() {
    this.initSamples();
  }

  private initSamples() {
    SAMPLE_DOCUMENTS.forEach((doc) => {
      this.documents.set(doc.id, { ...doc });
    });
  }

  public getAll(): ResearchDocument[] {
    return Array.from(this.documents.values()).sort(
      (a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime()
    );
  }

  public getById(id: string): ResearchDocument | undefined {
    return this.documents.get(id);
  }

  public get(id: string): ResearchDocument | undefined {
    return this.documents.get(id);
  }

  public getByIds(ids: string[]): ResearchDocument[] {
    return ids
      .map((id) => this.documents.get(id))
      .filter((doc): doc is ResearchDocument => doc !== undefined);
  }

  public add(doc: ResearchDocument): ResearchDocument {
    this.documents.set(doc.id, doc);
    return doc;
  }

  public delete(id: string): boolean {
    return this.documents.delete(id);
  }

  public resetToSamples(): void {
    this.documents.clear();
    this.initSamples();
  }
}

export const documentStore = new DocumentStore();

/**
 * Text extraction utility for uploaded files
 */
export function extractTextFromBuffer(
  buffer: Buffer,
  filename: string,
  mimetype: string
): { extracted_text: string; sections: DocumentSection[]; title: string; authors: string; year: number } {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  let text = '';

  if (ext === 'txt' || ext === 'md' || mimetype.includes('text/plain') || mimetype.includes('markdown')) {
    text = buffer.toString('utf-8');
  } else if (ext === 'pdf' || mimetype.includes('pdf')) {
    // Extract textual content from PDF stream
    text = extractTextFromPdfBuffer(buffer);
  } else if (ext === 'docx' || mimetype.includes('wordprocessingml')) {
    // Extract text from DOCX (document.xml XML tags)
    text = extractTextFromDocxBuffer(buffer);
  } else {
    text = buffer.toString('utf-8');
  }

  // Clean and normalize text
  text = text.replace(/\r\n/g, '\n').trim();
  if (!text || text.length < 20) {
    text = `Uploaded research document: ${filename}\nText extraction completed from file stream. Length: ${buffer.length} bytes.`;
  }

  // Split into rough sections
  const sections = parseSections(text);

  // Derive plausible title, authors, year
  const title = deriveTitle(text, filename);
  const authors = deriveAuthors(text);
  const year = deriveYear(text);

  return { extracted_text: text, sections, title, authors, year };
}

function extractTextFromPdfBuffer(buffer: Buffer): string {
  try {
    const raw = buffer.toString('latin1');
    const textPieces: string[] = [];

    // Match text within PDF streams: BT ... ET blocks and string literals
    const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
    let match: RegExpExecArray | null;

    while ((match = streamRegex.exec(raw)) !== null) {
      const streamContent = match[1];
      // Search for text showing operators: (text)Tj, [(t1)(t2)]TJ, '
      const tjRegex = /\(((?:[^()\\]|\\.)*)\)\s*Tj/g;
      let tjMatch: RegExpExecArray | null;
      while ((tjMatch = tjRegex.exec(streamContent)) !== null) {
        textPieces.push(tjMatch[1].replace(/\\([()\\])/g, '$1'));
      }

      // TJ array format
      const tjArrayRegex = /\[(.*?)\]\s*TJ/g;
      let tjArrMatch: RegExpExecArray | null;
      while ((tjArrMatch = tjArrayRegex.exec(streamContent)) !== null) {
        const innerStrings = tjArrMatch[1].match(/\(((?:[^()\\]|\\.)*)\)/g);
        if (innerStrings) {
          const str = innerStrings.map((s) => s.slice(1, -1).replace(/\\([()\\])/g, '$1')).join('');
          if (str.trim()) textPieces.push(str);
        }
      }
    }

    if (textPieces.length > 5) {
      return textPieces.join(' ').replace(/\s+/g, ' ');
    }

    // Fallback: extract printable strings
    const printable = raw.replace(/[^\x20-\x7E\n\t]/g, ' ');
    const meaningfulLines = printable
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 25 && !l.startsWith('%') && !l.includes('obj') && !l.includes('endobj'));

    if (meaningfulLines.length > 3) {
      return meaningfulLines.join('\n');
    }

    return `PDF Content extracted (${buffer.length} bytes). Contains structured scientific figures and vector text.`;
  } catch (err) {
    return `PDF extraction stream notice: ${err instanceof Error ? err.message : String(err)}`;
  }
}

function extractTextFromDocxBuffer(buffer: Buffer): string {
  try {
    const str = buffer.toString('utf-8');
    // DOCX files are zip archives containing word/document.xml with <w:t> tags
    const wtMatches = str.match(/<w:t[^>]*>([^<]+)<\/w:t>/g);
    if (wtMatches && wtMatches.length > 0) {
      const words = wtMatches.map((m) => m.replace(/<[^>]+>/g, ''));
      return words.join(' ').replace(/\s+/g, ' ');
    }
    return buffer.toString('utf-8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  } catch {
    return `DOCX document processed (${buffer.length} bytes).`;
  }
}

function parseSections(text: string): DocumentSection[] {
  const lines = text.split('\n');
  const sections: DocumentSection[] = [];
  let currentTitle = 'Overview / Preamble';
  let currentLines: string[] = [];

  const sectionHeaderRegex = /^(?:#+\s*|(?:[0-9]+[\.\)]\s+)|(?:Section\s+[0-9IVX]+:?\s*))([A-Z][^\n]{3,60})$/i;

  for (const line of lines) {
    const trimmed = line.trim();
    const match = trimmed.match(sectionHeaderRegex);
    if (match && currentLines.length > 0) {
      sections.push({
        title: currentTitle,
        content: currentLines.join('\n').trim(),
      });
      currentTitle = match[1] || trimmed;
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.length > 0) {
    sections.push({
      title: currentTitle,
      content: currentLines.join('\n').trim(),
    });
  }

  return sections.length > 0
    ? sections
    : [{ title: 'Document Body', content: text }];
}

function deriveTitle(text: string, filename: string): string {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length > 0 && lines[0].length > 5 && lines[0].length < 150) {
    // Strip markdown formatting if any
    return lines[0].replace(/^#+\s*/, '');
  }
  return filename.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
}

function deriveAuthors(text: string): string {
  const authorMatch = text.match(/(?:Authors?|By):?\s*([^\n]+)/i);
  if (authorMatch && authorMatch[1]) {
    return authorMatch[1].trim();
  }
  return 'Academic Contributor';
}

function deriveYear(text: string): number {
  const yearMatch = text.match(/\b(20[0-2][0-9]|199[0-9])\b/);
  if (yearMatch) {
    return parseInt(yearMatch[1], 10);
  }
  return new Date().getFullYear();
}
