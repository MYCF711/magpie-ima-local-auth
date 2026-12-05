import test from "node:test"
import assert from "node:assert/strict"

import { ImaLocalAuthPlugin } from "../index.mjs"

// usage() 只多读一次余额；把 fetch 换成假的，测试不碰网络
async function usageWith(auth) {
  const real = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url) => {
    calls.push(String(url))
    return { ok: true, status: 200, text: async () => JSON.stringify({ code: 0, display_amount: "1,234" }) }
  }
  try {
    const plugin = await ImaLocalAuthPlugin({})
    return { info: await plugin.auth.usage(async () => auth), calls }
  } finally {
    globalThis.fetch = real
  }
}

test("usage().user：有 accountId（昵称）时显示昵称，不是 uid", async () => {
  const { info, calls } = await usageWith({
    access: "tok",
    refresh: "ref",
    expires: Date.now() + 3600_000,
    uid: "001ac4d2e9f7",
    accountId: "阿伟",
  })
  assert.equal(info.error, undefined)
  assert.equal(info.user, "阿伟")
  // 确认真的走到了余额那一步，不是提前 return 的兜底
  assert.ok(calls.some((u) => u.includes("token_manager/get_balance")))
})

test("usage().user：没有 accountId 时回落到 uid", async () => {
  const { info } = await usageWith({
    access: "tok",
    refresh: "ref",
    expires: Date.now() + 3600_000,
    uid: "001ac4d2e9f7",
  })
  assert.equal(info.error, undefined)
  assert.equal(info.user, "001ac4d2e9f7")
})
