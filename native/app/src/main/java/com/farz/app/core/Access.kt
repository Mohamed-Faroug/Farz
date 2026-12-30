package com.farz.app.core

import android.Manifest.permission.*
import android.content.Context
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.os.Build.VERSION.SDK_INT

enum class Access { NONE, LIMITED, FULL }

object MediaAccess {
    val permissions get() = when {
        SDK_INT >= 34 -> arrayOf(READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, READ_MEDIA_VISUAL_USER_SELECTED)
        SDK_INT >= 33 -> arrayOf(READ_MEDIA_IMAGES, READ_MEDIA_VIDEO)
        else -> arrayOf(READ_EXTERNAL_STORAGE)
    }

    fun read(context: Context): Access {
        fun has(permission: String) = context.checkSelfPermission(permission) == PERMISSION_GRANTED
        return when {
            SDK_INT < 33 -> if (has(READ_EXTERNAL_STORAGE)) Access.FULL else Access.NONE
            has(READ_MEDIA_IMAGES) && has(READ_MEDIA_VIDEO) -> Access.FULL
            has(READ_MEDIA_IMAGES) || has(READ_MEDIA_VIDEO) ||
                SDK_INT >= 34 && has(READ_MEDIA_VISUAL_USER_SELECTED) -> Access.LIMITED
            else -> Access.NONE
        }
    }
}
