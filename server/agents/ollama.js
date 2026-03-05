import 'dotenv/config.js';
import { Ollama } from 'ollama';

const ollamaHost = process.env.OLLAMA_HOST || 'http://localhost:11434';
const ollamaModel = process.env.OLLAMA_MODEL || 'llama3.2';

console.log('[ollama] Using model:', ollamaModel);

const ollama = new Ollama({ host: ollamaHost });

/**
 * Processa mensagens ACP e retorna uma resposta usando Ollama
 * @param {Array} acpMessages - Array de mensagens no formato ACP
 * @returns {Promise<string>} Resposta do modelo Ollama
 */
export async function ollamaHandler(acpMessages) {
  // Extrai o texto da primeira mensagem do usuário
  const userMessage = acpMessages[0];
  let userText = '';

  if (userMessage.parts && userMessage.parts.length > 0) {
    userText = userMessage.parts[0].content || '';
  }

  try {
    const response = await ollama.chat({
      model: ollamaModel,
      messages: [{ role: 'user', content: userText }],
      stream: false,
    });

    return response.message.content;
  } catch (error) {
    throw new Error(`Ollama error: ${error.message}`);
  }
}
