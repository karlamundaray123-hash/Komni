import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// El resultado es un solo archivo HTML, fácil de abrir o subir a cualquier hosting.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
