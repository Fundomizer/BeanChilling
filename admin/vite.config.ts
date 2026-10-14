import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import svgr from "vite-plugin-svgr";

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		react(),
		tailwindcss(),
		svgr(),
	],
	resolve: {
		alias: {
			'@': resolve(import.meta.dirname, './src'),
		}
	},
	server: {
		proxy: {
			"/api": "http://localhost:5000"
		}
	}
})
