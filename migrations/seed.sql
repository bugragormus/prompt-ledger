-- Seed Gemini 4 Model Catalog (Dec 2026)
INSERT OR IGNORE INTO model_catalog
  (id, provider, display_name, role_hint, default_thinking, supported_thinking_json, max_context_tokens, max_output_tokens, input_price_1m, output_price_1m, cached_input_price_1m, cache_min_tokens, notes_en, notes_tr)
VALUES
  ('gemini-4-neon', 'google', 'Gemini 4 Neon', 'planner', 'HIGH', '["LOW","MEDIUM","HIGH","XHIGH"]', 1048576, 65536, 3.0, 15.0, 0.15, 4096,
   'Planner + verifier seat. Strong multi-step tool loops and plan verification.',
   'Planlayici + dogrulayici. Cok adimli tool donguleri ve plan kontrolunde guclu.'),
  ('gemini-4-hydrogen', 'google', 'Gemini 4 Hydrogen', 'worker', 'HIGH', '["LOW","MEDIUM","HIGH","XHIGH"]', 1048576, 65536, 1.5, 7.5, NULL, 4096,
   'Fast parallel worker at half the cost of Neon. Shape output with response_schema.',
   'Neon maliyetinin yarisina hizli paralel worker. Ciktiyi response_schema ile sekillendir.'),
  ('gemini-4-carbon', 'google', 'Gemini 4 Carbon', 'deep_job', 'MEDIUM', '["LOW","MEDIUM","HIGH"]', 1048576, 65536, 4.0, 20.0, NULL, 4096,
   'Deep long-horizon worker. Supports background long decode up to 1M tokens. No XHIGH.',
   'Derin uzun soluklu isci. 1M tokena kadar long decode destekler. XHIGH desteklemez.');

-- Seed Guardrail Templates
INSERT OR IGNORE INTO guardrail_templates
  (id, category, severity, title_en, title_tr, description_en, description_tr, applies_to_models_json)
VALUES
  ('g4_no_thinking_budget', 'http400', 'critical',
   'No thinking_budget or MINIMAL level',
   'thinking_budget veya MINIMAL kullanilmiyor',
   'All Gemini 4 models return HTTP 400 when thinking_budget or MINIMAL is sent. Always use thinking_level.',
   'Tum Gemini 4 modelleri thinking_budget veya MINIMAL gonderildiginde HTTP 400 dondurur.',
   '["gemini-4-neon","gemini-4-hydrogen","gemini-4-carbon"]'),
  ('g4_carbon_no_xhigh', 'http400', 'critical',
   'Never pass XHIGH to gemini-4-carbon',
   'gemini-4-carbon icin XHIGH gonderilmiyor',
   'gemini-4-carbon only supports LOW, MEDIUM, and HIGH. Passing XHIGH triggers HTTP 400.',
   'gemini-4-carbon yalnizca LOW, MEDIUM ve HIGH destekler. XHIGH HTTP 400 uretir.',
   '["gemini-4-carbon"]'),
  ('g4_parallel_tool_signature', 'tools', 'critical',
   'Parallel tool call signature & turn order',
   'Paralel tool call thought_signature ve sira uyumu',
   'Only the first functionCall carries thought_signature. Keep all calls in one model turn and responses in one user turn matching id, name, and order.',
   'Yalnizca ilk functionCall thought_signature tasir. Yanit sirasi ve ID korunmalidir.',
   '["gemini-4-hydrogen","gemini-4-neon"]'),
  ('g4_continuation_stability', 'http400', 'critical',
   'Continuation segment config stability',
   'Long decode continuation yapilandirma sabitligi',
   'Changing model, system_instruction, function declarations, thinking_level, or built-in tools between continuation segments returns HTTP 400.',
   'Continuation segmentleri arasinda model, system_instruction, tools ve thinking_level sabit kalmalidir.',
   '["gemini-4-carbon"]'),
  ('g4_structured_output', 'structured_output', 'warning',
   'JSON schema used instead of temperature',
   'temperature yerine JSON response_schema kullaniliyor',
   'Use response_mime_type="application/json" and response_schema to shape worker outputs consistently.',
   'Worker ciktilarini tutarli sekillendirmek icin response_schema kullanin.',
   '[]'),
  ('g4_store_chaining', 'tools', 'warning',
   'store=True enabled for interaction chaining',
   'previous_interaction_id icin store=True aktif',
   'When chaining Neon plans into Hydrogen workers via previous_interaction_id, persist the parent turn with store=True.',
   'Neon planini previous_interaction_id ile baglarken ust cagirda store=True acik olmalidir.',
   '[]'),
  ('g4_implicit_caching', 'caching', 'info',
   'Implicit caching prefix >= 4,096 tokens',
   'Implicit caching prefix esigi >= 4.096 token',
   'Automatic caching kicks in on stable prefixes of at least 4,096 tokens across global, us, and eu regions.',
   'global, us ve eu bolgelerinde otomatik onbellekleme en az 4.096 token sabit prefixlerde devreye girer.',
   '["gemini-4-neon","gemini-4-hydrogen","gemini-4-carbon"]');

-- Public Demo Projects
INSERT OR IGNORE INTO projects (id, owner_id, name, slug, description, tags_json, is_demo)
VALUES
  ('proj-studio-pipeline', NULL, 'Studio Agent Pipeline', 'studio-agent-pipeline',
   'Three-seat Gemini 4 architecture (Neon planner, Hydrogen fast workers, Carbon deep jobs) powering code review & shipping workflows.',
   '["gemini-4","multi-agent","production"]', 1),
  ('proj-support-copilot', NULL, 'Support Copilot', 'support-copilot',
   'Lightweight ticket triage, reply drafting, and refund policy verification for a small SaaS support team.',
   '["saas","triage","structured-output"]', 1);
