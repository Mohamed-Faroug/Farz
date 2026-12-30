package com.farz.app

import android.content.ContentValues
import android.content.Context
import android.provider.MediaStore
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.filters.SdkSuppress
import com.farz.app.core.Access
import com.farz.app.data.*
import kotlinx.coroutines.cancel
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
@SdkSuppress(minSdkVersion = 29)
class GalleryTest {
    @get:Rule val rule = createComposeRule()

    private fun see(text: String) {
        rule.waitUntil(20000) { rule.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
    }

    @Test fun ownMediaReviewRestoreAndStats() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val resolver = context.contentResolver
        val images = MediaStore.Images.Media.EXTERNAL_CONTENT_URI
        val uri = requireNotNull(resolver.insert(images, ContentValues().apply {
            put("_display_name","Farz-test-${System.nanoTime()}.png")
            put("mime_type","image/png")
            put("is_pending", 1)
        }))
        val db = Room.inMemoryDatabaseBuilder(context, FarzDb::class.java).build()
        val library = Library(context,db)
        val vm = ReviewModel(context,SavedStateHandle(),Preferences(context),library,db.ledger(),Cleanup(context,library,db))
        try {
            context.resources.openRawResource(R.drawable.splash).use { input ->
                requireNotNull(resolver.openOutputStream(uri)).use { output -> input.copyTo(output) }
            }
            resolver.update(uri, ContentValues().apply { put("is_pending",0) },null,null)
            rule.runOnUiThread { vm.resume(Access.FULL) }
            rule.setContent { FarzTheme(false,false) { App(vm,Options(arabic = false),false,{}, {}) } }

            see("Start your review")
            rule.onNodeWithText("Start your review").performClick()
            fun icon(label: String) {
                rule.waitUntil(20000) { rule.onAllNodesWithContentDescription(label).fetchSemanticsNodes().isNotEmpty() }
                rule.onNodeWithContentDescription(label).performClick()
            }
            icon("Queue for deletion")
            icon("Trash · 1")
            icon("Restore")
            see("Trash is empty")
            icon("Back")
            icon("Back")
            icon("Statistics")
            see("Session statistics")
            rule.onNodeWithText("Reviewed").assertExists()
        } finally {
            rule.runOnUiThread { vm.viewModelScope.cancel() }
            db.close()
            // Only the row returned by this test's own insert is removed.
            resolver.delete(uri,null,null)
        }
    }
}
