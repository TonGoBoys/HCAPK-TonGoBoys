// MenuHandlersButtplug.js — Intiface/Buttplug device connection, test, and power-calibration handlers.
var MenuHandlersButtplug = {
  _buttplugConnection: null,
  _timeoutOnClickButtonButtplugStop: null,

  setup: function () {
    document
      .getElementById("buttonButtplugConnect")
      .addEventListener("click", MenuHandlersButtplug._onClickButtonButtplugConnect);
    document
      .getElementById("buttonButtplugDisconnect")
      .addEventListener("click", MenuHandlersButtplug._onClickButtonButtplugDisconnect);
    document
      .getElementById("buttonButtplugVibrate")
      .addEventListener("click", MenuHandlersButtplug._onClickButtonButtplugVibrate);
    document
      .getElementById("buttonButtplugOscillate")
      .addEventListener("click", MenuHandlersButtplug._onClickButtonButtplugOscillate);
    document
      .getElementById("buttonButtplugRotate")
      .addEventListener("click", MenuHandlersButtplug._onClickButtonButtplugRotate);
    document
      .getElementById("buttonButtplugConstrict")
      .addEventListener("click", MenuHandlersButtplug._onClickButtonButtplugConstrict);
    document
      .getElementById("buttonButtplugMove")
      .addEventListener("click", MenuHandlersButtplug._onClickButtonButtplugMove);

    let rangeVibratePower = new RangeControl(
      document.getElementById("rangeVibratePower"),
      document.getElementById("buttonVibratePowerMinus"),
      document.getElementById("buttonVibratePowerPlus"),
    );
    rangeVibratePower.addEventListener("input", MenuHandlersButtplug._onVibratePowerChange);

    let rangeOscillatePower = new RangeControl(
      document.getElementById("rangeOscillatePower"),
      document.getElementById("buttonOscillatePowerMinus"),
      document.getElementById("buttonOscillatePowerPlus"),
    );
    rangeOscillatePower.addEventListener("input", MenuHandlersButtplug._onOscillatePowerChange);

    let rangeRotatePower = new RangeControl(
      document.getElementById("rangeRotatePower"),
      document.getElementById("buttonRotatePowerMinus"),
      document.getElementById("buttonRotatePowerPlus"),
    );
    rangeRotatePower.addEventListener("input", MenuHandlersButtplug._onRotatePowerChange);

    let rangeMoveSpeedMin = new RangeControl(
      document.getElementById("rangeMoveSpeedMin"),
      document.getElementById("buttonMoveSpeedMinMinus"),
      document.getElementById("buttonMoveSpeedMinPlus"),
    );
    rangeMoveSpeedMin.addEventListener("input", MenuHandlersButtplug._onMoveSpeedMinChange);

    let rangeMoveSpeedMax = new RangeControl(
      document.getElementById("rangeMoveSpeedMax"),
      document.getElementById("buttonMoveSpeedMaxMinus"),
      document.getElementById("buttonMoveSpeedMaxPlus"),
    );
    rangeMoveSpeedMax.addEventListener("input", MenuHandlersButtplug._onMoveSpeedMaxChange);

    let rangeMoveLength = new RangeControl(
      document.getElementById("rangeMoveLength"),
      document.getElementById("buttonMoveLengthMinus"),
      document.getElementById("buttonMoveLengthPlus"),
    );
    rangeMoveLength.addEventListener("input", MenuHandlersButtplug._onMoveLengthChange);

    document.getElementById("cbButtplugConstrict").addEventListener("change", MenuHandlersButtplug._onConstrictChange);
  },

  _stopButtplugDevices: function () {
    ButtplugConnection.stopAllDevicesConnected();
  },

  _onClickButtonButtplugConnect: async function () {
    function onButtplugDisconnect() {
      document.getElementById("spanButtplugConnectionStatus").textContent = "Disconnected";
    }

    if (MenuHandlersButtplug._buttplugConnection) {
      await MenuHandlersButtplug._buttplugConnection.disconnect();
    }

    MenuHandlersButtplug._buttplugConnection = new ButtplugConnection(document.getElementById("textServerUrl").value);
    MenuHandlersButtplug._buttplugConnection.setHandlerDisconnect(onButtplugDisconnect);

    MenuHandlersButtplug._buttplugConnection
      .connect()
      .then((strServerUrl) => {
        document.getElementById("spanButtplugConnectionStatus").textContent = `Connected to ${strServerUrl}`;
      })
      .catch((e) => {
        debugConsole.error("Connection failed.");
        debugConsole.error(e);
      });
  },

  _onClickButtonButtplugDisconnect: function () {
    if (!MenuHandlersButtplug._buttplugConnection) return;
    MenuHandlersButtplug._buttplugConnection.disconnect();
  },

  _onClickButtonButtplugVibrate: function () {
    MenuHandlersButtplug._stopButtplugDevices();
    clearTimeout(MenuHandlersButtplug._timeoutOnClickButtonButtplugStop);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = null;

    if (!MenuHandlersButtplug._buttplugConnection) {
      NotifMessage.displayWarning("Can't vibrate: client disconnected.");
      return;
    }

    MenuHandlersButtplug._buttplugConnection.vibrateAll(1.0);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = setTimeout(
      MenuHandlersButtplug._stopButtplugDevices,
      1000,
    );
  },

  _onClickButtonButtplugOscillate: function () {
    MenuHandlersButtplug._stopButtplugDevices();
    clearTimeout(MenuHandlersButtplug._timeoutOnClickButtonButtplugStop);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = null;

    if (!MenuHandlersButtplug._buttplugConnection) {
      NotifMessage.displayWarning("Can't oscillate: client disconnected.");
      return;
    }

    MenuHandlersButtplug._buttplugConnection.oscillateAll(1.0);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = setTimeout(
      MenuHandlersButtplug._stopButtplugDevices,
      1000,
    );
  },

  _onClickButtonButtplugRotate: function () {
    MenuHandlersButtplug._stopButtplugDevices();
    clearTimeout(MenuHandlersButtplug._timeoutOnClickButtonButtplugStop);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = null;

    if (!MenuHandlersButtplug._buttplugConnection) {
      NotifMessage.displayWarning("Can't rotate: client disconnected.");
      return;
    }

    MenuHandlersButtplug._buttplugConnection.rotateAll(1.0);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = setTimeout(
      MenuHandlersButtplug._stopButtplugDevices,
      1000,
    );
  },

  _onClickButtonButtplugConstrict: function () {
    MenuHandlersButtplug._stopButtplugDevices();
    clearTimeout(MenuHandlersButtplug._timeoutOnClickButtonButtplugStop);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = null;

    if (!MenuHandlersButtplug._buttplugConnection) {
      NotifMessage.displayWarning("Can't constrict: client disconnected.");
      return;
    }

    MenuHandlersButtplug._buttplugConnection.constrictAll(1.0);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = setTimeout(
      MenuHandlersButtplug._stopButtplugDevices,
      1000,
    );
  },

  _onClickButtonButtplugMove: function () {
    MenuHandlersButtplug._stopButtplugDevices();
    clearTimeout(MenuHandlersButtplug._timeoutOnClickButtonButtplugStop);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = null;

    if (!MenuHandlersButtplug._buttplugConnection) {
      NotifMessage.displayWarning("Can't move: client disconnected.");
      return;
    }

    let dBps = parseFloat(document.getElementById("nbMovePowerTestBps").value);
    let dPower = dBps / 5.0;
    ButtplugConnection.setLastPower(dPower);
    MenuHandlersButtplug._buttplugConnection.moveAll(dPower);
    MenuHandlersButtplug._timeoutOnClickButtonButtplugStop = setTimeout(
      MenuHandlersButtplug._stopButtplugDevices,
      3000,
    );
  },

  _onVibratePowerChange: function () {
    let strPowerPercent = document.getElementById("rangeVibratePower").value;
    ButtplugConnection.setMaxVibratePower(parseFloat(strPowerPercent) / 100.0);
    document.getElementById("spanVibratePower").textContent = `${strPowerPercent}%`;
  },

  _onOscillatePowerChange: function () {
    let strPowerPercent = document.getElementById("rangeOscillatePower").value;
    ButtplugConnection.setMaxOscillatePower(parseFloat(strPowerPercent) / 100.0);
    document.getElementById("spanOscillatePower").textContent = `${strPowerPercent}%`;
  },

  _onRotatePowerChange: function () {
    let strPowerPercent = document.getElementById("rangeRotatePower").value;
    ButtplugConnection.setMaxRotatePower(parseFloat(strPowerPercent) / 100.0);
    document.getElementById("spanRotatePower").textContent = `${strPowerPercent}%`;
  },

  _onMoveSpeedMinChange: function () {
    let dMinBps = parseFloat(document.getElementById("rangeMoveSpeedMin").value);
    let dMaxBps = parseFloat(document.getElementById("rangeMoveSpeedMax").value);

    if (dMaxBps < dMinBps) {
      dMaxBps = dMinBps;
      document.getElementById("rangeMoveSpeedMax").value = dMaxBps;
    }

    MenuHandlersButtplug._onMoveSpeedChange(dMinBps, dMaxBps);
  },

  _onMoveSpeedMaxChange: function () {
    let dMinBps = parseFloat(document.getElementById("rangeMoveSpeedMin").value);
    let dMaxBps = parseFloat(document.getElementById("rangeMoveSpeedMax").value);

    if (dMinBps > dMaxBps) {
      dMinBps = dMaxBps;
      document.getElementById("rangeMoveSpeedMin").value = dMinBps;
    }

    MenuHandlersButtplug._onMoveSpeedChange(dMinBps, dMaxBps);
  },

  _onMoveSpeedChange: function (dMinBps, dMaxBps) {
    ButtplugConnection.setMoveBpsRange(dMinBps, dMaxBps);
    document.getElementById("spanMoveSpeedMin").textContent = `${dMinBps}BPS`;
    document.getElementById("spanMoveSpeedMax").textContent = `${dMaxBps}BPS`;
  },

  _onMoveLengthChange: function () {
    let dLengthPercent = parseInt(document.getElementById("rangeMoveLength").value);

    if (dLengthPercent < 20) {
      dLengthPercent = 20;
      document.getElementById("rangeMoveLength").value = dLengthPercent;
    }

    ButtplugConnection.setMaxMoveLength(dLengthPercent / 100.0);
    document.getElementById("spanMoveLength").textContent = `${dLengthPercent}%`;
  },

  _onConstrictChange: function () {
    ButtplugConnection.setConstrictEnabled(document.getElementById("cbButtplugConstrict").checked);
  },
};
