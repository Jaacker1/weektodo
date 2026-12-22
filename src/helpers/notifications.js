import dayjs from "./dayjs";

export default {
  refreshDayNotifications(vue, todoListId) {
    let todoList = vue.$store.getters.todoLists[todoListId];
    var notificationSound = vue.$store.getters.config.notificationSound;
    if (todoListId != dayjs().format("YYYYMMDD")) return;

    vue.$store.getters.notifications.forEach((notification) => {
      clearTimeout(notification);
    });
    var notificationsList = [];

    if (todoList != null)
      todoList.forEach((todo) => {
        if (todo.alarm && !todo.checked && dayjs(todo.time, "HH:mm") >= dayjs()) {
          notificationsList.push(this.createNotificationAlert(todo.time, todo.text, notificationSound));
        }
      });

    vue.$store.commit("setNotifications", notificationsList);
  },
  createNotificationAlert(todoTime, todoText, notificationSound) {
    var x = dayjs();
    var y = dayjs(todoTime, "HH:mm");
    var duration = dayjs.duration(y.diff(x)).asMilliseconds();

    var alertTimeOut = setTimeout(
      function () {
        this.createNotification(dayjs(todoTime, "HH:mm").format("LT"), todoText, notificationSound);
      }.bind(this),
      duration
    );

    return alertTimeOut;
  },
  createNotification(header, body, notificationSound) {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    new Notification(header, {
      body: body,
      icon: "favicon.ico",
      silent: true,
    });
    this.playNotificationSound(notificationSound);
  },
  playNotificationSound(notificationSound) {
    var sound;
    switch (notificationSound) {
      case "pop":
        sound = new Audio("sounds/pop-alert.ogg");
        break;
      case "positive":
        sound = new Audio("sounds/positive.ogg");
        break;
      case "bell":
        sound = new Audio("sounds/loud-bell.ogg");
        break;
      case "soft":
        sound = new Audio("sounds/soft.ogg");
        break;
      case "tiny":
        sound = new Audio("sounds/tiny.ogg");
        break;
      case "piano":
        sound = new Audio("sounds/piano.ogg");
        break;
      case "soft-bell":
        sound = new Audio("sounds/soft-bell.ogg");
        break;
      case "metal":
        sound = new Audio("sounds/metal-gear.ogg");
        break;
      case "none":
        return;
    }
    sound.addEventListener("canplaythrough", () => {
      sound.play();
    });
  },
};
