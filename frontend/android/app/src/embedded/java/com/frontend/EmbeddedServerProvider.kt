package com.frontend

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.net.Uri
import android.util.Log
import com.chaquo.python.Python
import com.chaquo.python.android.AndroidPlatform
import java.io.File
import java.net.InetSocketAddress
import java.net.Socket

/**
 * Phone-only test build: starts the bundled backend (python/embedded_server.py)
 * when the app process starts, before any screen asks it for data. A content
 * provider so the normal app's code stays untouched; it serves no content.
 */
class EmbeddedServerProvider : ContentProvider() {

    override fun onCreate(): Boolean {
        val context = context ?: return false
        val db = File(context.filesDir, "beanchilling.sqlite")
        // First launch only: later launches keep whatever was changed in the app
        if (!db.exists()) {
            context.assets.open("beanchilling.sqlite").use { input ->
                db.outputStream().use { input.copyTo(it) }
            }
        }

        Thread({
            try {
                if (!Python.isStarted()) Python.start(AndroidPlatform(context))
                Python.getInstance().getModule("embedded_server")
                    .callAttr("main", context.filesDir.absolutePath, db.absolutePath)
            } catch (e: Throwable) {
                Log.e(TAG, "Embedded server stopped", e)
            }
        }, "embedded-server").start()

        waitUntilListening()
        return true
    }

    /** Holds the launch a few seconds so the first screen finds the server up. */
    private fun waitUntilListening() {
        // Android refuses network calls on the main thread, so probe from another
        var listening = false
        val probe = Thread {
            val deadline = System.currentTimeMillis() + STARTUP_WAIT_MS
            while (!listening && System.currentTimeMillis() < deadline) {
                try {
                    Socket().use { it.connect(InetSocketAddress("127.0.0.1", PORT), 200) }
                    listening = true
                } catch (e: Exception) {
                    Thread.sleep(100)
                }
            }
        }
        probe.start()
        probe.join(STARTUP_WAIT_MS)
        if (!listening) Log.w(TAG, "Server not up after ${STARTUP_WAIT_MS} ms; the app will retry")
    }

    override fun query(uri: Uri, projection: Array<String>?, selection: String?, selectionArgs: Array<String>?, sortOrder: String?): Cursor? = null
    override fun getType(uri: Uri): String? = null
    override fun insert(uri: Uri, values: ContentValues?): Uri? = null
    override fun delete(uri: Uri, selection: String?, selectionArgs: Array<String>?): Int = 0
    override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<String>?): Int = 0

    private companion object {
        const val TAG = "EmbeddedServer"
        const val PORT = 5002
        const val STARTUP_WAIT_MS = 8000L
    }
}
