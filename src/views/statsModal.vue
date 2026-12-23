<template>
  <div class="modal fade" id="statsModal" tabindex="-1" aria-labelledby="statsModalTitle" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h6 class="modal-title" id="statsModalTitle">{{ $t("ui.statistics") }}</h6>
          <button type="button" class="btn-close" data-bs-dismiss="modal" :aria-label="$t('todoDetails.close')"></button>
        </div>
        <div class="modal-body">
          <template v-if="hasData">
            <div class="stats-summary d-flex justify-content-around text-center mb-3">
              <div>
                <div class="stats-number">{{ stats.totals.completed }}</div>
                <div class="stats-caption text-muted">{{ $t("stats.completed") }}</div>
              </div>
              <div>
                <div class="stats-number">{{ stats.totals.pending }}</div>
                <div class="stats-caption text-muted">{{ $t("stats.pending") }}</div>
              </div>
              <div>
                <div class="stats-number">{{ stats.totals.rate }}%</div>
                <div class="stats-caption text-muted">{{ $t("stats.completionRate") }}</div>
              </div>
              <div>
                <div class="stats-number">{{ streak }}</div>
                <div class="stats-caption text-muted">{{ $t("stats.streak") }}</div>
              </div>
            </div>

            <div class="stats-chart d-flex align-items-end justify-content-between">
              <div v-for="day in stats.days" :key="day.id" class="stats-day text-center">
                <div class="stats-bar-wrap">
                  <div class="stats-bar" :style="{ height: barHeight(day) + '%' }" :title="barTitle(day)"></div>
                </div>
                <div class="stats-day-label text-muted">{{ day.label }}</div>
              </div>
            </div>
            <div class="text-center text-muted stats-caption mt-2">{{ $t("stats.lastDays", { days: DAYS }) }}</div>
          </template>
          <div v-else class="text-muted text-center stats-empty">{{ $t("stats.noData") }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Modal } from "bootstrap";
import dbRepository from "../repositories/dbRepository";
import statsHelper from "../helpers/statsHelper";

export default {
  name: "statsModal",
  data() {
    return {
      DAYS: 14,
      todoLists: {},
    };
  },
  computed: {
    stats() {
      return statsHelper.compute(this.todoLists, this.DAYS, this.$store.getters.config.language);
    },
    streak() {
      return statsHelper.streak(this.todoLists);
    },
    hasData() {
      return this.stats.totals.total > 0;
    },
  },
  mounted() {
    document.getElementById("statsModal").addEventListener("shown.bs.modal", this.onShown);
  },
  beforeUnmount() {
    const element = document.getElementById("statsModal");
    if (element) element.removeEventListener("shown.bs.modal", this.onShown);
  },
  methods: {
    onShown() {
      this.loadData();
    },
    async loadData() {
      try {
        this.todoLists = await dbRepository.selectAll("todo_lists");
      } catch (error) {
        console.error("Error loading lists for statistics", error);
      }
    },
    barHeight(day) {
      const max = Math.max(...this.stats.days.map((d) => d.total), 1);
      return Math.round((day.total / max) * 100);
    },
    barTitle(day) {
      return `${day.label}: ${day.completed} / ${day.total}`;
    },
  },
};
</script>

<style scoped>
.stats-number {
  font-size: 1.4rem;
  font-weight: 600;
}

.stats-caption {
  font-size: 0.78rem;
}

.stats-chart {
  height: 120px;
}

.stats-day {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 100%;
}

.stats-bar-wrap {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 100%;
}

.stats-bar {
  width: 60%;
  min-height: 2px;
  border-radius: 4px 4px 0 0;
  background-color: #236fb8;
}

.stats-day-label {
  font-size: 0.62rem;
  margin-top: 4px;
  white-space: nowrap;
}

.stats-empty {
  padding: 20px 0;
}
</style>