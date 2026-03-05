import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '.env') });

import express from 'express';
import { randomUUID } from 'crypto';
import { ollamaHandler } from './agents/ollama.js';
import { claudeHandler } from './agents/claude.js';
import { orchestratorHandler } from './agents/orchestrator.js';

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());

/**
 * Agent Manifests - Definição dos agentes no protocolo ACP
 */
const agentManifests = {
  'ollama-agent': {
    name: 'ollama-agent',
    description: 'Agente alimentado por um modelo LLM local via Ollama. Ótimo para perguntas criativas e conhecimento geral.',
    input_content_types: ['text/plain'],
    output_content_types: ['text/plain'],
  },
  'claude-agent': {
    name: 'claude-agent',
    description: 'Agente alimentado pela Claude API. Ótimo para lógica complexa, análise técnica e raciocínio passo a passo.',
    input_content_types: ['text/plain'],
    output_content_types: ['text/plain'],
  },
  orchestrator: {
    name: 'orchestrator',
    description: 'Agente orquestrador que usa um LLM local para decidir inteligentemente qual agente usar (ollama ou claude) baseado na mensagem.',
    input_content_types: ['text/plain'],
    output_content_types: ['text/plain', 'application/json'],
  },
};

/**
 * Mapa de handlers dos agentes
 */
const agentHandlers = {
  'ollama-agent': ollamaHandler,
  'claude-agent': claudeHandler,
  orchestrator: orchestratorHandler,
};

/**
 * GET /ping
 * Health check do servidor ACP
 */
app.get('/ping', (req, res) => {
  res.json({ status: 'ok' });
});

/**
 * GET /agents
 * Lista todos os agentes disponíveis
 */
app.get('/agents', (req, res) => {
  res.json({
    agents: Object.values(agentManifests),
  });
});

/**
 * GET /agents/:name
 * Retorna o manifesto de um agente específico
 */
app.get('/agents/:name', (req, res) => {
  const manifest = agentManifests[req.params.name];
  if (!manifest) {
    return res.status(404).json({ error: `Agent '${req.params.name}' not found` });
  }
  res.json(manifest);
});

/**
 * POST /runs
 * Cria uma execução (run) de um agente no protocolo ACP
 */
app.post('/runs', async (req, res) => {
  try {
    const { agent_name, input } = req.body;

    // Validação
    if (!agent_name) {
      return res.status(400).json({ error: 'agent_name is required' });
    }
    if (!input || !Array.isArray(input)) {
      return res.status(400).json({ error: 'input must be an array of messages' });
    }

    // Verifica se o agente existe
    if (!agentHandlers[agent_name]) {
      return res.status(404).json({ error: `Agent '${agent_name}' not found` });
    }

    const runId = randomUUID();

    try {
      // Executa o handler do agente
      let response;
      let routedTo = null;

      if (agent_name === 'orchestrator') {
        // Para o orquestrador, recebe um objeto com response e routedTo
        const result = await agentHandlers[agent_name](input);
        response = result.response;
        routedTo = result.routedTo;
      } else {
        // Para outros agentes, recebe apenas a resposta
        response = await agentHandlers[agent_name](input);
      }

      // Constrói a resposta no formato ACP
      const parts = [
        {
          content_type: 'text/plain',
          content: response,
        },
      ];

      // Se o orquestrador forneceu informação de roteamento, adiciona como parte
      if (routedTo) {
        parts.push({
          content_type: 'application/json',
          content: JSON.stringify({ routed_to: routedTo }),
          name: 'routing-metadata',
        });
      }

      const acpRun = {
        run_id: runId,
        agent_name,
        status: 'completed',
        output: [
          {
            role: `agent/${agent_name}`,
            parts,
          },
        ],
      };

      res.json(acpRun);
    } catch (agentError) {
      res.status(500).json({
        run_id: runId,
        agent_name,
        status: 'failed',
        error: {
          message: agentError.message,
        },
      });
    }
  } catch (error) {
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

/**
 * Inicia o servidor ACP
 */
app.listen(PORT, () => {
  console.log(`\n🚀 ACP Server rodando em http://localhost:${PORT}`);
  console.log(`\n📡 Agentes disponíveis:`);
  Object.values(agentManifests).forEach((agent) => {
    console.log(`  - ${agent.name}: ${agent.description}`);
  });
  console.log(`\n💡 Teste com: curl http://localhost:${PORT}/agents\n`);
});
