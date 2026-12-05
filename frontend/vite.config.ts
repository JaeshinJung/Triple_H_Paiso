import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  // .env.local의 FISHCREDIT_API_TOKEN을 dev 서버의 /api/proofs에서 씀 (브라우저로는 안 나감)
  Object.assign(process.env, loadEnv(mode, process.cwd(), 'FISHCREDIT_'))

  return {
    plugins: [
      react(),
      {
        name: 'api',
        configureServer(server) {
          server.middlewares.use('/api/proofs', async (req: any, res: any) => {
            const { default: handler } = await server.ssrLoadModule('/api/proofs.js')
            let raw = ''
            for await (const chunk of req) raw += chunk
            req.query = Object.fromEntries(new URL(req.originalUrl, 'http://x').searchParams)
            req.body = raw ? JSON.parse(raw) : null
            res.status = (code) => {
              res.statusCode = code
              return res
            }
            res.json = (data) => {
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(data))
            }
            handler(req, res)
          })
        },
      },
    ],
    server: { host: true },
  }
})
