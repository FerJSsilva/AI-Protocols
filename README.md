# ACP Basic Implementation 🤖

Um exemplo educacional (lúdico) do **ACP (Agent Communication Protocol)** - o protocolo open-source da IBM Research / BeeAI para comunicação entre agentes de IA.

## O que é ACP?

**Agent Communication Protocol (ACP)** é um protocolo REST aberto que funciona como o "HTTP da comunicação entre agentes". Lançado pela IBM Research em março de 2025 e doado à Linux Foundation, ACP resolve o problema de fragmentação nas arquiteturas de IA modernas.

### Principais características:
- 🌐 **REST puro** - HTTP/JSON, sem WebSockets ou protocolos customizados
- 🤝 **Agent-to-Agent** - Agentes podem chamar outros agentes de forma padronizada
- 📦 **Message Parts** - Suporte a multi-tipo: texto, imagens, JSON, etc.
- 🔄 **Composição** - Encadeamento, roteamento inteligente, paralelização

### Como funciona neste exemplo:

```
┌─────────┐
│ Cliente │
└────┬────┘
     │ POST /runs {agent_name: "orchestrator"}
     v
┌─────────────────┐
│ ACP Server      │
└────┬────────────┘
     │
     v
┌──────────────────────┐
│ Orchestrator Agent   │
│ (LLM local decide)   │
└─────┬────────────────┘
      │
      ├─ "Deve ser OLLAMA ou CLAUDE?"
      │
    Ollama (roteador)
      │
      ├─────────────────┬──────────────────┐
      │ OLLAMA?         │ CLAUDE?          │
      v                 v                  v
  ✅ OLLAMA-Agent  ✅ CLAUDE-Agent   (resposta)
  (LLM Local)      (Claude API)
      │                 │
      └─────────────────┘
           |
      Resposta + Metadata
      (qual agente foi usado)
```

## Estrutura do Projeto

```
ACP-basic-implementation/
├── README.md                 # Este arquivo
├── package.json             # Dependências Node.js
├── .env.example             # Template de variáveis de ambiente
├── server/
│   ├── index.js            # 🚀 Servidor ACP (Express)
│   │                        # Implementa: /ping, /agents, /runs
│   └── agents/
│       ├── ollama.js       # 🦙 Agente LLM local (Ollama)
│       ├── claude.js       # 🔵 Agente Claude API (nuvem)
│       └── orchestrator.js # 🎯 Orquestrador inteligente
└── client/
    └── index.js            # 💬 Cliente interativo (readline)
```

## Endpoints ACP do Servidor

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/ping` | GET | Health check |
| `/agents` | GET | Lista agentes disponíveis |
| `/agents/:name` | GET | Manifesto de um agente |
| `/runs` | POST | Executa um agente |

### Exemplo de resposta `/runs`:

```json
{
  "run_id": "550e8400-e29b-41d4-a716-446655440000",
  "agent_name": "orchestrator",
  "status": "completed",
  "output": [{
    "role": "agent/orchestrator",
    "parts": [
      { "content_type": "text/plain", "content": "Resposta aqui..." },
      { "content_type": "application/json", "content": "{\"routed_to\": \"claude-agent\"}", "name": "routing-metadata" }
    ]
  }]
}
```

## Pré-requisitos

### 1. Ollama (LLM local)

Faça download em: https://ollama.ai

Após instalar, inicie o serviço:
```bash
ollama serve
```

Em outro terminal, baixe um modelo:
```bash
ollama pull llama3.2
```

Verifique se está funcionando:
```bash
curl http://localhost:11434/api/tags
```

### 2. Claude API Key

Obtenha em: https://console.anthropic.com/

Copie sua chave.

### 3. Node.js v16+

## Instalação e Execução

### 1. Clone/Prepare o repositório
```bash
cd ACP-basic-implementation
```

### 2. Instale dependências
```bash
npm install
```

### 3. Configure variáveis de ambiente
```bash
cp .env.example .env
```

Edite `.env` e preencha sua chave da Claude:
```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
```

### 4. Inicie o servidor ACP (em um terminal)
```bash
npm run start:server
```

Você verá:
```
🚀 ACP Server rodando em http://localhost:8000

