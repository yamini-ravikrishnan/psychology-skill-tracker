-- ============================================================================
-- 004_seed_syllabus.sql
-- Authoritative Syllabus Seed (Verbatim from "syllabus for yamini.docx")
-- 6 Foundations | 12 Weeks | 24 Sessions | Exact Topic Wording
-- Plus Proposed Practical Activities (Explicitly marked Awaiting Professor Approval)
-- ============================================================================

DO $$
DECLARE
  f1 UUID; f2 UUID; f3 UUID; f4 UUID; f5 UUID; f6 UUID;
  w1 UUID; w2 UUID; w3 UUID; w4 UUID; w5 UUID; w6 UUID;
  w7 UUID; w8 UUID; w9 UUID; w10 UUID; w11 UUID; w12 UUID;
  s_id UUID;
BEGIN
  -- --------------------------------------------------------------------------
  -- 6 FOUNDATIONS (Original Names Preserved)
  -- --------------------------------------------------------------------------
  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (1, 'FOUNDATION 1: INTRODUCTION TO PSYCHOLOGY', 'Origins, schools of thought, scientific methods, and research ethics in psychology.', 'sage')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f1;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (2, 'FOUNDATION 2: BIOLOGICAL BASIS OF BEHAVIOUR', 'Brain anatomy, neural communication, sensory systems, perception, and consciousness.', 'dusty_rose')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f2;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (3, 'FOUNDATION 3: COGNITIVE PSYCHOLOGY', 'Conditioning, observational learning, memory systems, thinking, and intelligence.', 'antique_gold')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f3;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (4, 'FOUNDATION 4: HUMAN DEVELOPMENT AND PERSONALITY', 'Lifespan human development, classic developmental theories, and personality frameworks.', 'sage')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f4;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (5, 'FOUNDATION 5: EMOTIONAL AND SOCIAL PSYCHOLOGY', 'Motivation, emotion theories, social influence, group dynamics, and relationships.', 'dusty_rose')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f5;

  INSERT INTO public.foundations (foundation_number, title, description, accent_theme) VALUES
    (6, 'FOUNDATION 6: MENTAL HEALTH AND APPLIED PSYCHOLOGY', 'Psychological disorders, mental well-being, counselling approaches, and applied psychology.', 'antique_gold')
    ON CONFLICT (foundation_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO f6;

  -- --------------------------------------------------------------------------
  -- 12 WEEKS (Original Titles Preserved)
  -- --------------------------------------------------------------------------
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f1, 1, 'Week 1 – Understanding Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w1;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f1, 2, 'Week 2 – Methods of Psychological Research') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w2;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f2, 3, 'Week 3 – Brain and Nervous System') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w3;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f2, 4, 'Week 4 – Sensation, Perception and Consciousness') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w4;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f3, 5, 'Week 5 – Learning and Conditioning') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w5;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f3, 6, 'Week 6 – Memory, Thinking and Intelligence') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w6;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f4, 7, 'Week 7 – Developmental Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w7;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f4, 8, 'Week 8 – Personality Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w8;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f5, 9, 'Week 9 – Motivation and Emotion') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w9;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f5, 10, 'Week 10 – Social Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w10;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f6, 11, 'Week 11 – Abnormal Psychology and Mental Health') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w11;
  INSERT INTO public.weeks (foundation_id, week_number, title) VALUES (f6, 12, 'Week 12 – Introduction to Counselling and Applied Psychology') ON CONFLICT (week_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO w12;

  -- Helper pattern: for idempotency on re-runs, insert session & skip children if topics already exist
  -- --------------------------------------------------------------------------
  -- SESSION 1
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w1, f1, 1, 'Session 1: What is Psychology?')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Definition of psychology'),
      (s_id, 2, 'Psychology as a science'),
      (s_id, 3, 'Goals of psychology'),
      (s_id, 4, 'Historical development'),
      (s_id, 5, 'Psychology versus common sense'),
      (s_id, 6, 'Major applications of psychology');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Define psychology accurately as the scientific study of behaviour and mental processes.'),
      (s_id, 2, 'Distinguish empirical psychological claims from everyday common-sense assumptions.'),
      (s_id, 3, 'Explain the core goals of psychology (describe, explain, predict, and apply/influence) across major domains.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Common Sense vs. Empirical Psychology Audit',
      'Proposed practical exercise comparing common psychological myths against empirical evidence and the four goals of psychology.',
      'Select three widely held common-sense beliefs about human behaviour. For each belief, state how a psychologist would scientifically test it and map which goals of psychology apply. Upload a structured reflection sheet (PDF or image).',
      true, 'awaiting_professor_approval',
      '["Clear distinction between folk belief and scientific psychology", "Accurate application of psychology goals", "Coherent real-world application examples"]'::jsonb,
      '["Compared at least 3 everyday assumptions with scientific framing", "Included the goals of psychology", "Uploaded readable supporting evidence"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 2
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w1, f1, 2, 'Session 2: Schools of Psychological Thought')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Structuralism – Wilhelm Wundt'),
      (s_id, 2, 'Functionalism – William James'),
      (s_id, 3, 'Psychoanalysis – Sigmund Freud'),
      (s_id, 4, 'Behaviourism – John B. Watson and B. F. Skinner'),
      (s_id, 5, 'Gestalt Psychology – Max Wertheimer'),
      (s_id, 6, 'Humanistic Psychology – Carl Rogers and Abraham Maslow'),
      (s_id, 7, 'Cognitive Revolution'),
      (s_id, 8, 'Contemporary perspectives');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Compare the foundational schools of psychological thought and their key pioneers.'),
      (s_id, 2, 'Trace the historical shift from introspection and behaviourism to the cognitive revolution and contemporary perspectives.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Multi-School Case Perspective Matrix',
      'Proposed exercise analysing a single human behaviour scenario through classical and contemporary psychological schools.',
      'Take one everyday scenario (e.g., exam anxiety or habit change) and write brief analyses from at least 5 schools listed in Session 2. Upload your completed matrix or diagram.',
      true, 'awaiting_professor_approval',
      '["Accurate attribution of theorists to schools", "Distinct lens demonstrated for each school", "Integration with contemporary perspectives"]'::jsonb,
      '["Covered at least 5 schools accurately", "Named primary theorists correctly", "Attached completed visual or written matrix"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 3
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w2, f1, 3, 'Session 3: How Psychologists Study Human Behaviour')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Scientific method'),
      (s_id, 2, 'Observation'),
      (s_id, 3, 'Experimental method'),
      (s_id, 4, 'Correlational research'),
      (s_id, 5, 'Survey method'),
      (s_id, 6, 'Case study'),
      (s_id, 7, 'Cross-sectional and longitudinal research');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain the steps of the scientific method in psychological inquiry.'),
      (s_id, 2, 'Evaluate strengths and limitations of observational, experimental, correlational, survey, case study, and developmental designs.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Research Design Selection Blueprint',
      'Proposed exercise matching real psychological questions to appropriate research methods.',
      'Draft 4 psychological research questions and select the best-fit design (observation, experiment, survey, case study, cross-sectional, or longitudinal) with a rationale and limitations.',
      true, 'awaiting_professor_approval',
      '["Appropriate method matched to research question", "Strengths and limitations articulated", "Scientific method stages clearly sequenced"]'::jsonb,
      '["Designed 4 distinct research scenarios", "Justified each method choice", "Identified one limitation per method"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 4
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w2, f1, 4, 'Session 4: Research Ethics and Scientific Thinking')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Independent and dependent variables'),
      (s_id, 2, 'Hypothesis formulation'),
      (s_id, 3, 'Sampling'),
      (s_id, 4, 'Reliability and validity'),
      (s_id, 5, 'Informed consent'),
      (s_id, 6, 'Confidentiality'),
      (s_id, 7, 'Research bias'),
      (s_id, 8, 'Correlation versus causation');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Formulate testable hypotheses identifying independent and dependent variables, sampling strategy, reliability, and validity.'),
      (s_id, 2, 'Apply core research ethics (informed consent, confidentiality) and distinguish correlation from causation.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Ethical Protocol & Hypothesis Review',
      'Proposed exercise constructing a mini experimental proposal with ethical safeguards and bias checks.',
      'Write a 1-page study protocol specifying hypothesis, IV/DV, sampling method, informed consent & confidentiality safeguards, and potential confounds/biases.',
      true, 'awaiting_professor_approval',
      '["Clear operationalised IV and DV", "Explicit informed consent and confidentiality plan", "Sound distinction between correlation and causation"]'::jsonb,
      '["Stated clear hypothesis with IV and DV", "Addressed reliability, validity, and sampling", "Included ethics checklist"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 5
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w3, f2, 5, 'Session 5: The Human Brain')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Structure and functions of the brain'),
      (s_id, 2, 'Cerebrum and cerebellum'),
      (s_id, 3, 'Brainstem'),
      (s_id, 4, 'Frontal, parietal, temporal and occipital lobes'),
      (s_id, 5, 'Limbic system'),
      (s_id, 6, 'Amygdala and hippocampus'),
      (s_id, 7, 'Prefrontal cortex');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Identify major brain regions including the four cortical lobes, brainstem, cerebellum, and limbic structures.'),
      (s_id, 2, 'Connect structures such as the amygdala, hippocampus, and prefrontal cortex to everyday human behaviour.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Annotated Cortical & Limbic Brain Atlas',
      'Proposed visual mapping activity linking brain anatomy to real behavioural vignettes.',
      'Create a hand-drawn or digitally annotated diagram labelling all Session 5 structures and pair each with one concrete behavioural function.',
      true, 'awaiting_professor_approval',
      '["Accurate anatomical labelling of all required regions", "Correct functional description per region", "Clear behavioural illustration for limbic and prefrontal areas"]'::jsonb,
      '["Labelled all 4 lobes, brainstem, and cerebellum", "Included amygdala, hippocampus, and prefrontal cortex", "Uploaded crisp diagram image or PDF"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 6
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w3, f2, 6, 'Session 6: Nervous System and Neurotransmitters')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Neurons'),
      (s_id, 2, 'Synaptic transmission'),
      (s_id, 3, 'Central nervous system'),
      (s_id, 4, 'Peripheral nervous system'),
      (s_id, 5, 'Autonomic nervous system'),
      (s_id, 6, 'Sympathetic and parasympathetic systems'),
      (s_id, 7, 'Introduction to neurotransmitters');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Describe neuronal structure and the sequence of synaptic transmission.'),
      (s_id, 2, 'Contrast central, peripheral, autonomic, sympathetic, and parasympathetic divisions and key neurotransmitter roles.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Synapse & Autonomic Response Case Trace',
      'Proposed activity tracing sympathetic arousal, parasympathetic recovery, and synaptic communication.',
      'Diagram a neuron and synapse, then trace a real stress-and-recovery episode showing sympathetic vs. parasympathetic activation and key neurotransmitter involvement.',
      true, 'awaiting_professor_approval',
      '["Accurate sequence of synaptic transmission", "Clear contrast between sympathetic and parasympathetic responses", "Correct introductory neurotransmitter roles"]'::jsonb,
      '["Illustrated neuron and synaptic cleft", "Contrasted sympathetic and parasympathetic effects", "Reviewed major neurotransmitters"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 7
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w4, f2, 7, 'Session 7: Sensation and Perception')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Sensory systems'),
      (s_id, 2, 'Vision and hearing'),
      (s_id, 3, 'Sensory thresholds'),
      (s_id, 4, 'Perceptual organisation'),
      (s_id, 5, 'Gestalt principles'),
      (s_id, 6, 'Depth perception'),
      (s_id, 7, 'Optical illusions');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Differentiate sensation from perception and explain sensory thresholds in vision and hearing.'),
      (s_id, 2, 'Apply Gestalt principles and depth cues to interpret everyday perception and optical illusions.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Gestalt & Illusion Field Observation Portfolio',
      'Proposed visual perception exercise documenting Gestalt principles and illusions in daily environments.',
      'Photograph or sketch 4 real-world examples illustrating Gestalt principles (proximity, similarity, closure, figure-ground) and analyse one classic optical illusion.',
      true, 'awaiting_professor_approval',
      '["Accurate identification of Gestalt principles", "Insightful perceptual explanation of chosen illusion", "Clear distinction between sensory input and perceptual interpretation"]'::jsonb,
      '["Captured 4 Gestalt examples", "Explained depth cues or thresholds", "Analysed an optical illusion"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 8
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w4, f2, 8, 'Session 8: Attention and States of Consciousness')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Selective attention'),
      (s_id, 2, 'Divided attention'),
      (s_id, 3, 'Inattentional blindness'),
      (s_id, 4, 'Sleep and dreaming'),
      (s_id, 5, 'Circadian rhythm'),
      (s_id, 6, 'Biological rhythms'),
      (s_id, 7, 'Introduction to altered states of consciousness');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain selective attention, divided attention limits, and inattentional blindness.'),
      (s_id, 2, 'Describe sleep architecture, circadian and biological rhythms, and altered states of consciousness.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      '3-Day Circadian & Attention Self-Audit',
      'Proposed observational log tracking focus windows, multitasking limits, and sleep-wake rhythm.',
      'Record 3 days of sleep times, energy peaks, and one divided-attention experiment, connecting observations to circadian rhythm and selective attention concepts.',
      true, 'awaiting_professor_approval',
      '["Accurate linkage to circadian and biological rhythms", "Evidence-based reflection on selective vs. divided attention", "Respectful framing of altered states concepts"]'::jsonb,
      '["Logged 3 days of circadian observations", "Tested divided vs. selective attention", "Uploaded summary log"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 9
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w5, f3, 9, 'Session 9: How Humans Learn')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Definition of learning'),
      (s_id, 2, 'Classical conditioning – Ivan Pavlov'),
      (s_id, 3, 'Operant conditioning – B. F. Skinner'),
      (s_id, 4, 'Reinforcement'),
      (s_id, 5, 'Punishment'),
      (s_id, 6, 'Extinction'),
      (s_id, 7, 'Stimulus generalisation and discrimination');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Distinguish classical conditioning (Pavlov) from operant conditioning (Skinner).'),
      (s_id, 2, 'Apply reinforcement, punishment, extinction, stimulus generalisation, and discrimination to behavioural examples.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Conditioning & Reinforcement Diagramming Lab',
      'Proposed practical distinguishing classical US/UR/CS/CR pairs from operant reinforcement/punishment contingencies.',
      'Construct 2 classical conditioning diagrams (identifying US, UR, CS, CR, generalisation/extinction) and a 2x2 operant conditioning matrix with personal examples.',
      true, 'awaiting_professor_approval',
      '["Correct US/UR/CS/CR mapping", "Accurate positive vs. negative reinforcement and punishment distinction", "Clear explanation of extinction and generalisation"]'::jsonb,
      '["Completed classical conditioning diagrams", "Completed 2x2 operant matrix", "Checked terminology precision"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 10
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w5, f3, 10, 'Session 10: Other Theories of Learning')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Observational learning – Albert Bandura'),
      (s_id, 2, 'Social learning theory'),
      (s_id, 3, 'Modelling and imitation'),
      (s_id, 4, 'Insight learning'),
      (s_id, 5, 'Trial-and-error learning'),
      (s_id, 6, 'Habit formation'),
      (s_id, 7, 'Behaviour modification');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain Bandura''s observational and social learning theory including modelling and imitation.'),
      (s_id, 2, 'Compare insight learning, trial-and-error learning, habit formation, and ethical behaviour modification strategies.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Personal Habit Modification Plan',
      'Proposed self-applied behaviour modification design using cue-routine-reward and social learning principles.',
      'Design a constructive 1-week habit plan for a study skill, incorporating Bandura''s modelling principles and positive behaviour modification cues.',
      true, 'awaiting_professor_approval',
      '["Sound application of habit formation principles", "Inclusion of observational/modelling factors", "Measurable, humane behaviour modification steps"]'::jsonb,
      '["Defined target study habit clearly", "Applied social learning and habit cues", "Attached plan document"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 11
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w6, f3, 11, 'Session 11: Understanding Memory')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Information-processing model'),
      (s_id, 2, 'Sensory memory'),
      (s_id, 3, 'Short-term memory'),
      (s_id, 4, 'Working memory'),
      (s_id, 5, 'Long-term memory'),
      (s_id, 6, 'Encoding, storage and retrieval'),
      (s_id, 7, 'Forgetting theories'),
      (s_id, 8, 'Memory improvement');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Trace information flow across sensory, short-term, working, and long-term memory systems.'),
      (s_id, 2, 'Explain encoding, storage, retrieval, major forgetting theories, and evidence-based memory improvement techniques.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Mnemonic & Retrieval Practice Mini-Experiment',
      'Proposed practical testing elaborative encoding and spaced retrieval on psychology terminology.',
      'Compare rote rereading vs. elaborative/mnemonic retrieval on two sets of 10 terms, record recall accuracy, and interpret results via forgetting theories.',
      true, 'awaiting_professor_approval',
      '["Clear operationalisation of encoding strategies", "Accurate interpretation using memory models", "Honest documentation of recall data"]'::jsonb,
      '["Tested two study strategies", "Recorded recall scores", "Linked findings to encoding and forgetting theories"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 12
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w6, f3, 12, 'Session 12: Thinking and Intelligence')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Problem-solving'),
      (s_id, 2, 'Reasoning'),
      (s_id, 3, 'Decision-making'),
      (s_id, 4, 'Critical thinking'),
      (s_id, 5, 'Intelligence theories'),
      (s_id, 6, 'Fluid and crystallised intelligence'),
      (s_id, 7, 'Multiple intelligences'),
      (s_id, 8, 'Introduction to emotional intelligence');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Analyse problem-solving strategies, reasoning, decision-making biases, and critical thinking habits.'),
      (s_id, 2, 'Compare major theories of intelligence including fluid/crystallised, multiple intelligences, and emotional intelligence.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Decision-Making & Intelligence Theories Synthesis',
      'Proposed reflection applying critical thinking heuristics and contrasting intelligence frameworks.',
      'Analyse one recent complex decision for heuristics/biases, then create a comparative summary table of fluid/crystallised intelligence, multiple intelligences, and emotional intelligence.',
      true, 'awaiting_professor_approval',
      '["Accurate contrast of intelligence theories", "Insightful analysis of decision-making reasoning", "Clear critical thinking structure"]'::jsonb,
      '["Analysed a decision-making process", "Compared intelligence frameworks", "Uploaded synthesis table"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 13
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w7, f4, 13, 'Session 13: Understanding Human Development')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Nature versus nurture'),
      (s_id, 2, 'Prenatal development'),
      (s_id, 3, 'Infancy'),
      (s_id, 4, 'Childhood'),
      (s_id, 5, 'Adolescence'),
      (s_id, 6, 'Adulthood'),
      (s_id, 7, 'Ageing');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Evaluate the ongoing interaction of nature and nurture across human development.'),
      (s_id, 2, 'Outline key physical, cognitive, and psychosocial transitions from prenatal stages through ageing.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Lifespan Developmental Milestones Map',
      'Proposed visual timeline spanning prenatal development through ageing with nature-nurture notes.',
      'Build an illustrated lifespan chart covering every stage in Session 13 and highlight one nature-nurture interaction at each stage.',
      true, 'awaiting_professor_approval',
      '["Complete coverage from prenatal stage to ageing", "Balanced nature-nurture synthesis", "Clarity of developmental transitions"]'::jsonb,
      '["Included all 6 lifespan stages", "Noted nature-nurture factors", "Attached timeline file"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 14
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w7, f4, 14, 'Session 14: Major Developmental Theories')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Jean Piaget – Cognitive Development'),
      (s_id, 2, 'Erik Erikson – Psychosocial Development'),
      (s_id, 3, 'Lev Vygotsky – Sociocultural Theory'),
      (s_id, 4, 'Lawrence Kohlberg – Moral Development'),
      (s_id, 5, 'John Bowlby – Attachment Theory');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Summarise and contrast the developmental frameworks of Piaget, Erikson, Vygotsky, Kohlberg, and Bowlby.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Developmental Theorists Case Interpretation',
      'Proposed multi-theorist vignette analysis applying all 5 developmental theories.',
      'Examine a child or adolescent vignette through Piaget, Erikson, Vygotsky (scaffolding/ZPD), Kohlberg, and Bowlby.',
      true, 'awaiting_professor_approval',
      '["Accurate stage/concept terminology for all 5 theorists", "Coherent application to a developmental vignette", "Clear synthesis across cognitive, moral, social, and attachment domains"]'::jsonb,
      '["Applied Piaget, Erikson, Vygotsky, Kohlberg, and Bowlby", "Checked exact stage names", "Uploaded written analysis"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 15
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w8, f4, 15, 'Session 15: Understanding Personality')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Definition of personality'),
      (s_id, 2, 'Nature and nurture'),
      (s_id, 3, 'Freud''s psychoanalytic theory'),
      (s_id, 4, 'Id, Ego and Superego'),
      (s_id, 5, 'Defence mechanisms'),
      (s_id, 6, 'Trait theories'),
      (s_id, 7, 'Big Five personality model');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explain Freud''s structural model (Id, Ego, Superego) and common defence mechanisms.'),
      (s_id, 2, 'Compare psychodynamic theory with trait approaches and the Big Five personality model.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Big Five & Defence Mechanisms Literary Character Study',
      'Proposed character study analysing a fictional figure using Freud''s model and the Big Five traits.',
      'Profile a well-known literary or film character across the Big Five (OCEAN) dimensions and identify 3 defence mechanisms illustrated in their story.',
      true, 'awaiting_professor_approval',
      '["Accurate Big Five trait definitions and evidence", "Correct identification of defence mechanisms", "Clear distinction between psychodynamic and trait frameworks"]'::jsonb,
      '["Scored/discussed all 5 OCEAN traits", "Identified 3 defence mechanisms with examples", "Uploaded character dossier"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 16
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w8, f4, 16, 'Session 16: Personality and Individual Differences')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Carl Jung''s analytical perspective'),
      (s_id, 2, 'Carl Rogers'' humanistic perspective'),
      (s_id, 3, 'Self-concept'),
      (s_id, 4, 'Self-esteem'),
      (s_id, 5, 'Self-actualisation'),
      (s_id, 6, 'Personality assessment'),
      (s_id, 7, 'Introduction to personality inventories'),
      (s_id, 8, 'Limitations of personality testing');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Contrast Jung''s analytical psychology with Rogers'' humanistic view of self-concept, self-esteem, and self-actualisation.'),
      (s_id, 2, 'Describe introductory personality inventories and critically evaluate limitations of personality testing.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Personality Testing Critique & Humanistic Reflection',
      'Proposed reflective critique of personality inventories and humanistic self-concept alignment.',
      'Write a balanced critique of personality testing limitations (social desirability, cultural bias, Barnum effect) alongside a brief reflection on Rogers'' congruence and self-concept.',
      true, 'awaiting_professor_approval',
      '["Accurate discussion of Jungian and Rogerian concepts", "Rigorous evaluation of psychometric limitations", "Thoughtful, ethical stance on assessment"]'::jsonb,
      '["Addressed Jung and Rogers perspectives", "Listed at least 3 limitations of personality testing", "Attached structured response"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 17
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w9, f5, 17, 'Session 17: Understanding Motivation')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Meaning of motivation'),
      (s_id, 2, 'Instinct theory'),
      (s_id, 3, 'Drive-reduction theory'),
      (s_id, 4, 'Incentive theory'),
      (s_id, 5, 'Maslow''s hierarchy of needs'),
      (s_id, 6, 'Self-determination theory'),
      (s_id, 7, 'Intrinsic and extrinsic motivation');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Compare instinct, drive-reduction, incentive, Maslow''s hierarchy, and self-determination theories of motivation.'),
      (s_id, 2, 'Distinguish intrinsic and extrinsic motivation in academic and everyday contexts.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Academic Motivation & SDT Reflection Audit',
      'Proposed self-analysis mapping personal learning drives onto Self-Determination Theory and Maslow''s hierarchy.',
      'Map 3 personal study goals across autonomy, competence, and relatedness (SDT) and compare intrinsic vs. extrinsic drivers.',
      true, 'awaiting_professor_approval',
      '["Accurate differentiation of motivation theories", "Clear application of SDT three basic needs", "Thoughtful balance of intrinsic and extrinsic analysis"]'::jsonb,
      '["Compared major motivation theories", "Applied autonomy, competence, relatedness", "Uploaded worksheet"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 18
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w9, f5, 18, 'Session 18: Understanding Emotions')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Meaning and components of emotions'),
      (s_id, 2, 'James-Lange theory'),
      (s_id, 3, 'Cannon-Bard theory'),
      (s_id, 4, 'Schachter-Singer two-factor theory'),
      (s_id, 5, 'Emotional regulation'),
      (s_id, 6, 'Emotional intelligence'),
      (s_id, 7, 'Stress and coping');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Differentiate James-Lange, Cannon-Bard, and Schachter-Singer two-factor theories of emotion.'),
      (s_id, 2, 'Identify adaptive emotional regulation, emotional intelligence, and stress-coping strategies.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Emotion Theory Sequence & Coping Toolkit',
      'Proposed exercise comparing the three emotion theories on one event and designing a coping plan.',
      'Illustrate how James-Lange, Cannon-Bard, and Schachter-Singer explain an emotional episode (e.g., public speaking), and document 3 problem-focused and emotion-focused coping strategies.',
      true, 'awaiting_professor_approval',
      '["Correct causal sequencing for all three emotion theories", "Clear physiological, cognitive, and behavioural emotion components", "Evidence-aligned coping strategies"]'::jsonb,
      '["Diagrammed James-Lange, Cannon-Bard, Schachter-Singer", "Included emotional regulation & coping", "Attached diagram or PDF"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 19
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w10, f5, 19, 'Session 19: Individuals in Social Situations')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Social influence'),
      (s_id, 2, 'Conformity'),
      (s_id, 3, 'Obedience'),
      (s_id, 4, 'Compliance'),
      (s_id, 5, 'Group behaviour'),
      (s_id, 6, 'Social identity'),
      (s_id, 7, 'Social norms'),
      (s_id, 8, 'Groupthink');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Distinguish conformity, compliance, and obedience under social influence.'),
      (s_id, 2, 'Explain how social identity, social norms, and groupthink shape group behaviour.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Social Influence & Groupthink Case Analysis',
      'Proposed analysis of conformity, obedience, and safeguards against groupthink in real group settings.',
      'Examine one historical or organisational decision showing groupthink or conformity pressures, and propose 3 practical safeguards rooted in Session 19 concepts.',
      true, 'awaiting_professor_approval',
      '["Clear distinction among conformity, compliance, and obedience", "Accurate identification of groupthink symptoms", "Realistic social-psychological safeguards"]'::jsonb,
      '["Analysed a real or historical group scenario", "Distinguished conformity/obedience/compliance", "Proposed safeguards"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 20
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w10, f5, 20, 'Session 20: Understanding Social Relationships')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Attitudes'),
      (s_id, 2, 'Persuasion'),
      (s_id, 3, 'Prejudice'),
      (s_id, 4, 'Stereotypes'),
      (s_id, 5, 'Discrimination'),
      (s_id, 6, 'Attribution'),
      (s_id, 7, 'Cognitive dissonance'),
      (s_id, 8, 'Interpersonal attraction'),
      (s_id, 9, 'Prosocial behaviour');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Differentiate stereotypes, prejudice, and discrimination, and explain attribution and cognitive dissonance.'),
      (s_id, 2, 'Describe persuasion, interpersonal attraction, and factors encouraging prosocial behaviour.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Attribution, Dissonance & Prosocial Action Brief',
      'Proposed reflective brief connecting cognitive dissonance and attribution bias to prosocial communication.',
      'Write a concise reflection analysing one instance of fundamental attribution error or cognitive dissonance and outlining a prosocial intervention.',
      true, 'awaiting_professor_approval',
      '["Accurate distinction of stereotype vs. prejudice vs. discrimination", "Correct explanation of cognitive dissonance and attribution", "Constructive prosocial framing"]'::jsonb,
      '["Explained attribution and cognitive dissonance", "Distinguished stereotype/prejudice/discrimination", "Uploaded brief"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 21
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w11, f6, 21, 'Session 21: Understanding Psychological Disorders')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Normality and abnormality'),
      (s_id, 2, 'Historical understanding of mental illness'),
      (s_id, 3, 'Classification of psychological disorders'),
      (s_id, 4, 'DSM-5-TR and ICD-11'),
      (s_id, 5, 'Anxiety disorders'),
      (s_id, 6, 'Depressive disorders'),
      (s_id, 7, 'Bipolar disorders'),
      (s_id, 8, 'Obsessive-compulsive disorder'),
      (s_id, 9, 'Trauma-related disorders'),
      (s_id, 10, 'Psychotic disorders');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Discuss criteria distinguishing normality and abnormality and the role of DSM-5-TR and ICD-11.'),
      (s_id, 2, 'Identify core conceptual features of anxiety, depressive, bipolar, OCD, trauma-related, and psychotic disorders without self-diagnosing.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'DSM-5-TR & ICD-11 Conceptual Comparison Chart',
      'Proposed academic overview comparing classification frameworks and non-diagnostic disorder profiles.',
      'Create a structured academic reference chart contrasting DSM-5-TR and ICD-11 purposes and summarising the core features of the disorder categories in Session 21.',
      true, 'awaiting_professor_approval',
      '["Respectful, non-stigmatising clinical language", "Accurate comparison of DSM-5-TR and ICD-11", "Clear conceptual distinctions across disorder categories"]'::jsonb,
      '["Contrasted DSM-5-TR and ICD-11", "Covered all 6 disorder categories accurately", "Used respectful academic tone"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 22
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w11, f6, 22, 'Session 22: Mental Health and Well-being')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Stress and psychological health'),
      (s_id, 2, 'Risk and protective factors'),
      (s_id, 3, 'Psychological resilience'),
      (s_id, 4, 'Mental health stigma'),
      (s_id, 5, 'Prevention and early intervention'),
      (s_id, 6, 'Mental health literacy'),
      (s_id, 7, 'Importance of professional support');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Analyse risk and protective factors influencing stress, resilience, and psychological well-being.'),
      (s_id, 2, 'Advocate for mental health literacy, stigma reduction, early intervention, and professional support.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Mental Health Literacy & Anti-Stigma Infographic',
      'Proposed educational flyer or poster addressing mental health literacy, protective factors, and help-seeking.',
      'Design a 1-page educational resource explaining protective factors, dismantling one common stigma myth, and highlighting pathways to professional support.',
      true, 'awaiting_professor_approval',
      '["Clear evidence-based mental health literacy messaging", "Constructive anti-stigma framing", "Emphasis on early intervention and professional help"]'::jsonb,
      '["Included risk vs. protective factors", "Addressed mental health stigma", "Highlighted professional support"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 23
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w12, f6, 23, 'Session 23: Introduction to Counselling and Psychotherapy')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Meaning of counselling'),
      (s_id, 2, 'Counselling versus psychotherapy'),
      (s_id, 3, 'Person-centred approach – Carl Rogers'),
      (s_id, 4, 'Cognitive Behavioural Therapy'),
      (s_id, 5, 'Behaviour therapy'),
      (s_id, 6, 'Psychodynamic approach'),
      (s_id, 7, 'Therapeutic relationship'),
      (s_id, 8, 'Ethical boundaries');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Distinguish counselling from psychotherapy and compare person-centred, CBT, behavioural, and psychodynamic modalities.'),
      (s_id, 2, 'Explain why the therapeutic relationship and strict ethical boundaries are foundational to helping professions.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Therapeutic Modalities & Ethical Boundaries Case Matrix',
      'Proposed comparative chart across Rogers, CBT, Behaviour Therapy, and Psychodynamic approaches plus ethical boundaries.',
      'Compare the four therapeutic approaches across goals, therapist role, and core techniques, and analyse two ethical boundary scenarios (confidentiality and dual relationships).',
      true, 'awaiting_professor_approval',
      '["Accurate contrast between counselling and psychotherapy", "Faithful representation of Rogers, CBT, behavioural, and psychodynamic tenets", "Sound ethical boundary reasoning"]'::jsonb,
      '["Compared all 4 therapeutic approaches", "Analysed ethical boundaries", "Uploaded matrix document"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- SESSION 24
  -- --------------------------------------------------------------------------
  INSERT INTO public.sessions (week_id, foundation_id, session_number, title)
  VALUES (w12, f6, 24, 'Session 24: Psychology in Everyday Life')
  ON CONFLICT (session_number) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO s_id;

  IF NOT EXISTS (SELECT 1 FROM public.session_topics WHERE session_id = s_id) THEN
    INSERT INTO public.session_topics (session_id, sort_order, title) VALUES
      (s_id, 1, 'Educational psychology'),
      (s_id, 2, 'Industrial and organisational psychology'),
      (s_id, 3, 'Health psychology'),
      (s_id, 4, 'Sports psychology'),
      (s_id, 5, 'Forensic psychology'),
      (s_id, 6, 'Positive psychology'),
      (s_id, 7, 'Psychology of relationships'),
      (s_id, 8, 'Psychology of decision-making'),
      (s_id, 9, 'Career opportunities in psychology'),
      (s_id, 10, 'Integration and revision');
    INSERT INTO public.learning_objectives (session_id, sort_order, objective_text) VALUES
      (s_id, 1, 'Explore diverse applied specialisations including educational, I/O, health, sports, forensic, and positive psychology.'),
      (s_id, 2, 'Synthesise learnings across all 6 Foundations and articulate personal academic/career interests.');
    INSERT INTO public.practical_activities (session_id, title, description, instructions, is_proposed, approval_status, proposed_assessment_criteria, self_checklist_template)
    VALUES (
      s_id,
      'Capstone 6-Foundation Integration & Career Compass',
      'Proposed capstone synthesis connecting concepts across all 6 Foundations to an applied career pathway.',
      'Write a capstone reflection integrating one core insight from each of the 6 Foundations and exploring 2 applied psychology fields from Session 24 that resonate with your goals.',
      true, 'awaiting_professor_approval',
      '["Coherent integration across all 6 Foundations", "Accurate understanding of chosen applied psychology subfields", "Reflective articulation of next academic steps"]'::jsonb,
      '["Referenced all 6 Foundations", "Explored at least 2 applied psychology fields", "Submitted final integration synthesis"]'::jsonb
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- DAILY BOOST QUOTES (Today's Little Boost)
  -- --------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM public.daily_boost_quotes) THEN
    INSERT INTO public.daily_boost_quotes (quote_text, attribution, theme_tag) VALUES
      ('The curious paradox is that when I accept myself just as I am, then I can change.', 'Carl Rogers', 'humanistic'),
      ('The greatest discovery of my generation is that a human being can alter his life by altering his attitudes.', 'William James', 'functionalism'),
      ('Knowledge is power — and understanding the mind is the gentlest form of wisdom.', 'Academic Journal Note', 'wisdom'),
      ('Every concept you truly pause to understand becomes a quiet lantern for someone else later.', 'Faculty Encouragement', 'study'),
      ('Learning is not a race of hours; it is the patient cultivation of attention and reflection.', 'Botanical Study Note', 'mindfulness'),
      ('Through others we become ourselves.', 'Lev Vygotsky', 'development'),
      ('Between stimulus and response there is a space. In that space lies our power to choose.', 'Viktor Frankl (attributed)', 'resilience'),
      ('Small, honest observations recorded daily build stronger science than rushed perfection.', 'Research Methods Note', 'research'),
      ('In the middle of difficulty lies opportunity for insight.', 'Academic Reflection', 'growth'),
      ('True mastery grows like a winter rose — steady roots beneath the surface, blooming in its own season.', 'Conservatory Note', 'garden');
  END IF;
END $$;
