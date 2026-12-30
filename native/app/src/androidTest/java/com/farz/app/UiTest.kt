package com.farz.app

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.farz.app.data.Asset
import com.farz.app.domain.Action
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class UiTest {
    @get:Rule val rule = createComposeRule()

    @Test fun permissionActions() {
        var settings = false
        rule.setContent { FarzTheme(false,false) { Permission(true,{}, { settings = true }) } }
        rule.onNodeWithText("Allow access").assertExists()
        rule.onNodeWithText("Open settings").performClick()
        rule.runOnIdle { assertTrue(settings) }
    }

    @Test fun cancellationDoesNotConfirm() {
        var confirmed = false
        rule.setContent { FarzTheme(false,false) { Confirmation("Delete?","One file",{}, { confirmed = true }) } }
        rule.onNodeWithText("Cancel").performClick()
        rule.runOnIdle { assertFalse(confirmed) }
        rule.onNodeWithText("Confirm").performClick()
        rule.runOnIdle { assertTrue(confirmed) }
    }

    @Test fun videoAutomaticallyChecksAccessWithoutCommitting() {
        var checked = false
        val item = Asset(1,"android.resource://com.farz.app.debug/drawable/splash","clip",true,42,123,1,1,1,"1","A","2026-01-01",false)
        rule.setContent {
            FarzTheme(false,false) {
                SwipeCard(item,null,true,share = { fail("Unexpected share") },verifyVideo = { checked = true; false }) {
                    fail("Unexpected decision")
                }
            }
        }
        rule.onNodeWithText("Video unavailable").assertExists()
        rule.runOnIdle { assertTrue(checked) }
    }

    @Test fun tappingVideoPausesAndResumes() {
        val paused = androidx.compose.runtime.mutableStateOf(false)
        rule.setContent {
            FarzTheme(false,false) { VideoTapLayer(paused.value) { paused.value = !paused.value } }
        }
        rule.onNodeWithContentDescription("Play").assertDoesNotExist()
        rule.onNode(hasClickAction()).performTouchInput { click() }
        rule.onNodeWithContentDescription("Play").performTouchInput { click() }
        rule.runOnIdle { assertFalse(paused.value) }
    }

    @Test fun soundToggleChangesAction() {
        val muted = androidx.compose.runtime.mutableStateOf(true)
        rule.setContent {
            FarzTheme(false,false) { VideoSoundButton(muted.value) { muted.value = !muted.value } }
        }
        rule.onNodeWithContentDescription("Unmute").performClick()
        rule.onNodeWithContentDescription("Mute").performClick()
        rule.onNodeWithContentDescription("Unmute").assertExists()
    }

    @Test fun randomSelectionCapsAtAvailableMedia() {
        var selection = "" to 0
        val pool = com.farz.app.data.RandomPool(200, 7, 0, null, null, null)
        rule.setContent {
            FarzTheme(false,false) {
                RandomChooser(mapOf("videos" to "Videos", "screenshots" to "Screenshots"),
                    pool,false,{}) { kind, count -> selection = kind to count }
            }
        }
        rule.onNodeWithText("Screenshots").assertIsNotEnabled()
        rule.onNodeWithText("Videos").performClick()
        rule.runOnIdle { assertEquals("videos" to 7, selection) }
    }

    @Test fun swipeLeftQueuesInArabic() {
        var result: Action? = null
        val item = Asset(1,"android.resource://com.farz.app.debug/drawable/splash","preview",false,42,123,1,1,1,"1","A","2026-01-01",false)
        rule.setContent { FarzTheme(true,false) { SwipeCard(item,null,true) { result = it } } }
        rule.onNodeWithContentDescription("preview",useUnmergedTree = true).performTouchInput { swipeLeft() }
        rule.waitForIdle()
        rule.runOnIdle { assertEquals(Action.TRASH,result) }
    }

    @Test fun verticalDragsReturnToTheSameCard() {
        val item = Asset(1,"android.resource://com.farz.app.debug/drawable/splash","preview",false,42,123,1,1,1,"1","A","2026-01-01",false)
        rule.setContent { FarzTheme(false,false) { SwipeCard(item,null,true) { fail("Unexpected decision") } } }
        val card = rule.onNodeWithContentDescription("preview",useUnmergedTree = true)
        val start = card.fetchSemanticsNode().boundsInRoot
        card.performTouchInput { swipeDown() }
        rule.waitForIdle()
        assertEquals(start, card.fetchSemanticsNode().boundsInRoot)
        card.performTouchInput { swipeUp() }
        rule.waitForIdle()
        assertEquals(start, card.fetchSemanticsNode().boundsInRoot)
    }

    @Test fun swipeRightKeeps() {
        var result: Action? = null
        val item = Asset(1,"android.resource://com.farz.app.debug/drawable/splash","preview",false,42,123,1,1,1,"1","A","2026-01-01",false)
        rule.setContent { FarzTheme(false,false) { SwipeCard(item,null,true) { result = it } } }
        rule.onNodeWithContentDescription("preview",useUnmergedTree = true).performTouchInput { swipeRight() }
        rule.waitForIdle()
        rule.runOnIdle { assertEquals(Action.KEEP,result) }
    }
}
