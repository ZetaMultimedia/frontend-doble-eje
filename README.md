# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Configuración y despliegue

Copiar `.env.example` a `.env` para development, a `.env.staging` para staging y a `.env.production` para production. Al copiarlo para staging o production, reemplazar los valores de development por los del ambiente correspondiente; en `.env.example` esos ejemplos están comentados. Vite incluye en el bundle solo las variables públicas, así que no van ahí secretos ni credenciales de Cloudinary.

| Entorno | Archivo | Comando |
| --- | --- | --- |
| development | `.env` | `pnpm run dev` |
| staging | `.env.staging` | `pnpm run build -- --mode staging` |
| production | `.env.production` | `pnpm run build -- --mode production` |

Para servir un build localmente: `pnpm run preview`.

Variables usadas:

- `VITE_API_URL`: URL base de la API.
- `VITE_PAYMENT_ALIAS`, `VITE_PAYMENT_CBU`, `VITE_PAYMENT_HOLDER`, `VITE_PAYMENT_BANK`: datos públicos de DIRECT_WIRE. Si faltan alias y CBU, el checkout avisa que los datos se envían por mensaje.

Los ejemplos por entorno están en `.env.example`. CASH muestra sus instrucciones sin comprobante; DIRECT_WIRE ofrece el comprobante como opcional.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
