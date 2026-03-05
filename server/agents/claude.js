import 'dotenv/config.js';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

/**
 * Processa mensagens ACP e retorna uma resposta usando Claude API
 * @param {Array} acpMessages - Array de mensagens no formato ACP
 * @returns {Promise<string>} Resposta do modelo Claude
 */
export async function claudeHandler(acpMessages) {
  // Extrai o texto da primeira mensagem do usuário
  const userMessage = acpMessages[0];
  let userText = '';

  if (userMessage.parts && userMessage.parts.length > 0) {
    userText = userMessage.parts[0].content || '';
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{ role: 'user', content: userText }],
    });

    // Extrai o texto da resposta
    if (message.content && message.content.length > 0) {
      const firstBlock = message.content[0];
      if (firstBlock.type === 'text') {
        return firstBlock.text;
      }
    }

    throw new Error('Unexpected response format from Claude');
  } catch (error) {
    throw new Error(`Claude error: ${error.message}`);
  }
}
