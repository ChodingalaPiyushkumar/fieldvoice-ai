import { createRoot } from "react-dom/client";
import { App } from "@/components/App";
import { localBackend } from "@/lib/local-backend";

createRoot(document.getElementById("root")!).render(<App backend={localBackend} />);
