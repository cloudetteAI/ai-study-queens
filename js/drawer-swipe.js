(function (root) {
  "use strict";

  var CLOSE_RATIO = 0.28;
  var FLICK_VELOCITY = 0.55;
  var FLICK_MIN_DISTANCE = 28;
  var AXIS_LOCK_PX = 8;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function isHorizontalIntent(dx, dy) {
    return Math.abs(dx) >= AXIS_LOCK_PX && Math.abs(dx) > Math.abs(dy);
  }

  function isVerticalIntent(dx, dy) {
    return Math.abs(dy) >= AXIS_LOCK_PX && Math.abs(dy) > Math.abs(dx);
  }

  function closeDelta(dx, side) {
    return side === "right" ? dx : -dx;
  }

  function dragOffset(dx, side, width) {
    var max = Math.max(0, Number(width) || 0);
    if (side === "right") return clamp(dx, 0, max);
    return clamp(dx, -max, 0);
  }

  function shouldCloseDrawer(options) {
    var opts = options || {};
    var dx = Number(opts.dx) || 0;
    var dy = Number(opts.dy) || 0;
    var width = Math.max(1, Number(opts.width) || 1);
    var elapsedMs = Math.max(1, Number(opts.elapsedMs) || 1);
    var side = opts.side === "right" ? "right" : "left";
    var thresholdRatio = Number(opts.thresholdRatio);
    var flickVelocity = Number(opts.flickVelocity);
    if (!isFinite(thresholdRatio) || thresholdRatio <= 0) thresholdRatio = CLOSE_RATIO;
    if (!isFinite(flickVelocity) || flickVelocity <= 0) flickVelocity = FLICK_VELOCITY;
    if (!isHorizontalIntent(dx, dy) && Math.abs(dy) > Math.abs(dx)) return false;
    var closed = closeDelta(dx, side);
    if (closed <= 0) return false;
    if (closed / width >= thresholdRatio) return true;
    var velocity = closed / elapsedMs;
    return velocity >= flickVelocity && closed >= FLICK_MIN_DISTANCE;
  }

  function overlayDrawerOpen(panel) {
    if (!panel || !panel.classList.contains("is-open")) return false;
    if (panel.id === "progress-sidebar") {
      return !root.matchMedia("(min-width: 760px)").matches;
    }
    if (panel.id === "study-toolbar") {
      return !root.matchMedia("(min-width: 1100px)").matches;
    }
    return true;
  }

  function clearDragStyles(panel) {
    if (!panel) return;
    panel.classList.remove("is-dragging");
    panel.style.transform = "";
    panel.style.transition = "";
  }

  function bindDrawer(panel, options) {
    if (!panel || panel.getAttribute("data-swipe-bound") === "true") return;
    var opts = options || {};
    var side = opts.side === "right" ? "right" : "left";
    var startX = 0;
    var startY = 0;
    var startTime = 0;
    var tracking = false;
    var dragging = false;
    var lockedAxis = "";

    function resetGesture() {
      tracking = false;
      dragging = false;
      lockedAxis = "";
    }

    function onStart(event) {
      if (!overlayDrawerOpen(panel)) return;
      if (!event.touches || event.touches.length !== 1) return;
      var touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = Date.now();
      tracking = true;
      dragging = false;
      lockedAxis = "";
    }

    function onMove(event) {
      if (!tracking || !event.touches || event.touches.length !== 1) return;
      var touch = event.touches[0];
      var dx = touch.clientX - startX;
      var dy = touch.clientY - startY;
      if (!lockedAxis) {
        if (isVerticalIntent(dx, dy)) {
          lockedAxis = "y";
          tracking = false;
          return;
        }
        if (isHorizontalIntent(dx, dy)) lockedAxis = "x";
        else return;
      }
      if (lockedAxis !== "x") return;
      dragging = true;
      if (event.cancelable) event.preventDefault();
      var offset = dragOffset(dx, side, panel.getBoundingClientRect().width);
      panel.classList.add("is-dragging");
      panel.style.transition = "none";
      panel.style.transform = "translateX(" + offset + "px)";
    }

    function onEnd(event) {
      if (!tracking && !dragging) {
        resetGesture();
        return;
      }
      var touch = (event.changedTouches && event.changedTouches[0]) || null;
      var dx = touch ? touch.clientX - startX : 0;
      var dy = touch ? touch.clientY - startY : 0;
      var width = panel.getBoundingClientRect().width;
      var shouldClose = dragging && shouldCloseDrawer({
        dx: dx,
        dy: dy,
        width: width,
        elapsedMs: Date.now() - startTime,
        side: side
      });
      panel.classList.remove("is-dragging");
      panel.style.transition = "";
      if (shouldClose) {
        panel.style.transform = side === "right" ? "translateX(105%)" : "translateX(-105%)";
        root.setTimeout(function () {
          clearDragStyles(panel);
          if (typeof opts.onClose === "function") opts.onClose();
        }, 180);
      } else {
        panel.style.transform = "translateX(0)";
        root.setTimeout(function () {
          clearDragStyles(panel);
        }, 180);
      }
      resetGesture();
    }

    panel.addEventListener("touchstart", onStart, { passive: true });
    panel.addEventListener("touchmove", onMove, { passive: false });
    panel.addEventListener("touchend", onEnd);
    panel.addEventListener("touchcancel", onEnd);
    panel.setAttribute("data-swipe-bound", "true");
  }

  function bindHubDrawers() {
    var progress = root.document && root.document.getElementById("progress-sidebar");
    var toolbar = root.document && root.document.getElementById("study-toolbar");
    bindDrawer(progress, {
      side: "left",
      onClose: function () {
        if (root.StudyPlatform && typeof root.StudyPlatform.closeProgress === "function") {
          root.StudyPlatform.closeProgress();
        }
      }
    });
    bindDrawer(toolbar, {
      side: "right",
      onClose: function () {
        if (root.StudyPlatform && typeof root.StudyPlatform.closeToolbar === "function") {
          root.StudyPlatform.closeToolbar();
        }
      }
    });
  }

  root.DrawerSwipe = {
    CLOSE_RATIO: CLOSE_RATIO,
    FLICK_VELOCITY: FLICK_VELOCITY,
    isHorizontalIntent: isHorizontalIntent,
    isVerticalIntent: isVerticalIntent,
    dragOffset: dragOffset,
    shouldCloseDrawer: shouldCloseDrawer,
    bindDrawer: bindDrawer,
    bindHubDrawers: bindHubDrawers,
    clearDragStyles: clearDragStyles
  };
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
