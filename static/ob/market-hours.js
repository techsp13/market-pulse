(function () {
  "use strict";
  function getMarketStatus() {
    var ist = new Date(Date.now() + 5.5 * 3600 * 1000);
    var d = ist.getUTCDay();
    var m = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    var open = d >= 1 && d <= 5 && m >= 555 && m <= 930;
    var rem = open ? (930 - m) : 0;
    var cd = open ? (rem >= 60 ? (Math.floor(rem / 60) + "h " + (rem % 60) + "m") : (rem + "m")) : "09:15 IST";
    var action = open ? "closes" : "opens";
    var label = open ? "Open" : "Closed";
    return {
      open: open,
      label: label,
      statusLabel: label,
      countdown: cd,
      countdownAction: action,
      countdownText: cd,
      shortText: label + " · " + action + " " + cd,
      detailText: "NSE " + label + " · " + action + " " + cd + " (AngelOne SmartAPI)"
    };
  }
  window.getMarketStatus = getMarketStatus;
  window.NSEMarketHours = { getMarketStatus: getMarketStatus };
})();
