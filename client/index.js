import readline from 'readline';
import dotenv from 'dotenv';

dotenv.config();

const SERVER_URL = process.env.ACP_SERVER_URL || 'http://localhost:8000';

/**
 * Cliente ACP interativo
 * Descobre agentes disponíveis e permite comunicação com eles
 */

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

/**
 * Faz uma chamada HTTP ao servidor ACP
 */
async function fetchACP(endpoint, options = {}) {
  const url = `${SERVER_URL}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Lista agentes disponíveis
 */
async function listAgents() {
  try {
    const data = await fetchACP('/agents');
    return data.agents;
  } catch (error) {
    console.error('❌ Erro ao listar agentes:', error.message);
    return [];
  }
}

/**
 * Cria uma execução (run) de um agente
 */
async function runAgent(agentName, userMessage) {
  try {
    const response = await fetchACP('/runs', {
      method: 'POST',
      body: JSON.stringify({
        agent_name: agentName,
        input: [
          {
            role: 'user',
            parts: [
              {
                content_type: 'text/plain',
                content: userMessage,
              },
            ],
          },
        ],
      }),
    });

    return response;
  } catch (error) {
    console.error('❌ Erro ao executar agente:', error.message);
    return null;
  }
}

/**
 * Exibe o resultado de uma execução com logs detalhados
 */
function displayRun(run) {
  if (run.status === 'failed') {
    console.error('\n❌ Agente retornou erro:', run.error.message);
    return;
  }

  if (run.output && run.output.length > 0) {
    const message = run.output[0];
    let routedTo = null;
    let responseText = '';

    // Procura pela resposta principal e informação de roteamento
    if (message.parts) {
      for (const part of message.parts) {
        if (part.content_type === 'text/plain') {
          responseText = part.content;
        } else if (part.content_type === 'application/json' && part.name === 'routing-metadata') {
          try {
            const metadata = JSON.parse(part.content);
            routedTo = metadata.routed_to;
          } catch (e) {
            // ignorar
          }
        }
      }
    }

    // Exibe logs estruturados
    console.log('\n✨ === EXECUÇÃO CONCLUÍDA ===');

    if (run.agent_name === 'orchestrator') {
      console.log('📍 Agent: orchestrator');

      if (routedTo) {
        const agentName = routedTo.replace('-agent', '');
        console.log(`   ├─ Status: ✅ Roteado com sucesso`);
        console.log(`   ├─ Model Selected: ${agentName.toUpperCase()}`);
        console.log(`   └─ Model Started: ${routedTo}`);
      }
    }

    console.log('\n📝 Resposta:');
    console.log('---');
    console.log(responseText);
    console.log('---');
  }
}

/**
 * Loop principal do cliente
 */
async function main() {
  console.log('\n🤖 === ACP Client ===');
  console.log(`📡 Conectando ao servidor: ${SERVER_URL}`);

  // Verifica disponibilidade do servidor
  try {
    await fetchACP('/ping');
    console.log('✅ Servidor online!\n');
  } catch (error) {
    console.error('❌ Erro: Servidor não respondeu. Certifique-se que o servidor está rodando:');
    console.error('   npm run start:server\n');
    rl.close();
    process.exit(1);
  }

  // Descobre agentes
  const agents = await listAgents();
  if (agents.length === 0) {
    console.error('❌ Nenhum agente disponível');
    rl.close();
    process.exit(1);
  }

  console.log('📊 Agentes disponíveis:');
  agents.forEach((agent, idx) => {
    console.log(`  ${idx + 1}. ${agent.name}: ${agent.description}`);
  });
  console.log('');

  // Loop de interação
  console.log('💬 Digite suas mensagens (ou "exit" para sair):\n');

  while (true) {
    const userInput = await question('Você: ');

    if (userInput.toLowerCase() === 'exit') {
      console.log('\n👋 Até logo!');
      break;
    }

    if (!userInput.trim()) {
      continue;
    }

    // Chama o orquestrador por padrão
    const startTime = Date.now();
    console.log('\n🚀 === EXECUÇÃO INICIADA ===');
    console.log('📍 Agent: orchestrator');
    console.log('   ├─ Status: ⏳ Roteador iniciado...');
    console.log('   ├─ Analisando mensagem...');
    console.log('   └─ Aguardando modelo selecionado...\n');

    const run = await runAgent('orchestrator', userInput);
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

    if (run) {
      displayRun(run);
      console.log(`\n⏱️  Tempo total: ${elapsed}s`);
    }

    console.log('');
  }

  rl.close();
}

main().catch(console.error);
