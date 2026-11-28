"use client";

import { App } from "@/components/App";
import { httpBackend } from "@/lib/backend";

export default function Home() {
  return <App backend={httpBackend} />;
}
