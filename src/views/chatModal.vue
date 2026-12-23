<template>
  <div class="modal fade" id="chatModal" tabindex="-1" :aria-label="$t('chatbot.title')" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-lg">
      <div class="modal-content">
        <div class="modal-header d-flex align-items-center">
          <i class="bi-robot me-2 chat-header-icon"></i>
          <h5 class="modal-title">{{ $t("chatbot.title") }}</h5>
          <div class="ms-auto d-flex align-items-center">
            <select class="form-select form-select-sm chat-model-select" v-model="selectedModel" :title="$t('chatbot.model')">
              <option disabled value="">{{ $t("chatbot.loadingModels") }}</option>
              <option v-for="model in models" :key="model" :value="model">{{ model }}</option>
            </select>
            <i
              class="bi-x close-modal header-menu-icons"
              ref="closeModal"
              data-bs-dismiss="modal"
              :title="$t('todoDetails.close')"
              :aria-label="$t('todoDetails.close')"
              v-keyboard-click
            ></i>
          </div>
        </div>
        <div class="modal-body chat-body" ref="chatBody">
          <div v-if="messages.length === 0" class="chat-empty-state">
            <i class="bi-robot"></i>
            <p>{{ $t("chatbot.emptyState") }}</p>
          </div>
          <div v-for="(msg, index) in messages" :key="index" class="chat-message" :class="msg.role">
            <div class="chat-bubble">
              <span>{{ msg.content }}</span>
            </div>
          </div>
          <div v-if="loading" class="chat-message assistant">
            <div class="chat-bubble">
              <span class="chat-typing">{{ $t("chatbot.thinking") }}</span>
            </div>
          </div>
        </div>
        <div class="modal-footer chat-footer">
          <div class="chat-input-container d-flex w-100">
            <input type="text" class="form-control chat-input" v-model="userInput" :placeholder="$t('chatbot.inputPlaceholder')"
              :disabled="loading" @keyup.enter="sendMessage" ref="chatInput" />
            <button class="btn btn-primary chat-send-btn" @click="sendMessage" :disabled="loading || !userInput.trim()">
              <i class="bi-send"></i>
            </button>
          </div>
          <div v-if="error" class="chat-error text-danger">{{ error }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Modal } from "bootstrap";

export default {
  name: "chatModal",
  props: {
    todo: { required: false, default: null, type: Object },
  },
  data() {
    return {
      userInput: "",
      messages: [],
      loading: false,
      error: "",
      models: [],
      selectedModel: "",
      ollamaUrl: "http://localhost:11434",
    }
  },
  methods: {
    async loadModels() {
      try {
        const response = await fetch(`${this.ollamaUrl}/api/tags`);
        if (!response.ok) throw new Error("Ollama not reachable");
        const data = await response.json();
        this.models = (data.models || []).map((m) => m.name);
        if (this.models.length > 0 && !this.models.includes(this.selectedModel)) {
          this.selectedModel = this.models[0];
        }
        this.error = "";
      } catch (e) {
        this.models = [];
        this.selectedModel = "";
        this.error = this.$t("chatbot.connectionError");
      }
    },
    buildTaskContext() {
      if (!this.todo) return "";
      let context = `Task: ${this.todo.text || ""}`;
      if (this.todo.desc) {
        context += `\nNotes: ${this.todo.desc}`;
      }
      if (this.todo.subTaskList && this.todo.subTaskList.length > 0) {
        context += `\nSubtasks:\n${this.todo.subTaskList.map((s) => `- ${s.text}`).join("\n")}`;
      }
      return context;
    },
    async sendMessage() {
      const text = this.userInput.trim();
      if (!text || this.loading) return;

      this.error = "";
      this.messages.push({ role: "user", content: text });
      this.userInput = "";
      this.loading = true;
      this.scrollToBottom();

      const systemPrompt = `You are a helpful assistant inside a weekly planner app. Help the user with their tasks. Be concise.`;
      const taskContext = this.buildTaskContext();
      const chatMessages = [
        { role: "system", content: taskContext ? `${systemPrompt}\n\nThe user is currently working on this task:\n${taskContext}` : systemPrompt },
        ...this.messages,
      ];

      try {
        const response = await fetch(`${this.ollamaUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: this.selectedModel,
            messages: chatMessages,
            stream: true,
          }),
        });

        if (!response.ok) {
          throw new Error(`Ollama error: ${response.status}`);
        }

        const assistantMessage = { role: "assistant", content: "" };
        this.messages.push(assistantMessage);
        this.loading = false;

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newlineIndex;
          while ((newlineIndex = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, newlineIndex).trim();
            buffer = buffer.slice(newlineIndex + 1);
            if (!line) continue;
            try {
              const json = JSON.parse(line);
              if (json.message && json.message.content) {
                assistantMessage.content += json.message.content;
                this.scrollToBottom();
              }
            } catch (e) {
              // ignore malformed lines
            }
          }
        }
      } catch (e) {
        this.loading = false;
        this.error = this.$t("chatbot.connectionError");
      }
      this.scrollToBottom();
    },
    scrollToBottom() {
      this.$nextTick(() => {
        const body = this.$refs.chatBody;
        if (body) {
          body.scrollTop = body.scrollHeight;
        }
      });
    },
    open() {
      this.error = "";
      this.loadModels();
      const modal = Modal.getOrCreateInstance(document.getElementById("chatModal"));
      modal.show();
      this.$nextTick(() => {
        if (this.$refs.chatInput) this.$refs.chatInput.focus();
      });
    },
  },
};
</script>

<style scoped lang="scss">
@use "../assets/style/globalVars.scss" as *;

.chat-header-icon {
  font-size: 1.2rem;
}

.chat-model-select {
  max-width: 180px;
  margin-right: 8px;
}

.chat-body {
  height: 400px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background-color: #f8f9fa;

  .dark-theme & {
    background-color: #15161e;
  }
}

.chat-empty-state {
  margin: auto;
  text-align: center;
  color: #87888a;

  i {
    font-size: 3rem;
    display: block;
    margin-bottom: 10px;
  }
}

.chat-message {
  display: flex;

  &.user {
    justify-content: flex-end;

    .chat-bubble {
      background-color: #0d6efd;
      color: white;
    }
  }

  &.assistant {
    justify-content: flex-start;

    .chat-bubble {
      background-color: #e9ecef;
      color: #212529;

      .dark-theme & {
        background-color: #21262d;
        color: #c9d1d9;
      }
    }
  }

  .chat-bubble {
    max-width: 80%;
    padding: 8px 14px;
    border-radius: 16px;
    white-space: pre-wrap;
    word-break: break-word;
  }
}

.chat-typing::after {
  content: "...";
  animation: chat-dots 1.2s infinite steps(4, end);
}

@keyframes chat-dots {
  0% { content: ""; }
  25% { content: "."; }
  50% { content: ".."; }
  75% { content: "..."; }
}

.chat-footer {
  flex-direction: column;
  padding-top: 10px;
}

.chat-input-container {
  gap: 8px;
}

.chat-error {
  font-size: 13px;
  margin-top: 6px;
}
</style>
