import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import {
  getInjections,
  i18n,
  openLogFile,
  registerDefaultLogProvider,
  type InjectionContext,
} from "./lib";
import "./index.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App mount element was not found.");
}

const reactMount = document.createElement("div");
reactMount.id = "react-root";
app.appendChild(reactMount);
createRoot(reactMount).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

const context: InjectionContext = { app };

registerDefaultLogProvider();

const log = await openLogFile();
await log.note("fanMdot opened");

try {
  await i18n.ready;
  document.title = i18n.t("common", "app.title");
  const injections = await getInjections();
  for (const injection of injections) {
    await injection.run(context);
  }
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  await log.error(`Failed to initialize the application: ${detail}`);
}
