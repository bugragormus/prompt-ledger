-- v1.2: Prompt eval metadata + custom user models
ALTER TABLE prompt_versions ADD COLUMN eval_status TEXT NOT NULL DEFAULT 'untested';
ALTER TABLE prompt_versions ADD COLUMN eval_score INTEGER;
ALTER TABLE prompt_versions ADD COLUMN eval_note TEXT NOT NULL DEFAULT '';

ALTER TABLE model_catalog ADD COLUMN owner_id TEXT;
ALTER TABLE model_catalog ADD COLUMN is_custom INTEGER NOT NULL DEFAULT 0;

INSERT OR IGNORE INTO model_catalog
  (id, provider, display_name, role_hint, default_thinking, supported_thinking_json, max_context_tokens, max_output_tokens, input_price_1m, output_price_1m, cached_input_price_1m, cache_min_tokens, notes_en, notes_tr, owner_id, is_custom)
VALUES
  ('local-mlx-ollama', 'local', 'Local (MLX / Ollama)', 'worker', 'MEDIUM', '["LOW","MEDIUM","HIGH"]', 131072, 16384, 0.0, 0.0, NULL, NULL,
   'Zero API cost local inference (MLX, llama.cpp, Ollama) for private drafts or offline tests.',
   'Gizli taslaklar veya cevrimdisi testler icin sifir API maliyetli yerel calistirma (MLX, llama.cpp, Ollama).',
   NULL, 0);
