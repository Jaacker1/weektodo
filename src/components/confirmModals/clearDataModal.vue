<template>
  <confirm-modal :id="'clearDataModal'" :title="$t('settings.clearData')" :text="$t('settings.clearDataDetails')"
    :ico="'bi-x-circle'" :okText="$t('settings.clearData')" @on-ok="clearData">
  </confirm-modal>
</template>
<script>
import confirmModal from "../../components/confirmModal.vue";
import exportTool from "../../helpers/exportTool";
import electronBridge, { isElectron } from "../../helpers/electronBridge";

export default {
  name: "clearDataModal",
  components: {
    confirmModal
  },
  methods: {
    clearData: function () {
      if (isElectron()) {
        electronBridge.setTrayContextMenuLabel({ open: "Open", quit: "Quit" });
        electronBridge.setDarkTrayIcon(false);
      }
      exportTool.clear();
    },
  },
};
</script>