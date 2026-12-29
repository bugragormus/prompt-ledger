import type { FeatureCard, PromptVersion } from '../types/domain';
import { evaluateCardGuardrails } from './rules';

export function buildPythonSnippet(card: FeatureCard, activePrompt?: PromptVersion): string {
  const critical = evaluateCardGuardrails(card).filter((i) => i.severity === 'critical');
  const warningHeader = critical.length
    ? critical.map((i) => `# WARNING [${i.code}]: ${i.messageEn}`).join('\n') + '\n\n'
    : '';
  const systemText = (activePrompt?.systemPrompt ?? '').replace(/"""/g, '\\"\\"\\"');
  const promptInput = activePrompt?.userTemplate || 'Your task input here';

  const lines = [
    `${warningHeader}from google import genai`,
    '',
    'client = genai.Client()',
    '',
    'interaction = client.interactions.create(',
    `    model="${card.modelId}",`,
    `    input=${JSON.stringify(promptInput)},`,
    `    system_instruction="""${systemText}""",`,
    `    generation_config={"thinking_level": "${card.thinkingLevel}"${
      card.structuredOutput ? ', "response_mime_type": "application/json"' : ''
    }},`,
    `    store=${card.storeEnabled ? 'True' : 'False'},`,
  ];
  if (card.usesContinuation) {
    lines.push('    background=True,  # server-managed long decode');
  }
  lines.push(')', '', 'print(interaction.id)');
  return lines.join('\n');
}

export function buildTypeScriptSnippet(card: FeatureCard, activePrompt?: PromptVersion): string {
  const critical = evaluateCardGuardrails(card).filter((i) => i.severity === 'critical');
  const warningHeader = critical.length
    ? critical.map((i) => `// WARNING [${i.code}]: ${i.messageEn}`).join('\n') + '\n\n'
    : '';
  const promptInput = activePrompt?.userTemplate || 'Your task input here';
  const systemText = activePrompt?.systemPrompt ?? '';

  const lines = [
    `${warningHeader}import { GoogleGenAI } from "@google/genai";`,
    '',
    'const ai = new GoogleGenAI({});',
    '',
    'const interaction = await ai.interactions.create({',
    `  model: "${card.modelId}",`,
    `  input: ${JSON.stringify(promptInput)},`,
    `  systemInstruction: ${JSON.stringify(systemText)},`,
    '  generationConfig: {',
    `    thinkingLevel: "${card.thinkingLevel}",`,
    ...(card.structuredOutput ? ['    responseMimeType: "application/json",'] : []),
    '  },',
    `  store: ${card.storeEnabled ? 'true' : 'false'},`,
    ...(card.usesContinuation ? ['  background: true, // server-managed long decode'] : []),
    '});',
    '',
    'console.log(interaction.id);',
  ];
  return lines.join('\n');
}
