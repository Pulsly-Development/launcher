package com.pulsly.app

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private val robloxPackage = "com.roblox.client"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        findViewById<Button>(R.id.btn_boost).setOnClickListener { boostMemory() }
        findViewById<Button>(R.id.btn_open_roblox).setOnClickListener { openAppInfo(robloxPackage) }
        findViewById<Button>(R.id.btn_launch_roblox).setOnClickListener { launchRoblox() }
        refreshMemory()
    }

    private fun memoryInfo(): ActivityManager.MemoryInfo {
        val am = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        return ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
    }

    private fun isKillable(processName: String, importance: Int): Boolean {
        return importance >= ActivityManager.RunningAppProcessInfo.IMPORTANCE_CACHED &&
            processName != packageName &&
            processName != robloxPackage
    }

    private fun boostMemory() {
        val am = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val processes = am.runningAppProcesses.orEmpty()
        var killed = 0
        processes.forEach { process ->
            if (isKillable(process.processName, process.importance)) {
                try {
                    am.killBackgroundProcesses(process.processName)
                    killed += 1
                } catch (_: SecurityException) {
                }
            }
        }
        findViewById<TextView>(R.id.boost_result).text = getString(R.string.boost_result, killed)
        refreshMemory()
    }

    private fun refreshMemory() {
        val info = memoryInfo()
        val usedMb = (info.totalMem - info.availMem) / (1024 * 1024)
        val totalMb = info.totalMem / (1024 * 1024)
        findViewById<TextView>(R.id.memory_status).text = getString(R.string.memory_status, usedMb, totalMb)
    }

    private fun openAppInfo(targetPackage: String) {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
            intent.data = Uri.parse("package:$targetPackage")
            startActivity(intent)
        } catch (_: Exception) {
            findViewById<TextView>(R.id.boost_result).text = getString(R.string.roblox_not_found)
        }
    }

    private fun launchRoblox() {
        val intent = packageManager.getLaunchIntentForPackage(robloxPackage)
        if (intent != null) {
            startActivity(intent)
        } else {
            findViewById<TextView>(R.id.boost_result).text = getString(R.string.roblox_not_found)
        }
    }
}
