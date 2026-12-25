(function redirectGitHubPages() {
  var hostname = window.location.hostname;
  if (
    hostname === "ai-study-group-hub-17fe5.web.app" ||
    hostname === "ai-study-group-hub-17fe5.firebaseapp.com" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  ) {
    return;
  }
  if (hostname !== "cloudetteai.github.io") {
    return;
  }

  var pathname = window.location.pathname || "";
  var path = pathname.indexOf("/privacy.html") !== -1 ? "/privacy.html" : "/";
  var search = window.location.search || "";
  var hash = window.location.hash || "";
  window.location.replace("https://ai-study-group-hub-17fe5.web.app" + path + search + hash);
})();
