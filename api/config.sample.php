<?php
/**
 * FindMate — local configuration for the DIVA assistant.
 * Copy this file to config.php and paste your OpenAI API key below.
 * config.php is gitignored: the key never reaches the browser or GitHub.
 */
return [
    // Required: your OpenAI API key (starts with "sk-")
    'openai_key' => '',

    // Chat model (fast + cheap). gpt-4o-mini is a good default.
    'model' => 'gpt-4o-mini',

    // Model used when "Web search" is enabled in the DIVA chat.
    // Called through the Responses API web_search tool (search-preview models are deprecated).
    'search_model' => 'gpt-4o-mini',

    // Speech-to-text model for voice messages.
    'transcribe_model' => 'whisper-1',

    // Rate limits per visitor (file-based, no database needed).
    'rate_per_minute' => 20,
    'rate_per_day' => 300,
];