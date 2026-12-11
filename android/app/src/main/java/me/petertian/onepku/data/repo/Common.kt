package me.petertian.onepku.data.repo

import me.petertian.onepku.core.session.Service
import me.petertian.onepku.data.auth.AuthManager

/** 后台读取不提交密码；失效会话交由用户在设置中主动重连。 */
@Suppress("UNUSED_PARAMETER")
suspend fun <T> withReauth(auth: AuthManager, service: Service, block: suspend () -> T): T = block()

/** 简单的内存缓存条目。 */
class CacheEntry<T>(val data: T, val at: Long = System.currentTimeMillis()) {
    fun fresh(ttlMs: Long) = System.currentTimeMillis() - at < ttlMs
}
