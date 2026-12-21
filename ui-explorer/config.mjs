import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import tailwind from 'tailwindcss';
import loadConfig from 'tailwindcss/loadConfig.js';
import autoprefixer from 'autoprefixer';

export const workbenchRoot=fileURLToPath(new URL('..',import.meta.url));
export const projectRoot=fs.realpathSync(process.env.UI_EXPLORER_PROJECT_ROOT||workbenchRoot);
export const localRoot=path.join(workbenchRoot,'.local/ui-explorer');
const settings=path.join(projectRoot,'tailwind.config.ts');
const appTailwind=fs.existsSync(settings)?loadConfig(settings):{};

export function isolationPlugin(){return {
 name:'xpot-explorer-isolation',enforce:'pre',
 resolveId(id,importer){
  if(id==='server-only')return '\0xpot-server-only';
  let resolved=id.startsWith('@/')?path.join(projectRoot,'client/src',id.slice(2)):id.startsWith('@shared/')?path.join(projectRoot,'shared',id.slice(8)):id.startsWith('.')&&importer?path.resolve(path.dirname(importer),id):id;
  resolved=resolved.replaceAll('\\','/');
  if(resolved===path.join(projectRoot,'client/src/pages/xpot/hooks/GeoProvider').replaceAll('\\','/')||resolved===path.join(projectRoot,'client/src/pages/xpot/hooks/GeoProvider.tsx').replaceAll('\\','/'))return path.join(workbenchRoot,'ui-explorer/adapters.tsx');
  if(resolved.startsWith(projectRoot.replaceAll('\\','/')+'/server/'))return '\0xpot-server-only';
 },
 load(id){if(id==='\0xpot-server-only')throw Error('Server-only modules are unavailable in UI Explorer. Add a presentational fixture.');},
};}
export function viteConfig(plugins=[]){return {
 root:workbenchRoot,configFile:false,envDir:false,envPrefix:'UI_EXPLORER_PUBLIC_UNUSED_',
 cacheDir:path.join(localRoot,'vite-cache'),publicDir:path.join(projectRoot,'client/public'),
 plugins:[isolationPlugin(),...plugins],
 resolve:{alias:{'@':path.join(projectRoot,'client/src'),'@shared':path.join(projectRoot,'shared'),'#shared':path.join(projectRoot,'shared')},dedupe:['react','react-dom','@tanstack/react-query']},
 esbuild:{jsx:'automatic'},
 css:{postcss:{plugins:[tailwind({...appTailwind,content:[path.join(projectRoot,'client/src/**/*.{ts,tsx}'),path.join(workbenchRoot,'ui-explorer/**/*.{ts,tsx}')]}),autoprefixer()]}},
 optimizeDeps:{include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','@tanstack/react-query','wouter']},
 define:{'process.env.NODE_ENV':'"development"'},
};}
