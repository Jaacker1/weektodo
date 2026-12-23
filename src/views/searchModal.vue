<template>
  <div class="modal fade" id="searchModal" tabindex="-1" aria-labelledby="searchModalTitle" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h6 class="modal-title" id="searchModalTitle">{{ $t("ui.search") }}</h6>
          <button type="button" class="btn-close" data-bs-dismiss="modal" :aria-label="$t('todoDetails.close')"></button>
        </div>
        <div class="modal-body">
          <input
            type="text"
            class="form-control search-input"
            v-model="query"
            ref="searchInput"
            :placeholder="$t('ui.searchPlaceholder')"
            @keydown.enter="goToFirstResult"
            @keydown.esc="close"
          />

          <div class="search-results" v-if="query.trim()">
            <div v-if="!results.length" class="search-no-results text-muted">{{ $t("ui.noResults") }}</div>
            <ul v-else class="list-group search-result-list">
              <li
                v-for="(result, index) in limitedResults"
                :key="index"
                class="list-group-item search-result d-flex align-items-center"
                role="button"
                tabindex="0"
                @click="goTo(result)"
                @keydown.enter="goTo(result)"
              >
                <div class="flex-grow-1 overflow-hidden">
                  <div class="search-result-text text-truncate">
                    <i v-if="result.task.checked" class="bi-check-circle me-1"></i>{{ result.task.text }}
                  </div>
                  <div v-if="result.matchedIn >= 2" class="search-result-detail text-muted text-truncate">
                    {{ detailText(result) }}
                  </div>
                </div>
                <span class="badge search-result-list-name ms-2">{{ result.label }}</span>
              </li>
            </ul>
            <div v-if="results.length > MAX_RESULTS" class="text-muted search-more">
              {{ $t("ui.moreResults", { count: results.length - MAX_RESULTS }) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Modal } from "bootstrap";
import dbRepository from "../repositories/dbRepository";
import searchHelper from "../helpers/searchHelper";

export default {
  name: "searchModal",
  data() {
    return {
      query: "",
      todoLists: {},
      MAX_RESULTS: 50,
    };
  },
  computed: {
    results() {
      return searchHelper.search(this.todoLists, this.$store.getters.cTodoListIds, this.query, this.$store.getters.config.language);
    },
    limitedResults() {
      return this.results.slice(0, this.MAX_RESULTS);
    },
  },
  mounted() {
    document.getElementById("searchModal").addEventListener("shown.bs.modal", this.onShown);
  },
  beforeUnmount() {
    const element = document.getElementById("searchModal");
    if (element) element.removeEventListener("shown.bs.modal", this.onShown);
  },
  methods: {
    onShown() {
      this.query = "";
      this.$refs.searchInput.focus();
      this.loadData();
    },
    async loadData() {
      try {
        this.todoLists = await dbRepository.selectAll("todo_lists");
      } catch (error) {
        console.error("Error loading lists for search", error);
      }
    },
    detailText(result) {
      if (result.matchedIn === 2) {
        const plain = String(result.task.desc || "").replace(/[#*\n]/g, " ");
        return plain.trim().slice(0, 80);
      }
      const sub = (result.task.subTaskList || []).find((s) => s && s.text);
      return sub ? sub.text : "";
    },
    goToFirstResult() {
      if (this.limitedResults.length) this.goTo(this.limitedResults[0]);
    },
    goTo(result) {
      this.close();
      if (result.listType === "day") {
        window.dispatchEvent(new CustomEvent("weektodo:go-to-date", { detail: result.listId }));
      } else {
        const element = document.getElementById(result.listId);
        if (element) element.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    },
    close() {
      const instance = Modal.getInstance(document.getElementById("searchModal"));
      if (instance) instance.hide();
    },
  },
};
</script>

<style scoped>
.search-input {
  border-radius: 7px;
}

.search-results {
  margin-top: 10px;
}

.search-result-list {
  max-height: 320px;
  overflow-y: auto;
  border-radius: 8px;
}

.search-result {
  cursor: pointer;
  border-radius: 6px;
}

.search-result:hover {
  background-color: #eaecef;
}

.dark-theme .search-result:hover {
  background-color: #2e353d;
}

.search-result-text i {
  color: #236fb8;
}

.search-result-list-name {
  background-color: #3f377e;
  color: white;
  font-weight: normal;
  max-width: 40%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.search-no-results,
.search-more {
  padding: 6px 4px;
  font-size: 0.9rem;
}
</style>