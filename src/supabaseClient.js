import { createClient } from '@supabase/supabase-js'

// 在项目根目录创建一个 `.env` 文件，并添加（从 Supabase 控制台复制）：
// VITE_SUPABASE_URL=你的_supabase_url
// VITE_SUPABASE_ANON_KEY=你的_anon_key
//
// 注意：在 Vite 中环境变量必须以 VITE_ 开头，运行时通过 import.meta.env 访问

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // 在开发环境下给出明显的报错提示，方便排查
  // 生产环境你可以改成静默失败或上报日志
  // eslint-disable-next-line no-console
  console.warn(
    '[supabaseClient] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
      'Please set them in your .env file.'
  )
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)


