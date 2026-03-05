import 'dotenv/config.js';
import Anthropic from '@anthropic-ai/sdk';
import { ollamaHandler } from './ollama.js';
import { claudeHandler } from './claude.js';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

console.log('[orchestrator] Using Claude Haiku 4.5 as router');

/**
 * Orquestrador que usa um LLM para decidir qual agente usar
 * @param {Array} acpMessages - Array de mensagens no formato ACP
 * @returns {Promise<{response: string, routedTo: string}>} Resposta e informação de roteamento
 */
export async function orchestratorHandler(acpMessages) {
  // Extrai o texto da primeira mensagem do usuário
  const userMessage = acpMessages[0];
  let userText = '';

  if (userMessage.parts && userMessage.parts.length > 0) {
    userText = userMessage.parts[0].content || '';
  }

  try {
    // Step 1: Usa Claude Haiku para decidir o roteamento (mais preciso e rápido)
    const routingPrompt = `Você é um roteador de agentes inteligente. Analise a mensagem do usuário e responda com APENAS uma palavra:
- Responda "OLLAMA" para: perguntas simples, criativas, conhecimento geral, poesia, histórias, ou prosa
- Responda "CLAUDE" para: lógica complexa, código, programação, algoritmos, análise técnica, raciocínio passo a passo, matemática avançada

Mensagem do usuário:
"${userText}"

Responda apenas com a palavra OLLAMA ou CLAUDE:`;

    const routingResponse = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 10,
      messages: [{ role: 'user', content: routingPrompt }],
    });

    // Step 2: Extrai a decisão de roteamento
    const routingDecision = routingResponse.content[0].type === 'text'
      ? routingResponse.content[0].text.trim().toUpperCase()
      : 'OLLAMA';

    let agentChoice = 'OLLAMA'; // default

    if (routingDecision.includes('CLAUDE')) {
      agentChoice = 'CLAUDE';
    } else if (routingDecision.includes('OLLAMA')) {
      agentChoice = 'OLLAMA';
    }

    console.log(`[orchestrator] Routing "${userText.slice(0, 50)}..." → ${agentChoice}`);

    // Step 3: Chama o agente apropriado
    let response;
    if (agentChoice === 'CLAUDE') {
      response = await claudeHandler(acpMessages);
    } else {
      response = await ollamaHandler(acpMessages);
    }

    return {
      response,
      routedTo: agentChoice === 'CLAUDE' ? 'claude-agent' : 'ollama-agent',
    };
  } catch (error) {
    throw new Error(`Orchestrator error: ${error.message}`);
  }
}