📡 Agentes disponíveis:
  - ollama-agent: Agente alimentado por um modelo LLM local...
  - claude-agent: Agente alimentado pela Claude API...
  - orchestrator: Agente orquestrador que usa um LLM local...
```

### 5. Inicie o cliente (em outro terminal)
```bash
npm run start:client
```

Você verá:
```
🤖 === ACP Client ===
📡 Conectando ao servidor: http://localhost:8000
✅ Servidor online!

📊 Agentes disponíveis:
  1. ollama-agent: Agente alimentado por um modelo LLM local...
  2. claude-agent: Agente alimentado pela Claude API...
  3. orchestrator: Agente orquestrador que usa um LLM local...

💬 Digite suas mensagens (ou "exit" para sair):

Você:
```

### 6. Teste!

Digite uma mensagem e veja o orquestrador decidir automaticamente qual agente usar:

```
Você: Escreva um algoritmo de busca binária em Python

⏳ Processando...

✅ Resposta:
---
def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    ...
---
📍 Roteado para: claude-agent
```

## Testando com cURL

Você também pode testar os endpoints manualmente:

### Listar agentes:
```bash
curl http://localhost:8000/agents | jq
```

### Chamar o orquestrador:
```bash
curl -X POST http://localhost:8000/runs \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "orchestrator",
    "input": [{
      "role": "user",
      "parts": [{
        "content_type": "text/plain",
        "content": "Qual é a capital da França?"
      }]
    }]
  }' | jq
```

### Chamar Ollama diretamente:
```bash
curl -X POST http://localhost:8000/runs \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "ollama-agent",
    "input": [{
      "role": "user",
      "parts": [{
        "content_type": "text/plain",
        "content": "Conte uma piada de programador"
      }]
    }]
  }' | jq
```

### Chamar Claude diretamente:
```bash
curl -X POST http://localhost:8000/runs \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "claude-agent",
    "input": [{
      "role": "user",
      "parts": [{
        "content_type": "text/plain",
        "content": "Explique recursão em uma frase"
      }]
    }]
  }' | jq
```

## Conceitos ACP Demonstrados

| Conceito | Onde |
|----------|------|
| **Agent Manifest** | `GET /agents` - cada agente anuncia suas capacidades |
| **Run (Execução)** | `POST /runs` - invoca um agente e retorna resultado |
| **Message + Parts** | `input` e `output` com múltiplos tipos MIME |
| **Sync Mode** | resposta imediata (sem async/polling) |
| **Agent-to-Agent** | `orchestrator` chama `ollama` e `claude` internamente |
| **Metadata** | `routing-metadata` mostra qual agente foi escolhido |

## Expandindo o Projeto

Ideias para continuar aprendendo:

1. **Mais agentes**: Adicione um agente com Mistral, Groq, Hugging Face, etc.

2. **Async/Polling**: Implemente modo assíncrono onde `/runs` retorna `run_id` e você sonda `GET /runs/{run_id}`

3. **Streaming**: Use Server-Sent Events (SSE) para respostas em tempo real via `GET /runs/{id}/events`

4. **Sessões**: Implemente `session_id` para manter contexto de conversação entre múltiplas runs

5. **Chain/Composition**: Crie agentes que chamam outros agentes em cadeia

6. **Python SDK**: Implemente os mesmos agentes em Python usando `acp-sdk`

## Referências

- 📖 [Official ACP Documentation](https://agentcommunicationprotocol.dev/)
- 🐙 [ACP GitHub Repository](https://github.com/i-am-bee/acp)
- 🦙 [Ollama Documentation](https://github.com/ollama/ollama)
- 🔵 [Claude API Documentation](https://docs.anthropic.com/)
- 📦 [@anthropic-ai/sdk](https://www.npmjs.com/package/@anthropic-ai/sdk)
- 🦙 [Ollama Node.js SDK](https://www.npmjs.com/package/ollama)

## Licença

MIT

---

**Feito com ❤️ para aprender sobre protocolos de IA**
