import { createRoot } from "react-dom/client";
import { App } from "@/components/App";
import { localBackend } from "@/lib/local-backend";

// Claude artifact build: runs in a sandbox with no mic and no outside network, so Mock Mode only.
createRoot(document.getElementById("root")!).render(<App backend={localBackend} sandboxed />);
