const SDK_VERSION = "11.10.0";
const SDK_ROOT = "https://www.gstatic.com/firebasejs/" + SDK_VERSION;

function firebaseConfigReady(config) {
  return Boolean(
    config &&
    config.apiKey &&
    config.authDomain &&
    config.projectId &&
    config.appId
  );
}

window.StudyFirebaseReady = (async function initStudyFirebase() {
  try {
    const response = await fetch("config.json", { cache: "no-store" });
    if (!response.ok) throw new Error("missing config");
    const config = await response.json();
    window.StudyFirebaseConfig = config;
    if (!firebaseConfigReady(config)) {
      window.StudyFirebase = null;
      return null;
    }

    const [
      { initializeApp },
      authMod,
      firestoreMod
    ] = await Promise.all([
      import(SDK_ROOT + "/firebase-app.js"),
      import(SDK_ROOT + "/firebase-auth.js"),
      import(SDK_ROOT + "/firebase-firestore.js")
    ]);

    const app = initializeApp({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      storageBucket: config.storageBucket,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId
    });
    const auth = authMod.getAuth(app);
    const db = firestoreMod.getFirestore(app);
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    window.StudyFirebase = {
      app: app,
      auth: auth,
      db: db,
      provider: provider,
      config: config,
      authMod: authMod,
      firestoreMod: firestoreMod
    };
    return window.StudyFirebase;
  } catch (err) {
    window.StudyFirebase = null;
    window.StudyFirebaseError = err;
    return null;
  }
})();
