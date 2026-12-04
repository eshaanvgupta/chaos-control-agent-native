import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
export default defineConfig({webServer:{command:'pnpm preview:pages --port 4183 --strictPort',url:'http://127.0.0.1:4183/chaos-control-agent-native/',timeout:30000},testDir:'tests/pages',timeout:60000,workers:1,use:{baseURL:'http://127.0.0.1:4183/chaos-control-agent-native/',headless:true,launchOptions:existsSync(chrome)?{executablePath:chrome}:{},trace:'retain-on-failure'},reporter:'list'});
